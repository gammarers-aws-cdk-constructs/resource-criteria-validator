import { Token } from 'aws-cdk-lib';
import { type EventPattern } from 'aws-cdk-lib/aws-events';
import { type Conditions } from 'aws-cdk-lib/aws-iam';
import { AT_LEAST_ONE_VALUE_MESSAGE, CriteriaAssert } from './criteria-assert';

/** Property path used when the caller omits `propPath`. */
const DEFAULT_PROP_PATH = 'tagCriteria';

/** Max Unicode code points for a tag key. `string.length` counts UTF-16 code units. */
const TAG_KEY_MAX_LENGTH = 128;

/** Max Unicode code points for a tag value. `string.length` counts UTF-16 code units. */
const TAG_VALUE_MAX_LENGTH = 256;

/** Max entries `resolveTagCriteria` accepts in one list. */
const MAX_TAG_CRITERIA_COUNT = 50;

/** Reserved by AWS. Matched without trimming, in any case. */
const RESERVED_TAG_KEY_PREFIX = 'aws:';

/** Resource Groups query language for tag filters. */
const TAG_FILTERS_QUERY_TYPE = 'TAG_FILTERS_1_0' as const;

/** Used when `toResourceQuery` is called without `resourceTypeFilters`. */
const DEFAULT_RESOURCE_TYPE_FILTERS = Object.freeze(['AWS::AllSupported'] as const);

/** IAM operator for an exact tag value match. */
const RESOURCE_TAG_CONDITION_OPERATOR = 'StringEquals';

/** Prefix of an IAM condition key that names one tag. */
const RESOURCE_TAG_CONDITION_PREFIX = 'aws:ResourceTag/';

/**
 * Unicode letters, decimal digits, U+0020, and `_ . : / = + - @`.
 * A tab or other whitespace is not a space, so it fails this pattern.
 */
const ALLOWED_TAG_TEXT_PATTERN = /^[\p{L}\p{Nd} _.:/=+@-]+$/u;

const TAG_TEXT_CHARACTERS_MESSAGE =
  'must contain only letters, digits, spaces, and _ . : / = + - @.';

/**
 * False for an unresolved CDK token.
 * The placeholder is not the value synthesis will deploy, so text checks do not apply.
 */
const isResolvedText = (value: string): boolean => !Token.isUnresolved(value);

/** Number of Unicode code points in `value`. */
const codePointCount = (value: string): number => [...value].length;

/**
 * Throws when resolved `value` is longer than `maxCodePoints` or uses a disallowed character.
 */
const assertTagText = (
  value: string,
  propPath: string,
  maxCodePoints: number,
): void => {
  if (!isResolvedText(value)) {
    return;
  }

  if (codePointCount(value) > maxCodePoints) {
    throw new Error(`${propPath} must be at most ${maxCodePoints} characters.`);
  }

  if (!ALLOWED_TAG_TEXT_PATTERN.test(value)) {
    throw new Error(`${propPath} ${TAG_TEXT_CHARACTERS_MESSAGE}`);
  }
};

/**
 * Throws when a resolved tag key uses the reserved prefix, then applies {@link assertTagText}.
 */
const assertTagKeyText = (tagKey: string, propPath: string): void => {
  if (!isResolvedText(tagKey)) {
    return;
  }

  // " aws:Name" does not start with the prefix. Surrounding spaces stay part of the key.
  if (tagKey.toLowerCase().startsWith(RESERVED_TAG_KEY_PREFIX)) {
    throw new Error(`${propPath} must not start with ${RESERVED_TAG_KEY_PREFIX}.`);
  }

  assertTagText(tagKey, propPath, TAG_KEY_MAX_LENGTH);
};

/** A new array, so changing the result does not change the input criteria. */
const copiedTagValues = (tagValues: string[]): string[] => [...tagValues];

/**
 * Tagging API filters. Property names stay in this JSON document.
 * jsii cannot publish a struct whose fields are `Key` and `Values`.
 */
const tagFiltersFrom = (
  criteria: ConstructResourceTagCriteria[],
): Array<{ Key: string; Values: string[] }> => criteria.map((entry) => ({
  Key: entry.tagKey,
  Values: copiedTagValues(entry.tagValues),
}));

/**
 * Tag key/value criteria used to match resources.
 */
export interface ConstructResourceTagCriteria {
  /**
   * Tag key to match (for example, `Environment` or `AutoStartPrevent`).
   */
  readonly tagKey: string;

  /**
   * Allowed tag values (for example, `["production"]` or `["YES"]`).
   * At least one value is required.
   */
  readonly tagValues: string[];
}

/**
 * Options for {@link ResourceCriteriaValidator} assertion helpers.
 */
export interface ConstructResourceCriteriaAssertOptions {
  /**
   * Property path included in the error message.
   *
   * A single object uses a path such as `tagCriteria`.
   * A list uses a path such as `props.tags` (indexed as `props.tags[0]`).
   *
   * @default tagCriteria
   */
  readonly propPath?: string;
}

/**
 * Options for {@link ResourceCriteriaValidator.toResourceQuery}.
 */
export interface TagFiltersResourceQueryOptions {
  /**
   * Resource type filters placed in the query JSON.
   *
   * An empty list throws. Omit the option to match all supported types.
   *
   * @default ['AWS::AllSupported']
   */
  readonly resourceTypeFilters?: string[];
}

/**
 * Resource Groups query of type `TAG_FILTERS_1_0`.
 *
 * `type` and `query` match the resource query of
 * {@link aws-cdk-lib/aws-resourcegroups.CfnGroup}.
 */
export interface TagFiltersResourceQuery {
  /**
   * Query language. Always `TAG_FILTERS_1_0`.
   */
  readonly type: 'TAG_FILTERS_1_0';

  /**
   * JSON text with `ResourceTypeFilters` and `TagFilters`.
   */
  readonly query: string;
}

/**
 * Helpers for construct resource criteria.
 *
 * Validate tag criteria, then convert the result of
 * {@link ResourceCriteriaValidator.resolveTagCriteria} into AWS tag formats.
 */
export class ResourceCriteriaValidator {
  /**
   * Throws if `criteria` breaks AWS tag rules.
   *
   * A blank `tagKey` throws. A key that starts with `aws:` in any case throws,
   * without trimming. A key longer than 128 Unicode code points throws.
   * Characters must be Unicode letters, decimal digits, spaces, or
   * `_ . : / = + - @`.
   * `tagValues` must contain at least one value. A blank value throws.
   * Each value must be at most 256 Unicode code points and use those characters.
   * An unresolved CDK token skips the text checks.
   *
   * @param criteria - Tag criteria to validate.
   * @param options - Assertion options.
   * @throws Error when `criteria` is invalid.
   */
  public static assertTagCriteria(
    criteria: ConstructResourceTagCriteria,
    options: ConstructResourceCriteriaAssertOptions = {},
  ): void {
    const propPath = options.propPath ?? DEFAULT_PROP_PATH;
    const tagKeyPath = `${propPath}.tagKey`;
    const tagValuesPath = `${propPath}.tagValues`;

    CriteriaAssert.nonBlankString(criteria.tagKey, {
      propPath: tagKeyPath,
    });
    assertTagKeyText(criteria.tagKey, tagKeyPath);

    CriteriaAssert.nonEmptyStringList(criteria.tagValues, {
      propPath: tagValuesPath,
    });
    for (const tagValue of criteria.tagValues) {
      assertTagText(tagValue, tagValuesPath, TAG_VALUE_MAX_LENGTH);
    }
  }

  /**
   * Validates a tag criteria list and returns a copy.
   *
   * Rejects an empty list and a list of more than 50 entries before any entry
   * is checked. Each entry is validated with
   * {@link ResourceCriteriaValidator.assertTagCriteria} before `tagKey` uniqueness
   * is checked. `tagKey` values must be unique by exact match, without trimming.
   * The result is a new array of new objects, each with a new `tagValues` array.
   * The input list is left unchanged.
   *
   * @param criteria - Tag criteria list to validate.
   * @param options - Assertion options. `propPath` defaults to `tagCriteria`.
   * @returns A copy of the validated criteria.
   * @throws Error when the list is empty, longer than 50 entries, an entry is invalid, or a `tagKey` is duplicated.
   */
  public static resolveTagCriteria(
    criteria: ConstructResourceTagCriteria[],
    options: ConstructResourceCriteriaAssertOptions = {},
  ): ConstructResourceTagCriteria[] {
    const propPath = options.propPath ?? DEFAULT_PROP_PATH;

    // An empty list is a list error. Per-entry checks never run.
    if (criteria.length === 0) {
      throw new Error(`${propPath} ${AT_LEAST_ONE_VALUE_MESSAGE}`);
    }

    // Too many entries is a list error. Per-entry checks never run.
    if (criteria.length > MAX_TAG_CRITERIA_COUNT) {
      throw new Error(`${propPath} must contain at most ${MAX_TAG_CRITERIA_COUNT} values.`);
    }

    const seenTagKeys = new Set<string>();
    const normalized: ConstructResourceTagCriteria[] = [];

    for (const [index, entry] of criteria.entries()) {
      // Field errors win over a duplicate key on the same entry.
      ResourceCriteriaValidator.assertTagCriteria(entry, {
        propPath: `${propPath}[${index}]`,
      });

      // Exact match, including surrounding spaces, so distinct keys stay distinct.
      if (seenTagKeys.has(entry.tagKey)) {
        throw new Error(`${propPath} contains a duplicate tagKey.`);
      }

      seenTagKeys.add(entry.tagKey);
      normalized.push({
        tagKey: entry.tagKey,
        tagValues: copiedTagValues(entry.tagValues),
      });
    }

    return normalized;
  }

  /**
   * Copies resolved tag criteria into Resource Groups Tagging API tag filters.
   *
   * Pass the array returned by {@link ResourceCriteriaValidator.resolveTagCriteria}.
   * This method does not validate. The result is a JSON array of `{ Key, Values }`.
   * Each `Values` list in that JSON is a copy of the input.
   *
   * @param criteria - Resolved tag criteria.
   * @returns JSON text for `TagFilters`.
   */
  public static toTagFilters(
    criteria: ConstructResourceTagCriteria[],
  ): string {
    return JSON.stringify(tagFiltersFrom(criteria));
  }

  /**
   * Copies resolved tag criteria into a Resource Groups `TAG_FILTERS_1_0` query.
   *
   * Pass the array returned by {@link ResourceCriteriaValidator.resolveTagCriteria}.
   * This method does not validate tag text. `resourceTypeFilters` defaults to
   * `AWS::AllSupported`. An empty `resourceTypeFilters` list throws.
   * `TagFilters` in `query` use the same shape as {@link ResourceCriteriaValidator.toTagFilters}.
   *
   * @param criteria - Resolved tag criteria.
   * @param options - Query options.
   * @returns A query whose `type` is `TAG_FILTERS_1_0`.
   * @throws Error when `resourceTypeFilters` is empty.
   */
  public static toResourceQuery(
    criteria: ConstructResourceTagCriteria[],
    options: TagFiltersResourceQueryOptions = {},
  ): TagFiltersResourceQuery {
    const resourceTypeFilters = options.resourceTypeFilters
      ?? [...DEFAULT_RESOURCE_TYPE_FILTERS];

    if (resourceTypeFilters.length === 0) {
      throw new Error(`resourceTypeFilters ${AT_LEAST_ONE_VALUE_MESSAGE}`);
    }

    return {
      type: TAG_FILTERS_QUERY_TYPE,
      query: JSON.stringify({
        ResourceTypeFilters: [...resourceTypeFilters],
        TagFilters: tagFiltersFrom(criteria),
      }),
    };
  }

  /**
   * Copies resolved tag criteria into an EventBridge pattern for `detail.tags`.
   *
   * Pass the array returned by {@link ResourceCriteriaValidator.resolveTagCriteria}.
   * This method does not validate. Each tag value list is a new array.
   * Several values for one key are alternatives in the pattern.
   *
   * @param criteria - Resolved tag criteria.
   * @returns An {@link EventPattern} whose `detail.tags` uses each tag key.
   */
  public static toEventPattern(
    criteria: ConstructResourceTagCriteria[],
  ): EventPattern {
    const tags: { [key: string]: string[] } = {};

    for (const entry of criteria) {
      tags[entry.tagKey] = copiedTagValues(entry.tagValues);
    }

    return {
      detail: {
        tags,
      },
    };
  }

  /**
   * Copies resolved tag criteria into an IAM `StringEquals` condition.
   *
   * Pass the array returned by {@link ResourceCriteriaValidator.resolveTagCriteria}.
   * This method does not validate. Each condition key is `aws:ResourceTag/`
   * plus the tag key, without trimming. Values are a new array, so one key
   * matches when any of its values matches. Every key in the condition is required.
   *
   * @param criteria - Resolved tag criteria.
   * @returns An IAM {@link Conditions} object.
   */
  public static toResourceTagCondition(
    criteria: ConstructResourceTagCriteria[],
  ): Conditions {
    const stringEquals: { [key: string]: string[] } = {};

    for (const entry of criteria) {
      stringEquals[`${RESOURCE_TAG_CONDITION_PREFIX}${entry.tagKey}`] = copiedTagValues(entry.tagValues);
    }

    return {
      [RESOURCE_TAG_CONDITION_OPERATOR]: stringEquals,
    };
  }
}
