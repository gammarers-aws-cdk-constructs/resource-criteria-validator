# API Reference <a name="API Reference" id="api-reference"></a>


## Structs <a name="Structs" id="Structs"></a>

### ConstructResourceCriteriaAssertOptions <a name="ConstructResourceCriteriaAssertOptions" id="resource-criteria-validator.ConstructResourceCriteriaAssertOptions"></a>

Options for {@link ResourceCriteriaValidator} assertion helpers.

#### Initializer <a name="Initializer" id="resource-criteria-validator.ConstructResourceCriteriaAssertOptions.Initializer"></a>

```typescript
import { ConstructResourceCriteriaAssertOptions } from 'resource-criteria-validator'

const constructResourceCriteriaAssertOptions: ConstructResourceCriteriaAssertOptions = { ... }
```

#### Properties <a name="Properties" id="Properties"></a>

| **Name** | **Type** | **Description** |
| --- | --- | --- |
| <code><a href="#resource-criteria-validator.ConstructResourceCriteriaAssertOptions.property.propPath">propPath</a></code> | <code>string</code> | Property path included in the error message. |

---

##### `propPath`<sup>Optional</sup> <a name="propPath" id="resource-criteria-validator.ConstructResourceCriteriaAssertOptions.property.propPath"></a>

```typescript
public readonly propPath: string;
```

- *Type:* string
- *Default:* tagCriteria

Property path included in the error message.

A single object uses a path such as `tagCriteria`.
A list uses a path such as `props.tags` (indexed as `props.tags[0]`).

---

### ConstructResourceTagCriteria <a name="ConstructResourceTagCriteria" id="resource-criteria-validator.ConstructResourceTagCriteria"></a>

Tag key/value criteria used to match resources.

#### Initializer <a name="Initializer" id="resource-criteria-validator.ConstructResourceTagCriteria.Initializer"></a>

```typescript
import { ConstructResourceTagCriteria } from 'resource-criteria-validator'

const constructResourceTagCriteria: ConstructResourceTagCriteria = { ... }
```

#### Properties <a name="Properties" id="Properties"></a>

| **Name** | **Type** | **Description** |
| --- | --- | --- |
| <code><a href="#resource-criteria-validator.ConstructResourceTagCriteria.property.tagKey">tagKey</a></code> | <code>string</code> | Tag key to match (for example, `Environment` or `AutoStartPrevent`). |
| <code><a href="#resource-criteria-validator.ConstructResourceTagCriteria.property.tagValues">tagValues</a></code> | <code>string[]</code> | Allowed tag values (for example, `["production"]` or `["YES"]`). |

---

##### `tagKey`<sup>Required</sup> <a name="tagKey" id="resource-criteria-validator.ConstructResourceTagCriteria.property.tagKey"></a>

```typescript
public readonly tagKey: string;
```

- *Type:* string

Tag key to match (for example, `Environment` or `AutoStartPrevent`).

---

##### `tagValues`<sup>Required</sup> <a name="tagValues" id="resource-criteria-validator.ConstructResourceTagCriteria.property.tagValues"></a>

```typescript
public readonly tagValues: string[];
```

- *Type:* string[]

Allowed tag values (for example, `["production"]` or `["YES"]`).

At least one value is required.

---

### TagFiltersResourceQuery <a name="TagFiltersResourceQuery" id="resource-criteria-validator.TagFiltersResourceQuery"></a>

Resource Groups query of type `TAG_FILTERS_1_0`.

`type` and `query` match the resource query of
{@link aws-cdk-lib | /aws-resourcegroups.CfnGroup}.

#### Initializer <a name="Initializer" id="resource-criteria-validator.TagFiltersResourceQuery.Initializer"></a>

```typescript
import { TagFiltersResourceQuery } from 'resource-criteria-validator'

const tagFiltersResourceQuery: TagFiltersResourceQuery = { ... }
```

#### Properties <a name="Properties" id="Properties"></a>

| **Name** | **Type** | **Description** |
| --- | --- | --- |
| <code><a href="#resource-criteria-validator.TagFiltersResourceQuery.property.query">query</a></code> | <code>string</code> | JSON text with `ResourceTypeFilters` and `TagFilters`. |
| <code><a href="#resource-criteria-validator.TagFiltersResourceQuery.property.type">type</a></code> | <code>string</code> | Query language. |

---

##### `query`<sup>Required</sup> <a name="query" id="resource-criteria-validator.TagFiltersResourceQuery.property.query"></a>

```typescript
public readonly query: string;
```

- *Type:* string

JSON text with `ResourceTypeFilters` and `TagFilters`.

---

##### `type`<sup>Required</sup> <a name="type" id="resource-criteria-validator.TagFiltersResourceQuery.property.type"></a>

```typescript
public readonly type: string;
```

- *Type:* string

Query language.

Always `TAG_FILTERS_1_0`.

---

### TagFiltersResourceQueryOptions <a name="TagFiltersResourceQueryOptions" id="resource-criteria-validator.TagFiltersResourceQueryOptions"></a>

Options for {@link ResourceCriteriaValidator.toResourceQuery}.

#### Initializer <a name="Initializer" id="resource-criteria-validator.TagFiltersResourceQueryOptions.Initializer"></a>

```typescript
import { TagFiltersResourceQueryOptions } from 'resource-criteria-validator'

const tagFiltersResourceQueryOptions: TagFiltersResourceQueryOptions = { ... }
```

#### Properties <a name="Properties" id="Properties"></a>

| **Name** | **Type** | **Description** |
| --- | --- | --- |
| <code><a href="#resource-criteria-validator.TagFiltersResourceQueryOptions.property.resourceTypeFilters">resourceTypeFilters</a></code> | <code>string[]</code> | Resource type filters placed in the query JSON. |

---

##### `resourceTypeFilters`<sup>Optional</sup> <a name="resourceTypeFilters" id="resource-criteria-validator.TagFiltersResourceQueryOptions.property.resourceTypeFilters"></a>

```typescript
public readonly resourceTypeFilters: string[];
```

- *Type:* string[]
- *Default:* ['AWS::AllSupported']

Resource type filters placed in the query JSON.

An empty list throws. Omit the option to match all supported types.

---

## Classes <a name="Classes" id="Classes"></a>

### ResourceCriteriaValidator <a name="ResourceCriteriaValidator" id="resource-criteria-validator.ResourceCriteriaValidator"></a>

Helpers for construct resource criteria.

Validate tag criteria, then convert the result of
{@link ResourceCriteriaValidator.resolveTagCriteria} into AWS tag formats.

#### Initializers <a name="Initializers" id="resource-criteria-validator.ResourceCriteriaValidator.Initializer"></a>

```typescript
import { ResourceCriteriaValidator } from 'resource-criteria-validator'

new ResourceCriteriaValidator()
```

| **Name** | **Type** | **Description** |
| --- | --- | --- |

---


#### Static Functions <a name="Static Functions" id="Static Functions"></a>

| **Name** | **Description** |
| --- | --- |
| <code><a href="#resource-criteria-validator.ResourceCriteriaValidator.assertTagCriteria">assertTagCriteria</a></code> | Throws if `criteria` breaks AWS tag rules. |
| <code><a href="#resource-criteria-validator.ResourceCriteriaValidator.resolveTagCriteria">resolveTagCriteria</a></code> | Validates a tag criteria list and returns a copy. |
| <code><a href="#resource-criteria-validator.ResourceCriteriaValidator.toEventPattern">toEventPattern</a></code> | Copies resolved tag criteria into an EventBridge pattern for `detail.tags`. |
| <code><a href="#resource-criteria-validator.ResourceCriteriaValidator.toResourceQuery">toResourceQuery</a></code> | Copies resolved tag criteria into a Resource Groups `TAG_FILTERS_1_0` query. |
| <code><a href="#resource-criteria-validator.ResourceCriteriaValidator.toResourceTagCondition">toResourceTagCondition</a></code> | Copies resolved tag criteria into an IAM `StringEquals` condition. |
| <code><a href="#resource-criteria-validator.ResourceCriteriaValidator.toTagFilters">toTagFilters</a></code> | Copies resolved tag criteria into Resource Groups Tagging API tag filters. |

---

##### `assertTagCriteria` <a name="assertTagCriteria" id="resource-criteria-validator.ResourceCriteriaValidator.assertTagCriteria"></a>

```typescript
import { ResourceCriteriaValidator } from 'resource-criteria-validator'

ResourceCriteriaValidator.assertTagCriteria(criteria: ConstructResourceTagCriteria, options?: ConstructResourceCriteriaAssertOptions)
```

Throws if `criteria` breaks AWS tag rules.

A blank `tagKey` throws. A key that starts with `aws:` in any case throws,
without trimming. A key longer than 128 Unicode code points throws.
Characters must be Unicode letters, decimal digits, spaces, or
`_ . : / = + - @`.
`tagValues` must contain at least one value. A blank value throws.
Each value must be at most 256 Unicode code points and use those characters.
An unresolved CDK token skips the text checks.

###### `criteria`<sup>Required</sup> <a name="criteria" id="resource-criteria-validator.ResourceCriteriaValidator.assertTagCriteria.parameter.criteria"></a>

- *Type:* <a href="#resource-criteria-validator.ConstructResourceTagCriteria">ConstructResourceTagCriteria</a>

Tag criteria to validate.

---

###### `options`<sup>Optional</sup> <a name="options" id="resource-criteria-validator.ResourceCriteriaValidator.assertTagCriteria.parameter.options"></a>

- *Type:* <a href="#resource-criteria-validator.ConstructResourceCriteriaAssertOptions">ConstructResourceCriteriaAssertOptions</a>

Assertion options.

---

##### `resolveTagCriteria` <a name="resolveTagCriteria" id="resource-criteria-validator.ResourceCriteriaValidator.resolveTagCriteria"></a>

```typescript
import { ResourceCriteriaValidator } from 'resource-criteria-validator'

ResourceCriteriaValidator.resolveTagCriteria(criteria: ConstructResourceTagCriteria[], options?: ConstructResourceCriteriaAssertOptions)
```

Validates a tag criteria list and returns a copy.

Rejects an empty list and a list of more than 50 entries before any entry
is checked. Each entry is validated with
{@link ResourceCriteriaValidator.assertTagCriteria} before `tagKey` uniqueness
is checked. `tagKey` values must be unique by exact match, without trimming.
The result is a new array of new objects, each with a new `tagValues` array.
The input list is left unchanged.

###### `criteria`<sup>Required</sup> <a name="criteria" id="resource-criteria-validator.ResourceCriteriaValidator.resolveTagCriteria.parameter.criteria"></a>

- *Type:* <a href="#resource-criteria-validator.ConstructResourceTagCriteria">ConstructResourceTagCriteria</a>[]

Tag criteria list to validate.

---

###### `options`<sup>Optional</sup> <a name="options" id="resource-criteria-validator.ResourceCriteriaValidator.resolveTagCriteria.parameter.options"></a>

- *Type:* <a href="#resource-criteria-validator.ConstructResourceCriteriaAssertOptions">ConstructResourceCriteriaAssertOptions</a>

Assertion options.

`propPath` defaults to `tagCriteria`.

---

##### `toEventPattern` <a name="toEventPattern" id="resource-criteria-validator.ResourceCriteriaValidator.toEventPattern"></a>

```typescript
import { ResourceCriteriaValidator } from 'resource-criteria-validator'

ResourceCriteriaValidator.toEventPattern(criteria: ConstructResourceTagCriteria[])
```

Copies resolved tag criteria into an EventBridge pattern for `detail.tags`.

Pass the array returned by {@link ResourceCriteriaValidator.resolveTagCriteria}.
This method does not validate. Each tag value list is a new array.
Several values for one key are alternatives in the pattern.

###### `criteria`<sup>Required</sup> <a name="criteria" id="resource-criteria-validator.ResourceCriteriaValidator.toEventPattern.parameter.criteria"></a>

- *Type:* <a href="#resource-criteria-validator.ConstructResourceTagCriteria">ConstructResourceTagCriteria</a>[]

Resolved tag criteria.

---

##### `toResourceQuery` <a name="toResourceQuery" id="resource-criteria-validator.ResourceCriteriaValidator.toResourceQuery"></a>

```typescript
import { ResourceCriteriaValidator } from 'resource-criteria-validator'

ResourceCriteriaValidator.toResourceQuery(criteria: ConstructResourceTagCriteria[], options?: TagFiltersResourceQueryOptions)
```

Copies resolved tag criteria into a Resource Groups `TAG_FILTERS_1_0` query.

Pass the array returned by {@link ResourceCriteriaValidator.resolveTagCriteria}.
This method does not validate tag text. `resourceTypeFilters` defaults to
`AWS::AllSupported`. An empty `resourceTypeFilters` list throws.
`TagFilters` in `query` use the same shape as {@link ResourceCriteriaValidator.toTagFilters}.

###### `criteria`<sup>Required</sup> <a name="criteria" id="resource-criteria-validator.ResourceCriteriaValidator.toResourceQuery.parameter.criteria"></a>

- *Type:* <a href="#resource-criteria-validator.ConstructResourceTagCriteria">ConstructResourceTagCriteria</a>[]

Resolved tag criteria.

---

###### `options`<sup>Optional</sup> <a name="options" id="resource-criteria-validator.ResourceCriteriaValidator.toResourceQuery.parameter.options"></a>

- *Type:* <a href="#resource-criteria-validator.TagFiltersResourceQueryOptions">TagFiltersResourceQueryOptions</a>

Query options.

---

##### `toResourceTagCondition` <a name="toResourceTagCondition" id="resource-criteria-validator.ResourceCriteriaValidator.toResourceTagCondition"></a>

```typescript
import { ResourceCriteriaValidator } from 'resource-criteria-validator'

ResourceCriteriaValidator.toResourceTagCondition(criteria: ConstructResourceTagCriteria[])
```

Copies resolved tag criteria into an IAM `StringEquals` condition.

Pass the array returned by {@link ResourceCriteriaValidator.resolveTagCriteria}.
This method does not validate. Each condition key is `aws:ResourceTag/`
plus the tag key, without trimming. Values are a new array, so one key
matches when any of its values matches. Every key in the condition is required.

###### `criteria`<sup>Required</sup> <a name="criteria" id="resource-criteria-validator.ResourceCriteriaValidator.toResourceTagCondition.parameter.criteria"></a>

- *Type:* <a href="#resource-criteria-validator.ConstructResourceTagCriteria">ConstructResourceTagCriteria</a>[]

Resolved tag criteria.

---

##### `toTagFilters` <a name="toTagFilters" id="resource-criteria-validator.ResourceCriteriaValidator.toTagFilters"></a>

```typescript
import { ResourceCriteriaValidator } from 'resource-criteria-validator'

ResourceCriteriaValidator.toTagFilters(criteria: ConstructResourceTagCriteria[])
```

Copies resolved tag criteria into Resource Groups Tagging API tag filters.

Pass the array returned by {@link ResourceCriteriaValidator.resolveTagCriteria}.
This method does not validate. The result is a JSON array of `{ Key, Values }`.
Each `Values` list in that JSON is a copy of the input.

###### `criteria`<sup>Required</sup> <a name="criteria" id="resource-criteria-validator.ResourceCriteriaValidator.toTagFilters.parameter.criteria"></a>

- *Type:* <a href="#resource-criteria-validator.ConstructResourceTagCriteria">ConstructResourceTagCriteria</a>[]

Resolved tag criteria.

---




