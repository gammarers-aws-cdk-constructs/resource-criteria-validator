# Resource Criteria Validator (CDK v2)

[![npm version](https://img.shields.io/npm/v/resource-criteria-validator?style=flat-square)](https://www.npmjs.com/package/resource-criteria-validator)
[![license](https://img.shields.io/npm/l/resource-criteria-validator?style=flat-square)](https://www.npmjs.com/package/resource-criteria-validator)
[![Node.js](https://img.shields.io/node/v/resource-criteria-validator?style=flat-square)](https://www.npmjs.com/package/resource-criteria-validator)
[![build](https://img.shields.io/github/actions/workflow/status/gammarers-aws-cdk-constructs/resource-criteria-validator/build.yml?label=build&style=flat-square)](https://github.com/gammarers-aws-cdk-constructs/resource-criteria-validator/actions/workflows/build.yml)

[![View on Construct Hub](https://constructs.dev/badge?package=resource-criteria-validator)](https://constructs.dev/packages/resource-criteria-validator)

Helpers for CDK construct resource criteria. Validate tag key/value criteria against AWS tag rules, then convert a resolved list into AWS tag filters, a resource query, an EventBridge pattern, and an IAM condition.

## Features

- Validate one `ConstructResourceTagCriteria` or a list, and return a copy of a valid list
- Reject blank text, tag keys that start with `aws:`, text longer than the AWS limit, and characters AWS does not allow
- Reject an empty list, a list of more than 50 entries, and duplicate tag keys
- Skip text checks when a CDK token is still unresolved
- Include a property path in thrown `Error` messages
- Convert a resolved list into Tagging API tag filters, a Resource Groups tag query, an EventBridge `detail.tags` pattern, and an IAM `aws:ResourceTag` condition

## How it works

Pass tag criteria to `ResourceCriteriaValidator` before using it.

- `assertTagCriteria` checks one criteria object. A blank `tagKey` throws. A key that starts with `aws:` in any case throws, without trimming. A key longer than 128 Unicode code points throws. `tagValues` must contain at least one non-blank value, and each value must be at most 256 Unicode code points. Allowed characters are Unicode letters, decimal digits, the space character, and `_ . : / = + - @`. An unresolved CDK token skips these text checks. The message includes the property path.
- `resolveTagCriteria` checks a list. An empty list throws before any entry is checked. A list of more than 50 entries throws before any entry is checked. Each entry is validated, then `tagKey` values must be unique by exact match, including surrounding spaces. A valid list returns a copy. The input list is left unchanged.
- `toTagFilters`, `toResourceQuery`, `toEventPattern`, and `toResourceTagCondition` take that copy. They copy tag values into the target format and do not validate again. `toTagFilters` returns JSON text of `[{ Key, Values }]`. `toResourceQuery` writes a `TAG_FILTERS_1_0` JSON document and uses that same filter list. `resourceTypeFilters` defaults to `AWS::AllSupported`. An empty `resourceTypeFilters` list throws. `toResourceTagCondition` uses `StringEquals` and `aws:ResourceTag/` plus the tag key. One key with several values matches when any value matches. Every key in the condition is required.

## Installation

### npm

```bash
npm install resource-criteria-validator
```

### yarn

```bash
yarn add resource-criteria-validator
```

### pnpm

```bash
pnpm add resource-criteria-validator
```

## Usage

```typescript
import {
  ResourceCriteriaValidator,
  ConstructResourceTagCriteria,
} from 'resource-criteria-validator';

const criteria: ConstructResourceTagCriteria = {
  tagKey: 'Environment',
  tagValues: ['production'],
};

ResourceCriteriaValidator.assertTagCriteria(criteria);
ResourceCriteriaValidator.assertTagCriteria(criteria, {
  propPath: 'props.tagCriteria',
});

const criteriaList: ConstructResourceTagCriteria[] = [
  {
    tagKey: 'Environment',
    tagValues: ['production'],
  },
  {
    tagKey: 'Notify',
    tagValues: ['YES'],
  },
];

const resolved = ResourceCriteriaValidator.resolveTagCriteria(criteriaList);
ResourceCriteriaValidator.resolveTagCriteria(criteriaList, {
  propPath: 'props.tags',
});

const tagFilters = ResourceCriteriaValidator.toTagFilters(resolved);
const resourceQuery = ResourceCriteriaValidator.toResourceQuery(resolved);
const eventPattern = ResourceCriteriaValidator.toEventPattern(resolved);
const resourceTagCondition = ResourceCriteriaValidator.toResourceTagCondition(resolved);

ResourceCriteriaValidator.toResourceQuery(resolved, {
  resourceTypeFilters: ['AWS::EC2::Instance'],
});
```

## Options

### `ConstructResourceCriteriaAssertOptions`

| Option | Type | Description |
| --- | --- | --- |
| `propPath` | `string` | Property path included in the error message. A single object uses a path such as `tagCriteria`. A list uses a path such as `props.tags`, and errors index entries as `props.tags[0]` (default: `tagCriteria`) |

### `TagFiltersResourceQueryOptions`

| Option | Type | Description |
| --- | --- | --- |
| `resourceTypeFilters` | `string[]` | Resource type filters written into the `TAG_FILTERS_1_0` query JSON. An empty list throws (default: `['AWS::AllSupported']`) |

## API

See [API.md](./API.md).

## Requirements

- Node.js `>= 20.0.0`
- `aws-cdk-lib` `^2.232.0`
- `constructs` `^10.5.1`

## License

This project is licensed under the Apache-2.0 License.
