import { Lazy } from 'aws-cdk-lib';
import {
  ResourceCriteriaValidator,
  type ConstructResourceTagCriteria,
} from '../src';

const resolvedCriteria = (): ConstructResourceTagCriteria[] =>
  ResourceCriteriaValidator.resolveTagCriteria([
    { tagKey: 'Environment', tagValues: ['production', 'staging'] },
    { tagKey: 'Notify', tagValues: ['YES'] },
  ]);

describe('ResourceCriteriaValidator.toTagFilters', () => {
  it('returns JSON text of Key and Values filters', () => {
    const criteria = resolvedCriteria();
    const result = ResourceCriteriaValidator.toTagFilters(criteria);

    expect(JSON.parse(result)).toEqual([
      { Key: 'Environment', Values: ['production', 'staging'] },
      { Key: 'Notify', Values: ['YES'] },
    ]);

    criteria[0].tagValues.push('mutated');
    expect(JSON.parse(result)[0].Values).toEqual(['production', 'staging']);
  });

  it('copies a blank tag key without validating', () => {
    expect(JSON.parse(ResourceCriteriaValidator.toTagFilters([
      { tagKey: '', tagValues: ['YES'] },
    ]))).toEqual([
      { Key: '', Values: ['YES'] },
    ]);
  });

  it('copies an unresolved token from resolveTagCriteria', () => {
    const tagKey = Lazy.string({ produce: () => 'Environment' });
    const criteria = ResourceCriteriaValidator.resolveTagCriteria([
      { tagKey, tagValues: ['production'] },
    ]);

    expect(JSON.parse(ResourceCriteriaValidator.toTagFilters(criteria))).toEqual([
      { Key: tagKey, Values: ['production'] },
    ]);
  });
});

describe('ResourceCriteriaValidator.toResourceQuery', () => {
  it('uses AWS::AllSupported when resourceTypeFilters is omitted', () => {
    const criteria = resolvedCriteria();

    expect(ResourceCriteriaValidator.toResourceQuery(criteria)).toEqual({
      type: 'TAG_FILTERS_1_0',
      query: JSON.stringify({
        ResourceTypeFilters: ['AWS::AllSupported'],
        TagFilters: JSON.parse(ResourceCriteriaValidator.toTagFilters(criteria)),
      }),
    });
  });

  it('writes the given resource type filters', () => {
    const resourceTypeFilters = ['AWS::EC2::Instance'];
    const result = ResourceCriteriaValidator.toResourceQuery(resolvedCriteria(), {
      resourceTypeFilters,
    });

    resourceTypeFilters.push('AWS::S3::Bucket');

    expect(JSON.parse(result.query).ResourceTypeFilters).toEqual(['AWS::EC2::Instance']);
  });

  it('rejects an empty resourceTypeFilters list', () => {
    expect(() => ResourceCriteriaValidator.toResourceQuery(resolvedCriteria(), {
      resourceTypeFilters: [],
    })).toThrow('resourceTypeFilters must contain at least one value.');
  });

  it('copies a blank tag key into the query JSON', () => {
    const result = ResourceCriteriaValidator.toResourceQuery([
      { tagKey: '', tagValues: ['YES'] },
    ]);

    expect(JSON.parse(result.query).TagFilters).toEqual([
      { Key: '', Values: ['YES'] },
    ]);
  });
});

describe('ResourceCriteriaValidator.toEventPattern', () => {
  it('maps tag keys onto detail.tags and copies each value list', () => {
    const criteria = resolvedCriteria();
    const result = ResourceCriteriaValidator.toEventPattern(criteria);

    expect(result).toEqual({
      detail: {
        tags: {
          Environment: ['production', 'staging'],
          Notify: ['YES'],
        },
      },
    });
    expect(result.detail!.tags.Environment).not.toBe(criteria[0].tagValues);
  });
});

describe('ResourceCriteriaValidator.toResourceTagCondition', () => {
  it('maps each tag key to aws:ResourceTag and copies values', () => {
    const criteria = resolvedCriteria();
    const result = ResourceCriteriaValidator.toResourceTagCondition(criteria);

    expect(result).toEqual({
      StringEquals: {
        'aws:ResourceTag/Environment': ['production', 'staging'],
        'aws:ResourceTag/Notify': ['YES'],
      },
    });

    // Conditions values are unknown. The converter returns string arrays.
    const stringEquals = result.StringEquals as Record<string, string[]>;
    expect(stringEquals['aws:ResourceTag/Environment']).not.toBe(criteria[0].tagValues);
  });

  it('keeps a colon in the tag key', () => {
    const criteria = ResourceCriteriaValidator.resolveTagCriteria([
      { tagKey: 'team:name', tagValues: ['core'] },
    ]);

    expect(ResourceCriteriaValidator.toResourceTagCondition(criteria)).toEqual({
      StringEquals: {
        'aws:ResourceTag/team:name': ['core'],
      },
    });
  });
});
