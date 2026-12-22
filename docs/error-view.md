# ErrorView

`ErrorView` is a component of the `@openmfp/ngx` library that shows an error state. It shows a UI5 illustration, a title, a subtitle, optional projected content and optional action buttons. It has no texts, no status-code logic and no navigation of its own. The consumer decides what to show and what each button does.

| Item        | Value                                     |
| ----------- | ----------------------------------------- |
| Selector    | `<mfp-error-view>`                        |
| Web element | `<mfp-wc-error-view>`                     |
| Class       | `ErrorView`                               |
| Import      | `@openmfp/ngx`                            |
| Source      | `projects/ngx/declarative-ui/error-view/` |

---

## Illustrations and icons in ErrorView: import them from UI5

`ErrorView` (`@openmfp/ngx`) does not ship any illustration. The images come from `@ui5/webcomponents-fiori`, which is a peer dependency. The consumer imports each illustration it uses:

```ts
import '@ui5/webcomponents-fiori/dist/illustrations/NoEntries.js';
import '@ui5/webcomponents-fiori/dist/illustrations/tnt/UnsuccessfulAuth.js';
```

The value of `config.illustration` is the name of the imported module, for example `NoEntries`, `UnableToLoad` or `tnt/UnsuccessfulAuth`. The [UI5 illustrated message documentation](https://ui5.github.io/webcomponents/components/fiori/IllustratedMessage/) lists all names.

If an illustration was not imported, `ErrorView` does not draw it, but it still shows the texts and buttons. Import the illustration before the component renders it. A component that is already rendered does not pick up an illustration that is imported later.

Button icons in `ErrorView` work the same way. Import the icon from `@ui5/webcomponents-icons` before you use its name in a button's `icon` property.

### Custom illustrations in ErrorView without a build step: `window.mfpWebcomponents.registerIllustration`

A page that loads `mfp-webcomponents.js` with a `<script>` tag cannot import UI5 modules. To use its own image in `ErrorView`, such a page registers an SVG with `window.mfpWebcomponents.registerIllustration` and then uses the registered name in `illustration`. The bundle sets `window.mfpWebcomponents.registerIllustration` as soon as it loads.

`registerIllustration` is a thin wrapper around [`unsafeRegisterIllustration`](https://ui5.github.io/webcomponents/docs/advanced/using-custom-illustrations/#unsaferegisterillustration) from `@ui5/webcomponents-base`. It only splits the name into set and name and sizes the SVG. UI5 does the registration and renders the SVG.

```html
<script type="module" src="/mfp-webcomponents.js"></script>
<script type="module">
  const svg = await (await fetch('/assets/no-tenants.svg')).text();
  window.mfpWebcomponents.registerIllustration('myapp/NoTenants', { svg });

  document.getElementById('tenants').emptyState = {
    illustration: 'myapp/NoTenants',
    title: 'No tenants yet',
  };
</script>
```

Rules for custom illustrations registered with `registerIllustration`:

- The name has the format `set/Name`. Use your own set, such as `myapp`, so that the name does not clash with UI5 illustrations.
- `svg` needs a `viewBox`. The SVG is scaled to the four sizes that UI5 switches between depending on the available width: 320×240, 160×160, 128×128 and 45×45. To draw a size differently, pass `sceneSvg`, `dialogSvg`, `spotSvg` or `dotSvg`, each with its own `width` and `height`.
- The SVG is inserted as markup, so it can use the `--sapContent_Illustrative_*` CSS variables and follow the theme.
- **Warning:** Neither this wrapper nor UI5 sanitizes the SVG. Pass only SVG from a trusted source, such as your own assets. See the security warning and guidelines in the [UI5 custom illustrations documentation](https://ui5.github.io/webcomponents/docs/advanced/using-custom-illustrations/#unsaferegisterillustration).
- Register the illustration before the component shows it.

Pages with a build step can call `unsafeRegisterIllustration` from `@ui5/webcomponents-base/dist/asset-registries/Illustrations.js` directly. They can also call the safer, template-based `registerIllustration` from the same module, as described in the UI5 documentation linked above.

---

## Use ErrorView

### Use ErrorView in Angular with `<mfp-error-view>`

In Angular, import `ErrorView` from `@openmfp/ngx`, pass an `ErrorViewConfig` to `config` and handle `buttonClick`:

```ts
import { ErrorView, ErrorViewButton, ErrorViewConfig } from '@openmfp/ngx';
import '@ui5/webcomponents-fiori/dist/illustrations/UnableToLoad.js';

interface RetryButton extends ErrorViewButton {
  action: 'retry' | 'back';
}

@Component({
  selector: 'app-orders-error',
  imports: [ErrorView],
  template: `
    <mfp-error-view [config]="config" (buttonClick)="onButtonClick($event)" />
  `,
})
export class OrdersError {
  protected readonly config: ErrorViewConfig<RetryButton> = {
    illustration: 'UnableToLoad',
    title: 'Unable to load the orders',
    subtitle: 'Please try again later.',
    buttons: [
      { key: 'retry', label: 'Retry', design: 'Emphasized', action: 'retry' },
      { key: 'back', label: 'Back to overview', action: 'back' },
    ],
  };

  protected onButtonClick(button: RetryButton): void {
    // button is the object passed in `config.buttons`
  }
}
```

### Use ErrorView as a web component with `<mfp-wc-error-view>`

`<mfp-wc-error-view>` is the web component version of `ErrorView` and is part of `mfp-webcomponents.js`. Set `config` as a property and listen to the `buttonClick` event. The clicked button is in `event.detail`.

```html
<mfp-wc-error-view id="error"></mfp-wc-error-view>

<script type="module">
  import '@ui5/webcomponents-fiori/dist/illustrations/NoEntries.js';

  const error = document.getElementById('error');
  error.config = {
    illustration: 'NoEntries',
    title: 'Content not found',
    subtitle: 'The page you are looking for does not exist.',
    buttons: [{ key: 'back', label: 'Back to overview', route: '/overview' }],
  };
  error.addEventListener('buttonClick', (event) => {
    // event.detail is the clicked button: { key, label, route }
  });
</script>
```

The host page imports the illustration in its own code, as in the example above, before it sets `config`. UI5 keeps illustrations in a registry that all UI5 runtimes on the page share. Therefore an illustration that the host imports is available to the `<mfp-wc-error-view>` component inside the bundle.

---

## ErrorView API

### ErrorView input: `config`

| Input    | Type              | Default | Description                                                     |
| -------- | ----------------- | ------- | --------------------------------------------------------------- |
| `config` | `ErrorViewConfig` | —       | What the error view shows. Nothing is rendered until it is set. |

### `ErrorViewConfig` properties: illustration, title, subtitle and buttons of ErrorView

`ErrorViewConfig` is the type of the `config` input of `ErrorView` (`<mfp-error-view>` and `<mfp-wc-error-view>`).

| Property       | Type                | Default      | Description                                                                 |
| -------------- | ------------------- | ------------ | --------------------------------------------------------------------------- |
| `illustration` | `string`            | — (required) | Name of the UI5 illustration.                                               |
| `title`        | `string`            | —            | Title below the illustration, rendered as a level 1 heading.                |
| `subtitle`     | `string`            | —            | Text below the title.                                                       |
| `buttons`      | `ErrorViewButton[]` | —            | Action buttons below the texts, in the given order. Omit it for no buttons. |

`ErrorView` never shows the default texts of the UI5 illustration. If `title` or `subtitle` is not set, that text stays empty.

### Update the ErrorView config: pass a new config object

To change what `ErrorView` shows, pass a new `ErrorViewConfig` object to `config`. `ErrorView` does not pick up a change made inside the object that is already set, for example a change to a button's `disabled` property.

### ErrorView height and vertical centring

`ErrorView` takes the full height of its container, like the UI5 illustrated message it wraps. In a container with a definite height, the illustration, texts and actions are centred vertically. Otherwise the component is as high as its content.

### ErrorView output: `buttonClick`

| Output        | Payload           | Description                                                             |
| ------------- | ----------------- | ----------------------------------------------------------------------- |
| `buttonClick` | `ErrorViewButton` | The clicked button: the same object that was passed in `config.buttons` |

### `ErrorViewButton` properties: key, label, design, icon and disabled of ErrorView buttons

`ErrorViewButton` is the type of each entry in `config.buttons` of `ErrorView`.

| Property   | Type                                                                                    | Default         | Description                                                                                                    |
| ---------- | --------------------------------------------------------------------------------------- | --------------- | -------------------------------------------------------------------------------------------------------------- |
| `key`      | `string`                                                                                | — (required)    | Identifies the button. Used for its test id `error-view-button-{key}`; must be unique within `config.buttons`. |
| `label`    | `string`                                                                                | — (required)    | Button text.                                                                                                   |
| `design`   | `'Default' \| 'Positive' \| 'Negative' \| 'Transparent' \| 'Emphasized' \| 'Attention'` | `'Transparent'` | UI5 button design.                                                                                             |
| `icon`     | `string`                                                                                | —               | UI5 icon name shown before the label.                                                                          |
| `disabled` | `boolean`                                                                               | `false`         | Disables the button. A disabled button does not emit `buttonClick`.                                            |

An `ErrorViewButton` can carry any further properties, for example a route. `ErrorView` is generic over the button type, so in Angular `buttonClick` emits the button type `T` of `ErrorViewConfig<T>`.

### Projected content (slot) in ErrorView, shown between the texts and the buttons

`ErrorView` shows content placed inside the element below the texts and above the buttons. An example is a selector that the user has to fill in before a retry:

```html
<mfp-error-view [config]="config()" (buttonClick)="retry()">
  <app-namespace-select [(value)]="namespace" />
</mfp-error-view>
```

The content stays a child of the element and is shown through a slot, so the styles of the surrounding page or component still apply to it. `ErrorView` also picks up content that is added or removed later, on `<mfp-error-view>` and on `<mfp-wc-error-view>`.

---

## ErrorView test IDs

Each `ErrorView` button has the test id `error-view-button-{key}`, where `{key}` is the button's `key` from `config.buttons`. The full list of `ErrorView` test IDs is in [test-ids.md](./test-ids.md#errorview-test-ids-error-view-).
