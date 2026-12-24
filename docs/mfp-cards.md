# MFP Cards: DataFetchTable and DataFetchList

## DataFetchTable card

The DataFetchTable card displays rows from a local resource or an HTTP response. In a Dashboard card, `componentTemplate` configures the card container (header actions, scrolling via `contentScrollable`). The table's own inputs, including the `status` and `lastUpdated` metadata, go in `componentInputs`.

| Usage             | Tag                              |
| ----------------- | -------------------------------- |
| Angular component | `<mfp-data-fetch-table-card>`    |
| Web component     | `<mfp-wc-data-fetch-table-card>` |

---

### Add the DataFetchTable card to a Dashboard

`mfp-wc-dashboard.js` registers the Dashboard, and `mfp-webcomponents.js` registers the DataFetchTable card. Each bundle is self-contained, so loading both includes overlapping Angular and UI5 runtime code.

#### Add DataFetchTable to a Dashboard as a web component

1. Load both `mfp-wc-dashboard.js` and `mfp-webcomponents.js`.
2. Add a catalog entry with `component: 'mfp-wc-data-fetch-table-card'`, set `label` to the card title, and set `shownByDefault` and `addable`.
3. Pass the table inputs in `componentInputs`.

```js
dashboard.cardCatalog = [
  {
    id: 'destinations',
    label: 'Destinations',
    component: 'mfp-wc-data-fetch-table-card',
    componentTemplate: {
      contentScrollable: true,
    },
    componentInputs: {
      status: { text: 'Review required', state: 'Critical' },
      columns: [{ label: 'Name', property: 'name' }],
      data: {
        request: { url: 'https://api.example.com/destinations' },
        path: 'data.rows',
      },
    },
    shownByDefault: true,
    addable: true,
  },
];
```

#### Add DataFetchTable to a Dashboard as an Angular component

1. Import `Dashboard` and `DataFetchTable` from `@openmfp/ngx`.
2. Call `Dashboard.registerAngularComponents([DataFetchTable])`.
3. In the card configuration, set `type: 'angular'` and `component: 'mfp-data-fetch-table-card'`, and pass the table inputs in `componentInputs`.

---

### Show local data in the DataFetchTable card (`data.resource`)

Set `data.resource` when the host already has the rows. The DataFetchTable and DataFetchList cards share the `DataFetchData` input type, which has either `resource` or `request` and an optional `path`. `DataFetchTableData` and `DataFetchListData` remain compatible aliases of `DataFetchData`. This standalone DataFetchTable web component uses an array directly:

```html
<script type="module" src="/mfp-webcomponents.js"></script>
<mfp-wc-data-fetch-table-card
  id="destinations-table"
></mfp-wc-data-fetch-table-card>

<script type="module">
  await customElements.whenDefined('mfp-wc-data-fetch-table-card');
  const table = document.getElementById('destinations-table');
  table.columns = [
    { label: 'Name', property: 'name' },
    { label: 'Authentication', property: 'authentication' },
  ];
  table.data = {
    resource: [
      { id: '1', name: 'C4C', authentication: 'Basic Authentication' },
      { id: '2', name: 'S4HANA', authentication: 'OAuth2Password' },
    ],
  };
</script>
```

In Angular, import `DataFetchTable` from `@openmfp/ngx` and bind the same values on `<mfp-data-fetch-table-card>` with `[data]` and `[columns]`.

### DataFetchTable columns and row identity (`columns`, `trackByPath`)

The DataFetchTable `columns` input takes the same `TableFieldDefinition[]` as DeclarativeTable. For nested properties, widths, alignment, and cell types, see [Column definition](./declarative-table.md#declarativetable-column-definition-tablefielddefinition). To show several fields in one cell, see [Grouped columns](./declarative-table.md#declarativetable-grouped-columns-groupname-groupdelimiter-groupmultiline).

Set the DataFetchTable `trackByPath` input to a stable row identifier such as `metadata.uid`. The default is `id`.

### DataFetchTable button cells and the `buttonClick` event

For DataFetchTable columns with `displayAs: 'button'`, the card emits `buttonClick` with the same `{ event, field, resource }` payload as [DeclarativeTable](./declarative-table.md#declarativetable-outputs-and-events). In this example, `table` is an `mfp-wc-data-fetch-table-card` element:

```js
table.addEventListener('buttonClick', (event) => {
  const { field, resource } = event.detail;
  console.log(field.uiSettings?.buttonSettings?.action, resource);
});
```

In Angular, bind `(buttonClick)` on `<mfp-data-fetch-table-card>`.

---

## DataFetchList card

The DataFetchList card displays an array of objects from a local resource or an HTTP response. Each item is rendered with the same `FieldDefinition` using [ResourceField](./resource-field.md).

| Usage             | Tag                             |
| ----------------- | ------------------------------- |
| Angular component | `<mfp-data-fetch-list-card>`    |
| Web component     | `<mfp-wc-data-fetch-list-card>` |

---

### Use the DataFetchList card as a web component

Load the web components bundle `mfp-webcomponents.js` and assign the DataFetchList properties after the element is registered:

```html
<script type="module" src="/mfp-webcomponents.js"></script>
<mfp-wc-data-fetch-list-card id="subaccounts"></mfp-wc-data-fetch-list-card>

<script type="module">
  await customElements.whenDefined('mfp-wc-data-fetch-list-card');
  const list = document.getElementById('subaccounts');
  list.data = {
    request: { url: 'https://api.example.com/subaccounts' },
    path: 'data.items',
  };
  list.fieldDefinition = { property: 'name' };
  list.description = 'Review the affected subaccounts.';
  list.addEventListener('loadError', (event) => console.error(event.detail));
</script>
```

For local rows in DataFetchList, use `list.data = { resource: [{ id: '1', name: 'Subaccount A' }] }`. Add `path` when the array is nested in the resource. See [HTTP requests](#http-requests-for-datafetchtable-and-datafetchlist) for request options and source paths.

---

### Use the DataFetchList card as an Angular component

Import `DataFetchList` from `@openmfp/ngx` and use `<mfp-data-fetch-list-card>`:

```ts
import { DataFetchList } from '@openmfp/ngx';

@Component({
  imports: [DataFetchList],
  template: `
    <mfp-data-fetch-list-card
      [data]="data"
      [fieldDefinition]="fieldDefinition"
      (loadError)="onLoadError($event)"
    />
  `,
})
export class MyComponent {
  data = {
    request: { url: 'https://api.example.com/subaccounts' },
    path: 'data.items',
  };
  fieldDefinition = { property: 'name' };

  onLoadError(error: { status?: number; retryable: boolean }): void {
    console.error(error);
  }
}
```

### Add the DataFetchList card to a Dashboard

#### Add DataFetchList to a Dashboard as a web component

1. Load both `mfp-wc-dashboard.js` and `mfp-webcomponents.js`.
2. Add a catalog entry with `component: 'mfp-wc-data-fetch-list-card'`, set `label` to the card title, and set `shownByDefault` and `addable`.
3. Pass the list inputs in `componentInputs`.

```js
dashboard.cardCatalog = [
  {
    id: 'subaccounts',
    label: 'Affected Subaccounts',
    component: 'mfp-wc-data-fetch-list-card',
    componentTemplate: {},
    componentInputs: {
      data: {
        request: { url: 'https://api.example.com/subaccounts' },
        path: 'data.items',
      },
      fieldDefinition: { property: 'name' },
      status: { text: '{{$length}} Subaccounts', state: 'Critical' },
    },
    shownByDefault: true,
    addable: true,
  },
];
```

#### Add DataFetchList to a Dashboard as an Angular component

1. Import `Dashboard` and `DataFetchList` from `@openmfp/ngx`.
2. Call `Dashboard.registerAngularComponents([DataFetchList])`.
3. In the card configuration, set `type: 'angular'` and `component: 'mfp-data-fetch-list-card'`, and pass the list inputs in `componentInputs`.

---

### DataFetchList API

#### DataFetchList inputs

| Input             | Type                       | Default                 | Description                                                                                                                      |
| ----------------- | -------------------------- | ----------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `data`            | `DataFetchData`            | —                       | `resource` or `request: CardRequest`, with an optional JSONPath `path`.                                                          |
| `fieldDefinition` | `FieldDefinition`          | `{ property: 'label' }` | Defines how each item is displayed. See [ResourceField](./resource-field.md).                                                    |
| `description`     | `string`                   | —                       | Text shown above the list.                                                                                                       |
| `beforeRequest`   | `BeforeRequest`            | —                       | Changes or replaces the request before it is sent.                                                                               |
| `afterRequest`    | `AfterRequest`             | —                       | Transforms parsed JSON before the path is selected.                                                                              |
| `actionsHook`     | `ActionsHook`              | —                       | Handles the card's header actions. See [Card actions](#card-header-actions-for-datafetchtable-and-datafetchlist-in-a-dashboard). |
| `lastUpdated`     | `DataFetchLastUpdated`     | —                       | Text or source timestamp displayed above the list.                                                                               |
| `status`          | `CardStatus`               | —                       | Status text and state displayed above the list.                                                                                  |
| `emptyState`      | `Partial<ErrorViewConfig>` | —                       | Custom empty-state illustration, title and subtitle.                                                                             |
| `errorState`      | `Partial<ErrorViewConfig>` | —                       | Custom error illustration, title, subtitle and retry button.                                                                     |

#### DataFetchList outputs and events

| Event       | Detail payload                            | Description                                                         |
| ----------- | ----------------------------------------- | ------------------------------------------------------------------- |
| `loadError` | `{ status?: number; retryable: boolean }` | Emitted for each failed load; `status` is included for HTTP errors. |

---

## HTTP requests for DataFetchTable and DataFetchList

The DataFetchTable (`mfp-wc-data-fetch-table-card`) and DataFetchList (`mfp-wc-data-fetch-list-card`) cards use `data.request` to fetch a JSON response. The URL must be absolute and the default method is `GET`. This example sends query parameters and an `Accept` header, then selects rows from the response's `data.rows` property:

```js
// `table` is an mfp-wc-data-fetch-table-card (DataFetchTable) element.
table.data = {
  request: {
    url: 'https://api.example.com/destinations/search',
    method: 'GET',
    query: { region: ['eu', 'us'] },
    headers: { Accept: 'application/json' },
  },
  path: 'data.rows',
};
```

### Request options for `data.request` in DataFetchTable and DataFetchList

| Request option        | Description                                                                                                                                                                               |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `method`              | `GET`, `POST`, `PUT`, `PATCH`, `DELETE`, `HEAD`, or `OPTIONS`.                                                                                                                            |
| `query`               | String, number, or boolean values. Arrays repeat the key. A supplied key replaces any values for that key already in the URL.                                                             |
| `headers`             | A record of header names and string values.                                                                                                                                               |
| `body`                | JSON-serializable data. Defaults the content type to `application/json` when a body is present. Do not set `body` for `GET` or `HEAD` requests; use bodyless requests with these methods. |
| `credentials`, `mode` | Optional settings passed to Fetch.                                                                                                                                                        |

### Select rows with `data.path` in DataFetchTable and DataFetchList

`data.path` works with HTTP responses and local resources in both the DataFetchTable and DataFetchList cards and accepts JSONPath, such as `data.rows` or `$.data.rows`. The first match must be an array of row objects. Omit the path when the source is already an array. Script evaluation is disabled. When both `data.request` and `data.resource` are set, the request takes precedence; local resources do not run request hooks.

### Request and response hooks for DataFetchTable and DataFetchList

Use `beforeCardRequest(request, cardId)` on the Dashboard to customize a request per card. The standalone DataFetchList and DataFetchTable components expose `beforeRequest(request)`. Both hooks may modify the request's headers or return a replacement `Request`, and both can be asynchronous.

```js
dashboard.beforeCardRequest = async (request, cardId) => {
  const authToken = await AuthService.getTokens();
  request.headers.set('Authorization', `Bearer ${authToken}`);
};
```

`afterCardRequest(response, cardId)` on the Dashboard and `afterRequest(response)` on the DataFetchList and DataFetchTable components can transform parsed JSON before `data.path` is applied. They may return a replacement JSON value synchronously or asynchronously. Returning `null` or `undefined` preserves the original JSON. The response hook runs only for HTTP responses with a JSON body.

For each hook, a callable value in the card's `componentInputs` (`beforeRequest` or `afterRequest`) takes precedence over its Dashboard counterpart (`beforeCardRequest` or `afterCardRequest`). Only the selected hook runs.

## Card header actions for DataFetchTable and DataFetchList in a Dashboard

In a Dashboard card, `componentTemplate.actions` adds an overflow menu to the card header. When the user chooses an action, the Dashboard calls `onCardAction(key)` on the card. The DataFetchTable and DataFetchList cards pass the key to their `actionsHook` input, `(key: string) => void | Promise<void>`:

```js
dashboard.cardCatalog = [
  {
    id: 'subaccounts',
    label: 'Subaccounts',
    component: 'mfp-wc-data-fetch-list-card',
    componentTemplate: {
      actions: [
        { key: 'export', text: 'Export to CSV' },
        { key: 'open', text: 'Open in Cockpit' },
      ],
    },
    componentInputs: {
      data: {
        request: { url: 'https://api.example.com/subaccounts' },
        path: 'data.items',
      },
      fieldDefinition: { property: 'name' },
      actionsHook: (key) => {
        if (key === 'export') exportSubaccounts();
        if (key === 'open')
          window.open('https://cockpit.example.com/subaccounts');
      },
    },
    shownByDefault: true,
    addable: true,
  },
];
```

Without `actionsHook`, the DataFetchTable or DataFetchList card ignores actions. The Dashboard emits every action as `cardAction` with `{ cardId, key }` either way, so the host can also handle actions there. An error thrown by `actionsHook`, or a rejected promise it returns, is reported to Angular's `ErrorHandler` and does not stop the `cardAction` event. When the card's `componentInputs` gets a new `actionsHook`, the Dashboard calls the new hook without remounting the card. The `mfp-wc-data-fetch-table-card` and `mfp-wc-data-fetch-list-card` elements expose `onCardAction(key)`, and so do the Angular components.

## Loading, empty and error states for DataFetchTable and DataFetchList

The DataFetchTable and DataFetchList cards display a loading indicator during requests and an error state for failed loads. They display an empty state when `data` is unset or the source returns no rows.

### Default empty and error texts for DataFetchTable and DataFetchList

| Card  | State | Title                  | Subtitle                                |
| ----- | ----- | ---------------------- | --------------------------------------- |
| List  | Empty | `No items to display.` | `There are currently no items to show.` |
| List  | Error | `Unable to load list`  | `The list data could not be loaded.`    |
| Table | Empty | `No Resources`         | `There are currently no items to show.` |
| Table | Error | `Unable to load data`  | `The table data could not be loaded.`   |

### Customize the empty and error states (`emptyState`, `errorState`)

Set the `emptyState` and `errorState` inputs on the DataFetchTable or DataFetchList element, or in a Dashboard card's `componentInputs`. In this example, `list` is an `mfp-wc-data-fetch-list-card` element:

```js
list.emptyState = {
  title: 'No subaccounts found',
  subtitle: 'There are no affected subaccounts.',
};
list.errorState = {
  title: 'Unable to load subaccounts',
  subtitle: 'Please try again.',
  buttons: [{ key: 'retry', label: 'Try again', design: 'Emphasized' }],
};
```

Omitted titles or subtitles use the defaults; an empty string clears the corresponding text. The empty state does not render buttons.

### Empty and error state illustrations in DataFetchTable and DataFetchList

By default, the empty state of the DataFetchTable and DataFetchList cards uses the `NoData` illustration, and errors use `tnt/UnsuccessfulAuth` for HTTP 403 and `UnableToLoad` otherwise. Set `emptyState.illustration` or `errorState.illustration` to replace the default illustration; `errorState.illustration` is used for every error, including HTTP 403. The cards ship only these three illustrations: import any other UI5 illustration, or register your own SVG, as described in [ErrorView illustrations](./error-view.md#illustrations-and-icons-in-errorview-import-them-from-ui5).

### Retry button and retryable errors in DataFetchTable and DataFetchList

For retryable failures, the DataFetchTable and DataFetchList cards show a default `Retry` button with `Emphasized` design. Clicking it repeats the request and its hooks. Invalid request configuration and invalid local data are not retryable. HTTP failures and invalid fetched responses are retryable.

If `errorState.buttons` is supplied, only its first button with `key: 'retry'` is rendered; an empty array or an array without that key hides the button. The button supports `label`, `design`, `icon`, and `disabled`; see [ErrorView buttons](./error-view.md) for the available options. Other buttons are ignored. The `loadError` event reports `retryable` and the HTTP `status`, when available.

## Status and last-updated metadata for DataFetchTable and DataFetchList

The DataFetchTable and DataFetchList cards share the `lastUpdated` and `status` inputs, shown above non-empty results. In the example, `list` is an `mfp-wc-data-fetch-list-card` element:

```js
list.lastUpdated = { label: 'Last updated:', path: 'updatedAt', locale: 'en' };
list.status = {
  text: '{{$length}} items, {{response.total}} total',
  state: 'Information',
};
```

### Last-updated text (`lastUpdated` input)

Set the `lastUpdated` input on DataFetchTable or DataFetchList, or in a Dashboard card's `componentInputs`. Use `{ label, text }` to display a ready-made string, or `{ label, path, locale? }` to calculate relative time from the HTTP response or local resource. Both forms work for the list and the table. For example, with `list` as an `mfp-wc-data-fetch-list-card` element:

```js
// Response: { "metadata": { "updatedAt": "2026-11-13T13:00:00Z" }, "items": [...] }
list.lastUpdated = {
  label: 'Last updated:',
  path: 'metadata.updatedAt',
  locale: 'en',
};
// At 13:30 UTC: "Last updated: 30 minutes ago"
```

The `lastUpdated.path` must resolve to a date string accepted by JavaScript `Date.parse`. Use an ISO 8601 timestamp with a timezone, such as `2026-11-13T13:00:00Z`, to avoid ambiguity. Numeric timestamps, missing paths, invalid dates, and empty static text are not displayed. `label` and static `text` are trimmed; an empty label displays only the value.

The component selects the largest elapsed unit: minutes, hours, days, weeks, months (30 days), or years (365 days), rounding down. Times less than one minute ago and future timestamps display the locale's equivalent of “now”. Formatting uses `Intl.RelativeTimeFormat` with `numeric: 'auto'`, so wording depends on the locale. It tries the supplied `locale`, the UI5 language, the browser language, and finally the runtime default. Displayed relative time refreshes every minute and when the relevant inputs or response change.

### Card status text and state (`status` input)

Set the `status` input on DataFetchTable or DataFetchList, or in a Dashboard card's `componentInputs`. `status.state` is `Neutral`, `Information`, `Positive`, `Negative`, or `Critical`. Status text supports `{{$length}}` for the selected row count and `{{response.path}}` for a value in the source. A status with an unresolved placeholder is hidden. Metadata paths (`lastUpdated.path`) and `response` placeholders read the full local `resource` or the HTTP response after `afterRequest` runs, before `data.path` selects the rows.
