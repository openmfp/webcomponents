# DeclarativeForm

DeclarativeForm is a dynamic form web component that renders fields from a declarative field definition. The component does not execute validation logic. It does three things:

- It emits per-field change events based on each field's `validation` strategy.
- It accepts field errors that the host owns.
- It emits a nested value only when the host triggers submit.

## DeclarativeForm element tags for Angular and web components

DeclarativeForm is available under two element tags:

| Usage                              | Tag                         |
| ---------------------------------- | --------------------------- |
| Angular component                  | `<mfp-declarative-form>`    |
| Web Component (framework-agnostic) | `<mfp-wc-declarative-form>` |

---

## Use DeclarativeForm as a web component (`<mfp-wc-declarative-form>`)

The following example sets the fields of the `<mfp-wc-declarative-form>` web component. It validates the fields in the host, sets `fieldErrors`, and listens for the submitted value:

```html
<mfp-wc-declarative-form id="form"></mfp-wc-declarative-form>

<script type="module">
  const form = document.getElementById('form');

  form.fields = [
    {
      name: 'metadata.name',
      label: 'Name',
      required: true,
      validation: 'onChange',
    },
    { name: 'metadata.namespace', label: 'Namespace', validation: 'onBlur' },
  ];

  form.addEventListener('fieldChange', (event) => {
    const { fieldProperty, value, source } = event.detail;
    // Ignore seed echoes if the host should react only to real user edits.
    if (source === 'seed') return;

    const fieldErrors = { ...form.fieldErrors };

    if (fieldProperty === 'metadata.name' && !value) {
      fieldErrors[fieldProperty] = 'Name is required';
    } else {
      fieldErrors[fieldProperty] = null;
    }

    form.fieldErrors = fieldErrors;
  });

  form.addEventListener('formSubmit', (event) => {
    console.log(event.detail);
    // { metadata: { name: 'my-app', namespace: 'default' } }
  });

  // Trigger when the surrounding page decides the form should submit.
  form.submit();
</script>
```

> On the DeclarativeForm web component, `fields`, `initialValues`, and `fieldErrors` are JavaScript properties, not HTML attributes.

---

## Use DeclarativeForm as an Angular component (`<mfp-declarative-form>`)

The following example imports the Angular `DeclarativeForm` component from `@openmfp/ngx`. It binds `fields`, `initialValues` and `fieldErrors` and triggers submit from a button:

```ts
import {
  DeclarativeForm,
  FormFieldChangeEvent,
  FormFieldDefinition,
  FormFieldErrors,
} from '@openmfp/ngx';

@Component({
  imports: [DeclarativeForm],
  template: `
    <mfp-declarative-form
      #form
      [fields]="fields"
      [initialValues]="initialValues"
      [fieldErrors]="fieldErrors"
      (fieldChange)="onFieldChange($event)"
      (formSubmit)="onSubmit($event)"
    />

    <button type="button" (click)="form.submit()">Save</button>
  `,
})
export class MyComponent {
  fields: FormFieldDefinition[] = [
    {
      name: 'metadata.name',
      label: 'Name',
      required: true,
      validation: 'onChange',
    },
    { name: 'metadata.namespace', label: 'Namespace', validation: 'onBlur' },
  ];

  initialValues = {
    'metadata.name': 'my-app',
    'metadata.namespace': 'default',
  };

  fieldErrors: FormFieldErrors = {};

  onFieldChange(event: FormFieldChangeEvent): void {
    const { fieldProperty, value } = event;
    this.fieldErrors = {
      ...this.fieldErrors,
      [fieldProperty]: !value ? 'Field is required' : null,
    };
  }

  onSubmit(value: Record<string, unknown>): void {
    // value is nested: { metadata: { name: 'my-app', namespace: 'default' } }
  }
}
```

---

## DeclarativeForm API: inputs and outputs

### DeclarativeForm inputs: `fields`, `initialValues`, `fieldErrors`

| Input           | Type                      | Required | Default | Description                                   |
| --------------- | ------------------------- | -------- | ------- | --------------------------------------------- |
| `fields`        | `FormFieldDefinition[]`   | no       | `[]`    | Field definitions to render                   |
| `initialValues` | `Record<string, unknown>` | no       | `{}`    | Initial values keyed by exact `field.name`    |
| `fieldErrors`   | `FormFieldErrors`         | no       | `{}`    | Host-owned errors keyed by exact `field.name` |

### DeclarativeForm outputs and events: `fieldChange`, `formValueChange`, `formSubmit`

| Event             | Detail payload            | Description                                                                                                                                                                                                                                                                                                                                                                     |
| ----------------- | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `fieldChange`     | `FormFieldChangeEvent`    | Fires per field, based on the field's `validation` strategy                                                                                                                                                                                                                                                                                                                     |
| `formValueChange` | `Record<string, unknown>` | Fires on every user-driven change with the flat `form.value` map (all fields keyed by their `name`). It is emitted only from user input events. Programmatic seeding via `initialValues` does NOT trigger it, so consumers can echo the value back into `initialValues` without creating a loop. Edits inside collection (`propertyCollection`) fields do not trigger it either |
| `formSubmit`      | `Record<string, unknown>` | Fires when `submit()` is called; the value is nested                                                                                                                                                                                                                                                                                                                            |

---

## DeclarativeForm TypeScript types: `FormFieldDefinition`, `FormFieldChangeEvent`, `FormFieldErrors`

```ts
interface FormFieldDefinition {
  name: string; // Field key; dots create nested submit output paths
  label: string; // Display label shown above the field
  required?: boolean; // Visual required marker only
  values?: string[]; // Options rendered as a select; an empty array keeps the select visible with just the blank placeholder
  disabled?: boolean; // Disables the field
  inputType?: 'Text' | 'Password' | 'Switch'; // Control type; defaults to Text
  showPasswordToggle?: boolean; // Password fields only; defaults to true
  placeholder?: string; // UI5 input placeholder (functional, not example values)
  hint?: string; // Persistent help text below the control; never submitted
  writeOnly?: boolean; // Host metadata only — the form does not act on this; hosts use it to omit fields from read queries and skip empty values on edit submit
  validation?: 'onBlur' | 'onChange'; // When to emit fieldChange for this field
  propertyCollection?: FormFieldDefinition[]; // Sub-fields for an array-of-objects field; see "DeclarativeForm collection fields (`propertyCollection`) for arrays of objects"
}

interface FormFieldChangeEvent {
  fieldProperty: string; // The field property name (matches field.name)
  value: unknown; // Current value of the control; for a `propertyCollection` field this is the full `Array<Record<string, unknown>>`
  source?: 'seed' | 'user'; // Origin of the emit; see "Seed vs user emits in DeclarativeForm (`FormFieldChangeEvent.source`)". Absence is treated as 'user' for backward compatibility.
  formValues?: Readonly<Record<string, unknown>>; // Flat values of all controls after this change (keyed by `field.name`), including disabled controls
}

type FormFieldErrors = Record<string, string | null>;
```

### DeclarativeForm event payload examples for `fieldChange` and `formSubmit`

The DeclarativeForm `fieldChange` event emits a single field at a time:

```ts
{
  fieldProperty: 'metadata.name',
  value: 'my-app',
  source: 'user',
  formValues: { 'metadata.name': 'my-app', 'metadata.namespace': 'default' },
}
```

For a `propertyCollection` field, the `fieldChange` payload carries the whole array:

```ts
{
  fieldProperty: 'spec.artifacts',
  value: [
    { name: 'nginx', url: 'oci://…', type: 'image' },
    { name: 'app',   url: 'oci://…', type: 'chart' },
  ],
}
```

The DeclarativeForm `formSubmit` event emits a nested object built from every field's `name`:

```ts
{
  metadata: { name: 'my-app', namespace: 'default' },
  spec: {
    artifacts: [
      { name: 'nginx', url: 'oci://…', type: 'image' },
    ],
  },
}
```

---

## DeclarativeForm input types (`inputType`): Text, Password, Switch

In DeclarativeForm, set `inputType` on a field definition to change how a plain (non-select, non-collection) field renders:

| `inputType` | Renders        | Default value | Notes                                                                               |
| ----------- | -------------- | ------------- | ----------------------------------------------------------------------------------- |
| `Text`      | `<ui5-input>`  | `''`          | Default when omitted                                                                |
| `Password`  | `<ui5-input>`  | `''`          | `type="Password"`; show/hide icon by default (`showPasswordToggle`, default `true`) |
| `Switch`    | `<ui5-switch>` | `false`       | Boolean control; string `"true"` / `"false"` in `initialValues` is coerced          |

### DeclarativeForm field options `placeholder`, `hint` and `writeOnly`

`placeholder` applies to text-like inputs (`Text`, `Password`). The same text is also set as the input's `title` attribute, so the full message is readable as a tooltip when the field is too narrow to show the placeholder.

`hint` renders persistent help text below any non-collection control (input, select, or switch). The hint is never included in the submit payload.

The DeclarativeForm component does **not** enforce `writeOnly`. Pass it through from your field schema so the host can skip the field in read queries and omit empty values on edit submit (typical for secrets).

#### Example: Password, Switch and hint fields in DeclarativeForm

```ts
const fields: FormFieldDefinition[] = [
  {
    name: 'spec.oidc.clientSecret',
    label: 'Client secret',
    inputType: 'Password',
    placeholder: 'Leave empty to keep unchanged',
    writeOnly: true,
    showPasswordToggle: true,
  },
  {
    name: 'spec.oidc.discoveryUrl',
    label: 'Discovery URL',
    hint: 'e.g. https://issuer.example.com/.well-known/openid-configuration',
  },
  {
    name: 'spec.enabled',
    label: 'Enabled',
    inputType: 'Switch',
    validation: 'onChange',
  },
];
```

---

## DeclarativeForm collection fields (`propertyCollection`) for arrays of objects

In DeclarativeForm, set `propertyCollection` on a `FormFieldDefinition` to declare that the value at this field's `name` is an **array of objects**. The form renders the field as a stack of expandable and collapsible cards, one card per array entry.

### How collection fields render: cards, Add and Remove buttons

A DeclarativeForm `propertyCollection` field behaves as follows:

- Each card header shows a preview line taken from the first non-empty sub-field value. If all sub-fields are still blank, the header shows `"<label> N"` instead (for example `Artifacts 1`, `Artifacts 2`).
- Every card has a **trash** button that removes the entry.
- An inline **Add** button below the stack appends a new empty entry. The new card opens expanded, so the user can start typing immediately.
- Editing is live: every keystroke inside a sub-field flows into the outer form's value. There is no per-card Save or Cancel step.

### Sub-field definitions of a DeclarativeForm collection field

In DeclarativeForm, `propertyCollection` is a full `FormFieldDefinition[]`. Each sub-field takes the same options as a top-level field: `label`, `values`, `required`, `validation`, `disabled`, and even a nested `propertyCollection` for an array of objects inside each entry. Sub-field `name` values are used verbatim as keys on each entry object, so the names you write define the shape of the emitted payload.

### Change events for DeclarativeForm collection fields (`fieldChange`, `formValueChange`)

- `fieldChange` fires on Add, on Remove, and on every live entry edit inside a card. The collection field itself must declare `validation: 'onChange'` or `validation: 'onBlur'`, and both strategies behave the same. The payload is the full array.
- The outer form does not emit `formValueChange` for collection edits. The nested form inside each card emits its own `formValueChange`, but only the collection field consumes it, and the outer DeclarativeForm does not re-emit it.

#### Example: define a propertyCollection field with initialValues in DeclarativeForm

```ts
const fields: FormFieldDefinition[] = [
  {
    name: 'metadata.name',
    label: 'Name',
    required: true,
    validation: 'onChange',
  },
  {
    name: 'spec.artifacts',
    label: 'Artifacts',
    propertyCollection: [
      { name: 'name', label: 'Name', required: true },
      { name: 'url', label: 'URL' },
      { name: 'type', label: 'Type', values: ['image', 'chart', 'file'] },
    ],
  },
];

// initialValues shape mirrors the top-level output — the collection is an array
const initialValues = {
  'metadata.name': 'my-order',
  'spec.artifacts': [
    { name: 'nginx', url: 'oci://registry.local/nginx:1.25', type: 'image' },
  ],
};
```

---

## Validation in DeclarativeForm: when `fieldChange` fires and how field errors render

- The DeclarativeForm component never executes validators.
- `required` only renders the required marker on the label or input.
- The `validation` property on each field controls when `fieldChange` fires:
  - `'onChange'`: fires on every value change (a toggle for switches, a keystroke for text).
  - `'onBlur'`: fires when the field loses focus (including switches).
  - Not set: no `fieldChange` event is emitted for that field.
- On initialization, and whenever `initialValues` changes, the component emits `fieldChange` for every field that has a `validation` strategy. This lets the host run validation immediately and disable the submit button before the user interacts.
- The host validates the received `FormFieldChangeEvent` and updates `fieldErrors`.
- A field shows the `Negative` value state and the error message only when both of these are true:
  - the field is dirty or touched, and
  - `fieldErrors[field.name]` is a non-empty string.
- Text inputs and selects show errors inline via the UI5 `valueState`. Switches and collection fields render the message below the control, in a `.field-error` or `.collection-error` element.
- Empty, missing, or `null` errors render as no error.

---

## Seed vs user emits in DeclarativeForm (`FormFieldChangeEvent.source`)

In DeclarativeForm, `FormFieldChangeEvent.source` distinguishes **user interactions** from **programmatic seeds**:

| `source`    | Fired by                                                                                                                           |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `'user'`    | Keystrokes / change / blur on text and select, switch toggle, collection add / remove / edit                                       |
| `'seed'`    | Every validation field on an `[initialValues]` input identity push (including first mount) and on `patchForm({ emitEvent: true })` |
| `undefined` | Treated as `'user'` for backward compatibility with external consumers that construct `FormFieldChangeEvent` manually              |

### `formValues` snapshot on DeclarativeForm `fieldChange` events

Alongside `source`, every DeclarativeForm `fieldChange` emit carries `formValues`. It is the flat value of **every** control after the change, keyed by exact `field.name`, with disabled controls included. Dependent-field resolvers can read sibling values from it without a separate `formValueChange` subscription.

Updating `fields` alone (including select options) does not emit `fieldChange`. New controls are also added silently. The next `initialValues` identity change emits seeds for the current validation fields.

`formValues` is a snapshot attached to the field event, including on blur and on collection changes. The two outputs read values differently:

- `formValueChange` is a separate output that uses `form.value`, which excludes controls disabled through the Angular forms API.
- Field events use `getRawValue()`, which includes those controls.

A field definition's `disabled` flag currently disables the rendered UI5 input. It does not disable the Angular control.

### Handling seed emits in DeclarativeForm hosts with dependent fields

Hosts of DeclarativeForm that run validation on every emit can treat `'seed'` the same as `'user'`.

Hosts that drive dependent fields, where a parent change should clear or re-resolve dependents, typically check for `source === 'user'` and ignore seeds. Otherwise the host's own prefill via `initialValues` (for example, when an edit dialog containing the DeclarativeForm opens) would be interpreted as a user edit of the parent field and would wipe the prefilled dependent fields.

The `[initialValues]` input binding is the **emit** path. `patchForm({ emitEvent: false })` is the **silent** path.

---

## `patchForm()` — programmatic value seeding in DeclarativeForm

The DeclarativeForm component exposes a `patchForm` method for hosts that need to seed values **without** pushing a new `[initialValues]` identity, for example from a dependent-field resolver that reacts to a `fieldChange`. The method follows Angular's `AbstractControl.setValue(v, { emitEvent })` convention:

```ts
form.patchForm(
  { 'metadata.namespace': 'default' },
  { emitEvent: false, markAsDirty: true },
);
```

### DeclarativeForm `patchForm()` options: `emitEvent` and `markAsDirty`

| Option        | Default | Effect                                                                                                                                                 |
| ------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `emitEvent`   | `true`  | When `true` (or omitted), re-fires `fieldChange` with `source: 'seed'` for every validation field (same as an input push). When `false`, stays silent. |
| `markAsDirty` | `false` | When `true`, marks each patched control as dirty so `fieldErrors` for those fields begin to render immediately.                                        |

Use `emitEvent: false` when the host already knows that the write to the DeclarativeForm is **not** a user change, for example when it applies resolver output to dependent fields. The dependent resolvers then don't interpret the write as a user edit and don't clear themselves.

`patchForm()` leaves keys that are absent from the partial value untouched: switch fields keep their current value, and collections keep their current entries.

---

## DeclarativeForm test IDs (`data-testid`) for E2E tests

All interactive elements of DeclarativeForm carry `data-testid` attributes for reliable E2E targeting. See [docs/test-ids.md](./test-ids.md) for the full naming convention.

| Element                | `data-testid`                               | Notes                                                        |
| ---------------------- | ------------------------------------------- | ------------------------------------------------------------ |
| Form element           | `generic-form`                              |                                                              |
| Field container        | `generic-form-field-container-{name}`       | `name` = `field.name` (dot notation)                         |
| Field label            | `generic-form-field-label-{name}`           |                                                              |
| Input, select, switch  | `generic-form-field-{name}`                 | `<ui5-input>`, `<ui5-select>`, or `<ui5-switch>`             |
| Password show/hide     | `generic-form-field-{name}-password-toggle` | `<ui5-input-icon>` inside password fields                    |
| Field hint             | `generic-form-field-hint-{name}`            | Help text below the control; omitted for collection fields   |
| Select option          | `generic-form-field-{name}-option-{value}`  | `value` = option string or `empty` for the blank placeholder |
| Collection container   | `collection-field`                          | Rendered inside a `propertyCollection` field                 |
| Collection item        | `collection-item-{index}`                   | Zero-based array index                                       |
| Collection item toggle | `collection-item-{index}-toggle`            | Expand / collapse header                                     |
| Collection item remove | `collection-item-{index}-remove`            | Trash icon                                                   |
| Collection item form   | `collection-item-{index}-form`              | Nested `<mfp-declarative-form>` for the expanded card        |
| Collection Add button  | `collection-add`                            | Appends a new empty entry                                    |

### Example: rendered test IDs of a DeclarativeForm field

A DeclarativeForm field `{ name: 'metadata.name', label: 'Name' }` renders:

```html
<div data-testid="generic-form-field-container-metadata.name">
  <ui5-label data-testid="generic-form-field-label-metadata.name"
    >Name</ui5-label
  >
  <ui5-input data-testid="generic-form-field-metadata.name" />
</div>
```
