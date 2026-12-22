# DeclarativeTableCard

DeclarativeTableCard is a card component from `@openmfp/ngx`. It wraps `mfp-declarative-table` and adds a header, a search input, and optional create, edit and delete dialogs. The host application owns form validation and the async submit state.

## Element tags for the Angular component and the web component

The DeclarativeTableCard is available under two element tags:

| Usage                              | Tag                               |
| ---------------------------------- | --------------------------------- |
| Angular component                  | `<mfp-declarative-table-card>`    |
| Web Component (framework-agnostic) | `<mfp-wc-declarative-table-card>` |

---

## Use the DeclarativeTableCard as a web component (`mfp-wc-declarative-table-card`)

The following example shows the framework-agnostic web component `<mfp-wc-declarative-table-card>`. It sets `resources` and `config` as properties, validates the create form in `createFieldChange`, and closes the create dialog after a successful save in `createSubmit`:

```html
<mfp-wc-declarative-table-card id="card"></mfp-wc-declarative-table-card>

<script type="module">
  const card = document.getElementById('card');

  card.resources = [
    {
      id: '1',
      metadata: { name: 'api-server', namespace: 'default' },
      status: { phase: 'Running' },
    },
  ];

  card.config = {
    header: 'Pods',
    tableConfig: {
      fields: [
        { label: 'Name', property: 'metadata.name' },
        { label: 'Namespace', property: 'metadata.namespace' },
      ],
    },
    createResourceFormConfig: {
      fields: [
        { name: 'metadata.name', label: 'Name', required: true },
        { name: 'metadata.namespace', label: 'Namespace' },
      ],
      title: 'Create Pod',
      confirmLabel: 'Create',
    },
  };

  card.addEventListener('createFieldChange', (event) => {
    const { fieldProperty, value } = event.detail;

    card.createFormState = {
      fieldErrors: {
        ...card.createFormState?.fieldErrors,
        [fieldProperty]: !value ? 'Field is required' : null,
      },
    };
  });

  card.addEventListener('createSubmit', async (event) => {
    await createPod(event.detail);
    card.createFormState = {};
    card.closeCreateDialog();
  });
</script>
```

---

## Use the DeclarativeTableCard as an Angular component (`mfp-declarative-table-card`)

The following example shows the Angular component `<mfp-declarative-table-card>` from `@openmfp/ngx`. It binds the inputs and outputs, passes the card reference `#tableCard` to the submit handlers, and closes each dialog after a successful save or delete:

```ts
import {
  DeclarativeTableCard,
  FormFieldChangeEvent,
  TableCardConfig,
  TableCardFormState,
} from '@openmfp/ngx';

@Component({
  imports: [DeclarativeTableCard],
  template: `
    <mfp-declarative-table-card
      #tableCard
      [config]="config"
      [resources]="pods"
      [createFormState]="createFormState"
      [editFormState]="editFormState"
      (createFieldChange)="onCreateFieldChange($event)"
      (editFieldChange)="onEditFieldChange($event)"
      (createSubmit)="onCreateSubmit($event, tableCard)"
      (editSubmit)="onEditSubmit($event, tableCard)"
      (deleteSubmit)="onDeleteSubmit($event, tableCard)"
      (searchChanged)="onSearch($event)"
    />
  `,
})
export class MyComponent {
  pods = [];
  createFormState: TableCardFormState = {};
  editFormState: TableCardFormState = {};

  config: TableCardConfig = {
    header: 'Pods',
    tableConfig: {
      fields: [
        { label: 'Name', property: 'metadata.name' },
        { label: 'Namespace', property: 'metadata.namespace' },
      ],
    },
    createResourceFormConfig: {
      fields: [
        { name: 'metadata.name', label: 'Name', required: true },
        { name: 'metadata.namespace', label: 'Namespace' },
      ],
      title: 'Create Pod',
      confirmLabel: 'Create',
    },
    deleteResourceConfirmationConfig: (pod) => ({
      title: 'Delete Pod?',
      message: `This will permanently delete ${pod.metadata.name}.`,
      confirmLabel: 'Delete',
    }),
  };

  onCreateFieldChange(event: FormFieldChangeEvent): void {
    const { fieldProperty, value } = event;
    this.createFormState = {
      fieldErrors: {
        ...this.createFormState.fieldErrors,
        [fieldProperty]: !value ? 'Field is required' : null,
      },
    };
  }

  onEditFieldChange(event: {
    resource: Pod;
    formChangeEvent: FormFieldChangeEvent;
  }): void {
    // Validate event.formChangeEvent and update editFormState.
  }

  async onCreateSubmit(
    value: Pod,
    tableCard: DeclarativeTableCard<Pod>,
  ): Promise<void> {
    await this.createPod(value);
    this.createFormState = {};
    tableCard.closeCreateDialog();
  }

  async onEditSubmit(
    event: { resource: Pod; value: Record<string, unknown> },
    tableCard: DeclarativeTableCard<Pod>,
  ): Promise<void> {
    await this.updatePod(event.resource, event.value);
    this.editFormState = {};
    tableCard.closeEditDialog();
  }

  async onDeleteSubmit(
    pod: Pod,
    tableCard: DeclarativeTableCard<Pod>,
  ): Promise<void> {
    await this.deletePod(pod);
    tableCard.closeDeleteDialog();
  }
}
```

The DeclarativeTableCard does not add edit or delete row buttons by itself. To open the edit and delete dialogs from a table row, add button fields with the actions `'update'` and `'delete'` to `tableConfig.fields`, as described in [Row action buttons in the DeclarativeTableCard actions column](#row-action-buttons-in-the-declarativetablecard-actions-column).

---

## DeclarativeTableCard API reference

### DeclarativeTableCard inputs

The `mfp-declarative-table-card` and `mfp-wc-declarative-table-card` components accept these inputs:

| Input             | Type                       | Required | Default     | Description                                                                                                                                                                                                                       |
| ----------------- | -------------------------- | -------- | ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `resources`       | `T[]`                      | no       | `[]`        | Data rows passed to the inner table                                                                                                                                                                                               |
| `config`          | `TableCardConfig`          | no       | `undefined` | Static table, button, and dialog configuration                                                                                                                                                                                    |
| `createFormState` | `TableCardFormState`       | no       | `{}`        | Runtime validation and submit state for the create dialog. `pending: true` disables the confirm button while an async save is in flight.                                                                                          |
| `editFormState`   | `TableCardFormState`       | no       | `{}`        | Runtime validation and submit state for the edit dialog. `pending: true` disables the confirm button while an async save is in flight.                                                                                            |
| `permissions`     | `Record<string, string[]>` | no       | —           | Per-row permission map keyed by `resource.id`. Threaded through to `mfp-declarative-table` and each `mfp-resource-field` to evaluate `requirePermission` on column definitions.                                                   |
| `loading`         | `boolean`                  | no       | `false`     | Passes the current loading state to the inner table.                                                                                                                                                                              |
| `loadingDelay`    | `number`                   | no       | `1000`      | Delay in milliseconds before the inner table loading indicator is displayed.                                                                                                                                                      |
| `error`           | `TableErrorConfig \| null` | no       | `null`      | Passes the error config to the inner table. When set, the table shows an error illustrated message instead of rows. See [`TableErrorConfig`](./declarative-table.md#declarativetable-error-state-configuration-tableerrorconfig). |
| `contentHeight`   | `number`                   | no       | —           | Pixel height the container offers the card. Set automatically by the dashboard; leave unset to keep the card content-sized. See [Sizing the DeclarativeTableCard](#sizing-the-declarativetablecard).                              |

### DeclarativeTableCard outputs and events

The DeclarativeTableCard emits these outputs (Angular) or events (web component):

| Event                    | Payload                                                  | Description                                                                           |
| ------------------------ | -------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `createFieldChange`      | `FormFieldChangeEvent`                                   | Re-emits per-field change from the create form                                        |
| `editFieldChange`        | `{ resource: T; formChangeEvent: FormFieldChangeEvent }` | Re-emits per-field change from the edit form with resource                            |
| `createSubmit`           | `T`                                                      | Fires when the create dialog Save button is clicked; the form value is emitted as `T` |
| `editSubmit`             | `{ resource: T; value: Record<string, unknown> }`        | Fires when the edit dialog Save button is clicked                                     |
| `deleteSubmit`           | `T`                                                      | Fires when the delete dialog Delete button is clicked                                 |
| `createDialogClosed`     | —                                                        | Fires when the create dialog closes (cancel or `closeCreateDialog()`)                 |
| `editDialogClosed`       | —                                                        | Fires when the edit dialog closes (cancel or `closeEditDialog()`)                     |
| `searchChanged`          | `string`                                                 | Emits 500 ms after the search input changes                                           |
| `filterTabChanged`       | `FieldFilterDefinition \| undefined`                     | Emits when the user picks a filter tab                                                |
| `tableRowClicked`        | `T`                                                      | Emits when a table row is clicked                                                     |
| `loadMoreResources`      | —                                                        | Emits when the user triggers load more                                                |
| `paginationLimitChanged` | `number`                                                 | Emits when the user changes page size                                                 |
| `actionButtonClick`      | `ResourceFieldButtonClickEvent<T>`                       | Emits for row-action buttons whose action is not `'update'` or `'delete'`             |
| `retry`                  | —                                                        | Re-emits Retry from the inner table failure state                                     |

### DeclarativeTableCard methods

The DeclarativeTableCard has these public methods:

| Method                        | Description                                                                                                                                                                                                                |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `closeCreateDialog()`         | Closes the create dialog and emits `createDialogClosed`                                                                                                                                                                    |
| `closeEditDialog()`           | Closes the edit dialog and emits `editDialogClosed`                                                                                                                                                                        |
| `closeDeleteDialog()`         | Closes the delete dialog                                                                                                                                                                                                   |
| `applyCreateFormPatch(patch)` | Patches the open create dialog's values and/or `field.values` options. No-op when the dialog is closed. See [Runtime form patches for the create and edit dialogs](#runtime-form-patches-for-the-create-and-edit-dialogs). |
| `applyEditFormPatch(patch)`   | Patches the open edit dialog's values and/or `field.values` options. No-op when the dialog is closed. See [Runtime form patches for the create and edit dialogs](#runtime-form-patches-for-the-create-and-edit-dialogs).   |

### Closing the DeclarativeTableCard dialogs after submit

The DeclarativeTableCard submit events (`createSubmit`, `editSubmit`, `deleteSubmit`) do not close dialogs automatically. Close the dialog with `closeCreateDialog()`, `closeEditDialog()` or `closeDeleteDialog()` after successful validation, save, or delete.

`createDialogClosed` and `editDialogClosed` fire once per open-to-closed transition. Calling a close method on an already closed dialog emits nothing, but still cancels any pending asynchronous open.

---

## DeclarativeTableCard test IDs (`data-testid`) for E2E tests

All interactive elements of the DeclarativeTableCard carry `data-testid` attributes for reliable E2E targeting. See [docs/test-ids.md](./test-ids.md) for the full naming convention.

| Element                               | `data-testid`                       |
| ------------------------------------- | ----------------------------------- |
| Card root                             | `generic-table-card`                |
| Search icon (inside the search input) | `generic-table-card-search-icon`    |
| Search input                          | `generic-table-card-search-input`   |
| Create button                         | `generic-table-card-create-btn`     |
| Create dialog                         | `generic-table-card-create-dialog`  |
| Create confirm button                 | `generic-table-card-create-confirm` |
| Create cancel button                  | `generic-table-card-create-cancel`  |
| Edit dialog                           | `generic-table-card-edit-dialog`    |
| Edit confirm button                   | `generic-table-card-edit-confirm`   |
| Edit cancel button                    | `generic-table-card-edit-cancel`    |
| Delete dialog                         | `generic-table-card-delete-dialog`  |
| Delete confirm button                 | `generic-table-card-delete-confirm` |
| Delete cancel button                  | `generic-table-card-delete-cancel`  |

The DeclarativeTableCard has no separate search button; the search icon is part of the search input.

---

## DeclarativeTableCard configuration types (`TableCardConfig`, `TableConfig`, `ResourceFormConfig`, `TableCardFormState`)

The DeclarativeTableCard `config` input and the form state inputs use these types:

```ts
interface TableCardConfig<T extends GenericResource = GenericResource> {
  header?: string;
  headerTooltip?: string;
  tableConfig: TableConfig;
  buttonSettings?: TableCardButtonSettings; // createButton and searchButton
  createResourceFormConfig?: ResourceFormConfig;
  editResourceFormConfig?: (resource: T) => ResourceFormConfig;
  deleteResourceConfirmationConfig?: (
    resource: T,
  ) => DeleteResourceConfirmationConfig;
  /** Search input and filter-tab strip. Omit to hide both. */
  searchConfig?: TableCardSearchConfig;
}

interface TableCardSearchConfig {
  /** One-shot seed for the search input, applied on first render. */
  initialSearch?: string;
  /** Placeholder for the search input. Defaults to `Search`. */
  placeholder?: string;
  /** Predefined filters rendered as a horizontal tab strip above the table. */
  filterTabs?: FieldFilterDefinition[];
  /** One-shot seed for the initially selected filter tab (matched by `property`+`value`). */
  initialFilter?: FieldFilterDefinition;
}

interface FieldFilterDefinition {
  /** Visible label rendered as the tab text. */
  label: string;
  /** Name of the property the value applies to. Passed through to the host. */
  property: string;
  /** Value compared against `property` when the host applies the filter. */
  value: string;
  /** When `true`, this tab is selected on initial render; otherwise the first tab is. */
  default?: boolean;
}

interface TableConfig {
  overflowMode?: 'Scroll' | 'Popin'; // default: 'Scroll'; see table column settings
  fields: TableFieldDefinition[];
  totalItemsCount?: number;
  paginationLimit?: number;
  currentPage?: number; // 1-based current page; only used when loadMode is 'pager'
  hasMore?: boolean;
  height?: number; // fixed table height in pixels; enables scrollable body
  loadMode?: 'scroll' | 'button' | 'pager'; // default: 'button'
  loadMoreButtonText?: string; // button label when loadMode is 'button'; default: 'Load More'
}

interface ResourceFormConfig {
  fields: FormFieldDefinition[] | (() => Promise<FormFieldDefinition[]>);
  title?: string;
  confirmLabel?: string;
  cancelLabel?: string;
}

interface TableCardFormState {
  fieldErrors?: FormFieldErrors;
  /** When `true`, the dialog's confirm button is disabled (e.g. while an async save is in flight). */
  pending?: boolean;
}

interface ResourceFormPatch {
  /** Partial values keyed by exact `field.name`; applied silently to the open dialog's form. */
  values?: Record<string, unknown>;
  /** Partial field-definition updates (currently `values`) keyed by `field.name`; swaps a field's select options in place. */
  fieldUpdates?: Record<string, Partial<Pick<FormFieldDefinition, 'values'>>>;
}
```

### Static and lazy `fields` in the DeclarativeTableCard `ResourceFormConfig`

In the DeclarativeTableCard, `ResourceFormConfig` is static, **except** `fields`: it may be a plain
`FormFieldDefinition[]`, or a **thunk** `() => Promise<FormFieldDefinition[]>`.
The thunk is invoked when the create or edit dialog is opened, not when the config
is built. Fields whose options are fetched over the network (e.g. a
`dynamicValuesDefinition` GraphQL query) therefore load **on demand** instead of being
prefetched on every render. Use a plain array for static forms; use the thunk
when resolving fields requires I/O you want deferred to dialog-open.

Keep runtime errors in `createFormState` / `editFormState`. The submit button of the create or edit dialog is disabled when
any entry in `fieldErrors` is truthy.

### Lazy form fields resolved when the create or edit dialog opens

In the DeclarativeTableCard, pass a thunk as `ResourceFormConfig.fields` when the form's fields (or their select options) come
from an async source you don't want to fetch until the user actually opens the
dialog. The card `await`s the thunk on open, then renders the resolved fields:

```ts
createResourceFormConfig: {
  title: 'Create Pod',
  // Not called on render — only when the Create dialog opens.
  fields: () => this.buildCreateFieldsWithDynamicOptions(),
},

// returns Promise<FormFieldDefinition[]> — e.g. after fetching select options
private async buildCreateFieldsWithDynamicOptions(): Promise<FormFieldDefinition[]> {
  const namespaces = await firstValueFrom(this.loadNamespaces());
  return [
    { name: 'metadata.name', label: 'Name', required: true },
    { name: 'metadata.namespace', label: 'Namespace', values: namespaces },
  ];
}
```

The same applies to the `ResourceFormConfig.fields` returned by
`editResourceFormConfig(resource)`; its thunk runs when a row button with the action `'update'`
opens the edit dialog. A plain array is resolved synchronously and needs no
`await`; prefer it for static forms.

---

## Runtime form patches for the create and edit dialogs

Once a DeclarativeTableCard create or edit dialog is open, the host often needs to react to a field change by:

- updating the **value** of another field (e.g. clearing a dependent field when its parent changes), and/or
- swapping the **select options** of another field (e.g. loading namespaces after a cluster is picked).

Both work through a single `ResourceFormPatch` object applied via `applyCreateFormPatch(patch)` or `applyEditFormPatch(patch)`.

In the Angular `mfp-declarative-table-card`, pass the card reference to the field change handler in the template so that the handler can call the patch method:

```html
<mfp-declarative-table-card
  #tableCard
  [config]="config"
  [resources]="pods"
  (editFieldChange)="onEditFieldChange($event, tableCard)"
/>
```

The handler then applies the patch to the open edit dialog:

```ts
import { DeclarativeTableCard, FormFieldChangeEvent } from '@openmfp/ngx';

onEditFieldChange(
  event: { resource: Pod; formChangeEvent: FormFieldChangeEvent },
  tableCard: DeclarativeTableCard<Pod>,
): void {
  // Ignore seed echoes — react only to real user edits.
  if (event.formChangeEvent.source !== 'user') return;

  if (event.formChangeEvent.fieldProperty === 'spec.cluster') {
    tableCard.applyEditFormPatch({
      // Clear the dependent field.
      values: { 'spec.namespace': '' },
      // Replace its select options.
      fieldUpdates: {
        'spec.namespace': { values: this.namespacesFor(event.formChangeEvent.value) },
      },
    });
  }
}
```

### How `applyCreateFormPatch` and `applyEditFormPatch` apply values and field updates

- The DeclarativeTableCard methods `applyCreateFormPatch(patch)` and `applyEditFormPatch(patch)` are **no-ops** when the corresponding create or edit dialog is closed, so they are safe to call defensively.
- `patch.values` is forwarded to the open form as `patchForm(values, { emitEvent: false, markAsDirty: true })`:
  - `emitEvent: false` keeps the write silent, so dependent-field resolvers listening to `createFieldChange` / `editFieldChange` don't interpret the write as a user edit (which would loop back).
  - `markAsDirty: true` makes the patched fields eligible for `fieldErrors` display right away.
- `patch.fieldUpdates` merges each entry into the matching `FormFieldDefinition` by name; keys absent from the current field list are ignored. Only `values` is supported today.

### Initial values of the DeclarativeTableCard edit dialog

The DeclarativeTableCard seeds the edit dialog's initial values **once per open**, from the resource passed to the row's `editResourceFormConfig(resource)` call. This behaviour differs from previous releases. Subsequent writes via `applyEditFormPatch({ values })` and user edits don't trigger a re-seed; the host owns the dialog's values after open.

---

## Filter tabs in the DeclarativeTableCard

When `filterTabs` is set on `config.searchConfig`, the DeclarativeTableCard renders a horizontal tab strip above the table, with one tab per `FieldFilterDefinition`. Omit `filterTabs` (or pass an empty array) to hide the strip entirely. The strip does **not** auto-prepend an "All / no filter" tab; if you want one, author it explicitly as a regular filter entry (e.g. `{ label: 'All', property: 'category', value: '*' }`).

### Filter tab styling and horizontal carousel scrolling

The DeclarativeTableCard filter tabs (`config.searchConfig.filterTabs`) use this styling:

| State            | Styling                                                                                             |
| ---------------- | --------------------------------------------------------------------------------------------------- |
| Inactive tab     | Standard text color, no underline                                                                   |
| Active tab       | SAP blue (`var(--sapButton_Selected_TextColor)`) + 3 px blue underline bar directly below the label |
| Hover (inactive) | Subtle color shift toward the link color                                                            |

When the combined tab width exceeds the card width, the strip becomes a **horizontal carousel**: left/right chevron buttons appear at the edges only when there's room to scroll in that direction. Each chevron click scrolls by ~70 % of the visible width so one tab overlaps for context. The native scrollbar is hidden; navigation is via the chevrons. A `ResizeObserver` watches the strip to keep the chevron-visibility state in sync as the card resizes.

### Which filter tab is selected on first render

In DeclarativeTableCard filter tabs (`config.searchConfig.filterTabs`), the active tab on first render is chosen as follows:

- If any `FieldFilterDefinition` has `default: true`, it is the active tab on first render.
- Otherwise, the first tab in the array is active.

`TableCardSearchConfig` also has `initialFilter`, a one-shot seed for the initially selected filter tab, matched by `property` + `value`.

### Filter rows when the user picks a filter tab (`filterTabChanged`)

The host owns the actual filtering of the DeclarativeTableCard rows; the card just emits which filter tab the user picked. Subscribe to `filterTabChanged`:

```ts
import {
  DeclarativeTableCard,
  FieldFilterDefinition,
  TableCardConfig,
} from '@openmfp/ngx';

@Component({
  imports: [DeclarativeTableCard],
  template: `
    <mfp-declarative-table-card
      [config]="config"
      [resources]="visiblePods"
      (filterTabChanged)="onFilterTabChanged($event)"
    />
  `,
})
export class MyComponent {
  pods: Pod[] = [];
  visiblePods: Pod[] = [];

  config: TableCardConfig = {
    header: 'Pods',
    tableConfig: {
      fields: [
        { label: 'Name', property: 'metadata.name' },
        { label: 'Namespace', property: 'metadata.namespace' },
        { label: 'Phase', property: 'status.phase' },
      ],
    },
    searchConfig: {
      filterTabs: [
        {
          label: 'Running',
          property: 'status.phase',
          value: 'Running',
          default: true,
        },
        { label: 'Pending', property: 'status.phase', value: 'Pending' },
        { label: 'Failed', property: 'status.phase', value: 'Failed' },
      ],
    },
  };

  onFilterTabChanged(tab: FieldFilterDefinition | undefined): void {
    if (!tab) {
      // Defensive: the strip only emits user-picked tabs, but the signature
      // permits `undefined` for forward compatibility. Treat it as "no filter".
      this.visiblePods = this.pods;
      return;
    }

    // Use `property` + `value` to derive the filtered set. `property` is a
    // dotted JSON path against each resource; the helper below handles nesting.
    this.visiblePods = this.pods.filter(
      (pod) => readByPath(pod, tab.property) === tab.value,
    );
  }
}

// Small helper — pick whatever path resolver the rest of your app uses.
function readByPath(obj: any, path: string): unknown {
  return path.split('.').reduce((acc, key) => acc?.[key], obj);
}
```

### Forward the selected filter tab to a server backend or the URL

For larger datasets, the host of a DeclarativeTableCard typically forwards the filter tab picked in `filterTabChanged` to its data layer instead of filtering in memory. Two common shapes:

```ts
// Pass through as a filter parameter to an OpenSearch-style backend.
onFilterTabChanged(tab: FieldFilterDefinition | undefined): void {
  this.reload({
    filter: tab ? `${tab.property}=${tab.value}` : undefined,
  });
}

// Or roundtrip via the URL so reloads / shared links restore the tab.
onFilterTabChanged(tab: FieldFilterDefinition | undefined): void {
  this.router.navigate([], {
    queryParams: { [tab?.property ?? 'filter']: tab?.value },
    queryParamsHandling: 'merge',
  });
}
```

### Filter tab selection rules and keyboard accessibility

These rules apply to the DeclarativeTableCard filter tabs (`config.searchConfig.filterTabs`):

- **The card owns the active tab.** The active tab is owned by the card internally; the host doesn't need to set or reset it, and never has to compute "which tab should be selected".
- **Re-seeding with a new `filterTabs` array.** The `default: true` flag is read on initial render and again whenever the host passes a new `filterTabs` array; in both cases the card falls back to the first tab if no entry is marked default.
- **Single-select only.** Exactly one tab is active at any time; clicking another deactivates the previous one. There is no multi-select API.
- **No state on the host side is required.** Listen to `filterTabChanged` and update your data; the card handles visual selection.
- **Keyboard accessible.** Each tab is a real `<button role="tab">`; Tab focuses, Enter / Space activates. The container is `role="tablist"` and each tab carries `aria-selected`.

---

## Row action buttons in the DeclarativeTableCard actions column

The DeclarativeTableCard passes `tableConfig.fields` straight through to the inner table. It does not append edit or delete buttons automatically, also not when `editResourceFormConfig` or `deleteResourceConfirmationConfig` is set. To show row actions, add button fields to `tableConfig.fields` and group them in a column named `actions` with `group: { name: 'actions' }`.

The card handles a row button click by the button's `action`:

| `action`                            | Effect                                                                     |
| ----------------------------------- | -------------------------------------------------------------------------- |
| `'update'`                          | Opens the edit dialog (configured by `editResourceFormConfig`)             |
| `'delete'`                          | Opens the delete dialog (configured by `deleteResourceConfirmationConfig`) |
| any other value, including `'edit'` | Forwarded through the `actionButtonClick` output                           |

### Add edit and delete row buttons to the DeclarativeTableCard

Add one button field with the action `'update'` and one with the action `'delete'` to `tableConfig.fields`, in the `actions` group:

```ts
tableConfig: {
  fields: [
    ...BASE_COLUMNS,
    {
      uiSettings: {
        displayAs: 'button',
        buttonSettings: { text: 'Edit resource', icon: 'edit', action: 'update' },
      },
      group: { name: 'actions', label: '', multiline: false },
    },
    {
      uiSettings: {
        displayAs: 'button',
        buttonSettings: { text: 'Delete resource', icon: 'decline', action: 'delete' },
      },
      group: { name: 'actions', label: '', multiline: false },
    },
  ],
},
```

### Button settings for DeclarativeTableCard row action buttons

These `ButtonSettings` fields are available for each row action button (`uiSettings.buttonSettings` of a field in `tableConfig.fields`):

| Field    | Type     | Description                                                                                                                                            |
| -------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `text`   | `string` | Button label (icon-only when omitted)                                                                                                                  |
| `icon`   | `string` | UI5 icon name                                                                                                                                          |
| `design` | `string` | `'Default'` \| `'Transparent'` \| `'Emphasized'` \| …                                                                                                  |
| `action` | `string` | `'update'` opens the edit dialog and `'delete'` opens the delete dialog; any other value, including `'edit'`, is forwarded through `actionButtonClick` |

### `buttonSettings` in `TableCardConfig`: create and search buttons

`TableCardConfig.buttonSettings` (`TableCardButtonSettings`) has only two entries: `createButton` and `searchButton`. It does not configure the edit or delete buttons in table rows; configure those as button fields in `tableConfig.fields`.

### Add custom row action buttons to the DeclarativeTableCard

Place extra `TableFieldDefinition` entries with `group: { name: 'actions' }` inside `tableConfig.fields`:

```ts
tableConfig: {
  fields: [
    ...BASE_COLUMNS,
    {
      uiSettings: {
        displayAs: 'button',
        align: 'end',
        buttonSettings: { icon: 'detail-view', design: 'Transparent', action: 'view' },
      },
      group: { name: 'actions', label: '', multiline: false },
    },
  ],
},
```

Clicks on row buttons whose action is not `'update'` or `'delete'` are forwarded through the `actionButtonClick` output.

### Control the width of the DeclarativeTableCard actions column

The width of the DeclarativeTableCard `actions` column is determined by `columnSettings.width` of the **first** field in the `actions` group (see [grouped columns](./declarative-table.md#declarativetable-grouped-columns-groupname-groupdelimiter-groupmultiline)). Place a custom action field first and set `columnSettings.width` there:

```ts
tableConfig: {
  fields: [
    ...BASE_COLUMNS,
    {
      columnSettings: {
        width: '90px', // drives the header cell width for the whole group
      },
      group: { name: 'actions', label: '', multiline: false },
    },
  ],
},
```

> **Note:** if the `actions` group contains only the edit and delete buttons (actions `'update'` and `'delete'`) and no custom field is placed first, the column width defaults to `auto`. Add a field first to gain explicit width control.

## Sizing the DeclarativeTableCard

By default the DeclarativeTableCard is **content-sized**: the body grows with the rows, the card grows with it, and loading more rows makes the card taller. Nothing scrolls internally, so a load-more trigger always sits directly under the last row.

That changes only when something tells the card how much room it has: the `contentHeight` input or `tableConfig.height`.

### Fit the DeclarativeTableCard into a fixed-height slot with `contentHeight`

The DeclarativeTableCard input `contentHeight` is the pixel height available to the **whole card**: header, filter tabs, table and page-size footer together. When it is set, the card subtracts its own chrome and passes the remainder to the inner table's [`height`](./declarative-table.md#declarativetable-inputs), which makes the table scroll its data rows instead of overflowing:

```text
contentHeight  ─┬─ card header        (--mfp_tableCardBarHeight)
                ├─ filter tabs        (when present)
                ├─ ui5-table          ← the remainder, scrolls
                └─ page-size footer   (--mfp_tableCardBarHeight)
```

Both subtracted bars are measured rather than assumed: the header and filter tabs from their rendered boxes, the footer from the same `--mfp_tableCardBarHeight` the header resolves, so overriding that token moves all of it together.

Fitting the table to `contentHeight` is what keeps a table card inside its dashboard tile: without it, a card whose natural height exceeds its slot would paint over whatever sits below it, including the next dashboard section.

If the chrome leaves no usable room, the card falls back to content sizing rather than rendering a zero-height table.

### How the dashboard sets `contentHeight` for a DeclarativeTableCard

**The dashboard sets `contentHeight` for you.** A dashboard card measures the tile it occupies and hands the result to the mounted component, so a table card inside a tile fits it with no extra configuration. The tile height comes from the card's own `CardConfig.h`, otherwise from [`SectionConfig.cardsHeight`](./dashboard.md#cardsheight--one-height-for-every-card-in-the-section) when the section sets one (or `DashboardConfig.zFlow.cardHeight` for loose cards).

A card that sizes to its content — [`h: 'auto'`](./dashboard.md#h-auto--a-card-that-follows-its-content), or no `h` in a section without `cardsHeight` — gets no `contentHeight`, so the table renders all its rows and the card grows to fit. Give the card a numeric `h` or put it in a section with `cardsHeight` to scroll its rows inside a fixed box.

### Precedence of `tableConfig.height` and `contentHeight` in the DeclarativeTableCard

The DeclarativeTableCard table height is chosen from these sources, highest first:

| Source               | Effect                                              |
| -------------------- | --------------------------------------------------- |
| `tableConfig.height` | Used as-is; `contentHeight` is ignored              |
| `contentHeight`      | Table height derived from it, minus the card chrome |
| neither              | Content-sized; nothing scrolls                      |

### Which DeclarativeTableCard regions scroll when the table has a fixed height

Once the DeclarativeTableCard table has a height — from either `tableConfig.height` or `contentHeight` — only the data rows scroll:

| Region                                        | Behaviour      |
| --------------------------------------------- | -------------- |
| Card header (`header`, search, create button) | always visible |
| Filter tabs                                   | always visible |
| Table column header row                       | sticky         |
| Table data rows                               | **scrolls**    |
| Page-size / item-count footer                 | always visible |

Because the scroll container is the table's row area rather than the whole card body, the scrollbar stops above the footer instead of running down to the card's rounded bottom corner.

> **Note for `loadMode: 'button'`.** In a fixed-height slot the load-more trigger sits inside the scrolled row area, so it is reached by scrolling to the end of the rows. Leave `contentHeight` unset (the default outside a dashboard tile) if you want the card to grow on each load instead.

### DeclarativeTableCard header and footer bar height (`--mfp_tableCardBarHeight`)

The DeclarativeTableCard header and the table's page-size footer are the two fixed bars framing the scrolling rows, and they share one height so they read as a matched pair. These CSS variables control the bars and the table column header padding:

| Variable                             | Default           | Purpose                                                         |
| ------------------------------------ | ----------------- | --------------------------------------------------------------- |
| `--mfp_tableHeaderPaddingBlockStart` | `0`               | Table column header start padding; inherits through Shadow DOM. |
| `--mfp_tableHeaderPaddingBlockEnd`   | `0`               | Table column header end padding; inherits through Shadow DOM.   |
| `--mfp_tableCardBarHeight`           | `3.75rem` (60 px) | `min-height` of both the card header and the page-size footer.  |

Set `--mfp_tableCardBarHeight` on (or above) the card to resize both bars at once:

```css
mfp-declarative-table-card {
  --mfp_tableCardBarHeight: 3rem;
}
```

The `--mfp_tableCardBarHeight` variable is declared on the card's root and inherits into the table's shadow tree. A `DeclarativeTable` used **without** a card falls back to `2.75rem` (44 px) unless the variable is set on or above it.

### Border of the DeclarativeTableCard page-size footer

The top border of the DeclarativeTableCard page-size footer uses `--sapList_HeaderBorderColor`, the same token as the table's own column-header rules, rather than the lighter `--sapList_BorderColor` used for row separators, so the bar reads as chrome rather than as one more row. The footer is `box-sizing: border-box`, so that border is included in the 60 px of `--mfp_tableCardBarHeight` rather than added to it.
