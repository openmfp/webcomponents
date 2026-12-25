# Test ID Naming Convention

All interactive and identifiable elements in the webcomponents library carry a `data-testid` attribute. This document does three things:

- It defines the naming convention for test IDs.
- It explains how dynamic test IDs are built.
- It lists every stable test ID by component.

---

## Test ID naming convention rules for the webcomponents library

These rules apply to every `data-testid` value in the webcomponents library:

- **Format:** Test IDs are kebab-case strings only. Write `dashboard-save-btn`, not `dashboardSaveBtn` or `dashboard_save_btn`.
- **Prefix:** Each component owns a namespace prefix, such as `generic-table-card-*` or `dashboard-*`. The prefixes do not follow the component tag names:

  | Component tag                | Test ID prefix         |
  | ---------------------------- | ---------------------- |
  | `mfp-declarative-table-card` | `generic-table-card-*` |
  | `mfp-declarative-table`      | `generic-table-*`      |
  | `mfp-declarative-form`       | `generic-form-*`       |
  | `mfp-dashboard-card`         | `dashboard-card-*`     |

- **Static IDs** describe the purpose of an element, not its appearance. Write `dashboard-save-btn`, not `dashboard-green-button`.
- **Dynamic IDs** embed a runtime value, such as an index, a field name or a card ID, separated by `-`. The pattern is always `{prefix}-{runtime-value}` or `{prefix}-{runtime-value}-{suffix}`.
- **Mutually exclusive branches** may share an ID string. For example, `dashboard-edit-view-btn` appears in both `editButtonFirst` branches. Only one branch is rendered at a time, so a single `getByTestId` call always resolves to exactly one element.
- **Angular `@Input testId`:** Sub-components that accept a `testId` input render it as `data-testid` on their root element. The parent passes a derived value, such as `testId() + '-secret'`, so the resulting attribute follows the same `{prefix}-{suffix}` pattern.

---

## Component test IDs in the webcomponents library

### DeclarativeTableCard test IDs (`generic-table-card-*`)

The DeclarativeTableCard component (`mfp-declarative-table-card`) uses the prefix `generic-table-card-*` for its `data-testid` values:

| Element        | `data-testid`                       | Notes                                                                                                                                                                                                 |
| -------------- | ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Card root      | `generic-table-card`                | Static                                                                                                                                                                                                |
| Search icon    | `generic-table-card-search-icon`    | A `ui5-icon` inside the search input. Renders when `resourcesSearchable()` is true. `resourcesSearchable()` is computed from `config.searchConfig` (`!!this.searchConfig()`). It is not a config key. |
| Search input   | `generic-table-card-search-input`   | Renders whenever `config.searchConfig` is set. The search input has no expand or collapse state.                                                                                                      |
| Create button  | `generic-table-card-create-btn`     | Present when `createResourceFormConfig` is set                                                                                                                                                        |
| Create dialog  | `generic-table-card-create-dialog`  |                                                                                                                                                                                                       |
| Create confirm | `generic-table-card-create-confirm` |                                                                                                                                                                                                       |
| Create cancel  | `generic-table-card-create-cancel`  |                                                                                                                                                                                                       |
| Edit dialog    | `generic-table-card-edit-dialog`    | Present when `editResourceFormConfig` is set                                                                                                                                                          |
| Edit confirm   | `generic-table-card-edit-confirm`   |                                                                                                                                                                                                       |
| Edit cancel    | `generic-table-card-edit-cancel`    |                                                                                                                                                                                                       |
| Delete dialog  | `generic-table-card-delete-dialog`  | Present when `deleteResourceConfirmationConfig` is set                                                                                                                                                |
| Delete confirm | `generic-table-card-delete-confirm` |                                                                                                                                                                                                       |
| Delete cancel  | `generic-table-card-delete-cancel`  |                                                                                                                                                                                                       |

---

### DeclarativeTable test IDs (`generic-table-*`)

The DeclarativeTable component (`mfp-declarative-table`) uses the prefix `generic-table-*` for its `data-testid` values. In the dynamic IDs, `{i}` is the 0-based row index.

| Element           | `data-testid`                               | Notes                                                                                                                                                                             |
| ----------------- | ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Table element     | `generic-table`                             | Static                                                                                                                                                                            |
| Header cell       | `generic-table-header-{column}`             | `column` = `group.name` or `property`                                                                                                                                             |
| Table row         | `generic-table-row-{i}`                     | `i` = 0-based row index                                                                                                                                                           |
| Cell (simple)     | `generic-table-cell-{i}-{property}`         | `property` = the column's `property` field                                                                                                                                        |
| Cell (group)      | `generic-table-cell-{i}-{group}`            | `group` = `group.name`                                                                                                                                                            |
| Group sub-value   | `generic-table-cell-{i}-{group}-{property}` | Nested field inside a grouped column                                                                                                                                              |
| No-data state     | `generic-table-view-nodata`                 | Shown when `resources` is empty                                                                                                                                                   |
| Loading state     | `generic-table-view-loading`                | Shown instead of the no-data state while loading                                                                                                                                  |
| Error state       | `generic-table-view-error`                  | Shown when `error` is set                                                                                                                                                         |
| Error title       | `generic-table-error-title`                 | Shown when `error.title` is set                                                                                                                                                   |
| Retry button      | `generic-table-retry`                       | Shown when `error.withRetryButton` is true                                                                                                                                        |
| Load-more         | `generic-table-growing`                     | Renders only when all of these are true: `hasMore()` is true, the appearance is not card, there is no error, the table is not loading, and `loadMode` is not `'pager'`            |
| Page-size select  | `generic-table-pagination-select`           | Not rendered when the appearance is `'card'` (it sits inside `@if (!isCardAppearance())`). Its footer is also hidden while there is an error, or while loading with no resources. |
| Sort menu         | `generic-table-sort-menu`                   | Present when at least one column has `columnSettings.sortable: true`                                                                                                              |
| Ascending item    | `generic-table-sort-ascending`              | Inside the sort menu                                                                                                                                                              |
| Descending item   | `generic-table-sort-descending`             | Inside the sort menu                                                                                                                                                              |
| Sort dialog       | `generic-table-sort-settings-dialog`        | Present when at least one column has `columnSettings.sortable: true`                                                                                                              |
| "Not Sorted" item | `generic-table-sort-item-none`              | Inside the sort dialog; always first                                                                                                                                              |
| Sort option item  | `generic-table-sort-item-{property}`        | `property` = the column's `property`; one item per unique sortable property                                                                                                       |

---

### DeclarativeForm test IDs (`generic-form-*`)

The DeclarativeForm component (`mfp-declarative-form`) uses the prefix `generic-form-*` for its `data-testid` values. In the dynamic IDs, `{name}` is the form field's `field.name`.

| Element               | `data-testid`                               | Notes                                                             |
| --------------------- | ------------------------------------------- | ----------------------------------------------------------------- |
| Form element          | `generic-form`                              | Static                                                            |
| Field container       | `generic-form-field-container-{name}`       | `name` = `field.name` in dot notation, e.g. `metadata.name`       |
| Field label           | `generic-form-field-label-{name}`           |                                                                   |
| Input, select, switch | `generic-form-field-{name}`                 | `<ui5-input>`, `<ui5-select>`, or `<ui5-switch>`                  |
| Password show/hide    | `generic-form-field-{name}-password-toggle` | `<ui5-input-icon>` inside password fields                         |
| Field hint            | `generic-form-field-hint-{name}`            | Help text below the control; omitted for collection fields        |
| Select option         | `generic-form-field-{name}-option-{value}`  | `value` = the option string, or `empty` for the blank placeholder |

---

### Dashboard test IDs (`dashboard-*`)

The Dashboard component and its sub-components (DashboardCard, DashboardSection, EditCardsDialog, DiscardChangesDialog and UnsavedChangesDialog) use the prefix `dashboard-*` for their `data-testid` values.

#### Dashboard root component test IDs (toolbar, empty state, grid, save/cancel)

This table lists the test IDs of the Dashboard's top-level component. It covers the toolbar, the empty state, the grid, and the save and cancel buttons:

| Element                   | `data-testid`                        | Notes                                                                                                                                                                                                                        |
| ------------------------- | ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Root container            | `dashboard`                          | Static                                                                                                                                                                                                                       |
| Busy indicator            | `dashboard-busy`                     | Always present and wraps the whole body. It is bound to `busyVisible()`. `busyVisible()` turns true only after `loadingDelay` has passed while `loading()` is true, or right away when `loadingDelay` is 0.                  |
| Title                     | `dashboard-title`                    | Present when `config.title` is set                                                                                                                                                                                           |
| Description               | `dashboard-description`              | Present when `config.description` is set                                                                                                                                                                                     |
| Edit-cards button         | `dashboard-edit-cards-btn`           | Visible in edit mode                                                                                                                                                                                                         |
| Compact menu toggle       | `dashboard-toolbar-menu-btn`         | Visible in compact toolbar mode                                                                                                                                                                                              |
| Compact dropdown menu     | `dashboard-toolbar-menu`             |                                                                                                                                                                                                                              |
| Edit-view menu item       | `dashboard-action-edit-view`         | Inside the compact menu when `config.editable` is true                                                                                                                                                                       |
| Custom action (menu item) | `dashboard-action-{action}`          | `action` = `customAction.action`; in the compact menu                                                                                                                                                                        |
| Custom action (button)    | `dashboard-action-{action}`          | Same value, rendered as `<ui5-button>` in the full toolbar                                                                                                                                                                   |
| Edit-view button          | `dashboard-edit-view-btn`            | In the full toolbar; appears before or after the custom actions depending on `editButtonFirst`                                                                                                                               |
| Empty state               | `dashboard-empty-state`              | Renders only when all of these are true: `hasNoAddableCardShown()` is true (no card with `addable: true` is on the dashboard; non-addable section cards may still show), `config.editable` is true, and `loading()` is false |
| Empty-state illustration  | `dashboard-empty-state-illustration` | The `role="img"` artwork element                                                                                                                                                                                             |
| Empty-state title         | `dashboard-empty-state-title`        |                                                                                                                                                                                                                              |
| Empty-state description   | `dashboard-empty-state-description`  |                                                                                                                                                                                                                              |
| Empty-state Edit Home     | `dashboard-empty-state-edit-btn`     | Inside the empty state when `config.editable` is true and the dashboard is not in edit mode                                                                                                                                  |
| Grid                      | `dashboard-grid`                     | The gridstack container                                                                                                                                                                                                      |
| Save button               | `dashboard-save-btn`                 | Visible in edit mode                                                                                                                                                                                                         |
| Cancel button             | `dashboard-cancel-btn`               | Visible in edit mode                                                                                                                                                                                                         |

#### DashboardCard test IDs (`dashboard-card-*`)

The DashboardCard component (`mfp-dashboard-card`) of the Dashboard uses the prefix `dashboard-card-*`:

| Element       | `data-testid`                | Notes                                                                   |
| ------------- | ---------------------------- | ----------------------------------------------------------------------- |
| Card root     | `dashboard-card-{id}`        | `id` = `card.id`; used in both the `component-card` and `card` branches |
| Remove button | `dashboard-card-{id}-remove` | Visible in edit mode                                                    |

#### DashboardSection test IDs (`dashboard-section-*`)

The DashboardSection component of the Dashboard uses the prefix `dashboard-section-*`:

| Element       | `data-testid`                   | Notes                                                  |
| ------------- | ------------------------------- | ------------------------------------------------------ |
| Section root  | `dashboard-section-{id}`        | `id` = `section.id`                                    |
| Remove button | `dashboard-section-{id}-remove` | Visible in edit mode when `section.editable !== false` |
| Section title | `dashboard-section-{id}-title`  | Present when `section.title` is set                    |

#### EditCardsDialog test IDs (`dashboard-edit-cards-*`)

The EditCardsDialog of the Dashboard uses the prefix `dashboard-edit-cards-*`:

| Element       | `data-testid`                      | Notes                     |
| ------------- | ---------------------------------- | ------------------------- |
| Dialog        | `dashboard-edit-cards-dialog`      |                           |
| Card row      | `dashboard-edit-cards-row-{id}`    | `id` = `availableCard.id` |
| Toggle switch | `dashboard-edit-cards-switch-{id}` |                           |
| Save button   | `dashboard-edit-cards-save-btn`    |                           |
| Cancel button | `dashboard-edit-cards-cancel-btn`  |                           |

#### DiscardChangesDialog test IDs (`dashboard-discard-changes-*`)

The DiscardChangesDialog of the Dashboard uses the prefix `dashboard-discard-changes-*`:

| Element                  | `data-testid`                           | Notes |
| ------------------------ | --------------------------------------- | ----- |
| Dialog                   | `dashboard-discard-changes-dialog`      |       |
| Confirm (Discard) button | `dashboard-discard-changes-confirm-btn` |       |
| Cancel button            | `dashboard-discard-changes-cancel-btn`  |       |

#### UnsavedChangesDialog test IDs (`dashboard-unsaved-changes-*`)

The UnsavedChangesDialog of the Dashboard uses the prefix `dashboard-unsaved-changes-*`:

| Element        | `data-testid`                           | Notes |
| -------------- | --------------------------------------- | ----- |
| Dialog         | `dashboard-unsaved-changes-dialog`      |       |
| Save button    | `dashboard-unsaved-changes-save-btn`    |       |
| Discard button | `dashboard-unsaved-changes-discard-btn` |       |
| Cancel button  | `dashboard-unsaved-changes-cancel-btn`  |       |

---

### CardTemplate test IDs (`card-template-*`)

The CardTemplate component uses the prefix `card-template-*` for its `data-testid` values:

| Element        | `data-testid`                 | Notes                               |
| -------------- | ----------------------------- | ----------------------------------- |
| Card frame     | `card-template`               | Carries `aria-label` = `name`       |
| Title          | `card-template-title`         | Present when `header` is `true`     |
| Badge          | `card-template-badge`         | Present when `badge.text` is set    |
| Search field   | `card-template-search`        | Present when `search` is set        |
| Actions button | `card-template-actions`       | Present when `actions` is not empty |
| Actions menu   | `card-template-actions-menu`  |                                     |
| Action         | `card-template-action-{key}`  | `key` = `action.key`                |
| Message strip  | `card-template-message-strip` | Present until the user closes it    |

Inside the Dashboard, every card with `componentTemplate` renders these CardTemplate test IDs. Scope them by the card root ID `dashboard-card-{id}`.

---

### DataFetchList and DataFetchTable metadata test IDs (`data-fetch-metadata-*`)

The DataFetchList and DataFetchTable components use these test IDs when they display the related values:

| Element           | `data-testid`                      |
| ----------------- | ---------------------------------- |
| Last-updated text | `data-fetch-metadata-last-updated` |
| Status text       | `data-fetch-metadata-status`       |

---

### ErrorView test IDs (`error-view-*`)

The ErrorView component uses the prefix `error-view-*` for its `data-testid` values:

| Element             | `data-testid`             | Notes                                 |
| ------------------- | ------------------------- | ------------------------------------- |
| Root                | `error-view`              | Present when `config` is set          |
| Illustrated message | `error-view-illustration` | The `ui5-illustrated-message` element |
| Title               | `error-view-title`        |                                       |
| Subtitle            | `error-view-subtitle`     |                                       |
| Button              | `error-view-button-{key}` | `key` = `button.key`                  |

---

### ResourceField test IDs (`resource-field-*`)

The `ResourceField` component derives its test ID from `fieldDefinition.property` at runtime:

```
data-testid = "resource-field-{property}"
```

The sub-elements of `ResourceField` add a suffix to this ID. Each sub-element renders only under the condition in the third column:

| Element          | `data-testid`                             | Condition                                                     |
| ---------------- | ----------------------------------------- | ------------------------------------------------------------- |
| Root span        | `resource-field-{property}`               | Always                                                        |
| Secret value     | `resource-field-{property}-secret`        | `displayAs: 'secret'`                                         |
| Show/hide toggle | `resource-field-{property}-secret-toggle` | `displayAs: 'secret'`                                         |
| Boolean icon     | `resource-field-{property}-boolean`       | `displayAs: 'boolIcon'` and the value is `"true"` / `"false"` |
| Link             | `resource-field-{property}-link`          | `displayAs: 'link'`                                           |
| Tooltip icon     | `resource-field-{property}-tooltip`       | `displayAs: 'tooltip'`                                        |
| Alert icon       | `resource-field-{property}-icon`          | `displayAs: 'alert'` and the value is falsy                   |
| Action button    | `resource-field-{property}-button`        | `displayAs: 'button'`                                         |
| Copy icon        | `resource-field-{property}-copy`          | `uiSettings.withCopyButton: true`                             |
| Tag list         | `resource-field-{property}-tags`          | `displayAs: 'tag'`                                            |

#### Example of ResourceField test IDs for a boolean icon field

Take the field `{ property: 'status.ready', uiSettings: { displayAs: 'boolIcon' } }` on a resource where the value is `"true"`. `ResourceField` renders these test IDs:

```html
<span data-testid="resource-field-status.ready">
  <!-- mfp-boolean-value renders: -->
  <ui5-icon data-testid="resource-field-status.ready-boolean" ... />
</span>
```

---

## Add test IDs to a new component in the webcomponents library

When you contribute a new component to the webcomponents library, add its test IDs as follows:

1. Pick a namespace prefix that matches the component's tag without `mfp-`. Some existing components use other prefixes. For example, `mfp-declarative-table-card` uses `generic-table-card-*`, `mfp-declarative-table` uses `generic-table-*`, and `mfp-declarative-form` uses `generic-form-*`.
2. Add `data-testid` to every interactive element and to every major container that E2E tests would use as an anchor. Interactive elements include buttons, inputs, selects, links and dialogs.
3. Use `[attr.data-testid]` for dynamic values and plain `data-testid="..."` for static values.
4. Document the test IDs in the component's `docs/` file under a `## Test IDs` section. Use the table format (Element | `data-testid` | Notes) of this Test ID Naming Convention guide.
5. Add the new IDs to the test ID table of the component in this Test ID Naming Convention guide.
