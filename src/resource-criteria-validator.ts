import { Token } from 'aws-cdk-lib';
import { AT_LEAST_ONE_VALUE_MESSAGE, CriteriaAssert } from './criteria-assert';

/** Property path used when the caller omits `propPath`. */
const DEFAULT_PROP_PATH = 'tagCriteria';

/** Max Unicode code points for a tag key and a tag value. `string.length` counts UTF-16 code units. */
const TAG_TEXT_MAX_LENGTH = Object.freeze({
  KEY: 128,
  VALUE: 256,
} as const);

/** Max entries `resolveTagCriteria` accepts in one list. */
const MAX_TAG_CRITERIA_COUNT = 50;

/** Reserved by AWS. Matched without trimming, in any case. */
const RESERVED_TAG_KEY_PREFIX = 'aws:';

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

  assertTagText(tagKey, propPath, TAG_TEXT_MAX_LENGTH.KEY);
};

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
 * Helpers for construct resource criteria.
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
      assertTagText(tagValue, tagValuesPath, TAG_TEXT_MAX_LENGTH.VALUE);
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
        throw new Error(`${propPath} contains duplicate tagKey: ${entry.tagKey}`);
      }

      seenTagKeys.add(entry.tagKey);
      normalized.push({
        tagKey: entry.tagKey,
        tagValues: [...entry.tagValues],
      });
    }

    return normalized;
  }
}
