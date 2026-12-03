# DeclarativeTableCard

A card component that wraps `mfp-declarative-table` and adds a header, search, and optional create/edit/delete dialogs. Form validation and async submit state are owned by the host application.

## Tags

| Usage                              | Tag                               |
| ---------------------------------- | --------------------------------- |
| Angular component                  | `<mfp-declarative-table-card>`    |
| Web Component (framework-agnostic) | `<mfp-wc-declarative-table-card>` |

---

## Usage as a web component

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

## Usage as an Angular component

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
    value: Record<string, unknown>,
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

---

## API

### Inputs

| Input             | Type                       | Required | Default | Description                                                                                                                                                                            |
| ----------------- | -------------------------- | -------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `resources`       | `T[]`                      | yes      | -       | Data rows passed to the inner table                                                                                                                                                    |
| `config`          | `TableCardConfig`          | yes      | -       | Static table, button, and dialog configuration                                                                                                                                         |
| `createFormState` | `TableCardFormState`       | no       | `{}`    | Runtime validation and submit state for the create dialog. `pending: true` disables the confirm button while an async save is in flight.                                               |
| `editFormState`   | `TableCardFormState`       | no       | `{}`    | Runtime validation and submit state for the edit dialog. `pending: true` disables the confirm button while an async save is in flight.                                                 |
| `permissions`     | `Record<string, string[]>` | no       | —       | Per-row permission map keyed by `resource.id`. Threaded through to `mfp-declarative-table` and each `mfp-resource-field` to evaluate `requirePermission` on column definitions.        |
| `loading`         | `boolean`                  | no       | `false` | Passes the current loading state to the inner table.                                                                                                                                   |
| `loadingDelay`    | `number`                   | no       | `1000`  | Delay in milliseconds before the inner table loading indicator is displayed.                                                                                                           |
| `error`           | `TableErrorConfig \| null` | no       | `null`  | Passes the error config to the inner table. When set, the table shows an error illustrated message instead of rows. See [`TableErrorConfig`](./declarative-table.md#tableerrorconfig). |
| `contentHeight`   | `number`                   | no       | —       | Pixel height the container offers the card. Set automatically by the dashboard; leave unset to keep the card content-sized. See [Sizing](#sizing).                                     |

### Outputs / Events

| Event                    | Payload                                                  | Description                                                           |
| ------------------------ | -------------------------------------------------------- | --------------------------------------------------------------------- |
| `createFieldChange`      | `FormFieldChangeEvent`                                   | Re-emits per-field change from the create form                        |
| `editFieldChange`        | `{ resource: T; formChangeEvent: FormFieldChangeEvent }` | Re-emits per-field change from the edit form with resource            |
| `createSubmit`           | `Record<string, unknown>`                                | Fires when the create dialog Save button is clicked                   |
| `editSubmit`             | `{ resource: T; value: Record<string, unknown> }`        | Fires when the edit dialog Save button is clicked                     |
| `deleteSubmit`           | `T`                                                      | Fires when the delete dialog Delete button is clicked                 |
| `createDialogClosed`     | -                                                        | Fires when the create dialog closes (cancel or `closeCreateDialog()`) |
| `editDialogClosed`       | -                                                        | Fires when the edit dialog closes (cancel or `closeEditDialog()`)     |
| `searchChanged`          | `string`                                                 | Emits 300 ms after the search input changes                           |
| `filterTabChanged`       | `FieldFilterDefinition \| undefined`                     | Emits when the user picks a filter tab                                |
| `tableRowClicked`        | `T`                                                      | Emits when a table row is clicked                                     |
| `loadMoreResources`      | -                                                        | Emits when the user triggers load more                                |
| `paginationLimitChanged` | `number`                                                 | Emits when the user changes page size                                 |
| `actionButtonClick`      | `ResourceFieldButtonClickEvent<T>`                       | Emits for row-action buttons other than built-in edit/delete          |
| `retry`                  | -                                                        | Re-emits Retry from the inner table failure state                     |

### Methods

| Method                        | Description                                                                                                                                                |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `closeCreateDialog()`         | Closes the create dialog and emits `createDialogClosed`                                                                                                    |
| `closeEditDialog()`           | Closes the edit dialog and emits `editDialogClosed`                                                                                                        |
| `closeDeleteDialog()`         | Closes the delete dialog                                                                                                                                   |
| `applyCreateFormPatch(patch)` | Patches the open create dialog's values and/or `field.values` options. No-op when the dialog is closed. See [Runtime form patches](#runtime-form-patches). |
| `applyEditFormPatch(patch)`   | Patches the open edit dialog's values and/or `field.values` options. No-op when the dialog is closed. See [Runtime form patches](#runtime-form-patches).   |

Submit events do not close dialogs automatically. Close the dialog after successful validation, save, or delete.

`createDialogClosed` and `editDialogClosed` fire once per open-to-closed transition. Calling a close method on an already closed dialog emits nothing, but still cancels any pending asynchronous open.

---

## Test IDs

All interactive elements carry `data-testid` attributes for reliable E2E targeting. See [docs/test-ids.md](./test-ids.md) for the full naming convention.

| Element               | `data-testid`                       |
| --------------------- | ----------------------------------- |
| Card root             | `generic-table-card`                |
| Search button         | `generic-table-card-search-btn`     |
| Search input          | `generic-table-card-search-input`   |
| Create button         | `generic-table-card-create-btn`     |
| Create dialog         | `generic-table-card-create-dialog`  |
| Create confirm button | `generic-table-card-create-confirm` |
| Create cancel button  | `generic-table-card-create-cancel`  |
| Edit dialog           | `generic-table-card-edit-dialog`    |
| Edit confirm button   | `generic-table-card-edit-confirm`   |
| Edit cancel button    | `generic-table-card-edit-cancel`    |
| Delete dialog         | `generic-table-card-delete-dialog`  |
| Delete confirm button | `generic-table-card-delete-confirm` |
| Delete cancel button  | `generic-table-card-delete-cancel`  |

---

## Configuration types

```ts
interface TableCardConfig<T extends GenericResource = GenericResource> {
  header: string;
  headerTooltip?: string;
  tableConfig: TableConfig;
  buttonSettings?: TableCardButtonSettings;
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

`ResourceFormConfig` is static, **except** `fields`: it may be a plain
`FormFieldDefinition[]`, or a **thunk** `() => Promise<FormFieldDefinition[]>`.
The thunk is invoked when the create/edit dialog is opened — not when the config
is built — so fields whose options are fetched over the network (e.g. a
`dynamicValuesDefinition` GraphQL query) load **on demand** rather than being
prefetched on every render. Use a plain array for static forms; use the thunk
when resolving fields requires I/O you want deferred to dialog-open. Keep runtime
errors in `createFormState` / `editFormState`; the submit button is disabled when
any entry in `fieldErrors` is truthy.

### Lazy form fields (resolved on dialog open)

Pass a thunk as `fields` when the form's fields (or their select options) come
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
`editResourceFormConfig(resource)`; its thunk runs when a row's edit action
opens the edit dialog. A plain array is resolved synchronously and needs no
`await` — prefer it for static forms.

---

## Runtime form patches

Once a dialog is open, the host often needs to react to a field change by:

- updating the **value** of another field (e.g. clearing a dependent field when its parent changes), and/or
- swapping the **select options** of another field (e.g. loading namespaces after a cluster is picked).

Both work through a single `ResourceFormPatch` object applied via `applyCreateFormPatch` or `applyEditFormPatch`:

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

### Semantics

- Both methods are **no-ops** when the corresponding dialog is closed — safe to call defensively.
- `patch.values` is forwarded to the open form as `patchForm(values, { emitEvent: false, markAsDirty: true })`:
  - `emitEvent: false` keeps the write silent, so dependent-field resolvers listening to `createFieldChange` / `editFieldChange` don't interpret the write as a user edit (which would loop back).
  - `markAsDirty: true` makes the patched fields eligible for `fieldErrors` display right away.
- `patch.fieldUpdates` merges each entry into the matching `FormFieldDefinition` by name; keys absent from the current field list are ignored. Only `values` is supported today.

### Edit dialog initial values

Unlike previous releases, the edit dialog's initial values are seeded **once per open**, from the resource passed to the row's `editResourceFormConfig(resource)` call. Subsequent writes via `applyEditFormPatch({ values })` and user edits don't trigger a re-seed — the host owns the dialog's values after open.

---

## Filter tabs

When `filterTabs` is set on `config.searchConfig`, the card renders a horizontal tab strip above the table — one tab per `FieldFilterDefinition`. Omit `filterTabs` (or pass an empty array) to hide the strip entirely. The strip does **not** auto-prepend an "All / no filter" tab; if you want one, author it explicitly as a regular filter entry (e.g. `{ label: 'All', property: 'category', value: '*' }`).

### Visual behavior

| State            | Styling                                                                                             |
| ---------------- | --------------------------------------------------------------------------------------------------- |
| Inactive tab     | Standard text color, no underline                                                                   |
| Active tab       | SAP blue (`var(--sapButton_Selected_TextColor)`) + 3 px blue underline bar directly below the label |
| Hover (inactive) | Subtle color shift toward the link color                                                            |

When the combined tab width exceeds the card width, the strip becomes a **horizontal carousel**: left/right chevron buttons appear at the edges only when there's room to scroll that direction. Each chevron click scrolls by ~70 % of the visible width so one tab overlaps for context. The native scrollbar is hidden; navigation is via the chevrons (with a `ResizeObserver` watching the strip to keep the chevron-visibility state in sync as the card resizes).

### Initial selection

- If any `FieldFilterDefinition` has `default: true`, it is the active tab on first render.
- Otherwise, the first tab in the array is active.

### Responding to selection changes

The host owns the actual filtering — the card just emits which tab the user picked. Subscribe to `filterTabChanged`:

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

### Server-backed filtering

For larger datasets the host typically forwards the picked tab to its data layer instead of filtering in memory. Two common shapes:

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

The active tab is owned by the card internally — the host doesn't need to set or reset it. The `default: true` flag is consulted only on initial render; if the host later swaps in a fresh `filterTabs` array, the card re-seeds from `default: true` (falling back to the first tab) in that new array. The host never has to compute "which tab should be selected".

### Notes

- **Single-select only.** Exactly one tab is active at any time; clicking another deactivates the previous. No multi-select API.
- **No state on the host side is required.** Listen to `filterTabChanged` and update your data; the card handles visual selection.
- **Keyboard accessible.** Each tab is a real `<button role="tab">`; Tab focuses, Enter / Space activates. The container is `role="tablist"` and each tab carries `aria-selected`.

---

## Actions column

When `editResourceFormConfig` or `deleteResourceConfirmationConfig` is set, the component automatically appends icon buttons to a grouped column named `actions` at the end of the table.

### Customising built-in action buttons

Use `buttonSettings` inside `TableCardConfig` to override the default icon, text, or design of the built-in edit / delete buttons:

```ts
config: TableCardConfig = {
  // ...
  buttonSettings: {
    editButton: { text: 'Edit resource', icon: 'edit', action: 'edit' },
    deleteButton: {
      text: 'Delete resource',
      icon: 'decline',
      action: 'delete',
    },
  },
};
```

`ButtonSettings` fields available for each button:

| Field    | Type     | Description                                                      |
| -------- | -------- | ---------------------------------------------------------------- |
| `text`   | `string` | Button label (icon-only when omitted)                            |
| `icon`   | `string` | UI5 icon name                                                    |
| `design` | `string` | `'Default'` \| `'Transparent'` \| `'Emphasized'` \| …            |
| `action` | `string` | Must stay `'edit'` / `'delete'` to keep built-in dialog handling |

### Adding custom action buttons

Place extra `TableFieldDefinition` entries with `group: { name: 'actions' }` inside `tableConfig.fields`. The component appends the built-in edit / delete buttons after them.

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

Custom button clicks that are not `'edit'` or `'delete'` are forwarded through the `actionButtonClick` output.

### Controlling the actions column width

The column width is determined by `columnSettings.width` of the **first** field in the `actions` group (see [grouped columns](./declarative-table.md#grouped-columns)). Place a custom action field first and set `columnSettings.width` there:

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

> **Note:** if only built-in edit / delete buttons are used (no custom field first), the column width defaults to `auto`. Add a field first to gain explicit width control.

## Sizing

By default the card is **content-sized**: the body grows with the rows, the card grows with it, and loading more rows makes the card taller. Nothing scrolls internally, so a load-more trigger always sits directly under the last row.

That changes only when something tells the card how much room it has.

### `contentHeight` — fitting a fixed-height slot

`contentHeight` is the pixel height available to the **whole card** — header, filter tabs, table and page-size footer together. When it is set, the card subtracts its own chrome and passes the remainder to the inner table's [`height`](./declarative-table.md#inputs), which makes the table scroll its data rows instead of overflowing:

```text
contentHeight  ─┬─ card header        (--mfp_tableCardBarHeight)
                ├─ filter tabs        (when present)
                ├─ ui5-table          ← the remainder, scrolls
                └─ page-size footer   (--mfp_tableCardBarHeight)
```

Both subtracted bars are measured rather than assumed: the header and filter tabs from their rendered boxes, the footer from the same `--mfp_tableCardBarHeight` the header resolves, so overriding that token moves all of it together.

**The dashboard sets this for you.** A dashboard card measures the tile it occupies and hands the result to the mounted component, so a table card inside a tile fits it with no extra configuration. The tile height comes from the card's own `CardConfig.h`, otherwise from [`SectionConfig.cardsHeight`](./dashboard.md#cardsheight--one-height-for-every-card-in-the-section) when the section sets one (or `DashboardConfig.zFlow.cardHeight` for loose cards). A card that sizes to its content — [`h: 'auto'`](./dashboard.md#h-auto--a-card-that-follows-its-content), or no `h` in a section without `cardsHeight` — gets no `contentHeight`, so the table renders all its rows and the card grows to fit. Give the card a numeric `h` or put it in a section with `cardsHeight` to scroll its rows inside a fixed box.

Precedence, highest first:

| Source               | Effect                                              |
| -------------------- | --------------------------------------------------- |
| `tableConfig.height` | Used as-is; `contentHeight` is ignored              |
| `contentHeight`      | Table height derived from it, minus the card chrome |
| neither              | Content-sized; nothing scrolls                      |

If the chrome leaves no usable room, the card falls back to content sizing rather than rendering a zero-height table.

### Scrolling behaviour

Once the table has a height — from either source — only the data rows scroll:

| Region                                        | Behaviour      |
| --------------------------------------------- | -------------- |
| Card header (`header`, search, create button) | always visible |
| Filter tabs                                   | always visible |
| Table column header row                       | sticky         |
| Table data rows                               | **scrolls**    |
| Page-size / item-count footer                 | always visible |

Because the scroll container is the table's row area rather than the whole card body, the scrollbar stops above the footer instead of running down to the card's rounded bottom corner.

> **Note for `loadMode: 'button'`.** In a fixed-height slot the load-more trigger sits inside the scrolled row area, so it is reached by scrolling to the end of the rows. Leave `contentHeight` unset (the default outside a dashboard tile) if you want the card to grow on each load instead.

### Header and footer bar height

The card header and the table's page-size footer are the two fixed bars framing the scrolling rows, and they share one height so they read as a matched pair:

| Variable                             | Default           | Purpose                                                         |
| ------------------------------------ | ----------------- | --------------------------------------------------------------- |
| `--mfp_tableHeaderPaddingBlockStart` | `0`               | Table column header start padding; inherits through Shadow DOM. |
| `--mfp_tableHeaderPaddingBlockEnd`   | `0`               | Table column header end padding; inherits through Shadow DOM.   |
| `--mfp_tableCardBarHeight`           | `3.75rem` (60 px) | `min-height` of both the card header and the page-size footer.  |

Set it on (or above) the card to resize both at once:

```css
mfp-declarative-table-card {
  --mfp_tableCardBarHeight: 3rem;
}
```

The variable is declared on the card's root and inherits into the table's shadow tree. A `DeclarativeTable` used **without** a card falls back to `2.75rem` (44 px) unless the variable is set on or above it.

The footer's top border uses `--sapList_HeaderBorderColor` — the same token as the table's own column-header rules — rather than the lighter `--sapList_BorderColor` used for row separators, so the bar reads as chrome rather than as one more row. The footer is `box-sizing: border-box`, so that border is included in the 60 px rather than added to it.

This is what keeps a table inside its tile: without it a card whose natural height exceeds its slot would paint over whatever sits below it, including the next dashboard section.
