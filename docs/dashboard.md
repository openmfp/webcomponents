# Dashboard

An Angular dashboard layout component that combines the editable sections with draggable loose cards. Cards can render either registered Angular components or pre-registered web components through the same `component` field.

> **Upgrading from 2.x?** In 3.0.0 the dashboard takes one card catalog and the user's saved layout instead of two card lists. See [Migrating to 3.0.0](./migration-3.0.md).

## Tags

| Usage             | Tag                  |
| ----------------- | -------------------- |
| Angular component | `<mfp-dashboard>`    |
| Web component     | `<mfp-wc-dashboard>` |

---

## Usage as a web component

The dashboard is shipped as a **dedicated standalone bundle** `mfp-wc-dashboard.js`, separate from the main `mfp-webcomponents.js`. Load it independently — it does not depend on the main bundle.

```html
<script type="module" src="/mfp-wc-dashboard.js"></script>

<mfp-wc-dashboard id="dashboard"></mfp-wc-dashboard>

<script type="module">
  const el = document.getElementById('dashboard');
  el.config = { title: 'Platform Overview', editable: true };
  el.cardCatalog = [
    {
      id: 'pods-card',
      label: 'Pods',
      component: 'mfp-wc-declarative-table-card',
      w: 12,
      h: 5,
      componentInputs: { header: 'Pods' },
      shownByDefault: true,
      addable: true,
    },
  ];
  el.addEventListener('saved', (event) => {
    localStorage.setItem('dashboard-layout', JSON.stringify(event.detail));
  });
</script>
```

All inputs (`config`, `sections`, `cardCatalog`, `savedLayout` and the others) and the `saved` event work the same as on the Angular component. To show the user's stored layout, set `el.savedLayout` — see [Card catalog and saved layout](#card-catalog-and-saved-layout).

### TypeScript support

TypeScript declarations ship with the package and are imported from the `@openmfp/webcomponents/dashboard` subpath. `document.querySelector('mfp-wc-dashboard')` and `document.createElement('mfp-wc-dashboard')` are typed automatically via the `HTMLElementTagNameMap` augmentation — no extra cast needed.

```ts
import type {
  CardConfig,
  DashboardConfig,
  DashboardLayout,
} from '@openmfp/webcomponents/dashboard';

const el = document.querySelector('mfp-wc-dashboard')!; // typed via HTMLElementTagNameMap
const config: DashboardConfig = { editable: true };
const cardCatalog: CardConfig[] = [];
el.config = config;
el.cardCatalog = cardCatalog;

el.addEventListener('saved', (e) => {
  const layout: DashboardLayout = e.detail;
});
```

> **A SAP Horizon theme must be applied**, or the dashboard's own markup renders with a serif fallback and unthemed colors. See [Theming & CSS variables](#theming--css-variables).

---

## Theming & CSS variables

### Theme setup (required)

The dashboard renders its own markup (title, description, edit bar, card chrome) using SAP Horizon theme variables such as `--sapFontFamily`, `--sapTextColor`, and `--sapContent_*`. These variables only exist once a SAP Horizon theme is **applied to the page**; without it the browser has no `--sapFontFamily` to inherit and text falls back to serif.

**Angular app already running SAP UI5 / Fiori** — the theme parameters are already present at `:root`, so no extra setup is needed. (The `@fundamental-ngx/ui5-webcomponents*` peer dependencies pull in UI5, and the host app applies the theme.)

**Standalone web-component bundle on a non-UI5 page** — apply a theme once, before or right after loading `mfp-wc-dashboard.js`:

```ts
import { setTheme } from '@ui5/webcomponents-base/dist/config/Theme.js';
import '@ui5/webcomponents-theming/dist/Assets.js';

await setTheme('sap_horizon');
```

Available Horizon themes: `sap_horizon`, `sap_horizon_dark`, `sap_horizon_hcb` (high-contrast black), `sap_horizon_hcw` (high-contrast white), and the `sap_horizon_auto` / `sap_horizon_hc_auto` OS-preference variants.

> The bundle auto-syncs to the host theme when it runs **inside an OpenUI5 shell** (it detects `sap.ui.require` and follows the shell's active theme). On a standalone page there is no shell to follow, so the consumer must apply a theme as shown above.

### CSS variable contract

These custom properties form the dashboard's public styling contract. Set them on (or above) the dashboard element.

| Variable                                      | Default                        | Purpose                                                                                                                                                                                   |
| --------------------------------------------- | ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--mfp_cardContainerPadding`                  | `10px`, `0.5rem` in z-flow     | Inline padding inside each dashboard card. For loose cards in z-flow it is half the gap between cards — see [Card gap](#zflow--reflow-layout-mode).                                       |
| `--mfp_cardBorder`                            | `none`                         | Border applied to the inner card surface while an editable card is hovered or focused.                                                                                                    |
| `--mfp_cardEditFrameShadow`                   | `none`                         | Edit-mode frame shadow. Set by the dashboard to `--sapContent_Shadow0` on editable cards and on the section in edit mode — see [Section frame in edit mode](#section-frame-in-edit-mode). |
| `--row-height`                                | `10px`                         | Height of each grid row track in a section's card grid.                                                                                                                                   |
| `--column-gap`                                | `0px`                          | Horizontal gap between cards in a section grid.                                                                                                                                           |
| `--row-gap`                                   | `0px`                          | Vertical gap between cards in a section grid.                                                                                                                                             |
| `--mfp-dashboard-background`                  | `none`                         | Background image used when `config.backgroundImageUrl` is omitted — see [`backgroundImageUrl` — dashboard background image](#backgroundimageurl--dashboard-background-image).             |
| `--mfp-dashboard-empty-image`                 | SAP `NoApplications` TNT scene | Artwork shown by the [empty state](#empty-state). Overriding it swaps the illustration from CSS alone.                                                                                    |
| `--mfp-dashboard-header-padding-bottom`       | `1rem`                         | Bottom padding after the dashboard header.                                                                                                                                                |
| `--mfp-dashboard-section-padding-block`       | `0.7rem`                       | Top and bottom padding inside each section.                                                                                                                                               |
| `--dashboard-cols-sm` / `-md` / `-lg` / `-xl` | `1` / `8` / `12` / `14`        | Column-track counts at each responsive breakpoint (driven by media queries on the viewport width).                                                                                        |
| `--cols`                                      | _unset_                        | Per-section column-count override. Set through `SectionConfig`; overrides the responsive `--dashboard-cols-*` for that section.                                                           |

`--mfp_cardContainerPadding`, `--mfp_cardBorder`, `--row-height`, `--column-gap`, `--row-gap`, `--mfp-dashboard-background`, `--mfp-dashboard-empty-image`, `--mfp-dashboard-header-padding-bottom`, and `--mfp-dashboard-section-padding-block` are the intended consumer knobs. The `--dashboard-cols-*` variables are normally set at runtime by the active layout engine profile — override them only when building a custom layout. Other custom properties seen in the markup (e.g. `--gs-item-margin-top`, `--Container-Spacing-Small`) are internal implementation details and are **not** part of this contract.

`--mfp_cardBorder` is applied to the dashboard card's wrapper (`.component-host`), so an explicitly configured edit-mode focus border stays inside the visible card. The GridStack item itself does not intentionally draw a focus border. A registered card may also draw its own border: for example, cards using `border: 1px solid var(--sapTile_BorderColor, transparent)` receive the dashboard's hover/focus `--sapTile_BorderColor` through CSS inheritance. In that case a visible border is expected even when `--mfp_cardBorder` is unset; leave the variable unset to avoid adding a second wrapper border. To provide a wrapper border explicitly:

```css
mfp-dashboard {
  --mfp_cardBorder: 1px solid var(--sapHighlightColor, #0070f2);
}
```

#### Section frame in edit mode

In edit mode a section draws the same frame as a card with [`componentTemplate`](#card-template--componenttemplate) and `background: 'transparent'`, so a section and the cards inside it read as one system. It uses the card template's own tokens rather than hard-coded values:

| Property        | Token                          |
| --------------- | ------------------------------ |
| `border-width`  | `--sapElement_BorderWidth`     |
| `border-color`  | `--sapTile_BorderColor`        |
| `border-radius` | `--sapTile_BorderCornerRadius` |
| `box-shadow`    | `--mfp_cardEditFrameShadow`    |

Because `--sapTile_BorderColor` is `transparent` in SAP Horizon, the visible edge of a transparent card comes from its shadow, not its border — so the section sets `--mfp_cardEditFrameShadow: var(--sapContent_Shadow0)` on itself in edit mode, exactly as `.component-card--editing` does for cards. Themes that give `--sapTile_BorderColor` a real colour get a matching solid border for free, with no change here.

The section frame has a continuous top border and rounded corners on all sides. The title sits inside the frame, below the top border.

#### Section spacing

A section's title is in normal flow, with `1rem` of horizontal and bottom padding. If no title is provided, the header is omitted and reserves no space.

| Spacing                                         | Default  | Set by                                  |
| ----------------------------------------------- | -------- | --------------------------------------- |
| Bottom padding after the dashboard header       | `1rem`   | `--mfp-dashboard-header-padding-bottom` |
| Top and bottom padding inside a section         | `0.7rem` | `--mfp-dashboard-section-padding-block` |
| Section's bottom border ↔ next section's border | `1rem`   | `row-gap` on `.mfp-sections-container`  |

`column-gap` stays at `1rem` and is kept separate from `row-gap` on purpose: it feeds the container's column tracks, which must keep matching `.section__grid` and GridStack's `columnOpts`.

---

## Usage as an Angular component

Register Angular card components once before rendering the dashboard. The dashboard reads each Angular component selector and uses that selector string from `CardConfig.component`.

> If your app already runs SAP UI5 / Fiori, the Horizon theme is applied for you and no extra setup is needed. Otherwise, apply a theme as described in [Theming & CSS variables](#theming--css-variables).

```ts
import {
  CardConfig,
  Dashboard,
  DashboardConfig,
  DashboardLayout,
  DashboardTranslations,
  EN_DEFAULTS,
  SectionConfig,
  ServiceStatusCard,
  VisitedServiceCard,
} from '@openmfp/ngx';

Dashboard.registerAngularComponents([VisitedServiceCard, ServiceStatusCard]);

@Component({
  imports: [Dashboard],
  template: `
    <mfp-dashboard
      [config]="config"
      [i18n]="i18n"
      [sections]="sections"
      [cardCatalog]="cardCatalog"
      (saved)="onSaved($event)"
    />
  `,
})
export class DashboardPage {
  config: DashboardConfig = {
    editable: true,
    backgroundImageUrl: '/assets/dashboard-bg.png',
  };
  i18n: DashboardTranslations = {
    ...EN_DEFAULTS,
    title: 'Platform Overview',
    description: 'Service health and team activity',
  };

  sections: SectionConfig[] = [
    { id: 'favorites', title: 'Favorites', editable: false },
    { id: 'runtime', title: 'Runtime', w: 12 },
  ];

  cardCatalog: CardConfig[] = [
    {
      id: 'recent-service-card',
      sectionId: 'favorites',
      component: 'mfp-visited-service-card',
      type: 'angular',
      w: 6,
      h: 2,
      componentInputs: {
        serviceType: 'SAP HANA Cloud',
        serviceName: 'orders-db',
        serviceDescription: 'Production / europe',
        serviceIcon: 'database',
        path: '/hana/orders-db',
      },
      shownByDefault: true,
      addable: false,
    },
    {
      id: 'pods-card',
      label: 'Pods',
      component: 'mfp-wc-declarative-table-card',
      type: 'wc',
      w: 12,
      h: 5,
      x: 0,
      y: 0,
      componentInputs: {
        header: 'Pods',
      },
      shownByDefault: true,
      addable: true,
    },
    {
      id: 'service-status-card',
      component: 'mfp-service-status-card',
      type: 'angular',
      label: 'Service Status',
      w: 4,
      h: 2,
      shownByDefault: false,
      addable: true,
    },
  ];

  onSaved(layout: DashboardLayout) {
    localStorage.setItem('dashboard-layout', JSON.stringify(layout));
  }
}
```

The dashboard shows the cards with `shownByDefault: true`, and the Edit Cards dialog offers the cards with `addable: true`. `saved` emits the user's layout — card ids and positions, no content — so the host stores it as it is.

Pass the stored layout back as `savedLayout`. `null` shows the default cards:

```ts
@Component({
  imports: [Dashboard],
  template: `
    <mfp-dashboard
      [config]="config"
      [sections]="sections"
      [cardCatalog]="cardCatalog"
      [savedLayout]="savedLayout"
      (saved)="onSaved($event)"
    />
  `,
})
export class StoredDashboardPage {
  config: DashboardConfig = { editable: true };
  sections: SectionConfig[] = [];
  cardCatalog: CardConfig[] = [];
  savedLayout: DashboardLayout | null = JSON.parse(
    localStorage.getItem('dashboard-layout') ?? 'null',
  );

  onSaved(layout: DashboardLayout) {
    this.savedLayout = layout;
    localStorage.setItem('dashboard-layout', JSON.stringify(layout));
  }
}
```

`componentInputs` behaviour depends on `type`:

- For `type: 'angular'`, values are applied with Angular `setInput(...)`.
- For Angular input aliases, both the class property name and the public alias are accepted.
- Unknown Angular input names are ignored and logged as a development warning.
- For `type: 'wc'` (or when `type` is omitted), values are set as DOM properties.
- For `type: 'sap-ui'`, values are forwarded as `settings` to `ComponentContainer`.

Example with an aliased Angular input:

```ts
@Component({
  selector: 'app-card',
  template: '{{ title() }}',
})
export class AppCard {
  title = input('', { alias: 'cardTitle' });
}

Dashboard.registerAngularComponents([AppCard]);

const card: CardConfig = {
  id: 'app-card',
  component: 'app-card',
  type: 'angular',
  componentInputs: {
    // Class property name works.
    title: 'Runtime',
  },
  shownByDefault: true,
  addable: true,
};

const sameCardUsingAlias: CardConfig = {
  id: 'app-card-alias',
  component: 'app-card',
  type: 'angular',
  componentInputs: {
    // Public alias works too.
    cardTitle: 'Runtime',
  },
  shownByDefault: true,
  addable: true,
};
```

## Usage with web components

Custom elements are still supported. They must be registered in the browser before the dashboard renders them.

```ts
const cardCatalog: CardConfig[] = [
  {
    id: 'pods-card',
    component: 'mfp-wc-declarative-table-card',
    componentInputs: {
      header: 'Pods',
    },
    shownByDefault: true,
    addable: true,
  },
];
```

---

## Card template — `componentTemplate`

Set `componentTemplate` on a card and the dashboard draws the MFP card frame and header around it — title, badge, search, overflow actions and message strip — with UI5 Web Components, for every card type (`wc`, `angular` and `sap-ui`). The card renders its content only: no frame CSS, no title and no search field of its own.

```ts
const card: CardConfig = {
  id: 'sales-orders',
  label: 'Recent Sales Orders',
  type: 'sap-ui',
  component: 'my.app.components.salesOrders',
  w: 4,
  minW: 1,
  maxW: 4,
  h: 40,
  componentTemplate: {
    background: 'solid',
    badge: { text: 'Action Needed', state: 'Critical' },
    search: { placeholder: 'Search orders' },
    actions: [{ key: 'export', text: 'Export to Spreadsheet' }],
    messageStrip: {
      text: 'Showing orders from the last 30 days.',
      type: 'Information',
    },
  },
  componentInputs: {},
  shownByDefault: true,
  addable: true,
};
```

- **Opt-in.** Only cards with `componentTemplate` get the frame and header. Every other card renders as before.
- **Title and size come from the card config.** The title is `label`, which is also the card's accessible name, and the size is `w`/`minW`/`maxW`/`h`. Don't repeat them in `componentInputs`.
- **Texts come from the host.** Pass `label`, the search placeholder, the action texts, the badge and the message strip in the current language. They are plain strings and never reach a UI5 binding parser, so `{…}` in them is safe.
- **`componentTemplate` changes don't re-mount the card.** Only `type`, `component` and `componentInputs` do; the header stays in place either way.

| Field               | Type                                                    | Default   | Description                                                                                                                                 |
| ------------------- | ------------------------------------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `header`            | `boolean`                                               | `true`    | `false` draws only the frame, for compact tiles without a title or toolbar. The frame still takes its accessible name from `label`.         |
| `background`        | `'solid' \| 'transparent'`                              | `'solid'` | `transparent` draws no background and no shadow outside edit mode.                                                                          |
| `contentScrollable` | `boolean`                                               | `false`   | Set to `true` when card content handles scrolling, as with DataFetchTable.                                                                  |
| `badge`             | `{ text: string; state?: CardTemplateBadgeState }`      | —         | Badge on the top-right border. `state`: `Neutral`, `Information`, `Positive`, `Negative` or `Critical` (default `Critical`).                |
| `search`            | `{ placeholder: string }`                               | —         | Search field in the header. Shown only for cards that implement `onCardSearch` — see [Search and actions](#search-and-actions).             |
| `actions`           | `{ key: string; text: string }[]`                       | —         | Overflow "…" menu. Each choice calls `onCardAction(key)` on the card and emits `cardAction`.                                                |
| `messageStrip`      | `{ text: string; type?: CardTemplateMessageStripType }` | —         | Message strip below the header. `type`: `Information`, `Positive`, `Negative` or `Critical` (default `Information`). The user can close it. |

The header is the [`CardTemplate`](./card-template.md) component, which Angular applications can also use directly to build cards.

### Search and actions

The card config only _declares_ search and actions. The card implements them with two optional methods, the same for every card type:

```ts
interface DashboardCardContent {
  onCardSearch?(query: string): void;
  onCardAction?(key: string): void;
}
```

`DashboardCardContent` is exported from `@openmfp/ngx` and from `@openmfp/webcomponents/dashboard`. The dashboard calls the methods on:

| `type`    | Instance                                                                                                                                                                                                            |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `sap-ui`  | The UI5 Component that `ComponentContainer` created (its `componentCreated` event). Define the methods on your `UIComponent` subclass.                                                                              |
| `wc`      | The custom element. Define the methods on the element class. Elements built with `@angular/elements` expose only inputs, so add the methods to the element class the way `mfp-wc-declarative-form` adds `submit()`. |
| `angular` | The instance of the registered Angular component.                                                                                                                                                                   |

- **`onCardSearch(query)`** is called with the whole search text on every keystroke, and with `''` when the user clears the field. A card mounted while the search text is empty gets no call.
- **The search text survives a re-mount.** When `type`, `component` or `componentInputs` change, the header stays and the new content gets `onCardSearch(query)` with the current text right after it mounts.
- **A card without `onCardSearch` gets no search field**, and the dashboard logs a warning in dev mode. `sap-ui` Components are created asynchronously, so their search field appears once the Component exists.
- **`onCardAction(key)`** is called when the user chooses an action. Every action is also emitted as the [`cardAction`](#outputs) output (`cardAction` DOM event on `<mfp-wc-dashboard>`) with `{ cardId, key }`, so the host can handle app-level actions — navigate, share — without card code. A card that only relies on `cardAction` doesn't need `onCardAction`.

A SAP UI5 card:

```ts
export default class Component extends UIComponent {
  public onCardSearch(query: string): void {
    const table = (this.getRootControl() as View).byId('orders') as Table;
    (table.getBinding('items') as ListBinding).filter(
      query ? [new Filter('customer', FilterOperator.Contains, query)] : [],
    );
  }

  public onCardAction(key: string): void {
    if (key === 'export') this.exportToSpreadsheet();
  }
}
```

An Angular card:

```ts
@Component({ selector: 'app-orders-card', template: '…' })
export class OrdersCard {
  protected readonly query = signal('');

  onCardSearch(query: string): void {
    this.query.set(query);
  }

  onCardAction(key: string): void {
    if (key === 'export') this.exportToSpreadsheet();
  }
}
```

A custom element:

```js
class OrdersCard extends HTMLElement {
  onCardSearch(query) {
    this.filter(query);
  }

  onCardAction(key) {
    if (key === 'export') this.exportToSpreadsheet();
  }
}
customElements.define('app-orders-card', OrdersCard);
```

Listening to `cardAction` on the web component:

```ts
dashboard.addEventListener('cardAction', (event) => {
  const { cardId, key } = event.detail;
  if (key === 'share') shareCard(cardId);
});
```

### Card frame

The card frame — background, border, corner radius and shadow — is drawn by the template from SAP theme tokens, so it follows `sap_horizon`, `sap_horizon_dark`, `sap_horizon_hcw` and `sap_horizon_hcb`. See [CardTemplate theming](./card-template.md#cardtemplate-theming-with-sap-theming-css-variables) for the tokens. The edit-mode highlight works on it unchanged, because the dashboard overrides `--sapTile_BorderColor` on hover, focus and drag.

- **A wrapped card must not draw its own background, border, corner radius or shadow.** Delete copied frame CSS when you move a card to `componentTemplate`: a copied frame hard-codes the light Horizon values and is wrong in the other themes.
- **The content fills the rest of the card and scrolls** when it overflows. A `sap-ui` card's root view can set `height="100%"` to fill the card instead.
- **Cards without `component`** (the dashboard's fallback card) are drawn with the same frame, without a header.

### Migrating from `MfpCardTemplate`

The OpenUI5 control `mfp.ui5.card.MfpCardTemplate` (`ui5/mfp-card/` in the package) has been removed. Move cards that used it to `componentTemplate`:

1. Remove `<card:MfpCardTemplate>` and `xmlns:card="mfp.ui5.card"` from the card's view. What was inside the control is now the whole view; point the card config's `component` at the component that renders it.
2. Delete the bridge Component that re-declared the control's properties and copied them into a `card` JSON model.
3. Delete the card's own frame CSS (background, border, radius, shadow).
4. Move the settings into the card config:

   | `MfpCardTemplate`                            | Card config                                                                 |
   | -------------------------------------------- | --------------------------------------------------------------------------- |
   | `name`                                       | `label`                                                                     |
   | `width`, `minWidth`, `maxWidth`, `height`    | `w`, `minW`, `maxW`, `h` — once, on the card                                |
   | `background`                                 | `componentTemplate.background`                                              |
   | `badge` + `badgeState`                       | `componentTemplate.badge: { text, state }`                                  |
   | `showSearch` + `searchPlaceholder`           | `componentTemplate.search: { placeholder }` — the placeholder is required   |
   | `messageStrip` aggregation                   | `componentTemplate.messageStrip: { text, type }`                            |
   | `actions` aggregation (`core:Item` key/text) | `componentTemplate.actions: [{ key, text }]`                                |
   | `search` / `searchLiveChange` events         | `onCardSearch(query)` on the Component                                      |
   | `actionPress` event                          | `onCardAction(key)` on the Component, or the dashboard's `cardAction` event |

   State names follow UI5 Web Components: `Warning` → `Critical`, `Error` → `Negative`, `Success` → `Positive`, `None` → `Neutral` (badge only); `Information` stays.

5. Remove the `mfp.ui5.card` resource root from the UI5 bootstrap.

---

## Card catalog and saved layout

The dashboard keeps what the app offers apart from what the user chose:

| Input         | Owned by | Holds                                                                                                                                                                                                                  |
| ------------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `cardCatalog` | The app  | Every card the app offers: content (`component`, `type`, `componentInputs`, `label`, `componentTemplate`), `sectionId`, the default placement (`x`, `y`, `w`, `h`, `size`), the resize bounds and the two flags below. |
| `sections`    | The app  | The sections and their titles.                                                                                                                                                                                         |
| `savedLayout` | The user | A `DashboardLayout`: which cards are on the dashboard and where, and which cards and sections the user removed. The dashboard emits it in `saved`; the host stores it and passes it back.                              |

Two required flags on every catalog entry say what the user may do with the card:

| `shownByDefault` | `addable` | The card                                                                                                                                                                               |
| ---------------- | --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `true`           | `true`    | Is shown until the user removes it, and can be added back in Edit Cards.                                                                                                               |
| `true`           | `false`   | Is always shown, for example a section card the app supplies. It has no remove button and is not listed in Edit Cards. A section card goes away only with its section.                 |
| `false`          | `true`    | Is offered in Edit Cards.                                                                                                                                                              |
| `false`          | `false`   | Is shown only to users whose saved layout already places it, and no one can add it. The dashboard warns about such an entry in dev mode. To retire a card, delete it from the catalog. |

The dashboard builds what it renders from these rules:

1. **Without `savedLayout`, every `shownByDefault` card is shown** at the placement of its catalog entry.
2. **With `savedLayout`, the placed cards are shown, plus every `shownByDefault` card that is neither placed nor in `removed`.** A card you add to the catalog later therefore reaches users who saved before:

   ```ts
   const savedLayout: DashboardLayout = {
     version: 1,
     cards: [{ id: 'pods-card', x: 0, y: 0, w: 12, h: 5 }],
     removed: [],
     removedSections: [],
   };
   // cardCatalog now also has { id: 'alerts-card', shownByDefault: true, … }:
   // the dashboard shows pods-card, then alerts-card at its catalog placement.
   ```

3. **A removed default card stays removed.** Removing a card with `shownByDefault: true` adds its `id` to `removed`, so rule 2 doesn't bring it back. Adding it again in Edit Cards takes it out of `removed`.

   ```ts
   const savedLayout: DashboardLayout = {
     version: 1,
     cards: [],
     removed: ['alerts-card'],
     removedSections: [],
   };
   // alerts-card is not shown, although it has shownByDefault: true.
   ```

4. **Content always comes from the catalog.** A placement holds only `id` and, for loose cards, `x`, `y`, `w`, `h` and `size`; a placement value the layout omits falls back to the catalog entry. Section placements hold only `id`, so section cards are rendered exactly as their catalog entry. Labels, inputs and actions therefore always follow the current catalog in the current language.
5. **A placement whose `id` is not in the catalog is not rendered**, and the next save leaves it out. When the catalog has two entries with the same `id`, the first one is used and the dashboard warns in dev mode.

   ```ts
   const savedLayout: DashboardLayout = {
     version: 1,
     cards: [{ id: 'retired-card' }, { id: 'pods-card' }],
     removed: [],
     removedSections: [],
   };
   // retired-card is no longer in cardCatalog: only pods-card is shown,
   // and the next saved layout has only pods-card.
   ```

6. **A removed section is hidden with its cards.** Removing a section adds its `id` to `removedSections` and takes its cards off the dashboard. Cards whose `sectionId` is not in `sections` are not rendered either, and Edit Cards doesn't list cards of hidden sections.

   ```ts
   const savedLayout: DashboardLayout = {
     version: 1,
     cards: [],
     removed: [],
     removedSections: ['favorites'],
   };
   // The favorites section and every card with sectionId: 'favorites' are hidden.
   ```

7. **Edit mode compares only the layout.** Reassigning `cardCatalog`, `sections` or `i18n` never counts as an unsaved change and keeps the user's edits, so the host can switch the language while the user is in edit mode:

   ```js
   el.cardCatalog = buildCardCatalog('de');
   el.sections = buildSections('de');
   el.i18n = germanStrings;
   // Labels and titles change; dragged cards stay where the user put them.
   ```

The Edit Cards dialog lists the `addable` cards, and only `addable` cards have a remove button.

Store what `saved` emits as it is: it holds ids and numbers only, so `JSON.stringify` keeps it without loss. Layouts stored from a 2.x `saved` event are converted with [`toDashboardLayout`](./migration-3.0.md#5-convert-stored-2x-payloads).

---

## API

### Inputs

| Input               | Type                                         | Required | Default       | Description                                                                                                                                                                                                                             |
| ------------------- | -------------------------------------------- | -------- | ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `config`            | `DashboardConfig`                            | yes      | —             | Optional title/description (overridden by `i18n` when not present), background image (falls back to the `--mfp-dashboard-background` CSS variable), and layout/edit flags                                                               |
| `sections`          | `SectionConfig[]`                            | no       | `[]`          | Named dashboard sections rendered above the loose-card grid. Input only: the dashboard never writes it back.                                                                                                                            |
| `cardCatalog`       | `CardConfig[]`                               | no       | `[]`          | Every card the app offers, in sections and in the grid. Content always comes from here — see [Card catalog and saved layout](#card-catalog-and-saved-layout).                                                                           |
| `savedLayout`       | `DashboardLayout \| null`                    | no       | `null`        | The user's layout, as emitted by `saved`. `null` shows every card with `shownByDefault: true`.                                                                                                                                          |
| `customActions`     | `ButtonSettings[]`                           | no       | `[]`          | Extra action buttons rendered in the toolbar alongside the built-in ones. Clicking one emits `actionButtonClick`.                                                                                                                       |
| `i18n`              | `DashboardTranslations \| null \| undefined` | no       | `EN_DEFAULTS` | Full set of dashboard chrome + title/description strings. When `null`, `undefined`, or `{}`, the built-in English defaults are used; when provided, it must be the complete `DashboardTranslations`. See [Localization](#localization). |
| `loading`           | `boolean`                                    | no       | `false`       | Busy flag for the dashboard body. While `true` the whole page is covered by a busy indicator, the empty state is suppressed, and Edit and Save do nothing. See [Initial loading](#initial-loading).                                     |
| `loadingDelay`      | `number`                                     | no       | `1000`        | Milliseconds to wait after `loading` turns `true` before the spinner paints. A load that finishes inside the window never shows one. See [Initial loading](#initial-loading).                                                           |
| `beforeCardRequest` | `BeforeCardRequest`                          | no       | —             | Hook called with a `Request` and the card's ID before the card sends it.                                                                                                                                                                |
| `afterCardRequest`  | `AfterCardRequest`                           | no       | —             | Hook called with the parsed JSON response and card ID before rows are selected.                                                                                                                                                         |

Assign `beforeCardRequest` and `afterCardRequest` as function properties on `<mfp-wc-dashboard>`. The dashboard mounts custom-element cards after registration, so each card module must register its tag independently of the card's presence in the DOM. For each exposed `beforeRequest` or `afterRequest` input, the dashboard uses the card's callable hook from `componentInputs` if supplied. Otherwise it forwards the latest corresponding dashboard hook without remounting the card. See the [request hook example](./mfp-cards.md#request-and-response-hooks-for-datafetchtable-and-datafetchlist).

### Outputs

| Output                 | Payload                                         | Description                                                                                                                                                                                                                                           |
| ---------------------- | ----------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `saved`                | `DashboardLayout`                               | Emits the user's layout when the user saves edits. Store it as it is and pass it back as `savedLayout`.                                                                                                                                               |
| `actionButtonClick`    | `{ event: MouseEvent; action: ButtonSettings }` | Emits when a custom action button from the `customActions` input is clicked                                                                                                                                                                           |
| `unsavedChangesChange` | `boolean`                                       | Emits whenever the unsaved-changes state flips — `true` when the user first makes an unsaved edit, `false` after save/discard. Use this to drive your own navigation guard (see [Showing your own dialog instead](#showing-your-own-dialog-instead)). |
| `cardAction`           | `{ cardId: string; key: string }`               | Emits when the user chooses an action from the header of a card with `componentTemplate` — see [Search and actions](#search-and-actions).                                                                                                             |

### Public methods

| Method                                         | Returns   | Description                                                                                                             |
| ---------------------------------------------- | --------- | ----------------------------------------------------------------------------------------------------------------------- |
| `requestNavigation(proceed: () => void)`       | `boolean` | Framework-agnostic navigation guard — see [Unsaved-changes guard](#unsaved-changes-guard).                              |
| `saveEdit()`                                   | `void`    | Persists changes (fires the `saved` event) and exits edit mode. Does nothing while `loading` is `true`.                 |
| `cancelEdit()`                                 | `void`    | Requests to leave edit mode. Opens `DiscardChangesDialog` if there are unsaved changes; otherwise discards immediately. |
| `confirmDiscard()`                             | `void`    | Confirms the discard, closes `DiscardChangesDialog`, and reverts to the snapshot taken on entering edit mode.           |
| `onUnsavedNavSave()`                           | `void`    | Save handler for a custom in-app-navigation dialog — closes the popup, saves, then resumes the queued navigation.       |
| `onUnsavedNavDiscard()`                        | `void`    | Discard handler for a custom in-app-navigation dialog — closes the popup, reverts, then resumes the queued navigation.  |
| `onUnsavedNavCancel()`                         | `void`    | Cancel handler for a custom in-app-navigation dialog — closes the popup and drops the queued navigation.                |
| `Dashboard.registerAngularComponents(types[])` | `void`    | Static — registers standalone Angular card components by their element selector name.                                   |

> **Web-component consumers:** `@angular/elements` only proxies inputs and outputs onto the custom element — instance methods are **not** reachable on the DOM node by default. The dashboard's WC bundle (`mfp-wc-dashboard.js`) explicitly forwards all of the methods above onto `<mfp-wc-dashboard>`, so they are callable directly on the DOM element (e.g. `document.querySelector('mfp-wc-dashboard').saveEdit()`). If the Angular component has not been created yet, `requestNavigation()` runs its callback synchronously and returns `true`, and the void handlers are no-ops.

### Reactive state

| Signal                   | Type              | Description                                                                                                                             |
| ------------------------ | ----------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `editMode()`             | `signal<boolean>` | `true` while the user is in the dashboard's edit mode.                                                                                  |
| `unsavedNavDialogOpen()` | `signal<boolean>` | `true` while the unsaved-changes navigation popup is shown. Driven by `requestNavigation()`; consumers normally don't read it directly. |
| `discardDialogOpen()`    | `signal<boolean>` | `true` while the discard-confirmation popup (Cancel button on the edit-bar) is shown.                                                   |

> **Note:** The dashboard also tracks a `hasUnsavedChanges` computed internally (`true` while the user is in edit mode and has changed the layout — added, removed, moved or resized cards, or removed sections; resets after save / discard). It compares the layout only, so reassigning `cardCatalog`, `sections` or `i18n` never makes it `true`, but it is `protected` and **not** readable from a consumer's dashboard reference. To react to that state from your own code, listen to the [`unsavedChangesChange`](#outputs) output instead.

---

## Localization

The dashboard title, description, chrome (toolbar buttons, dialogs, accessibility labels, the **Unsaved Changes** badge) are rendered from a fixed set of string keys. The library ships **English only** as the built-in default. To render the dashboard in any other language, the client application supplies a **complete** `DashboardTranslations` object through the `i18n` input; to switch language at runtime, bind a new object.

When `i18n` is `null`, `undefined`, or an empty object (`{}`), the dashboard falls back entirely to the built-in English defaults (`EN_DEFAULTS`). When a non-empty object is provided it is treated as authoritative and **must contain all keys** — the type is the full `DashboardTranslations`, not a partial.

For the title and description specifically, `i18n` is not the only source: when `i18n` does not supply them, the dashboard falls back to `config.title` / `config.description` before the English defaults. See [`DashboardConfig`](#dashboardconfig) for the full precedence.

This keeps the library free of a hardcoded language list: the set of supported languages is entirely the client's decision.

The key contract is exported for type-safe usage:

```ts
import {
  DashboardI18nKey,
  // union of the 17 key strings
  DashboardTranslations,
  // Record<DashboardI18nKey, string>
  EN_DEFAULTS, // the built-in English strings
} from '@openmfp/ngx';
```

### Angular usage

```ts
germanStrings: DashboardTranslations = {
  ...EN_DEFAULTS, // start from the English contract, then translate
  title: 'Hallo!',
  description: 'Sie befinden sich im Dashboard',
  save: 'Speichern',
  cancel: 'Abbrechen',
  // …all remaining keys
};
```

```html
<mfp-dashboard [config]="config" [i18n]="germanStrings" />
```

Switch language by binding a new object to `i18n` — the change is forwarded to every nested dashboard component (sections, cards, all three dialogs) via a shared `DashboardI18nService`, so every label re-renders in place.

### Switching the language of cards and sections

Card labels, `componentInputs`, `componentTemplate` texts and section titles come from `cardCatalog` and `sections`. To switch their language, reassign both, built in the new language, together with `i18n`. The user's layout holds no texts, so it stays as it is, and edits in progress survive the switch — see [rule 7](#card-catalog-and-saved-layout).

```js
el.cardCatalog = buildCardCatalog('de');
el.sections = buildSections('de');
el.i18n = germanStrings;
```

### Web-component usage

```js
const el = document.querySelector('mfp-wc-dashboard');
el.i18n = germanStrings;
// language change: reassign the i18n property
el.i18n = spanishStrings;
```

### Translated keys

The 20 keys and their built-in English defaults (the exact strings in `EN_DEFAULTS`). A provided `i18n` object must supply all of them:

| Key                      | English default (built-in)                                                                       |
| ------------------------ | ------------------------------------------------------------------------------------------------ |
| `title`                  | Hi!                                                                                              |
| `description`            | You're on the Dashboard                                                                          |
| `editHomeButton`         | Edit Home                                                                                        |
| `editCardsButton`        | Edit Cards                                                                                       |
| `unsavedChanges`         | Unsaved Changes                                                                                  |
| `editCards`              | Edit Cards                                                                                       |
| `actions`                | Actions                                                                                          |
| `save`                   | Save                                                                                             |
| `cancel`                 | Cancel                                                                                           |
| `discard`                | Discard                                                                                          |
| `discardChanges`         | Discard Changes                                                                                  |
| `discardConfirmBody`     | Discard the changes? This action cannot be undone.                                               |
| `unsavedNavBody`         | You are leaving this page. Save or discard the changes to proceed. This action cannot be undone. |
| `noCardsAvailable`       | No cards available.                                                                              |
| `emptyStateTitle`        | Your home is empty                                                                               |
| `emptyStateDescription`  | Add cards to customize your home page.                                                           |
| `emptyStateIllustration` | No applications                                                                                  |
| `removeSection`          | Remove section                                                                                   |
| `removeCard`             | Remove card                                                                                      |
| `resizable`              | Resizable                                                                                        |

`emptyStateTitle`, `emptyStateDescription` and `emptyStateIllustration` are the [empty state](#empty-state) heading, sub-line and the accessible name of its artwork; they are rendered as plain text, never as HTML.

`title` and `description` accept plain strings or HTML markup. Safe HTML tags (e.g. `<b>`, `<em>`, `<a>`) are rendered; dangerous content such as `<script>` is stripped. The title renders as an `<h3>` heading and the description as an `<h5>` heading (hidden when `description` is empty). `editHomeButton` is the text of the built-in Edit View button and `editCardsButton` is the text of the built-in Edit Cards button (both win over any `buttonsSettings` text).

### What is NOT translated

The dashboard does **not** translate the remaining consumer-supplied strings — those are passed through verbatim because the consumer already controls them:

- `customActions[].text` / `tooltip`
- `config.buttonsSettings` `icon` / `design` (the built-in button **texts** come from `i18n.editHomeButton` and `i18n.editCardsButton`)
- Card `label`s shown in the Edit Cards dialog list

Translate these in your application before passing them to the dashboard — typically alongside the same language switch that swaps the `i18n` input, by reassigning `cardCatalog`.

---

## Initial loading

A dashboard whose card catalog is still being fetched has nothing useful to show: the grid is empty, so without a busy state it renders the "your home is empty" message and then rearranges itself the moment the data lands. The `loading` input covers that window.

```html
<mfp-dashboard
  [cardCatalog]="cardCatalog()"
  [savedLayout]="savedLayout()"
  [loading]="catalogPending()"
/>
```

**Set `loading` until `cardCatalog` has arrived.** A placement whose `id` is not in the catalog is dropped on the next save, so a save before the catalog arrives would drop every card from the user's layout.

While `loading` is `true`:

- the **entire dashboard body** — topbar, sections and the card grid — is wrapped in a `ui5-busy-indicator`, so the page shows one spinner rather than a spinner per card, and the chrome behind it is inert;
- the [empty state](#empty-state) is **suppressed**, because a home that has not finished loading must not claim to be empty. It reappears the moment `loading` clears, if no `addable` card is on the dashboard;
- **Edit and Save do nothing**: the Edit View and Edit Home buttons, `saveEdit()` and the Save button of the unsaved-changes dialog are ignored.

`loading` is entirely consumer-driven — the dashboard never sets it. Bind it to whatever represents your fetch (`resource().isLoading()`, an RxJS flag, `el.loading = true` from plain JS) and clear it when the data arrives _or_ when it fails; a rejected request that leaves `loading` stuck at `true` leaves a spinner up forever.

### `loadingDelay` — the one-second grace period

Showing a spinner for a request that returns in 80 ms is worse than showing nothing: the user sees a flash. `loadingDelay` (default `1000`) is the grace period between `loading` turning `true` and the busy state becoming visible. The timer starts when `loading` flips and is **cancelled** if it clears first, so a fast load leaves the page completely untouched — which is exactly the "if load takes longer than one second → busy indicator" behaviour.

Be precise about what this knob is, because two neighbouring ideas are often confused with it:

| Concept                  | What it does                                                     | Provided here                                                                                     |
| ------------------------ | ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| **Delay before showing** | Waits N ms before painting; cancelled if the load finishes first | **Yes** — this is `loadingDelay`                                                                  |
| Minimum display time     | Once shown, keeps the spinner up for at least N ms               | No. The indicator disappears as soon as `loading` turns `false`                                   |
| Timeout                  | Gives up and shows an error after N ms                           | No. The indicator stays up as long as `loading` is `true`; error handling belongs to the consumer |

`ui5-busy-indicator` ships a `delay` property with the same intent, and the obvious implementation would be to hand `loadingDelay` straight to it. The dashboard deliberately does not: UI5 keys its content dimming (`:host([active]) ::slotted(*) { opacity: … }`) off `active` rather than off the elapsed timer, so delegating would grey the whole dashboard out the instant `loading` flipped — flashing on precisely the fast loads the delay exists to hide. The indicator is therefore given `delay="0"` and the dashboard owns the timing, which is also why the two delays cannot compound.

The consequence worth knowing: **nothing at all changes on screen during the grace period** — no dimming, no reserved space, no spinner. The only immediate effect of `loading` is the empty-state suppression above, which is deliberate, because showing "your home is empty" for half a second is a wrong statement rather than a slow one.

Set `loadingDelay` to `0` to paint immediately (useful in tests and visual regression runs), or raise it if your backend is reliably fast and you want an even quieter UI.

### Web-component consumers

Both inputs accept the attribute forms a non-Angular consumer would reach for, as well as properties:

```html
<mfp-wc-dashboard loading loading-delay="500"></mfp-wc-dashboard>
```

```js
const el = document.querySelector('mfp-wc-dashboard');
el.loading = true;
fetchCardCatalog()
  .then((cardCatalog) => (el.cardCatalog = cardCatalog))
  .finally(() => (el.loading = false));
```

### Accessibility

The busy indicator blocks pointer and keyboard interaction with the content it covers and carries UI5's own accessible "Loading" title. That title comes from the UI5 message bundle and follows the UI5 language configuration — it is **not** part of the dashboard's [`DashboardTranslations`](#translated-keys) contract, so there is no `i18n` key to override for it.

---

## Empty state

When no card with **`addable: true`** is on the dashboard, the editable dashboard renders an empty state: an illustration, `i18n.emptyStateTitle`, `i18n.emptyStateDescription`, and an **Edit Home** button.

**`addable` cards count inside sections too.** An `addable` card hides the empty state regardless of its `sectionId`. Cards with `addable: false`, such as app-provided section cards, do not count, so they can remain visible above the empty state.

The button is shown only when `config.editable` is `true` and the dashboard is **not** already in edit mode — in edit mode the toolbar's Edit Cards button already covers the same action. Pressing it enters edit mode **and** opens the [EditCardsDialog](#editcardsdialog) in one step, so a user starting from an empty home lands directly on the card picker instead of an empty grid.

The empty state stays visible in edit mode until an `addable` card is added. It disappears when the first one is added, including to a section, and returns when the last one is removed.

The message is centered in the available area below the header and sections. Give the dashboard host a height (for example, `height: 100%` inside a container with a defined height) to center it within a full-height page.

### Swapping the illustration

The artwork is applied as a `background-image`, resolved from the `--mfp-dashboard-empty-image` custom property:

```css
.mfp-dashboard__empty-illustration {
  background-image: var(--mfp-dashboard-empty-image, url('<built-in default>'));
}
```

The built-in default is SAP's **NoApplications** TNT scene illustration (from `@ui5/webcomponents-fiori`), inlined as a data URI with the **Horizon light** palette baked in. It is baked rather than referenced because SAP ships those SVGs with `var(--sapContent_Illustrative_*)` fills, and CSS custom properties do not resolve inside an SVG loaded through `url()` — only inside an SVG inlined into the document.

That means the default does not follow the active theme. Consumers running anything other than Horizon light should override the variable, scoped by the host's theme marker — the same pattern as [`--mfp-dashboard-background`](#backgroundimageurl--dashboard-background-image):

```css
html.sapUiTheme-sap_horizon_dark #my-dashboard {
  --mfp-dashboard-empty-image: url('/assets/no-applications-dark.svg');
}
```

Set it to `none` to render the empty state without any artwork.

---

## EditCardsDialog

The `EditCardsDialog` component (`mfp-edit-cards-dialog`) is rendered inside the dashboard when edit mode is active and the user clicks the **Edit Cards** toolbar button. It lists the catalog cards with `addable: true` as toggle switches — cards already on the dashboard start toggled on. Cards of removed sections are not listed.

The cards not yet on the dashboard are listed first, followed by the cards already on it. Both groups are sorted by label (the component name when a card has no label), collated in the current UI5 language. The grouping follows `addedCardsIds`, so toggling a switch does not move its row while the dialog is open.

### Inputs

| Input           | Type           | Default     | Description                                                |
| --------------- | -------------- | ----------- | ---------------------------------------------------------- |
| `cardCatalog`   | `CardConfig[]` | `[]`        | Catalog cards. The dialog lists those with `addable: true` |
| `addedCardsIds` | `Set<string>`  | `new Set()` | IDs of cards currently on the dashboard                    |
| `open`          | `boolean`      | `false`     | Controls dialog visibility                                 |

### Outputs

| Output      | Payload                                      | Description                                          |
| ----------- | -------------------------------------------- | ---------------------------------------------------- |
| `confirm`   | `{ added: CardConfig[]; removed: string[] }` | Emits the diff when the user clicks **Save**         |
| `cancelled` | `void`                                       | Emits when the user clicks **Cancel** or presses Esc |

---

## Unsaved-changes guard

When the user enters edit mode and starts changing the layout — toggling cards, dragging tiles, resizing, removing sections — the dashboard surfaces three independent confirmation paths so unsaved work is never lost silently. Only layout changes count: reassigning `cardCatalog`, `sections` or `i18n`, for example on a language switch, never opens a dialog.

1. **Edit-bar Cancel** — clicking the Cancel button on the in-page edit toolbar with unsaved changes opens the [`DiscardChangesDialog`](#discardchangesdialog) (two buttons: Discard / Cancel).
2. **Closing the tab / typing a new URL** — a `beforeunload` listener triggers the browser's native generic confirmation prompt. Browsers do **not** allow custom HTML or button labels here; it's a security boundary, not a design choice.
3. **In-app navigation** — when the host app routes the user to a different page (Angular Router, Luigi, plain `<a href>`, history popstate, anything), the dashboard exposes a public method that opens a custom three-button popup ([`UnsavedChangesDialog`](#unsavedchangesdialog)) and resumes navigation only on Save or Discard.

The first two are wired automatically as soon as `<mfp-dashboard>` is mounted — no consumer code is required. The third needs one line of glue per navigation hook the host app uses.

### `dashboard.requestNavigation(proceed)` — the integration API

The dashboard library is **framework-independent**: it does not import `@angular/router`, `@luigi-project/client`, or any other navigation framework. Instead, the consumer app calls a single method on the dashboard instance from inside whatever navigation hook it has, and lets the dashboard decide whether to allow, queue, or drop the navigation:

```ts
const proceeded: boolean = dashboard.requestNavigation(() => {
  // Your real navigation logic. Anything goes — router.navigateByUrl,
  // LuigiClient.linkManager().navigate, window.location.href = ...
});
```

Behaviour:

| Dashboard state    | What `requestNavigation` does                                                                        | Return value |
| ------------------ | ---------------------------------------------------------------------------------------------------- | ------------ |
| No unsaved changes | Calls `proceed()` synchronously. The host can navigate immediately.                                  | `true`       |
| Unsaved changes    | Opens `UnsavedChangesDialog` and stores `proceed` as a pending callback. Host **must NOT** navigate. | `false`      |

If the user picks…

| Button in `UnsavedChangesDialog` | What the dashboard does                                                                                              |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| **Save**                         | Persists changes (emits `saved`), exits edit mode, then runs the queued `proceed()` callback.                        |
| **Discard**                      | Reverts to the snapshot taken on entering edit mode, exits edit mode, then runs the queued `proceed()` callback.     |
| **Cancel**                       | Closes the popup and **drops** the pending callback. The user stays on the page in edit mode with their work intact. |

A second `requestNavigation()` call while a request is already pending replaces the older callback — Cancel always means "stay here", so losing the older queued navigation is the right outcome.

### Wiring examples

The same `requestNavigation()` works from any navigation entry point. Typical wirings:

#### Angular Router (`CanDeactivate` guard)

```ts
import { CanDeactivateFn } from '@angular/router';
import { Dashboard } from '@openmfp/ngx';

export const unsavedDashboardChangesGuard: CanDeactivateFn<{
  dashboard: Dashboard;
}> = (component, _current, _snapshot, nextState) => {
  const proceeded = component.dashboard.requestNavigation(() => {
    // The dashboard already decided we may go — just navigate.
    location.assign(nextState.url);
  });
  // Return `true` to allow Angular's own pending navigation through; return
  // `false` to block it (the dashboard's dialog will resume navigation later).
  return proceeded;
};
```

Attach the guard to the route, and expose the dashboard as a `viewChild` on the page component:

```ts
@Component({
  imports: [Dashboard],
  template: `<mfp-dashboard #dashboard ... />`,
})
export class DashboardPage {
  dashboard = viewChild.required(Dashboard);
}
```

#### Luigi navigation listener

```ts
import LuigiClient from '@luigi-project/client';

LuigiClient.addNavigationListener((event) => {
  const proceeded = dashboard.requestNavigation(() => {
    LuigiClient.linkManager().navigate(event.params.path);
  });
  // Block Luigi's default navigation when we've queued the dialog.
  return !proceeded;
});
```

#### Plain link / button click

```ts
linkEl.addEventListener('click', (e) => {
  e.preventDefault();
  dashboard.requestNavigation(() => {
    window.location.href = linkEl.href;
  });
});
```

#### Web-component consumers

Because `<mfp-wc-dashboard>` is the same Angular component wrapped as a custom element, the method is reachable on the DOM node:

```js
const dashboardEl = document.querySelector('mfp-wc-dashboard');
const proceeded = dashboardEl.requestNavigation(() => {
  history.pushState(null, '', '/next');
});
```

### Showing your own dialog instead

The built-in `UnsavedChangesDialog` covers the common case (Save / Discard / Cancel). If the host app needs a different look, copy, or behaviour, the dashboard exposes the primitives so you can replace the popup entirely:

1. Track the unsaved-changes state via the `unsavedChangesChange` output.
2. While it is `true`, suppress the navigation, render your own dialog (any framework, any styling), and based on the user's choice call one of:
   - `dashboard.saveEdit()` — persist (fires the `saved` event) and exit edit mode.
   - The dashboard does not currently expose a public `discardEdit()` method. The simplest way to discard from outside is `dashboard.cancelEdit()` — it opens `DiscardChangesDialog` if there are unsaved changes; you can then drive `confirmDiscard()` programmatically. If you want to discard without any popup at all, prefer skipping the in-app navigation and relying on `requestNavigation()` instead.
3. If you do want to keep the dashboard in charge of the popup but swap the **dialog UI only**, you can hide the default dialog by overriding its CSS in your shadow-DOM-piercing stylesheet and rendering your own component bound to `unsavedNavDialogOpen()`, then calling `onUnsavedNavSave()`, `onUnsavedNavDiscard()`, or `onUnsavedNavCancel()` from your buttons. The handlers are the same ones the built-in dialog uses, so behaviour stays consistent.

In practice the recommended path is option 1 — drive everything through `requestNavigation()` and let the dashboard's built-in popup handle it. Reach for the lower-level signals only when your visual requirements demand it.

### What the user sees

#### Browser-level (closing tab, typing URL)

The browser's native generic prompt — wording is fixed by the browser:

> _Leave site? Changes you made may not be saved._

This fires only while `hasUnsavedChanges()` is true; the listener is removed when the dashboard is destroyed.

#### In-app navigation — `UnsavedChangesDialog`

Three-button popup driven by `requestNavigation()`:

- Header: "Unsaved Changes" (`<ui5-title>`; the dialog uses `state="Critical"` for the accent — there is no icon)
- Body: "You are leaving this page. Save or discard the changes to proceed. This action cannot be undone."
- Buttons: **Save** (Emphasized) / **Discard** (Transparent) / **Cancel** (Transparent)

#### Edit-bar Cancel — `DiscardChangesDialog`

Two-button popup shown when the user clicks the Cancel button on the in-page edit toolbar with unsaved changes:

- Header: "Discard Changes" (`<ui5-title>`; the dialog uses `state="Critical"` for the accent — there is no icon)
- Body: "Discard the changes? This action cannot be undone."
- Buttons: **Discard** (Emphasized) / **Cancel** (Transparent)

---

## DiscardChangesDialog

`<mfp-discard-changes-dialog>` — confirmation popup the dashboard pops when the user clicks Cancel on the edit-bar with unsaved changes. It is rendered automatically by `<mfp-dashboard>` and is not part of the public API — the tag and API below document the dashboard's internal behaviour.

### Inputs

| Input  | Type      | Default | Description                |
| ------ | --------- | ------- | -------------------------- |
| `open` | `boolean` | `false` | Controls dialog visibility |

### Outputs

| Output      | Payload | Description                                                                |
| ----------- | ------- | -------------------------------------------------------------------------- |
| `confirm`   | `void`  | Emits when the user clicks **Discard**                                     |
| `cancelled` | `void`  | Emits when the user clicks **Cancel** or closes the dialog (Esc / overlay) |

---

## UnsavedChangesDialog

`<mfp-unsaved-changes-dialog>` — three-button popup the dashboard pops when an in-app navigation is intercepted via `requestNavigation()`. Like `DiscardChangesDialog`, it is rendered automatically by `<mfp-dashboard>` and is not part of the public API.

### Inputs

| Input  | Type      | Default | Description                |
| ------ | --------- | ------- | -------------------------- |
| `open` | `boolean` | `false` | Controls dialog visibility |

### Outputs

| Output      | Payload | Description                                                                |
| ----------- | ------- | -------------------------------------------------------------------------- |
| `save`      | `void`  | Emits when the user clicks **Save**                                        |
| `discard`   | `void`  | Emits when the user clicks **Discard**                                     |
| `cancelled` | `void`  | Emits when the user clicks **Cancel** or closes the dialog (Esc / overlay) |

---

## Configuration types

### `DashboardConfig`

```ts
interface DashboardConfig {
  /** Optional dashboard title; overridden by `i18n.title` when that is provided. */
  title?: string;
  /** Optional dashboard description; overridden by `i18n.description` when that is provided. */
  description?: string;
  /** Optional; when omitted the host falls back to the CSS variable
   *  `--mfp-dashboard-background` (default `none`). */
  backgroundImageUrl?: string;
  buttonsSettings?: DashboardButtonsSettings;
  editable?: boolean;
  editButtonFirst?: boolean;
  zFlow?: {
    cardHeight: number;
    defaultCardSize: 's' | 'm' | 'l' | 'xl' | 'xxl';
  };
}
```

The dashboard title and description resolve with the following precedence, highest first:

1. **`i18n.title` / `i18n.description`** — when the `i18n` input supplies them (this is what language switching drives; see [Localization](#localization)).
2. **`config.title` / `config.description`** — the optional fields above, used when `i18n` does not supply the corresponding string.
3. **Built-in English defaults** (`EN_DEFAULTS`) — when neither is set.

Use `config.title` / `config.description` for a fixed, non-localized header; use `i18n` when the header must change with the active language (it takes priority over `config`).

#### `backgroundImageUrl` — dashboard background image

The dashboard host element's `background-image` is resolved in this order:

1. **`config.backgroundImageUrl`** — when set, it is applied directly as
   `url(<backgroundImageUrl>)`. Use this for a single, fixed background.
2. **`--mfp-dashboard-background`** — when `backgroundImageUrl` is omitted, the
   host falls back to `background-image: var(--mfp-dashboard-background, none)`.
   This lets the consumer drive the background from CSS instead of TypeScript —
   for example to vary it by theme, or to show no background at all.

Because the fallback is a CSS custom property, a consumer can bind the
background to the active theme without any per-theme JavaScript. Set the
variable on (or above) the dashboard element and scope it by the host's theme
marker; leave it unset (or `none`) for themes that should have no background,
such as the high-contrast themes:

```css
/* light / dark artwork per theme, no background for high-contrast themes */
html.sapUiTheme-sap_horizon #my-dashboard {
  --mfp-dashboard-background: url('/assets/dashboard-bg-light.png');
}
html.sapUiTheme-sap_horizon_dark #my-dashboard {
  --mfp-dashboard-background: url('/assets/dashboard-bg-dark.png');
}
html.sapUiTheme-sap_horizon_hcw #my-dashboard,
html.sapUiTheme-sap_horizon_hcb #my-dashboard {
  --mfp-dashboard-background: none;
}
```

`background-size` is auto-derived from the image's natural height only when
`config.backgroundImageUrl` is set; with the CSS-variable path it defaults to
`100% auto`.

#### `zFlow` — reflow layout mode

Providing `zFlow` switches the loose-card grid from the default free-placement engine to the **z-flow engine**. It changes two things fundamentally: how cards are ordered, and how they are sized.

**Keyboard navigation.** Keyboard navigation is available only when `zFlow` is configured and the dashboard is in edit mode. The default GridStack engine does **not** support dashboard keyboard navigation. Only loose cards participate; section cards are not keyboard-navigable.

In edit mode, focus stays on the GridStack card item rather than moving into the card content. The card content is inert while editing, while the card's remove button remains available. The focused card uses the same inner-surface border styling as hover; depending on the registered card, that border comes from the card's own SAP tile styles or from [`--mfp_cardBorder`](#css-variable-contract).

| Shortcut                                   | Action                                                                           |
| ------------------------------------------ | -------------------------------------------------------------------------------- |
| `Shift + ArrowRight` / `Shift + ArrowLeft` | Grow / shrink the card to the next / previous card size available on the page.   |
| `Ctrl + ArrowLeft` / `Ctrl + ArrowRight`   | Move the card left / right within the z-flow order.                              |
| `Ctrl + ArrowUp` / `Ctrl + ArrowDown`      | Move the card to the adjacent row while preserving the closest column.           |
| `Ctrl + Home` / `Ctrl + End`               | Move the card to the start / end of its current row.                             |
| `Meta + ArrowLeft` / `Meta + ArrowRight`   | Move the card to the start / end of its current row (for macOS-style modifiers). |

The shortcuts are exposed through `aria-keyshortcuts` on each keyboard-navigable loose card. Other modifier combinations, including `Alt`, are ignored.

**What z-flow is.** In z-flow the loose cards are a single **linear list**, not a set of free (x, y) coordinates. The grid only _renders_ that list left-to-right, then wraps to the next row and continues left-to-right — the reading path traces a `Z`, hence the name (it has nothing to do with CSS `z-index`). The card's position is its index in the list:

```text
list:  [A, B, C, D, E, F]      4 columns:   [A] [B] [C] [D]
                                            [E] [F]
```

**How drag & drop reorders.** Dragging a card does not drop it at arbitrary pixels — it picks a **new index in the list**. The card is removed from its old index, inserted at the new one, and every card in between shifts by one; the grid then re-packs from the updated list with **no gaps left behind**. Because the source of truth is the order (not coordinates), the same list reflows correctly at any column count — resizing the viewport never changes the saved order, only how many cards fit per row.

```text
drag F between C and D  →  list becomes [A, B, C, F, D, E]

before            after
[A] [B] [C]       [A] [B] [C]
[D] [E] [F]       [F] [D] [E]
```

**Page sizes and columns.** The z-flow grid picks its column count from the width of the whole page (the viewport, the same width CSS media queries use), not from the width of the dashboard itself:

| Page size | Page width     | Columns |
| --------- | -------------- | ------- |
| S         | 0 – 599 px     | 4       |
| M         | 600 – 1023 px  | 8       |
| ML        | 1024 – 1279 px | 12      |
| L         | 1280 – 1439 px | 12      |
| XL        | 1440 – 1679 px | 16      |
| XXL       | 1680 – 1919 px | 20      |
| XXXL      | ≥ 1920 px      | 20      |

The page sizes, their width ranges and column counts are those of the SAPUI5 [`sap.ui.layout.cssgrid.ResponsiveColumnLayout`](https://github.com/SAP/openui5/blob/master/src/sap.ui.layout/src/sap/ui/layout/cssgrid/ResponsiveColumnLayout.js), the grid the SAP BTP cockpit home page cards follow.

**Card sizes.** A loose card is sized by [`CardConfig.size`](#cardconfig) — `'s'`, `'m'`, `'l'`, `'xl'` or `'xxl'` — not by `w`. The size maps to a column span per page size:

| Card size | Page S | Page M | Page ML | Page L | Page XL | Page XXL | Page XXXL |
| --------- | ------ | ------ | ------- | ------ | ------- | -------- | --------- |
| `s`       | 4      | 4      | 4       | 4      | 4       | 4        | 4         |
| `m`       | 4      | 6      | 8       | 8      | 6       | 6        | 6         |
| `l`       | 4      | 8      | 10      | 10     | 10      | 10       | 10        |
| `xl`      | 4      | 8      | 12      | 12     | 12      | 12       | 12        |
| `xxl`     | 4      | 8      | 12      | 12     | 16      | 20       | 20        |

When the page size changes, every loose card takes the span of its size on the new page and the z-flow order is re-packed, so a card keeps its size across page sizes. A loose card whose placement and catalog entry set no `size` gets `zFlow.defaultCardSize`, also when it is added through the Edit Cards dialog. `w`, `minW` and `maxW` are ignored for loose cards in z-flow.

**Snapped resize.** Resizing a card in edit mode — with the resize handle or with `Shift + ArrowRight` / `Shift + ArrowLeft` — snaps only to the distinct spans of the five card sizes on the current page. On page L, for example, the steps are 4, 8, 10 and 12 columns, because `xl` and `xxl` both span 12. The card cannot grow past the right edge of the grid, and on page S, where every size spans all 4 columns, it cannot be resized at all. After a resize, the card's placement takes the size it snapped to, and `saveEdit()` reports `size` for every loose card in the `saved` layout. When several sizes share the span, the card keeps its current size if that is one of them; otherwise it takes the smallest of them. Section cards are not affected by `size`.

**Card gap.** Loose cards in z-flow sit `1rem` apart, horizontally and vertically, like the cards of the ResponsiveColumnLayout grid: every loose card is inset by `0.5rem` on each side, and the grid is shifted so that the outer edges of the cards stay aligned with the dashboard header and the section cards. Setting [`--mfp_cardContainerPadding`](#css-variable-contract) replaces the inline inset, and with it the horizontal gap, for every card, z-flow included.

**Current sizes in the DOM.** In z-flow the dashboard exposes the active sizes as data attributes, so a card can read them from its own DOM ancestors:

| Attribute           | Element                                      | Values                                     |
| ------------------- | -------------------------------------------- | ------------------------------------------ |
| `data-page-size`    | `.mfp-dashboard` (`data-testid="dashboard"`) | `s`, `m`, `ml`, `l`, `xl`, `xxl`, `xxxl`   |
| `data-page-columns` | `.mfp-dashboard` (`data-testid="dashboard"`) | column count of the page: 4, 8, 12, 16, 20 |
| `data-card-size`    | the GridStack item of every loose card       | `s`, `m`, `l`, `xl`, `xxl`                 |
| `data-card-columns` | the GridStack item of every loose card       | column span of the card on the page        |

For example, `element.closest('[data-card-size]')?.getAttribute('data-card-size')`. All four attributes are updated in place when the page size changes or the card is resized.

**Fixed card height.** Every loose card is forced to a fixed height — `cardHeight` sets `h`, `maxH`, and `minH` on each loose card (section cards keep their own heights; to give the cards without an `h` one height, use [`SectionConfig.cardsHeight`](#cardsheight--one-height-for-every-card-in-the-section)).

```ts
const config: DashboardConfig = {
  zFlow: {
    cardHeight: 30, // each loose card is 30 rows (300 px) tall
    defaultCardSize: 'm', // loose cards without a `size` are medium
  },
};
```

### `DashboardButtonSettings`

Controls the appearance of the two built-in toolbar buttons. Both fields accept a `Partial<ButtonSettings>` that is **merged on top of the defaults** — any property you omit keeps its default value.

```ts
interface DashboardButtonsSettings {
  editViewButton?: Partial<ButtonSettings>;
  editCardsButton?: Partial<ButtonSettings>;
}
```

| Button            | Default `icon`    | Default `design` | Default `tooltip` | Default `text`        |
| ----------------- | ----------------- | ---------------- | ----------------- | --------------------- |
| `editViewButton`  | `action-settings` | `Transparent`    | `Edit View`       | _(empty — icon only)_ |
| `editCardsButton` | _(none)_          | `Default`        | _(none)_          | `Edit Cards`          |

**Example — text-only buttons without icons:**

```ts
const config: DashboardConfig = {
  editable: true,
  buttonsSettings: {
    editViewButton: {
      text: 'Edit View',
      icon: '',
      design: 'Default',
      tooltip: '',
    },
    editCardsButton: {
      text: 'Edit Cards',
      icon: '',
      design: 'Emphasized',
      tooltip: '',
    },
  },
};
```

The compact toolbar (viewport width < 726 px) collapses all actions into an overflow menu, opened by a secondary (`Default` design) button with the `overflow` icon. The Edit View menu item always uses the configured `icon` and falls back to the text `'Edit View'` when no `text` override is set.

#### Toolbar button order — `editButtonFirst`

By default the **Edit View** button is rendered _after_ all `customActions` (in both the normal toolbar and the compact overflow menu). Set `editButtonFirst: true` on the `DashboardConfig` to flip that order so Edit View is rendered _before_ the custom actions:

```ts
const config: DashboardConfig = {
  editable: true,
  editButtonFirst: true,
};

// customActions is a separate input, not part of config:
const customActions: ButtonSettings[] = [
  { action: 'export', text: 'Export', icon: 'download' },
  { action: 'share', text: 'Share', icon: 'share' },
];
```

```html
<mfp-dashboard [config]="config" [customActions]="customActions" />
```

| `editButtonFirst` | Resulting toolbar order      |
| ----------------- | ---------------------------- |
| `false` (default) | _custom actions_ → Edit View |
| `true`            | Edit View → _custom actions_ |

The flag has no effect when `editable` is `false` (the Edit View button is not rendered at all). In the compact overflow menu, the menu separator between Edit View and the custom actions is only inserted when there is at least one custom action to separate from.

### `ButtonSettings`

Used both for `customActions` entries and as the override type for `DashboardButtonSettings`.

```ts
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
```

### `SectionConfig`

```ts
interface SectionConfig {
  id: string;
  w?: number;
  cardsHeight?: number;
  title?: string;
  editable?: boolean;
}
```

When the user removes a section, its `id` is stored in `removedSections` of the [saved layout](#dashboardlayout-and-cardplacement), and the section stays hidden for that user. A section with `editable: false` has no remove button, and its cards have none either.

#### `cardsHeight` — one height for every card in the section

By default each card in a section sizes itself from its own `h` or, when it declares none, from its content, so a section holding cards from different sources ends up with a ragged set of heights. Setting `cardsHeight` on the section gives one row span to every card that does not set its own height:

- A card that declares no `h` takes the section value instead of sizing to its content.
- A card with a numeric `h` keeps it — a height the card sets itself wins over the section.
- A card with `h: 'auto'` sizes to its content — see [`h: 'auto'`](#h-auto--a-card-that-follows-its-content).
- Leave `cardsHeight` unset (the default) to keep the per-card behaviour.

Like `CardConfig.h`, the value is a row span where one row is 10 px by default (`--row-height`), so `cardsHeight: 30` renders a card without `h` 300 px tall.

```ts
const sections: SectionConfig[] = [
  { id: 'ras', title: 'Recently accessed services', w: 12, cardsHeight: 30 },
];

const flags = { shownByDefault: true, addable: false };

const cardCatalog: CardConfig[] = [
  {
    id: 'a',
    sectionId: 'ras',
    w: 3,
    h: 10,
    component: 'mfp-wc-visited-service-card',
    ...flags,
  }, // rendered 100 px tall — its own h
  {
    id: 'b',
    sectionId: 'ras',
    w: 3,
    h: 'auto',
    component: 'mfp-wc-visited-service-card',
    ...flags,
  }, // as tall as its content
  {
    id: 'c',
    sectionId: 'ras',
    w: 3,
    component: 'mfp-wc-visited-service-card',
    ...flags,
  }, // rendered 300 px tall — the section's cardsHeight
];
```

Only the height is affected — each card's `w`, `x` and `y` are still its own, so a card that pins a row start with `y` keeps that start and only its span changes.

`cardsHeight` is **presentational**: the `saved` layout stores only the `id` of section cards, so dropping `cardsHeight` returns the section to per-card heights at any time.

> **Changed behaviour:** before `h: 'auto'` was added, `cardsHeight` also overrode a numeric `h`. A section that mixes `cardsHeight` with per-card `h` values now renders those cards at their own height.

Cards with a fixed height are told the pixel height of the tile they land in, so a card that can adapt to it does. `DeclarativeTableCard` uses this to fit its table to the tile and scroll the rows rather than paint over the next section — see [`contentHeight`](./declarative-table-card.md#fit-the-declarativetablecard-into-a-fixed-height-slot-with-contentheight). The dashboard measures the tile and sets the `contentHeight` property on the mounted element; components that do not declare that input are left untouched. A card that sizes to its content — `h: 'auto'`, or no `h` in a section without `cardsHeight` — gets no `contentHeight`.

#### `h: 'auto'` — a card that follows its content

A card in a section with `h: 'auto'` measures its own content and keeps its row span in sync with it, so it follows data arriving, filtering, and different content on each load. The section grows and shrinks with it. Use it for cards whose height is not known in advance, such as "Recently accessed services":

```ts
const cardCatalog: CardConfig[] = [
  {
    id: 'ras',
    sectionId: 'services',
    w: 12,
    h: 'auto',
    component: 'mfp-wc-visited-service-card',
    shownByDefault: true,
    addable: false,
  },
];
```

- The span is rounded up to whole rows of the section grid (`--row-height` plus the grid's `row-gap`), so the card can end up to one row taller than its content.
- The content needs a natural height. Content that only stretches to fill its card (`height: 100%` with nothing inside giving it height) collapses in auto mode.
- Table cards get no `contentHeight`, so they render all their rows and the card grows to fit instead of scrolling inside a fixed box.
- The card starts at the height of its loading state and grows once the data arrives, so expect the layout to shift once on load.
- Cards side by side in the same row each take their own height, so a row can be uneven.
- In a section without `cardsHeight`, a card that omits `h` behaves the same as `h: 'auto'`. Set `'auto'` explicitly to keep a card at its content height in a section with `cardsHeight`.
- `h: 'auto'` applies to section cards only. A loose card treats it as if `h` were omitted.
- The `saved` layout stores only the `id` of section cards, so the height always comes from the catalog entry.

This is the section-level counterpart of [`zFlow.cardHeight`](#zflow--reflow-layout-mode), which does the same thing for **loose** cards. The two are independent: `zFlow.cardHeight` never reaches section cards, and `cardsHeight` never reaches the loose-card grid.

### `CardConfig`

```ts
interface CardConfig {
  id: string;
  w?: number; // expressed in number of columns up to 12
  h?: number | 'auto'; // expressed in hypothetical number of rows, where a row is 10px high, so the value of 27 translates to 270px; 'auto' sizes a section card to its content
  x?: number;
  y?: number;
  maxH?: number;
  maxW?: number;
  minH?: number;
  minW?: number;
  sectionId?: string;
  size?: 's' | 'm' | 'l' | 'xl' | 'xxl'; // z-flow loose cards only, see zFlow
  component: string;
  type?: 'wc' | 'angular' | 'sap-ui';
  componentInputs?: Record<string, unknown>;
  label?: string; // also the title and accessible name with componentTemplate
  componentTemplate?: CardTemplateConfig; // see Card template
  shownByDefault: boolean; // shown until the user removes it, see Card catalog and saved layout
  addable: boolean; // listed in Edit Cards and removable
}
```

For sections, `w` controls the column span while height is determined by the section content.
For cards, `w` and `h` control the rendered grid span. A section card without `h` takes the section's [`cardsHeight`](#cardsheight--one-height-for-every-card-in-the-section) when it sets one and otherwise sizes to its content, and a section card with [`h: 'auto'`](#h-auto--a-card-that-follows-its-content) sizes to its content. The dashboard does not enable GridStack's `sizeToContent` behaviour, so the configured `h` is retained until the user resizes the card in edit mode. In a catalog entry, `x`, `y`, `w`, `h` and `size` are the default placement. When edit mode is saved, the `saved` layout holds `x`, `y`, `w`, a numeric `h` and `size` of every **loose** card (those without a `sectionId`). Section cards are laid out by their section and are stored by `id` only. `minH`/`minW` and `maxH`/`maxW` set hard resize bounds enforced by the grid — the user cannot drag a card below the minimum or above the maximum size in edit mode.

`component` and `type` work together to determine how the card is rendered:

| `type`      | Render strategy                                                        |
| ----------- | ---------------------------------------------------------------------- |
| `'wc'`      | Creates a custom element tag; sets `componentInputs` as DOM properties |
| omitted     | Same as `'wc'`                                                         |
| `'angular'` | Looks up the Angular registry; warns and renders nothing if not found  |
| `'sap-ui'`  | Mounts via `window.sap.ui.require` + `ComponentContainer`              |

Angular registry support intentionally accepts only single element selectors such as `mfp-visited-service-card`. Attribute selectors like `[my-card]`, class selectors like `.my-card`, and comma-separated selectors are rejected because dashboard card configs use `component` as a tag-like key.

### `DashboardLayout` and `CardPlacement`

`DashboardLayout` is what `saved` emits and what `savedLayout` takes. It holds ids and numbers only.

```ts
interface DashboardLayout {
  version: 1;
  cards: CardPlacement[]; // the cards on the dashboard, in order
  removed: string[]; // ids of shownByDefault cards the user removed
  removedSections: string[]; // ids of sections the user removed
}

interface CardPlacement {
  id: string; // id of a cardCatalog entry
  x?: number; // loose cards only
  y?: number;
  w?: number;
  h?: number;
  size?: 's' | 'm' | 'l' | 'xl' | 'xxl';
}
```

A placement value that is omitted falls back to the catalog entry. Section placements hold only `id`. For how the dashboard combines the layout with the catalog, see [Card catalog and saved layout](#card-catalog-and-saved-layout).

### `toDashboardLayout` — convert a stored 2.x payload

```ts
function toDashboardLayout(
  saved: DashboardSavedPayload2x,
  current: { cardCatalog: CardConfig[]; sections: SectionConfig[] },
): DashboardLayout;
```

Turns a `{ sections, cards }` payload stored from a 2.x `saved` event into a `DashboardLayout`. Exported from `@openmfp/ngx` and `@openmfp/webcomponents/dashboard`. See [Migrating to 3.0.0](./migration-3.0.md#5-convert-stored-2x-payloads) for what it decides and a `localStorage` example.

## Usage with SAP UI5 components

Cards with `type: 'sap-ui'` are rendered using the SAP UI5 `ComponentContainer` API. `window.sap.ui.require` must be available on the page (loaded via the SAP UI5 bootstrap script) before the dashboard renders.

`component` must be the SAP UI5 component name passed as `name` to `ComponentContainer`. `componentInputs` are forwarded as `settings` to the container constructor.

```ts
const cardCatalog: CardConfig[] = [
  {
    id: 'sap-component-card',
    component: 'my.namespace.Component',
    type: 'sap-ui',
    w: 6,
    h: 20,
    componentInputs: {
      env: 'production',
    },
    shownByDefault: true,
    addable: true,
  },
];
```

If `window.sap` is not available when the card is rendered, an error is logged and the card host element is left empty.

Give the card `componentTemplate` to have the dashboard draw its frame and header — the card's Component then implements `onCardSearch(query)` and `onCardAction(key)`; see [Card template](#card-template--componenttemplate).

> **Do not pass strings containing `{` `}` in `componentInputs`.** UI5 parses string settings with curly braces as binding syntax, so a value like `'You clicked "{0}"'` becomes a binding and never reaches the property. Format such texts before passing them, or pass them inside an object (`object` / `object[]` properties are not parsed). Header texts in `componentTemplate` are not affected.

---

## Test IDs

All interactive elements carry `data-testid` attributes for reliable E2E targeting. See [docs/test-ids.md](./test-ids.md) for the full naming convention.

> **Shadow DOM caveat:** The three dialogs (`EditCardsDialog`, `DiscardChangesDialog`, `UnsavedChangesDialog`) use `ViewEncapsulation.ShadowDom`, so their `data-testid` elements live inside a shadow root. A plain `getByTestId()` / `document.querySelector('[data-testid=…]')` will **not** reach them — you must first query the dialog's host element and then pierce its `shadowRoot` (or use a testing tool that traverses shadow boundaries).

### Main component

| Element                             | `data-testid`                        | Notes                                                        |
| ----------------------------------- | ------------------------------------ | ------------------------------------------------------------ |
| Root container                      | `dashboard`                          |                                                              |
| Busy indicator                      | `dashboard-busy`                     | Always present; active while `loading` is true               |
| Title                               | `dashboard-title`                    | Present when `i18n.title` is non-empty                       |
| Description                         | `dashboard-description`              | Present when `i18n.description` is non-empty                 |
| Edit-cards button                   | `dashboard-edit-cards-btn`           | Visible in edit mode                                         |
| Compact menu toggle                 | `dashboard-toolbar-menu-btn`         | Compact toolbar mode only                                    |
| Compact dropdown menu               | `dashboard-toolbar-menu`             |                                                              |
| Edit-view menu item                 | `dashboard-action-edit-view`         | Inside compact menu when `config.editable` is true           |
| Custom action (menu item or button) | `dashboard-action-{action}`          | `action` = `customAction.action`                             |
| Edit-view button                    | `dashboard-edit-view-btn`            | Full toolbar                                                 |
| Empty state                         | `dashboard-empty-state`              | No `addable` card on the dashboard; editable and not loading |
| Empty-state illustration            | `dashboard-empty-state-illustration` |                                                              |
| Empty-state title                   | `dashboard-empty-state-title`        |                                                              |
| Empty-state description             | `dashboard-empty-state-description`  |                                                              |
| Empty-state Edit Home button        | `dashboard-empty-state-edit-btn`     | Present when `config.editable` is true and not in edit mode  |
| Grid                                | `dashboard-grid`                     |                                                              |
| Save button                         | `dashboard-save-btn`                 | Visible in edit mode                                         |
| Cancel button                       | `dashboard-cancel-btn`               | Visible in edit mode                                         |

### DashboardCard

| Element       | `data-testid`                | Notes                           |
| ------------- | ---------------------------- | ------------------------------- |
| Card root     | `dashboard-card-{id}`        | `id` = `card.id`                |
| Remove button | `dashboard-card-{id}-remove` | Edit mode, `addable` cards only |

A card with `componentTemplate`, and the fallback card of a card without `component`, contains the [CardTemplate test IDs](./card-template.md#cardtemplate-test-ids-data-testid) (`card-template`, `card-template-title`, `card-template-search`, …). Scope them by the card root.

### DashboardSection

| Element       | `data-testid`                   | Notes                                   |
| ------------- | ------------------------------- | --------------------------------------- |
| Section root  | `dashboard-section-{id}`        | `id` = `section.id`                     |
| Remove button | `dashboard-section-{id}-remove` | Edit mode, `section.editable !== false` |
| Section title | `dashboard-section-{id}-title`  | Present when `section.title` is set     |

### EditCardsDialog

| Element       | `data-testid`                      | Notes                    |
| ------------- | ---------------------------------- | ------------------------ |
| Dialog        | `dashboard-edit-cards-dialog`      |                          |
| Card row      | `dashboard-edit-cards-row-{id}`    | `id` = catalog card `id` |
| Toggle switch | `dashboard-edit-cards-switch-{id}` |                          |
| Save button   | `dashboard-edit-cards-save-btn`    |                          |
| Cancel button | `dashboard-edit-cards-cancel-btn`  |                          |

### DiscardChangesDialog

| Element        | `data-testid`                           |
| -------------- | --------------------------------------- |
| Dialog         | `dashboard-discard-changes-dialog`      |
| Confirm button | `dashboard-discard-changes-confirm-btn` |
| Cancel button  | `dashboard-discard-changes-cancel-btn`  |

### UnsavedChangesDialog

| Element        | `data-testid`                           |
| -------------- | --------------------------------------- |
| Dialog         | `dashboard-unsaved-changes-dialog`      |
| Save button    | `dashboard-unsaved-changes-save-btn`    |
| Discard button | `dashboard-unsaved-changes-discard-btn` |
| Cancel button  | `dashboard-unsaved-changes-cancel-btn`  |
