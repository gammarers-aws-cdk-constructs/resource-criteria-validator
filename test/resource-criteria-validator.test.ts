import { Lazy } from 'aws-cdk-lib';
import {
  ResourceCriteriaValidator,
  ConstructResourceTagCriteria,
} from '../src';

const NON_BMP_LETTER = '\u{10400}';

const validCriteria: ConstructResourceTagCriteria = {
  tagKey: 'Environment',
  tagValues: ['production'],
};

describe('ResourceCriteriaValidator.assertTagCriteria', () => {
  it('accepts valid criteria with the default propPath', () => {
    expect(() =>
      ResourceCriteriaValidator.assertTagCriteria(validCriteria),
    ).not.toThrow();
  });

  it('accepts valid criteria with a custom propPath', () => {
    expect(() =>
      ResourceCriteriaValidator.assertTagCriteria(validCriteria, {
        propPath: 'props.tagCriteria',
      }),
    ).not.toThrow();
  });

  it.each([
    ['empty', ''],
    ['whitespace-only', '   '],
  ])('rejects a %s tagKey', (_label, tagKey) => {
    expect(() =>
      ResourceCriteriaValidator.assertTagCriteria(
        { tagKey, tagValues: ['YES'] },
        { propPath: 'props.tagCriteria' },
      ),
    ).toThrow('props.tagCriteria.tagKey must be a non-blank string.');
  });

  it('rejects an empty tagValues list', () => {
    expect(() =>
      ResourceCriteriaValidator.assertTagCriteria(
        { tagKey: 'Environment', tagValues: [] },
        { propPath: 'props.tagCriteria' },
      ),
    ).toThrow('props.tagCriteria.tagValues must contain at least one value.');
  });

  it.each([
    ['empty element', ['ok', '']],
    ['whitespace-only element', ['  ']],
  ])('rejects tagValues with a %s', (_label, tagValues) => {
    expect(() =>
      ResourceCriteriaValidator.assertTagCriteria(
        { tagKey: 'Environment', tagValues },
        { propPath: 'props.tagCriteria' },
      ),
    ).toThrow('props.tagCriteria.tagValues must not contain blank strings.');
  });

  it('uses tagCriteria as the default propPath in errors', () => {
    expect(() =>
      ResourceCriteriaValidator.assertTagCriteria({
        tagKey: '',
        tagValues: ['YES'],
      }),
    ).toThrow('tagCriteria.tagKey must be a non-blank string.');
  });

  it.each([
    ['128 ASCII characters', 'a'.repeat(128)],
    ['128 non-BMP letters', NON_BMP_LETTER.repeat(128)],
    ['a space between words', 'Env 1'],
    ['allowed punctuation', 'a_.:/=+@-'],
    ['a leading hyphen', '-name'],
    ['letters and a fullwidth digit', '環境０'],
    ['aws without a colon', 'aws'],
    ['a key that contains aws: after another character', 'my-aws:name'],
    ['a leading space before aws:', ' aws:Name'],
  ])('accepts a tagKey with %s', (_label, tagKey) => {
    expect(() =>
      ResourceCriteriaValidator.assertTagCriteria({
        tagKey,
        tagValues: ['YES'],
      }),
    ).not.toThrow();
  });

  it.each([
    ['256 ASCII characters', 'a'.repeat(256)],
    ['a space', 'Env 1'],
    ['allowed punctuation', 'a_.:/=+@-'],
  ])('accepts a tag value with %s', (_label, tagValue) => {
    expect(() =>
      ResourceCriteriaValidator.assertTagCriteria({
        tagKey: 'Environment',
        tagValues: [tagValue],
      }),
    ).not.toThrow();
  });

  it.each([
    ['aws:', 'aws:Name'],
    ['AWS:', 'AWS:Name'],
    ['Aws:', 'Aws:Name'],
    ['aWs:', 'aWs:Name'],
    ['aws: and extra characters past the length limit', `aws:${'a'.repeat(200)}`],
  ])('rejects a tagKey that starts with %s', (_label, tagKey) => {
    expect(() =>
      ResourceCriteriaValidator.assertTagCriteria(
        { tagKey, tagValues: ['YES'] },
        { propPath: 'props.tagCriteria' },
      ),
    ).toThrow('props.tagCriteria.tagKey must not start with aws:.');
  });

  it('uses tagCriteria as the default propPath for a reserved tagKey', () => {
    expect(() =>
      ResourceCriteriaValidator.assertTagCriteria({
        tagKey: 'aws:Name',
        tagValues: ['YES'],
      }),
    ).toThrow('tagCriteria.tagKey must not start with aws:.');
  });

  it.each([
    ['129 ASCII characters', 'a'.repeat(129)],
    ['129 non-BMP letters', NON_BMP_LETTER.repeat(129)],
    ['129 characters including a disallowed mark', `${'a'.repeat(128)}*`],
  ])('rejects a tagKey of %s', (_label, tagKey) => {
    expect(() =>
      ResourceCriteriaValidator.assertTagCriteria(
        { tagKey, tagValues: [] },
        { propPath: 'props.tagCriteria' },
      ),
    ).toThrow('props.tagCriteria.tagKey must be at most 128 characters.');
  });

  it('rejects a whitespace-only tagKey before the length check', () => {
    expect(() =>
      ResourceCriteriaValidator.assertTagCriteria({
        tagKey: ' '.repeat(129),
        tagValues: ['YES'],
      }),
    ).toThrow('tagCriteria.tagKey must be a non-blank string.');
  });

  it.each([
    ['an asterisk', 'bad*'],
    ['a hash', 'bad#'],
    ['a tab', 'bad\t'],
    ['a newline', 'bad\n'],
    ['a non-breaking space', 'bad\u00A0'],
    ['an emoji', 'bad😀'],
  ])('rejects a tagKey with %s', (_label, tagKey) => {
    expect(() =>
      ResourceCriteriaValidator.assertTagCriteria(
        { tagKey, tagValues: ['YES'] },
        { propPath: 'props.tagCriteria' },
      ),
    ).toThrow(
      'props.tagCriteria.tagKey must contain only letters, digits, spaces, and _ . : / = + - @.',
    );
  });

  it('rejects a tag value longer than 256 characters', () => {
    expect(() =>
      ResourceCriteriaValidator.assertTagCriteria(
        { tagKey: 'Environment', tagValues: ['ok', `${'a'.repeat(256)}*`] },
        { propPath: 'props.tagCriteria' },
      ),
    ).toThrow('props.tagCriteria.tagValues must be at most 256 characters.');
  });

  it('rejects a tag value with a disallowed character', () => {
    expect(() =>
      ResourceCriteriaValidator.assertTagCriteria(
        { tagKey: 'Environment', tagValues: ['ok', 'bad*'] },
        { propPath: 'props.tagCriteria' },
      ),
    ).toThrow(
      'props.tagCriteria.tagValues must contain only letters, digits, spaces, and _ . : / = + - @.',
    );
  });

  it('skips text checks for unresolved CDK tokens', () => {
    const tagKey = Lazy.string({ produce: () => `aws:${'*'.repeat(200)}` });
    const tagValue = Lazy.string({ produce: () => '*'.repeat(300) });

    expect(() =>
      ResourceCriteriaValidator.assertTagCriteria({
        tagKey,
        tagValues: ['ok', tagValue, 'also'],
      }),
    ).not.toThrow();
  });
});

describe('ResourceCriteriaValidator.resolveTagCriteria', () => {
  const pipelineOptions = { propPath: 'targetPipeline.tags' };

  it('returns an equivalent copy and leaves the input unchanged', () => {
    const input: ConstructResourceTagCriteria[] = [
      { tagKey: 'Environment', tagValues: ['production', 'staging'] },
      { tagKey: 'Notify', tagValues: ['YES'] },
    ];
    const snapshot: ConstructResourceTagCriteria[] = [
      { tagKey: 'Environment', tagValues: ['production', 'staging'] },
      { tagKey: 'Notify', tagValues: ['YES'] },
    ];

    const result = ResourceCriteriaValidator.resolveTagCriteria(input);

    expect(result).toEqual(snapshot);
    expect(result).not.toBe(input);
    expect(result[0]).not.toBe(input[0]);
    expect(result[0].tagValues).not.toBe(input[0].tagValues);
    expect(result[1]).not.toBe(input[1]);
    expect(result[1].tagValues).not.toBe(input[1].tagValues);

    result[0].tagValues.push('mutated');
    expect(input).toEqual(snapshot);
  });

  it('keeps tag keys that differ only by surrounding spaces', () => {
    const input: ConstructResourceTagCriteria[] = [
      { tagKey: 'Environment', tagValues: ['production'] },
      { tagKey: 'Environment ', tagValues: ['staging'] },
    ];

    expect(ResourceCriteriaValidator.resolveTagCriteria(input)).toEqual(input);
  });

  it.each([
    ['the default path', {}, 'tagCriteria must contain at least one value.'],
    ['props.tags', { propPath: 'props.tags' }, 'props.tags must contain at least one value.'],
    ['targetPipeline.tags', pipelineOptions, 'targetPipeline.tags must contain at least one value.'],
  ])('rejects an empty list for %s', (_label, options, message) => {
    expect(() => ResourceCriteriaValidator.resolveTagCriteria([], options)).toThrow(message);
  });

  it.each([
    [
      'a blank tagKey',
      [{ tagKey: '   ', tagValues: ['YES'] }],
      'targetPipeline.tags[0].tagKey must be a non-blank string.',
    ],
    [
      'an empty tagValues list',
      [{ tagKey: 'Environment', tagValues: [] }],
      'targetPipeline.tags[0].tagValues must contain at least one value.',
    ],
    [
      'a blank tag value',
      [{ tagKey: 'Environment', tagValues: ['production', '  '] }],
      'targetPipeline.tags[0].tagValues must not contain blank strings.',
    ],
    [
      'a blank tagKey on the second entry',
      [
        { tagKey: 'Environment', tagValues: ['production'] },
        { tagKey: ' ', tagValues: ['YES'] },
      ],
      'targetPipeline.tags[1].tagKey must be a non-blank string.',
    ],
  ])('rejects %s', (_label, criteria, message) => {
    expect(() =>
      ResourceCriteriaValidator.resolveTagCriteria(criteria, pipelineOptions),
    ).toThrow(message);
  });

  it('rejects an invalid entry before a duplicate tagKey', () => {
    expect(() =>
      ResourceCriteriaValidator.resolveTagCriteria([
        { tagKey: 'Notify', tagValues: ['YES'] },
        { tagKey: 'Notify', tagValues: [] },
      ]),
    ).toThrow('tagCriteria[1].tagValues must contain at least one value.');
  });

  it('accepts 50 entries', () => {
    const criteria = Array.from({ length: 50 }, (_, index) => ({
      tagKey: `k${index}`,
      tagValues: ['YES'],
    }));

    const result = ResourceCriteriaValidator.resolveTagCriteria(criteria);

    expect(result).toEqual(criteria);
    expect(result).not.toBe(criteria);
  });

  it.each([
    ['the default path', {}, 'tagCriteria must contain at most 50 values.'],
    ['props.tags', { propPath: 'props.tags' }, 'props.tags must contain at most 50 values.'],
  ])('rejects 51 entries for %s before it validates an entry', (_label, options, message) => {
    const criteria = Array.from({ length: 51 }, (_, index) => ({
      tagKey: index === 0 ? '' : `k${index}`,
      tagValues: ['YES'],
    }));

    expect(() => ResourceCriteriaValidator.resolveTagCriteria(criteria, options)).toThrow(message);
  });

  it('keeps unresolved tokens in a resolved list', () => {
    const tagKey = Lazy.string({ produce: () => `aws:${'*'.repeat(200)}` });
    const tagValue = Lazy.string({ produce: () => '*'.repeat(300) });
    const input: ConstructResourceTagCriteria[] = [{ tagKey, tagValues: [tagValue] }];

    expect(ResourceCriteriaValidator.resolveTagCriteria(input)).toEqual(input);
  });

  it.each([
    ['the default path', {}, 'tagCriteria contains duplicate tagKey: Notify'],
    ['targetPipeline.tags', pipelineOptions, 'targetPipeline.tags contains duplicate tagKey: Notify'],
  ])('rejects a duplicate tagKey for %s', (_label, options, message) => {
    expect(() =>
      ResourceCriteriaValidator.resolveTagCriteria(
        [
          { tagKey: 'Notify', tagValues: ['YES'] },
          { tagKey: 'Environment', tagValues: ['production'] },
          { tagKey: 'Notify', tagValues: ['NO'] },
        ],
        options,
      ),
    ).toThrow(message);
  });
});
