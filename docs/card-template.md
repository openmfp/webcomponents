# CardTemplate

`CardTemplate` is an Angular component from `@openmfp/ngx`. It draws the MFP card frame and header around any content. The header has a title, badge, search, overflow actions and a message strip. The dashboard uses it for every card that sets [`componentTemplate`](./dashboard.md#card-template--componenttemplate). Angular applications can also use it directly to build cards with their own content.

| Item     | Value                               |
| -------- | ----------------------------------- |
| Selector | `<mfp-card-template>`               |
| Class    | `CardTemplate`                      |
| Import   | `@openmfp/ngx`                      |
| Source   | `projects/ngx/cards/card-template/` |

---

## Use mfp-card-template in an Angular component: example, height and scrolling

This example shows an Angular component that uses the `CardTemplate` component (`<mfp-card-template>`) from `@openmfp/ngx`. It builds a card with a title, badge, search field and overflow action around its own content:

```ts
import { CardTemplate } from '@openmfp/ngx';

@Component({
  selector: 'app-orders-card',
  imports: [CardTemplate, OrdersTable],
  template: `
    <mfp-card-template
      name="Recent Orders"
      [badge]="{ text: 'Action Needed', state: 'Critical' }"
      [search]="{ placeholder: 'Search orders' }"
      [actions]="[{ key: 'export', text: 'Export to Spreadsheet' }]"
      [(searchValue)]="query"
      (actionPress)="onAction($event)"
    >
      <app-orders-table [filter]="query()" />
    </mfp-card-template>
  `,
})
export class OrdersCard {
  protected readonly query = signal('');

  protected onAction(key: string): void {
    // handle the action
  }
}
```

The `CardTemplate` card fills the height of its container, so give the host element a definite height. For example, use `block-size: 25rem`, or `height: 100%` inside a grid cell.

By default, the card frame scrolls overflowing content and reserves space for the vertical scrollbar. Set the `contentScrollable` input when the projected content provides its own scrolling area.

---

## CardTemplate API reference

This section lists the inputs and outputs of the `CardTemplate` component (`<mfp-card-template>`, import from `@openmfp/ngx`).

### CardTemplate inputs: name, header, badge, search, actions, messageStrip and more

These are the inputs of the `CardTemplate` component (`<mfp-card-template>`):

| Input               | Type                       | Default          | Description                                                                                                                                                                                                    |
| ------------------- | -------------------------- | ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name`              | `string`                   | — (required)     | Card title, and the accessible name of the card.                                                                                                                                                               |
| `contentScrollable` | `boolean`                  | `false`          | Lets the projected content handle scrolling.                                                                                                                                                                   |
| `header`            | `boolean`                  | `true`           | `false` draws only the frame: no title, badge, search, actions or message strip. The card keeps `name` as its accessible name.                                                                                 |
| `background`        | `'solid' \| 'transparent'` | `'solid'`        | `solid` draws the tile background and shadow; `transparent` draws neither.                                                                                                                                     |
| `badge`             | `CardTemplateBadge`        | —                | `{ text, state? }` shown on the top-right border as text, without a state icon. At most half the card's width; longer text ends with "…" and the full text is shown as a tooltip. Hidden when `text` is empty. |
| `search`            | `CardTemplateSearch`       | —                | `{ placeholder }` shows a search field in the header. The placeholder is also the field's accessible name.                                                                                                     |
| `actions`           | `CardTemplateAction[]`     | `[]`             | `{ key, text }[]` shown in an overflow menu. The "…" button is shown only when at least one action exists.                                                                                                     |
| `actionsLabel`      | `string`                   | `'More actions'` | Accessible name and tooltip of the "…" button. Pass a translated text.                                                                                                                                         |
| `messageStrip`      | `CardTemplateMessageStrip` | —                | `{ text, type? }` shown below the header. The user can close it; it is shown again when `messageStrip` changes.                                                                                                |
| `searchValue`       | `string` (model)           | `''`             | The search text. Two-way bindable with `[(searchValue)]`; it changes on every keystroke and is `''` after the user clears the field.                                                                           |

Allowed values for the `CardTemplate` badge state and message strip type:

| Setting             | Allowed values                                               | Default       |
| ------------------- | ------------------------------------------------------------ | ------------- |
| `badge.state`       | `Neutral`, `Information`, `Positive`, `Negative`, `Critical` | `Critical`    |
| `messageStrip.type` | `Information`, `Positive`, `Negative`, `Critical`            | `Information` |

### CardTemplate outputs: actionPress

This is the output of the `CardTemplate` component (`<mfp-card-template>`):

| Output        | Payload  | Description                                                         |
| ------------- | -------- | ------------------------------------------------------------------- |
| `actionPress` | `string` | The `key` of the action the user chose in the overflow actions menu |

---

## CardTemplate theming with SAP theming CSS variables

The `CardTemplate` component (`<mfp-card-template>`) uses SAP theming CSS variables only. It follows the active theme (`sap_horizon`, `sap_horizon_dark`, `sap_horizon_hcw`, `sap_horizon_hcb`) without theme-specific CSS. The card parts use these variables:

| Part                   | Variables                                                                           |
| ---------------------- | ----------------------------------------------------------------------------------- |
| Background (`solid`)   | `--sapTile_Background`                                                              |
| Shadow (`solid`)       | `--sapContent_Shadow0`                                                              |
| Shadow (`transparent`) | `--mfp_cardEditFrameShadow` (unset: no shadow)                                      |
| Border                 | `--sapElement_BorderWidth`, `--sapTile_BorderColor`, `--sapTile_BorderCornerRadius` |
| Font                   | `--sapFontFamily`                                                                   |

The high-contrast themes get their `0.25rem` corners and contrast outline from these variables. Content placed in the `CardTemplate` card must therefore not draw its own background, border, corner radius or shadow.

The dashboard overrides `--sapTile_BorderColor` for its edit-mode hover and focus highlight, so the highlight appears on the `CardTemplate` card border automatically. In edit mode, the dashboard also sets `--mfp_cardEditFrameShadow`. This gives a card with `background` set to `transparent` the same frame that a `solid` card has. Hosts other than the dashboard can set `--mfp_cardEditFrameShadow` to show that frame.

---

## CardTemplate test IDs (data-testid)

The `CardTemplate` component (`<mfp-card-template>`) sets these `data-testid` attributes for tests:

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

---

## CardTemplate Storybook stories and how to run Storybook

Two Storybook stories show the `CardTemplate` component (`<mfp-card-template>`):

| Story                                        | Content                                                                                                                     |
| -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `Cards / CardTemplate`                       | Every input, the frame without header, the badge states and the four Horizon themes                                         |
| `Declarative UI / Dashboard / Card Template` | The `CardTemplate` on dashboard cards of all three dashboard card types (see [the dashboard documentation](./dashboard.md)) |

To run Storybook:

```bash
npm run storybook
```
