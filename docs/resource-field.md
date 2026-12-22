# ResourceField

`ResourceField` is a standalone field renderer from `@openmfp/ngx` that displays a single field value from a resource object. It supports nine display modes: plain text (the default) plus the eight `uiSettings.displayAs` modes secret, boolean icon, link, tooltip, alert, image, button and tag. It also supports conditional CSS rules, value mapping, static CSS overrides, a copy-to-clipboard button, and a label badge mode. `DeclarativeTable` uses `ResourceField` internally, and you can also use it directly in custom layouts.

## ResourceField component selector (mfp-resource-field)

| Usage             | Tag                    |
| ----------------- | ---------------------- |
| Angular component | `<mfp-resource-field>` |

> `ResourceField` is an Angular-only component. It is not shipped as a standalone web component bundle.

---

## Use ResourceField as an Angular component

Import `ResourceField` from `@openmfp/ngx`, add it to the `imports` of your component, and bind a `FieldDefinition` and a resource to `<mfp-resource-field>`:

```ts
import { ResourceField } from '@openmfp/ngx';
import { FieldDefinition } from '@openmfp/ngx';

@Component({
  imports: [ResourceField],
  template: `
    <mfp-resource-field
      [fieldDefinition]="field"
      [resource]="resource"
      (buttonClick)="onButtonClick($event)"
    />
  `,
})
export class MyComponent {
  field: FieldDefinition = { property: 'status.phase' };
  resource = { status: { phase: 'Running' } };

  onButtonClick(event: ResourceFieldButtonClickEvent<typeof this.resource>) {
    console.log(event.field, event.resource);
  }
}
```

---

## ResourceField API

### ResourceField inputs

| Input             | Type                       | Required | Default | Description                                                                                          |
| ----------------- | -------------------------- | -------- | ------- | ---------------------------------------------------------------------------------------------------- |
| `fieldDefinition` | `FieldDefinition`          | yes      | —       | Describes how to resolve and display the field value                                                 |
| `resource`        | `GenericResource`          | no       | —       | The data object from which the field value is resolved                                               |
| `permissions`     | `Record<string, string[]>` | no       | —       | Per-row permission map keyed by `resource.id`. Used to evaluate `fieldDefinition.requirePermission`. |

### ResourceField outputs and events (buttonClick)

| Event         | Payload                            | Description                                             |
| ------------- | ---------------------------------- | ------------------------------------------------------- |
| `buttonClick` | `ResourceFieldButtonClickEvent<T>` | Fires when the cell is rendered as a button and clicked |

The `buttonClick` payload of `ResourceField` has this shape:

```ts
interface ResourceFieldButtonClickEvent<T extends GenericResource> {
  event: MouseEvent;
  field: FieldDefinition;
  resource: T | undefined;
}
```

---

## ResourceField field definition (`FieldDefinition`)

The `fieldDefinition` input of `ResourceField` takes a `FieldDefinition` object:

```ts
interface FieldDefinition {
  label?: string;
  property?: string | string[]; // dot-notation path into the resource
  propertyField?: PropertyField; // access a sub-key with optional transforms
  jsonPathExpression?: string; // explicit JSONPath expression
  value?: string; // static fallback value
  uiSettings?: UiSettings;
  /** Verb that must appear in the row's granted actions for this field to render.
   *  When absent the field is always rendered.
   *  When set but the verb is not found (row absent from the map, or map undefined) the field is hidden (fail-closed). */
  requirePermission?: string;
}
```

### How ResourceField resolves the field value (jsonPathExpression, property, propertyField, value)

`ResourceField` resolves the field value from the `FieldDefinition` in this order:

1. `jsonPathExpression` — evaluated as a JSONPath query against the resource (e.g. `$.spec.containers[0].image`)
2. `property` — dot-notation path; a `$.` prefix is added automatically if missing
3. `propertyField` — accesses `resource[property][propertyField.key]` with optional transforms
4. `value` — static string, used when the resource yields no value

**Examples of FieldDefinition value resolution:**

```ts
// Simple dot-notation
{ property: 'metadata.name' }

// Explicit JSONPath
{ jsonPathExpression: '$.spec.containers[0].image' }

// Sub-key with transform
{ property: 'metadata', propertyField: { key: 'creationTimestamp', transform: ['uppercase'] } }

// Static fallback
{ property: 'status.message', value: 'N/A' }
```

### ResourceField `PropertyField` transforms (uppercase, lowercase, capitalize, encode, decode)

The `transform` list of a `PropertyField` in a ResourceField `FieldDefinition` is applied left to right.

| Transform    | Effect                   |
| ------------ | ------------------------ |
| `uppercase`  | `hello` → `HELLO`        |
| `lowercase`  | `HELLO` → `hello`        |
| `capitalize` | `hello` → `Hello`        |
| `encode`     | Base64-encodes the value |
| `decode`     | Base64-decodes the value |

```ts
{ property: 'metadata', propertyField: { key: 'name', transform: ['capitalize'] } }
```

---

## ResourceField display modes (`uiSettings.displayAs`)

By default `ResourceField` renders the cell value as plain text. Set `uiSettings.displayAs` in the `FieldDefinition` to change the rendering:

| `displayAs`  | Renders as                                                                                                                      |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| _(unset)_    | Plain text                                                                                                                      |
| `'secret'`   | Masked value (`*` repeated) with a toggle-visibility icon                                                                       |
| `'boolIcon'` | Check / X icon for `"true"` / `"false"` string values                                                                           |
| `'link'`     | Clickable anchor; `href` from `linkSettings.link` template or field value; visible text from `linkSettings.text` or field value |
| `'tooltip'`  | Info icon; the full value appears as a tooltip on hover                                                                         |
| `'alert'`    | Critical alert icon when the value is falsy; empty otherwise                                                                    |
| `'img'`      | `<img>` element using the value as `src`                                                                                        |
| `'button'`   | Action button (requires `buttonSettings`)                                                                                       |
| `'tag'`      | One `<ui5-tag>` chip per value (split by `tagSettings.valueSeparator`, default `','`); also accepts an array of values          |

### ResourceField secret display mode (`displayAs: 'secret'`)

With `uiSettings.displayAs: 'secret'`, `ResourceField` renders the value as asterisks with a show/hide toggle icon.

```ts
{ property: 'spec.token', uiSettings: { displayAs: 'secret' } }
```

### ResourceField boolean icon display mode (`displayAs: 'boolIcon'`)

With `uiSettings.displayAs: 'boolIcon'`, `ResourceField` renders a positive (check) or negative (X) SAP UI5 icon when the string value is `"true"` or `"false"`. When the value is neither, it falls through to plain text.

```ts
{ property: 'status.ready', uiSettings: { displayAs: 'boolIcon' } }
```

### ResourceField link display mode (`displayAs: 'link'` and `linkSettings`)

With `uiSettings.displayAs: 'link'`, `ResourceField` renders the field value as a clickable `<ui5-link>`. The visible link text defaults to the field value; override it with `linkSettings.text`. The `href` is determined as follows:

- When `linkSettings.link` is provided, it is used as an href template. `{{path}}` placeholders (dot-notation) are replaced with values from the resource.
  - After substitution, if the resulting href is an **absolute URL with a protocol** (e.g. `https://`, `mailto:`), it is used as-is.
  - Otherwise the resulting href is **resolved against the current page URL** (`window.location.href`) using the standard URL algorithm. The current URL is treated as a directory (a trailing slash is appended before resolution):
    - A path with a leading `/` resolves from the **origin root** (e.g. `/andrian/accounts` on `http://sub.localhost:4300/home/accounts` → `http://sub.localhost:4300/andrian/accounts`).
    - A path without a leading `/` is **appended to the current path** (e.g. `andrian/accounts` on `http://sub.localhost:4300/home/accounts` → `http://sub.localhost:4300/home/accounts/andrian/accounts`).
  - An empty string after substitution is returned as-is (no resolution).
- When `linkSettings` is omitted, the field value itself is used as the `href`.

```ts
// Field value is the href
{ property: 'spec.url', uiSettings: { displayAs: 'link' } }

// Static label — link shows "Open" but href uses the field value
{
  property: 'spec.url',
  uiSettings: {
    displayAs: 'link',
    linkSettings: { text: 'Open' },
  },
}

// Template href — leading slash resolves from the origin root.
// On http://sub.localhost:4300/home/accounts, with metadata.name = 'andrian',
// the resolved href becomes http://sub.localhost:4300/andrian/accounts.
{
  property: 'metadata.name',
  uiSettings: {
    displayAs: 'link',
    linkSettings: { link: '/{{metadata.name}}/accounts' },
  },
}

// Template href with static label
{
  property: 'metadata.name',
  uiSettings: {
    displayAs: 'link',
    linkSettings: { link: '/{{metadata.name}}/accounts', text: 'Accounts' },
  },
}

// Absolute URL — returned unchanged regardless of the current page URL
{
  property: 'metadata.name',
  uiSettings: {
    displayAs: 'link',
    linkSettings: { link: 'https://console.example.com/{{metadata.name}}' },
  },
}

// Template href with multiple placeholders
{
  property: 'metadata.name',
  uiSettings: {
    displayAs: 'link',
    linkSettings: { link: '/namespaces/{{metadata.namespace}}/pods/{{metadata.name}}' },
  },
}
```

Unresolved placeholders in a `linkSettings.link` template (path not found on the resource) are replaced with an empty string.

### ResourceField tooltip display mode (`displayAs: 'tooltip'` and `tooltipIcon`)

With `uiSettings.displayAs: 'tooltip'`, `ResourceField` renders a SAP UI5 info icon whose tooltip text is the field value. The icon defaults to `hint`; override it with `uiSettings.tooltipIcon`.

```ts
{
  property: 'status.message',
  uiSettings: {
    displayAs: 'tooltip',
    tooltipIcon: 'information',
  },
}
```

### ResourceField alert display mode (`displayAs: 'alert'`)

With `uiSettings.displayAs: 'alert'`, `ResourceField` renders a Critical-design `alert` icon when the value is falsy. It renders nothing when the value is truthy.

```ts
{ property: 'status.error', uiSettings: { displayAs: 'alert' } }
```

### ResourceField image display mode (`displayAs: 'img'`)

With `uiSettings.displayAs: 'img'`, `ResourceField` renders an `<img>` element with the value as its `src`. Nothing is rendered when the value is absent.

```ts
{ property: 'spec.iconUrl', uiSettings: { displayAs: 'img' } }
```

### ResourceField button display mode (`displayAs: 'button'` and `buttonSettings`)

With `uiSettings.displayAs: 'button'`, `ResourceField` renders a `<ui5-button>` configured by `uiSettings.buttonSettings`. When the button is clicked, the `buttonClick` output fires with `{ event, field, resource }`.

```ts
{
  property: 'metadata.name',
  uiSettings: {
    displayAs: 'button',
    buttonSettings: {
      text: 'Open',
      icon: 'action',
      design: 'Emphasized',  // 'Default' | 'Positive' | 'Negative' | 'Transparent' | 'Emphasized' | 'Attention'
      action: 'navigate',    // 'navigate' | 'openInModal' | any string
    },
  },
}
```

### ResourceField tag display mode (`displayAs: 'tag'` and `tagSettings`)

With `uiSettings.displayAs: 'tag'`, `ResourceField` renders each value as a `<ui5-tag>` chip. String values are split by `tagSettings.valueSeparator` (default `','`); each array value becomes a separate chip. Empty segments are filtered out automatically.

```ts
// Comma-separated string → three chips
{
  property: 'labels',
  uiSettings: { displayAs: 'tag' },
  // resource value: 'api,backend,v2'
}

// Custom separator
{
  property: 'environments',
  uiSettings: {
    displayAs: 'tag',
    tagSettings: { design: 'Information', valueSeparator: '|' },
  },
  // resource value: 'prod|staging'
}

// Array value
{
  property: 'tags',
  uiSettings: { displayAs: 'tag' },
  // resource value: ['prod', 'staging']
}
```

---

## ResourceField permission gating (`requirePermission` and `permissions`)

`ResourceField` can hide a field unless a specific verb is granted for the current row. Set `requirePermission` in the `FieldDefinition` to the verb name, and supply a `permissions` map on the parent table or directly on the `mfp-resource-field` component.

```ts
// Only render this field when 'delete' is granted for the row
{
    group: {
      label: "Actions",
      name: "actions",
      multiline: false
    },
    requirePermission: "delete",
    uiSettings: {
      displayAs: "button",
      buttonSettings: {
        action: "delete",
        icon: "delete",
        design: "Negative"
      }
    }
}
```

The `permissions` map is keyed by `resource.id`. The value is the list of granted verbs for that row.

```ts
const permissions = {
  'pod-1': ['get', 'update', 'delete'],
  'pod-2': ['get', 'update'],
};
```

**Semantics of `requirePermission` in ResourceField (fail-closed):**

| Condition                                                 | Rendered?             |
| --------------------------------------------------------- | --------------------- |
| `requirePermission` absent                                | Yes — always rendered |
| `requirePermission` set, verb present in granted actions  | Yes                   |
| `requirePermission` set, verb absent from granted actions | No                    |
| `requirePermission` set, row not in the map               | No                    |
| `requirePermission` set, `permissions` input not provided | No                    |
| `requirePermission` set, `resource` has no `id`           | No                    |

When you use `DeclarativeTable` or `DeclarativeTableCard`, pass the map to their `permissions` input. It is threaded down to every `mfp-resource-field` automatically.

---

## ResourceField copy-to-clipboard button (`withCopyButton`)

To add a copy-to-clipboard icon to any `ResourceField` cell, regardless of `displayAs`, set `uiSettings.withCopyButton: true`:

```ts
{ property: 'metadata.uid', uiSettings: { withCopyButton: true } }
```

The icon appears beside the rendered value. Clicking it writes the resolved value to the clipboard without propagating the event to parent elements.

---

## ResourceField conditional cell styling (`cssRules` and `cssCustomization`)

Use `uiSettings.cssRules` to apply inline styles to a `ResourceField` cell when its value meets a condition:

```ts
{
  property: 'status.phase',
  uiSettings: {
    cssRules: [
      { if: { condition: 'equals',   value: 'Running' }, styles: { color: 'green' } },
      { if: { condition: 'equals',   value: 'Failed' },  styles: { color: 'red', fontWeight: 'bold' } },
      { if: { condition: 'contains', value: 'Pending' }, styles: { color: 'orange' } },
    ],
  },
}
```

Available conditions: `equals`, `notEquals`, `greaterThan`, `greaterThanOrEqual`, `lessThan`, `lessThanOrEqual`, `contains`.

### Static ResourceField cell styles with `cssCustomization`

`uiSettings.cssCustomization` applies static styles unconditionally. The styles of matching `cssRules` are merged on top of `cssCustomization`, so a matching `cssRules` style overrides the same property set in `cssCustomization`.

```ts
uiSettings: {
  cssCustomization: {
    fontStyle: 'italic';
  }
}
```

---

## ResourceField value mapping (`valueRules`)

Use `uiSettings.valueRules` to map the raw field value of a `ResourceField` cell to a display string. The first matching value rule wins; when no rule matches, the raw value is shown unchanged. The example combines `valueRules` with `cssRules`:

```ts
{
  property: 'metrics.score',
  uiSettings: {
    valueRules: [
      { if: { condition: 'lessThan',           value: '20' }, then: 'Low'    },
      { if: { condition: 'lessThan',           value: '60' }, then: 'Medium' },
      { if: { condition: 'greaterThanOrEqual', value: '60' }, then: 'High'   },
    ],
    cssRules: [
      { if: { condition: 'lessThan',           value: '20' }, styles: { color: 'red'       } },
      { if: { condition: 'greaterThanOrEqual', value: '20' }, styles: { color: 'darkorange' } },
      { if: { condition: 'greaterThanOrEqual', value: '60' }, styles: { color: 'green'     } },
    ],
  },
}
```

---

## ResourceField sub-components (BooleanValue, LinkValue, SecretValue, TagListValue)

`ResourceField` composes four internal components. They are also exported from the public API of `@openmfp/ngx` and can be used independently.

### `BooleanValue` sub-component of ResourceField

`BooleanValue` renders a positive or negative SAP UI5 icon for a boolean value.

```ts
import { BooleanValue } from '@openmfp/ngx';
```

| Input       | Type      | Required | Description                                 |
| ----------- | --------- | -------- | ------------------------------------------- |
| `boolValue` | `boolean` | yes      | `true` → check icon, `false` → X icon       |
| `testId`    | `string`  | no       | `data-testid` attribute on the icon element |

### `LinkValue` sub-component of ResourceField

`LinkValue` renders a URL string as a `<ui5-link>` that stops click propagation.

```ts
import { LinkValue } from '@openmfp/ngx';
```

| Input          | Type     | Required | Description                                                                 |
| -------------- | -------- | -------- | --------------------------------------------------------------------------- |
| `urlValue`     | `string` | yes      | The URL rendered as the link `href`                                         |
| `displayValue` | `string` | no       | Override text shown as the link label. Falls back to `urlValue` when absent |
| `testId`       | `string` | no       | `data-testid` attribute on the link element                                 |

### `SecretValue` sub-component of ResourceField

`SecretValue` renders a value as masked asterisks or as plain text, controlled by `isVisible`.

```ts
import { SecretValue } from '@openmfp/ngx';
```

| Input       | Type      | Required | Description                                                      |
| ----------- | --------- | -------- | ---------------------------------------------------------------- |
| `value`     | `string`  | yes      | The string to mask or reveal                                     |
| `isVisible` | `boolean` | no       | `false` (default) shows asterisks; `true` reveals the plain text |
| `testId`    | `string`  | no       | `data-testid` attribute on the wrapper element                   |

The masked form of `SecretValue` repeats `*` once per character of `value`. When `value` is empty, 8 asterisks are shown.

### `TagListValue` sub-component of ResourceField

`TagListValue` renders an array of strings as `<ui5-tag>` chips in a wrapping flex container.

```ts
import { TagListValue } from '@openmfp/ngx';
```

| Input         | Type          | Required | Description                                                                               |
| ------------- | ------------- | -------- | ----------------------------------------------------------------------------------------- |
| `tags`        | `string[]`    | yes      | Each string becomes one chip                                                              |
| `tagSettings` | `TagSettings` | no       | Controls chip `design`, `colorScheme` (`'1'`–`'10'`, default `'1'`), and `valueSeparator` |
| `testId`      | `string`      | no       | `data-testid` attribute on the wrapper element (default `'tag-list-value'`)               |

---

## ResourceField types (UiSettings, LinkSettings, TagSettings, ButtonSettings, CssRule, ValueRule, RuleCondition)

These are the TypeScript types used by the `FieldDefinition` of `ResourceField`:

```ts
interface UiSettings {
  displayAs?:
    | 'secret'
    | 'boolIcon'
    | 'link'
    | 'tooltip'
    | 'alert'
    | 'img'
    | 'button'
    | 'tag';
  buttonSettings?: ButtonSettings;
  tagSettings?: TagSettings;
  linkSettings?: LinkSettings;
  tooltipIcon?: string;
  withCopyButton?: boolean;
  cssCustomization?: Partial<CSSStyleDeclaration>;
  cssRules?: CssRule[];
  valueRules?: ValueRule[];
  columnWidth?: string; // deprecated; tables use columnSettings.width
  align?: 'start' | 'center' | 'end';
}

interface LinkSettings {
  /**
   * href template. Supports `{{path}}` placeholders resolved via dot-notation
   * against the resource (e.g. `/{{metadata.name}}/accounts`).
   *
   * After substitution:
   * - An absolute URL (e.g. `https://…`, `mailto:…`) is used as-is.
   * - A relative path is resolved against `window.location.href` (treated as
   *   a directory): a path with a leading `/` resolves from the origin root;
   *   a path without a leading `/` is appended to the current path.
   *
   * When omitted, the field value is used as the href.
   */
  link?: string;
  /**
   * Static visible label for the link. When set, overrides the field value as
   * the link text. When omitted, the field value is used as the link label.
   */
  text?: string;
}

interface TagSettings {
  design?:
    | 'Neutral'
    | 'Positive'
    | 'Critical'
    | 'Negative'
    | 'Information'
    | 'Set1'
    | 'Set2';
  colorScheme?: '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10'; // default '1'
  valueSeparator?: string; // default ','
}

interface ButtonSettings {
  text?: string;
  icon?: string;
  endIcon?: string;
  design?:
    | 'Default'
    | 'Positive'
    | 'Negative'
    | 'Transparent'
    | 'Emphasized'
    | 'Attention';
  tooltip?: string;
  action: 'openInModal' | 'navigate' | 'edit' | 'delete' | string;
}

interface CssRule {
  if: { condition: RuleCondition; value: string };
  styles: Partial<CSSStyleDeclaration>;
}

interface ValueRule {
  if: { condition: RuleCondition; value: string };
  then: string;
}

type RuleCondition =
  | 'equals'
  | 'notEquals'
  | 'greaterThan'
  | 'greaterThanOrEqual'
  | 'lessThan'
  | 'lessThanOrEqual'
  | 'contains';
```

---

## ResourceField test IDs (`data-testid`)

`ResourceField` derives its test ID from `fieldDefinition.property` at runtime. See [docs/test-ids.md](./test-ids.md) for the full naming convention.

| Element          | `data-testid`                             | Condition                                               |
| ---------------- | ----------------------------------------- | ------------------------------------------------------- |
| Root span        | `resource-field-{property}`               | Always                                                  |
| Secret value     | `resource-field-{property}-secret`        | `displayAs: 'secret'`                                   |
| Show/hide toggle | `resource-field-{property}-secret-toggle` | `displayAs: 'secret'`                                   |
| Boolean icon     | `resource-field-{property}-boolean`       | `displayAs: 'boolIcon'`, value is `"true"` or `"false"` |
| Link             | `resource-field-{property}-link`          | `displayAs: 'link'`                                     |
| Tooltip icon     | `resource-field-{property}-tooltip`       | `displayAs: 'tooltip'`                                  |
| Alert icon       | `resource-field-{property}-icon`          | `displayAs: 'alert'`, value is falsy                    |
| Action button    | `resource-field-{property}-button`        | `displayAs: 'button'`                                   |
| Copy icon        | `resource-field-{property}-copy`          | `uiSettings.withCopyButton: true`                       |
| Tag list         | `resource-field-{property}-tags`          | `displayAs: 'tag'`                                      |

**Example of ResourceField test IDs:** a field `{ property: 'status.ready', uiSettings: { displayAs: 'boolIcon' } }` on a resource where the value is `"true"` produces:

```html
<span data-testid="resource-field-status.ready">
  <ui5-icon data-testid="resource-field-status.ready-boolean" ... />
</span>
```

`ResourceField` sets these suffixed IDs through the `testId` input of its sub-components (`BooleanValue`, `LinkValue`, `SecretValue`, `TagListValue`). When you use the sub-components directly, pass the full `data-testid` value you want as the `testId` input.
