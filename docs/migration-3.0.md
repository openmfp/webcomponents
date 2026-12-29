# Migrating to 3.0.0

In 3.0.0 the dashboard takes one list of every card the app offers, `cardCatalog`, and the user's layout, `savedLayout`. The two lists `cards` and `availableCards` are gone. Every host that sets `cards` or `availableCards`, or stores what `saved` emits, has to change code.

> **Breaking changes**
>
> - `cards` and `availableCards` are removed. Use `cardCatalog` and `savedLayout`.
> - `CardConfig.shownByDefault` and `CardConfig.addable` are required.
> - `saved` emits a `DashboardLayout` instead of `{ sections, cards }`.
> - `sections` is input-only. `cardsChange` and `sectionsChange` are gone, and reading `el.cards` no longer returns the live state.
> - Section cards take their content from `cardCatalog`. Section cards that are not in the catalog are no longer rendered.
> - Edit and Save are blocked while `loading` is `true`.

The full API is described in [Dashboard](./dashboard.md), and the rules in [Card catalog and saved layout](./dashboard.md#card-catalog-and-saved-layout).

## 1. Update both packages

Update `@openmfp/webcomponents` and `@openmfp/ngx` to `3.0.0` together. They are released in lockstep at the same version.

```sh
npm install @openmfp/ngx@3.0.0 @openmfp/webcomponents@3.0.0
```

## 2. Merge the two lists into `cardCatalog`

`cardCatalog` lists every card the app offers, in sections and in the grid. Build it from your 2.x `cards` and `availableCards`:

| 2.x                                                             | 3.0.0                                                                                                                        |
| --------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Entry in `cards`                                                | Catalog entry with `shownByDefault: true`. Its `x`, `y`, `w`, `h` and `size` become the default placement.                   |
| Entry only in `availableCards`                                  | Catalog entry with `shownByDefault: false, addable: true`.                                                                   |
| Entry in both                                                   | One entry: content from the `availableCards` entry, placement from the `cards` entry, `shownByDefault: true, addable: true`. |
| Section card the app supplies (for example "Recently accessed") | Catalog entry with `shownByDefault: true, addable: false`.                                                                   |

Angular, 2.x:

```ts
cards: CardConfig[] = [
  {
    id: 'recent-service-card',
    sectionId: 'favorites',
    component: 'mfp-visited-service-card',
    type: 'angular',
    w: 6,
    h: 2,
  },
  {
    id: 'pods-card',
    component: 'mfp-wc-declarative-table-card',
    x: 0,
    y: 0,
    w: 12,
    h: 5,
  },
];

availableCards: CardConfig[] = [
  {
    id: 'pods-card',
    label: 'Pods',
    component: 'mfp-wc-declarative-table-card',
    componentInputs: { header: 'Pods' },
  },
  {
    id: 'service-status-card',
    label: 'Service Status',
    component: 'mfp-service-status-card',
    type: 'angular',
    w: 4,
    h: 2,
  },
];
```

```html
<mfp-dashboard
  [sections]="sections"
  [cards]="cards"
  [availableCards]="availableCards"
/>
```

Angular, 3.0.0:

```ts
cardCatalog: CardConfig[] = [
  {
    id: 'recent-service-card',
    sectionId: 'favorites',
    component: 'mfp-visited-service-card',
    type: 'angular',
    w: 6,
    h: 2,
    shownByDefault: true,
    addable: false,
  },
  {
    id: 'pods-card',
    label: 'Pods',
    component: 'mfp-wc-declarative-table-card',
    componentInputs: { header: 'Pods' },
    x: 0,
    y: 0,
    w: 12,
    h: 5,
    shownByDefault: true,
    addable: true,
  },
  {
    id: 'service-status-card',
    label: 'Service Status',
    component: 'mfp-service-status-card',
    type: 'angular',
    w: 4,
    h: 2,
    shownByDefault: false,
    addable: true,
  },
];
```

```html
<mfp-dashboard [sections]="sections" [cardCatalog]="cardCatalog" />
```

Web component, 2.x:

```js
el.sections = sections;
el.cards = cards;
el.availableCards = availableCards;
```

Web component, 3.0.0:

```js
el.sections = sections;
el.cardCatalog = cardCatalog;
```

Setting `cards` or `availableCards` on `<mfp-wc-dashboard>` in 3.0.0 logs an error that names the new properties.

## 3. Set both flags on every entry

`shownByDefault` and `addable` are required, so TypeScript reports every entry that misses one.

- **`shownByDefault: true`** shows the card to users who have no saved layout, and to users whose saved layout neither places nor removes it nor removes its section.
- **`addable: true`** lists the card in the Edit Cards dialog and gives it a remove button. With `addable: false` the card has no remove button.

`shownByDefault: false, addable: false` describes a card that no user can get, so the dashboard warns about it in dev mode.

## 4. Pass the stored layout as `savedLayout`

Stop passing the stored payload as `cards`. Pass the stored layout as `savedLayout`, or nothing when the user has none.

Angular, 2.x:

```html
<mfp-dashboard [cards]="storedCards ?? defaultCards" ... />
```

Angular, 3.0.0:

```html
<mfp-dashboard [cardCatalog]="cardCatalog" [savedLayout]="savedLayout" ... />
```

Web component, 2.x:

```js
el.cards = stored?.cards ?? defaultCards;
```

Web component, 3.0.0:

```js
el.cardCatalog = cardCatalog;
el.savedLayout = storedLayout ?? null;
```

## 5. Convert stored 2.x payloads

Layouts your users saved with 2.x are `{ sections, cards }` objects. Convert each one with `toDashboardLayout(stored, { cardCatalog, sections })` when you read it, and write the result back so the conversion runs once per user.

A 3.0.0 `DashboardLayout` has `version: 1`, and a 2.x payload has no `version`. A full `localStorage` example:

```ts
import {
  CardConfig,
  DashboardLayout,
  DashboardSavedPayload2x,
  SectionConfig,
  toDashboardLayout,
} from '@openmfp/ngx';

function readLayout(
  key: string,
  cardCatalog: CardConfig[],
  sections: SectionConfig[],
): DashboardLayout | null {
  const raw = localStorage.getItem(key);
  if (!raw) return null;
  const stored = JSON.parse(raw) as DashboardLayout | DashboardSavedPayload2x;
  if ('version' in stored) return stored;
  const layout = toDashboardLayout(stored, { cardCatalog, sections });
  localStorage.setItem(key, JSON.stringify(layout));
  return layout;
}
```

`toDashboardLayout` and `DashboardSavedPayload2x` are also exported from `@openmfp/webcomponents/dashboard`:

```js
import { toDashboardLayout } from '@openmfp/webcomponents/dashboard';
```

That module is the `mfp-wc-dashboard.js` bundle, so importing it also registers `<mfp-wc-dashboard>`.

What the conversion decides:

- Every stored card becomes a placement, in stored order. Loose cards keep `x`, `y`, `w`, a numeric `h` and `size`; section cards keep only their `id`.
- **Catalog cards with `shownByDefault: true` that the stored payload lacks count as removed.** In 2.x the user didn't see them either, because the stored `cards` list was the whole dashboard. To show such a card to these users anyway, give it a new `id`.
- Sections in `sections` that the stored payload lacks count as removed.
- Stored cards that are no longer in the catalog are kept. The dashboard doesn't render them and drops them on the next save.

## 6. Store what `saved` emits as it is

`saved` emits a `DashboardLayout`: card ids, positions and sizes, and the ids of removed cards and sections. It holds no texts and no functions, so `JSON.stringify` stores it without loss.

Angular, 2.x:

```ts
onSaved(event: { sections: SectionConfig[]; cards: CardConfig[] }) {
  localStorage.setItem(key, JSON.stringify(event));
}
```

Angular, 3.0.0:

```ts
onSaved(layout: DashboardLayout) {
  localStorage.setItem(key, JSON.stringify(layout));
}
```

Web component, 3.0.0:

```js
el.addEventListener('saved', (event) => {
  localStorage.setItem(key, JSON.stringify(event.detail));
});
```

Passing the layout back as `savedLayout` after a save is optional. The dashboard keeps the saved layout until `savedLayout` changes, also when you later reassign `cardCatalog`, `sections` or `i18n`, for example on a language change.

## 7. On a language change, reassign the configuration only

Reassign `cardCatalog`, and `sections` and `i18n` when they hold texts, built in the new language. Never rebuild the layout from `el.cards`. The layout holds no texts, so it doesn't change, and the user keeps unsaved edits when the language changes during edit mode.

Web component, 2.x:

```js
el.cards = el.cards.map((card) => ({ ...card, label: t(card.id) }));
el.availableCards = buildAvailableCards(language);
```

Web component, 3.0.0:

```js
el.cardCatalog = buildCardCatalog(language);
el.sections = buildSections(language);
el.i18n = buildTranslations(language);
```

## 8. Remove reads of the live state

Reading `el.cards` returns `undefined` in 3.0.0, and `cardsChange` and `sectionsChange` are not emitted. Remove code that reads them. To keep the layout, store what `saved` emits (step 6).

## 9. Set `loading` until `cardCatalog` has arrived

A placement whose `id` is not in the catalog is dropped on the next save. A save before the catalog arrives would therefore drop every card. While `loading` is `true`, the dashboard blocks Edit and Save, so set it until the catalog is there.

Angular:

```html
<mfp-dashboard
  [cardCatalog]="cardCatalog()"
  [savedLayout]="savedLayout()"
  [loading]="catalogPending()"
/>
```

Web component:

```js
el.loading = true;
fetchCardCatalog()
  .then((cardCatalog) => (el.cardCatalog = cardCatalog))
  .finally(() => (el.loading = false));
```

## 10. Retire a card by deleting it from `cardCatalog`

Delete the entry from `cardCatalog`. The card disappears for every user, and the next save drops it from their stored layout.

## What you get

- **New cards reach users who saved before.** A new catalog entry with `shownByDefault: true` appears for every user who hasn't removed it.
- **Labels, inputs and section titles always follow the configuration.** Content comes from `cardCatalog` and `sections`, never from the stored layout.
- **Stored layouts are small.** They hold ids and numbers only.
