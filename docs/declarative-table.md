# DeclarativeTable

`DeclarativeTable` is a data table component in the OpenMFP `@openmfp/ngx` library. It renders rows and columns from a declarative column definition. It supports pagination, server-side sorting, grouped columns, conditional cell styling, value mapping, and several cell display modes: plain text, link, boolean icon, secret, tooltip, alert, button, image and tag.

## DeclarativeTable element tags: Angular component vs. web component (mfp-declarative-table, mfp-wc-declarative-table)

`DeclarativeTable` is available under two HTML element names:

| Usage                              | Tag                          |
| ---------------------------------- | ---------------------------- |
| Angular component                  | `<mfp-declarative-table>`    |
| Web Component (framework-agnostic) | `<mfp-wc-declarative-table>` |

---

## Use DeclarativeTable as a web component (mfp-wc-declarative-table)

To use `DeclarativeTable` as the framework-agnostic web component `<mfp-wc-declarative-table>`, include the bundle `mfp-webcomponents.js`, which registers the element. Then set its properties in JavaScript. The component uses Shadow DOM, so it needs no extra CSS setup.

```html
<!DOCTYPE html>
<html>
  <head>
    <script type="module" src="mfp-webcomponents.js"></script>
  </head>
  <body>
    <mfp-wc-declarative-table id="table"></mfp-wc-declarative-table>

    <script type="module">
      const table = document.getElementById('table');

      table.columns = [
        { label: 'Name', property: 'metadata.name' },
        { label: 'Status', property: 'status.phase' },
      ];

      table.resources = [
        { metadata: { name: 'pod-1' }, status: { phase: 'Running' } },
        { metadata: { name: 'pod-2' }, status: { phase: 'Pending' } },
      ];

      table.trackByPath = 'metadata.name';
    </script>
  </body>
</html>
```

> On `<mfp-wc-declarative-table>`, `columns`, `resources`, and `trackByPath` are JavaScript properties, not HTML attributes. Set them in code after the element is available in the DOM.

---

## Use DeclarativeTable as an Angular component (mfp-declarative-table)

To use `DeclarativeTable` in Angular, import `DeclarativeTable` and the `TableFieldDefinition` type from `@openmfp/ngx`. Then use the `<mfp-declarative-table>` element:

```ts
import { DeclarativeTable } from '@openmfp/ngx';
import { TableFieldDefinition } from '@openmfp/ngx';

@Component({
  imports: [DeclarativeTable],
  template: `
    <mfp-declarative-table
      [columns]="columns"
      [resources]="resources"
      [trackByPath]="trackByPath"
      [hasMore]="hasMore"
      [loading]="loading"
      [error]="error"
      [paginationLimit]="pageSize"
      [totalItemsCount]="total"
      (tableRowClicked)="onRowClick($event)"
      (loadMoreResources)="loadMore()"
      (paginationLimitChanged)="onPageSizeChange($event)"
      (retry)="reload()"
    />
  `,
})
export class MyComponent {
  columns: TableFieldDefinition[] = [
    { label: 'Name',   property: 'metadata.name' },
    { label: 'Status', property: 'status.phase' },
  ];
  resources = [...];
  trackByPath = 'metadata.name';
  hasMore = false;
  pageSize = 10;
  total = 0;
}
```

---

## DeclarativeTable API reference

### DeclarativeTable inputs

`DeclarativeTable` accepts the following inputs. The sorting inputs are listed under [DeclarativeTable server-side sorting inputs and outputs](#declarativetable-server-side-sorting-inputs-and-outputs).

| Input                | Type                              | Required | Default       | Description                                                                                                                                                                                                                                                         |
| -------------------- | --------------------------------- | -------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `overflowMode`       | `'Scroll' \| 'Popin'`             | no       | `'Scroll'`    | Horizontal overflow behavior                                                                                                                                                                                                                                        |
| `appearance`         | `'default' \| 'card'`             | no       | `'default'`   | `'card'` renders every supplied row as passive, suppresses row click events and hides the pager, page-size selector and load-more controls.                                                                                                                         |
| `columns`            | `TableFieldDefinition[]`          | no       | `[]`          | Column definitions                                                                                                                                                                                                                                                  |
| `resources`          | `GenericResource[]`               | no       | `[]`          | Data rows                                                                                                                                                                                                                                                           |
| `trackByPath`        | `string`                          | no       | `'id'`        | JSONPath (dot-notation) into each resource, used as the row identity key                                                                                                                                                                                            |
| `totalItemsCount`    | `number`                          | no       | —             | Total count of all items across pages                                                                                                                                                                                                                               |
| `paginationLimit`    | `number`                          | no       | `5`           | Rows per page shown in the page-size selector                                                                                                                                                                                                                       |
| `hasMore`            | `boolean`                         | no       | `false`       | Shows the load-more trigger at the bottom. See [DeclarativeTable pagination](#declarativetable-pagination-and-load-more-loadmode-hasmore-pager) for the cases in which the trigger is left out.                                                                     |
| `loadMode`           | `'scroll' \| 'button' \| 'pager'` | no       | `'button'`    | Load strategy: `'button'` shows a load-more button, `'scroll'` triggers loading on scroll, `'pager'` renders numbered pagination controls                                                                                                                           |
| `loadMoreButtonText` | `string`                          | no       | `'Load More'` | Label shown on the load-more button (used when `loadMode` is `'button'`)                                                                                                                                                                                            |
| `height`             | `number`                          | no       | —             | Fixed height in pixels. Combined with `loadMode: 'scroll'`, it enables scroll-based loading. You don't need it just to get a scrolling table. See [DeclarativeTable scrolling and the sticky header](#declarativetable-scrolling-height-and-the-sticky-header-row). |
| `currentPage`        | `number`                          | no       | `1`           | 1-based current page. Only used when `loadMode` is `'pager'`                                                                                                                                                                                                        |
| `permissions`        | `Record<string, string[]>`        | no       | —             | Per-row permission map keyed by `resource.id`. Passed to every cell's `mfp-resource-field` to evaluate `requirePermission` on each column definition.                                                                                                               |
| `loading`            | `boolean`                         | no       | `false`       | Shows the table loading indicator and suppresses the empty state while data is loading.                                                                                                                                                                             |
| `loadingDelay`       | `number`                          | no       | `1000`        | Delay in milliseconds before the loading indicator is displayed.                                                                                                                                                                                                    |
| `error`              | `TableErrorConfig \| null`        | no       | `null`        | Replaces rows and the empty state with an error illustrated message. When `null` or absent, the table renders normally. See [`TableErrorConfig`](#declarativetable-error-state-configuration-tableerrorconfig).                                                     |

### DeclarativeTable outputs and events

`DeclarativeTable` emits the following outputs. On the web component, read the payload from `event.detail`. The `sortChange` output is described under [DeclarativeTable server-side sorting inputs and outputs](#declarativetable-server-side-sorting-inputs-and-outputs).

| Event                    | Detail payload               | Description                                              |
| ------------------------ | ---------------------------- | -------------------------------------------------------- |
| `tableRowClicked`        | row object                   | Fires when a row is clicked                              |
| `buttonClick`            | `{ event, field, resource }` | Fires when a button cell is clicked                      |
| `loadMoreResources`      | —                            | Fires when the user triggers load more                   |
| `paginationLimitChanged` | `number`                     | Fires when the user changes the page size                |
| `pageChange`             | `number`                     | Fires when the user selects a page (`loadMode: 'pager'`) |
| `retry`                  | —                            | Fires when the user selects Retry in the error state     |

### Listen to DeclarativeTable events on the web component (mfp-wc-declarative-table)

To react to `DeclarativeTable` events on `<mfp-wc-declarative-table>`, add event listeners to the element and read the payload from `e.detail`:

```js
table.addEventListener('tableRowClicked', (e) => console.log(e.detail));
table.addEventListener('loadMoreResources', () => fetchNextPage());
table.addEventListener('retry', () => reload());
table.addEventListener('paginationLimitChanged', (e) => {
  table.paginationLimit = e.detail;
});
table.addEventListener('buttonClick', (e) => {
  const { field, resource } = e.detail;
  console.log('Button clicked for', resource);
});
```

---

## DeclarativeTable column definition (`TableFieldDefinition`)

Each entry in the `columns` input of `DeclarativeTable` is a `TableFieldDefinition`:

```ts
interface TableFieldDefinition {
  label?: string;
  property?: string; // dot-notation path into the resource object
  jsonPathExpression?: string; // explicit JSONPath expression
  propertyField?: PropertyField; // access a sub-key with optional transforms
  value?: string; // static fallback value
  uiSettings?: UiSettings;
  columnSettings?: TableColumnSettings;
  group?: {
    name: string; // columns sharing the same name are merged into one header
    label?: string; // label for the merged header
    delimiter?: string; // separator between values; no default, rendered only when set
    multiline?: boolean; // render values on separate lines (default: true)
  };
}
```

### How DeclarativeTable resolves cell values (jsonPathExpression, property, propertyField, value)

`DeclarativeTable` resolves the value of a cell from its `TableFieldDefinition` in this order:

1. `jsonPathExpression`: evaluated as a JSONPath query against the resource (e.g. `$.spec.containers[0].image`)
2. `property`: dot-notation path; a `$.` prefix is added automatically if missing
3. `propertyField`: accesses `resource[property][propertyField.key]` with optional transforms
4. `value`: static string, used as a fallback when the resource yields no value

**Examples of DeclarativeTable cell value definitions:**

```ts
// Simple dot-notation
{ label: 'Name', property: 'metadata.name' }

// Explicit JSONPath
{ label: 'Image', jsonPathExpression: '$.spec.containers[0].image' }

// Sub-key with transform
{ label: 'Created', property: 'metadata', propertyField: { key: 'creationTimestamp', transform: ['uppercase'] } }

// Static fallback when property may be absent
{ label: 'Message', property: 'status.message', value: 'N/A' }
```

### DeclarativeTable `PropertyField` transforms (uppercase, lowercase, capitalize, encode, decode)

The `transform` list of a `propertyField` in a `DeclarativeTable` column definition changes the resolved cell value. You can chain transforms. They are applied from left to right.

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

## DeclarativeTable cell display modes (`uiSettings.displayAs`)

By default, a `DeclarativeTable` cell renders its value as plain text. To change how the cell is rendered, set `uiSettings.displayAs` in the column definition:

| `displayAs`  | Renders as                                                                                                                                                       |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| _(unset)_    | Plain text                                                                                                                                                       |
| `'secret'`   | Masked value with a toggle-visibility button                                                                                                                     |
| `'boolIcon'` | Check / X icon for `"true"` / `"false"` string values                                                                                                            |
| `'link'`     | Clickable anchor. The `href` comes from the `linkSettings.link` template or the field value. The visible text comes from `linkSettings.text` or the field value. |
| `'tooltip'`  | An icon only (`tooltipIcon`, default `'hint'`). The value is the icon's accessible name and tooltip. No text is shown.                                           |
| `'alert'`    | A Critical `'alert'` icon with `resource.accessibleName` as its tooltip, rendered only when the value is empty. No text is shown.                                |
| `'img'`      | `<img>` element using the value as `src`                                                                                                                         |
| `'button'`   | Action button (requires `buttonSettings`)                                                                                                                        |
| `'tag'`      | One `<ui5-tag>` chip per value, split by `tagSettings.valueSeparator` (default `','`). Also accepts an array of values.                                          |

### Link href resolution in DeclarativeTable link cells (`displayAs: 'link'`)

When `linkSettings.link` is set on a `DeclarativeTable` link cell, `{{path}}` placeholders are substituted first. The result is then resolved against the current page URL (`window.location.href`, treated as a directory):

- Absolute URLs (e.g. `https://…`, `mailto:…`) are returned unchanged.
- A path with a leading `/` resolves from the origin root.
- A relative path without a leading slash is appended to the current path.

See [docs/resource-field.md](./resource-field.md#resourcefield-link-display-mode-displayas-link-and-linksettings) for full details and examples.

### Copy-to-clipboard button in DeclarativeTable cells (`withCopyButton`)

To add a copy-to-clipboard icon to any `DeclarativeTable` cell, set `uiSettings.withCopyButton` to `true`:

```ts
{ label: 'ID', property: 'metadata.uid', uiSettings: { withCopyButton: true } }
```

### DeclarativeTable column alignment (`uiSettings.align`)

To control the horizontal alignment of cell content in a `DeclarativeTable` column, set `uiSettings.align`. The value maps directly to the CSS `justify-content` property of the cell's flex wrapper.

| Value      | Effect                                   |
| ---------- | ---------------------------------------- |
| `'start'`  | Left-aligned (default browser behaviour) |
| `'center'` | Centred                                  |
| `'end'`    | Right-aligned                            |

```ts
{
  uiSettings: {
    displayAs: 'button',
    align: 'end',
    buttonSettings: { icon: 'delete', design: 'Transparent', action: 'delete' },
  },
  group: { name: 'actions', label: '' },
}
```

For grouped columns, the `uiSettings.align` of the **first** field in the group sets the alignment.

### DeclarativeTable button cells (`displayAs: 'button'`, `buttonSettings`)

To render an action button in a `DeclarativeTable` cell, set `uiSettings.displayAs` to `'button'` and provide `buttonSettings`:

```ts
{
  label: 'Actions',
  property: 'metadata.name',
  uiSettings: {
    displayAs: 'button',
    buttonSettings: {
      text: 'Open',
      icon: 'action',
      design: 'Emphasized', // 'Default' | 'Positive' | 'Negative' | 'Transparent' | 'Emphasized' | 'Attention'
      action: 'navigate',   // 'navigate' | 'openInModal'
    },
  },
}
```

When the button is clicked, `DeclarativeTable` fires a `buttonClick` event with `{ event, field, resource }`.

---

## DeclarativeTable column width and responsive pop-in (columnSettings, overflowMode)

`DeclarativeTable` controls column widths and the behaviour on narrow screens through the `overflowMode` input and the `columnSettings` of each column definition:

- Set the `overflowMode` input to `'Popin'` to move columns below each row when space runs out. The default is `'Scroll'`.
- In `columnSettings`, you can use these settings:
  - `minWidth`: default `3rem`. Applies to automatic and percentage widths.
  - `importance`: columns with higher values stay visible longer. Default `0`.
  - `popinText`: defaults to the column or group label.
  - `popinHidden`: default `false`. Hides the value on narrow screens.
  - `width`: explicit width of the column header cell.
- Grouped columns use the settings of the first field in the group.
- For existing configurations, `uiSettings.columnWidth` is still supported. If `columnSettings.width` is also set, it takes precedence.

To set an explicit width on a `DeclarativeTable` column header cell:

```ts
{ label: 'Actions', columnSettings: { width: '10rem' } }
```

> **UI5 constraint on `columnSettings.width`.** The value must be a valid CSS `<length>`: `px`, `rem`, `em`, `%`, or `calc()`. UI5 rejects sizing keywords such as `min-content` and `max-content` and then distributes the width equally across all columns.

---

## DeclarativeTable grouped columns (`group.name`, `group.delimiter`, `group.multiline`)

In `DeclarativeTable`, column definitions that share the same `group.name` are collapsed into a single table column that shows their values together. Because `group.multiline` defaults to `true`, the values are displayed on separate lines. With `multiline: false`, they are shown on one line, separated by `group.delimiter`. There is no default delimiter: a delimiter is rendered only when `group.delimiter` is set.

```ts
columns = [
  {
    label: 'First name',
    property: 'firstName',
    group: {
      name: 'fullName',
      label: 'Full Name',
      delimiter: ' ',
      multiline: false,
    },
  },
  {
    label: 'Last name',
    property: 'lastName',
    group: { name: 'fullName', multiline: false },
  },
  { label: 'Email', property: 'email' },
];
```

The example above produces two visible columns: **Full Name** and **Email**.

### Column-level settings of a DeclarativeTable grouped column come from the first field

In a `DeclarativeTable` grouped column, the **first** field in the group sets the column-level configuration:

- `columnSettings.width` controls the width of the `<ui5-table-header-cell>`.
- `uiSettings.align` controls the `justify-content` of the cell content wrapper.
- The column header text comes from `group.label` of the first field, or from `group.name` if `group.label` is omitted.

These values are ignored on the other fields in the same group.

```ts
columns = [
  // First field — drives column width and right-alignment for the whole group
  {
    columnSettings: { width: '8rem' },
    uiSettings: {
      displayAs: 'button',
      align: 'end',
      buttonSettings: { icon: 'edit', design: 'Transparent', action: 'edit' },
    },
    group: { name: 'actions', label: '', multiline: false },
  },
  // Second field — columnSettings and uiSettings.align are ignored here
  {
    uiSettings: {
      displayAs: 'button',
      buttonSettings: {
        icon: 'decline',
        design: 'Transparent',
        action: 'delete',
      },
    },
    group: { name: 'actions', label: '', multiline: false },
  },
];
```

---

## DeclarativeTable conditional cell styling (`uiSettings.cssRules`)

To apply inline styles to a `DeclarativeTable` cell when its value meets a condition, add `uiSettings.cssRules` to the column definition:

```ts
{
  label: 'Status',
  property: 'status.phase',
  uiSettings: {
    cssRules: [
      { if: { condition: 'equals',    value: 'Running' }, styles: { color: 'green' } },
      { if: { condition: 'equals',    value: 'Failed' },  styles: { color: 'red', fontWeight: 'bold' } },
      { if: { condition: 'contains',  value: 'Pending' }, styles: { color: 'orange' } },
    ],
  },
}
```

Available conditions for `cssRules`: `equals`, `notEquals`, `greaterThan`, `greaterThanOrEqual`, `lessThan`, `lessThanOrEqual`, `contains`.

### Static cell styles in DeclarativeTable (`uiSettings.cssCustomization`)

To apply styles to a `DeclarativeTable` cell unconditionally, use `uiSettings.cssCustomization`:

```ts
uiSettings: {
  cssCustomization: {
    fontStyle: 'italic',
  },
}
```

---

## DeclarativeTable value rules: map raw cell values to display text (`uiSettings.valueRules`)

To map the raw value of a `DeclarativeTable` cell to a display string, add `uiSettings.valueRules` to the column definition. The first matching value rule wins. When no rule matches, the raw value is shown unchanged. You can combine value rules with `cssRules`, as in this example:

```ts
{
  label: 'Activity',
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

## DeclarativeTable server-side sorting

`DeclarativeTable` supports controlled server-side sorting through the inputs `sortState`, `sortSettingsOpen` and `sortTexts` and the output `sortChange`. The table never reorders `resources` itself. It emits the user's selection, and the host applies the sort when it fetches data.

### DeclarativeTable server-side sorting inputs and outputs

| Name               | Type                                       | Default | Description                                                                                                                                                                                                                                                                               |
| ------------------ | ------------------------------------------ | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `sortState`        | `TableSortState \| null`                   | `null`  | Current applied sort, controlled by the host. The table renders indicators and selection from this value but never changes it.                                                                                                                                                            |
| `sortChange`       | `OutputEmitterRef<TableSortState \| null>` | —       | Emitted when the user selects a new sort in the header menu or the dialog. `null` means "Not Sorted". Not emitted when the selection matches `sortState`. Not emitted when `sortState` changes externally.                                                                                |
| `sortSettingsOpen` | `model<boolean>`                           | `false` | Two-way binding for the sort settings dialog. The host sets it to `true` to open the dialog; the component sets it back to `false` on close. As an Angular Element, the change event is `sortSettingsOpenChange`. To open the dialog from a web component host, use `openSortSettings()`. |
| `sortTexts`        | `Partial<TableSortTexts>`                  | `{}`    | Overrides for the English default labels. All fields are optional. Unset fields fall back to `'Not Sorted'`, `'Sort Ascending'` and `'Sort Descending'`.                                                                                                                                  |

### Make a DeclarativeTable column sortable (`columnSettings.sortable`)

To make a `DeclarativeTable` column sortable, add `columnSettings.sortable: true` to a `TableFieldDefinition` that has a string `property`. The `property` becomes the sort key sent in `sortChange`. Grouped columns can also be sortable.

```ts
columns: TableFieldDefinition[] = [
  { property: 'metadata.name', label: 'Name', columnSettings: { sortable: true } },
  { property: 'metadata.namespace', label: 'Namespace', columnSettings: { sortable: true } },
  { property: 'status.phase', label: 'Status' }, // not sortable
];
```

If no column is sortable, `DeclarativeTable` renders no sort UI, and existing tables are unaffected.

### DeclarativeTable sort header menu (Sort Ascending, Sort Descending)

In `DeclarativeTable` server-side sorting, the header cell of the **currently sorted** (non-grouped) column gets `interactive=""` and `aria-haspopup="menu"`. Clicking that header cell opens a small `ui5-menu`, anchored to the cell, with two items:

- **Sort Ascending** (`data-testid="generic-table-sort-ascending"`)
- **Sort Descending** (`data-testid="generic-table-sort-descending"`)

Selecting either item emits `sortChange` with the current property and the chosen direction. If the selection matches the current `sortState`, nothing is emitted.

### DeclarativeTable sort settings dialog (openSortSettings, sortSettingsOpen)

In `DeclarativeTable` server-side sorting, a `ui5-view-settings-dialog` (`data-testid="generic-table-sort-settings-dialog"`) is rendered, but not opened, whenever sortable columns exist.

- **Open the dialog in Angular:** set `sortSettingsOpen` to `true`.
- **Open the dialog on the `mfp-wc-declarative-table` web component:** call `table.openSortSettings()` instead. Angular Elements ignores a repeated `sortSettingsOpen = true` write after the dialog has closed internally.

The dialog lists a **"Not Sorted"** item (`data-testid="generic-table-sort-item-none"`), followed by one item per sortable property (`data-testid="generic-table-sort-item-{property}"`). The currently active sort property is pre-selected. "Not Sorted" is pre-selected in two cases:

- no sort is active, or
- `sortState.property` is not a sortable column.

In both cases, confirming the pre-selected "Not Sorted" item does not emit `sortChange`.

The dialog's title, the OK, Cancel and Reset buttons, the "Sort Order" and "By" labels, and the "Ascending" and "Descending" radio labels come from UI5's built-in i18n. You cannot customise them through `DeclarativeTable`.

- On **confirm**, the component emits `sortChange` with the selected property and direction, or `null` for "Not Sorted".
- On **close without confirm** (Esc or Cancel), `sortSettingsOpen` is set to `false` and the dialog element is replaced. The next open therefore always starts from the applied sort, not from any unconfirmed selections in the dialog.

### Angular example of DeclarativeTable server-side sorting

This Angular example binds `sortState`, `sortSettingsOpen` and `sortChange` on `<mfp-declarative-table>` and opens the sort settings dialog from a button:

```ts
@Component({
  template: `
    <mfp-declarative-table
      [columns]="columns"
      [resources]="resources"
      [sortState]="appliedSort"
      [(sortSettingsOpen)]="sortOpen"
      (sortChange)="onSort($event)"
    />
    <button (click)="sortOpen = true">Open sort settings</button>
  `,
})
export class MyComponent {
  columns = [
    { property: 'metadata.name', label: 'Name', columnSettings: { sortable: true } },
  ];
  resources = [...];
  appliedSort: TableSortState | null = null;
  sortOpen = false;

  onSort(next: TableSortState | null) {
    this.appliedSort = next;
    // Fetch data with the new sort
  }
}
```

---

## DeclarativeTable pagination and load more (loadMode, hasMore, pager)

When `hasMore` is `true`, `DeclarativeTable` shows a load-more trigger at the bottom of the table. The trigger is left out in these cases:

- `loadMode` is `'pager'`
- `appearance` is `'card'`
- `loading` is `true`
- `error` is set

The `loadMode` input controls how loading is triggered:

- `loadMode: 'button'` (default): a button labelled with `loadMoreButtonText` is shown. Clicking it fires `loadMoreResources`.
- `loadMode: 'scroll'`: loading starts automatically as the user scrolls. Set `height` to constrain the table height and enable scroll detection.
- `loadMode: 'pager'`: provide `totalItemsCount` and, optionally, `currentPage`. `paginationLimit` sets the page size. Numbered controls and navigation arrows appear only when the total spans more than one page. They are hidden when there are zero results or only one page, and when `totalItemsCount` is omitted. Navigating fires `pageChange` with the 1-based page number.

The page-size selector is shown in the table footer. The footer is not rendered when `appearance` is `'card'`. It is also hidden in the error state and while the first load is in progress.

### DeclarativeTable scrolling, height and the sticky header row

`DeclarativeTable` lays itself out as a column: the `ui5-table` sits above the footer with the page-size selector and the item count. By default, the table is **content-sized**: it grows with its rows. A load-more click makes it taller, and the load-more trigger always sits directly under the last row.

To constrain the table instead, set the `height` input. The `ui5-table` then scrolls its data rows inside that height, while the column header row and the footer stay in place.

`height` sizes only the `ui5-table` box; the page-size footer sits below it. A standalone table with `height: 200` therefore renders about 244 px tall with its default `2.75rem` (44 px) footer. Override `--mfp_tableCardBarHeight` to change the footer's minimum height. When [`DeclarativeTableCard`](./declarative-table-card.md#fit-the-declarativetablecard-into-a-fixed-height-slot-with-contentheight) is given a `contentHeight`, it does this calculation for you. This is how a table card fits a dashboard tile.

The header row is sticky whether or not `height` is set. When the table does not scroll, this has no visible effect. Earlier versions made the header row sticky only when `loadMode` was `'scroll'` **and** `height` was set. Whenever the table scrolled for any other reason, the column headers scrolled out of view.

## DeclarativeTable resource shape (id, isAvailable, accessibleName)

Any plain object works as a resource in the `resources` input of `DeclarativeTable`. Three optional fields control table behaviour:

| Field            | Type      | Description                                                                                                                     |
| ---------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `id`             | `string`  | Default `trackByPath` target. Used as the row identity key unless `trackByPath` is overridden.                                  |
| `isAvailable`    | `boolean` | When `false`, the row is rendered as non-interactive                                                                            |
| `accessibleName` | `string`  | Not bound to the row. Used as the accessible name and tooltip of the `'alert'` icon and of disabled buttons in resource fields. |

---

## DeclarativeTable error state configuration (`TableErrorConfig`)

`TableErrorConfig` controls the content of the error illustrated message that `DeclarativeTable` shows when the `error` input is set.

```ts
interface TableErrorConfig {
  status?: number; // HTTP status code — 403 switches to the 'UnsuccessfulAuth' illustration
  title?: string; // Heading text rendered above the error illustration
  message?: string; // Subtitle text with additional context
  withRetryButton?: boolean; // When true, a Retry button is shown; clicking it emits the `retry` output
  retryButtonText?: string; // Button label, defaults to 'Retry'
}
```

**Examples of the DeclarativeTable `error` input:**

```ts
// Generic error — no retry
error = {};

// Generic error with retry
error = { withRetryButton: true };

// 403 Forbidden — distinct illustration, no retry
error = {
  status: 403,
  title: 'Access Denied',
  message: 'You do not have permission to view this resource.',
};

// Generic error with status, title, message and retry
error = {
  status: 500,
  title: 'Failed to load data',
  message: 'An unexpected error occurred. Please try again.',
  withRetryButton: true,
};
```

---

## DeclarativeTable test IDs for E2E tests (`data-testid`)

All interactive elements of `DeclarativeTable` carry `data-testid` attributes for reliable E2E targeting. See [docs/test-ids.md](./test-ids.md) for the full naming convention.

| Element               | `data-testid`                               | Notes                                                                                                                                       |
| --------------------- | ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Table element         | `generic-table`                             |                                                                                                                                             |
| Header cell           | `generic-table-header-{column}`             | `column` = `group.name` or `property`                                                                                                       |
| Row                   | `generic-table-row-{i}`                     | `i` = 0-based index                                                                                                                         |
| Cell (simple column)  | `generic-table-cell-{i}-{property}`         |                                                                                                                                             |
| Cell (grouped column) | `generic-table-cell-{i}-{group}`            | `group` = `group.name`                                                                                                                      |
| Group sub-value       | `generic-table-cell-{i}-{group}-{property}` |                                                                                                                                             |
| No-data state         | `generic-table-view-nodata`                 | Shown when `resources` is empty                                                                                                             |
| Error state           | `generic-table-view-error`                  | Shown when `error` is set                                                                                                                   |
| Error title           | `generic-table-error-title`                 | Shown when `error.title` is set                                                                                                             |
| Retry button          | `generic-table-retry`                       | Shown when `error.withRetryButton` is true                                                                                                  |
| Load-more trigger     | `generic-table-growing`                     | Shown when `hasMore` is true. Left out when `loadMode` is `'pager'`, when `appearance` is `'card'`, while loading, and when `error` is set. |
| Page-size select      | `generic-table-pagination-select`           | Not rendered when `appearance` is `'card'`. Hidden in the error state and while the first load is in progress.                              |
| Sort menu             | `generic-table-sort-menu`                   | Present when any column has `columnSettings.sortable: true`                                                                                 |
| Ascending menu item   | `generic-table-sort-ascending`              | Inside the sort menu                                                                                                                        |
| Descending menu item  | `generic-table-sort-descending`             | Inside the sort menu                                                                                                                        |
| Sort dialog           | `generic-table-sort-settings-dialog`        | Present when any column has `columnSettings.sortable: true`                                                                                 |
| "Not Sorted" item     | `generic-table-sort-item-none`              | Inside the sort dialog; always first                                                                                                        |
| Sort option item      | `generic-table-sort-item-{property}`        | `property` = column property; one per unique sortable property                                                                              |
