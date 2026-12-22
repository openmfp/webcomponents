# OpenMFP Web Components Library

A modern Angular 22 web components library with declarative UI components built on the latest signal-based APIs.

![Build Status](https://github.com/openmfp/webcomponents/actions/workflows/pipeline.yaml/badge.svg)

## ✨ Features of the OpenMFP Web Components Library

- **Angular 22**: Built with the latest Angular features and signal-based APIs. The Angular peer dependencies are `^22.0.0`, and the Angular CLI and build devDependencies are `22.2.x`.
- **Web Components Ready**: The components can be exported as native web components through Angular Elements.
- **Declarative UI**: An intuitive, generic UI component.
- **Vitest Testing**: A fast, modern testing framework.
- **TypeScript**: Full type safety with strict mode.
- **Tree-Shakeable**: ES modules keep the bundle size small.

## 🚀 Getting Started with the OpenMFP Web Components Library

### Install the dependencies and build the OpenMFP Web Components Library

To install the dependencies and build the OpenMFP Web Components Library, run these commands in the repository:

```bash
# Install dependencies
npm install

# Build the library
npm run build
```

### Build the OpenMFP Web Components Library (once, watch mode, yalc)

Run `npm run build` to build the OpenMFP Web Components Library. The build stores its artifacts in the `dist/` directory.

The `npm run build:watch` script uses nodemon to run `npm run build && npm run yalc:publish` on changes. It rebuilds the library and publishes it to yalc for local testing. You can also run `npm run yalc:publish` on its own.

```bash
# Build once
npm run build

# Build in watch mode (for development); on every change, runs
# `npm run build && npm run yalc:publish` through nodemon
npm run build:watch

# Publish the build to yalc (for local testing)
npm run yalc:publish
```

### Run unit tests and coverage with Vitest in the OpenMFP Web Components Library

Run `npm run test` to run the unit tests of the OpenMFP Web Components Library with Vitest.

```bash
# Run tests once
npm test

# Run tests in watch mode
npm run test:watch

# Generate coverage report
npm run test:cov
```

### Run Storybook for the OpenMFP web components

Storybook is used to develop, document and visually test the OpenMFP web components in isolation. The stories live next to the components under `projects/ngx/**/stories/*.stories.ts`.

Storybook needs a `public/` directory in the repository root, which it serves as static files (`staticDirs` in `.storybook/main.ts`). This directory is not committed to the repository. `npm run build` creates it and copies the bundled web components `mfp-webcomponents.js` and `mfp-wc-dashboard.js` into it.

To run Storybook for the OpenMFP web components:

1. Create the `public/` directory in the repository root before you start Storybook, either with `mkdir public` or by running `npm run build`.
2. Start Storybook in development mode. The default port is 6006.

   ```bash
   npm run storybook
   ```

3. Open Storybook at [http://localhost:6006/](http://localhost:6006/).

### Build a static Storybook site for the OpenMFP web components

To build a static Storybook site for the OpenMFP web components, run this command. The output goes to `dist/storybook/`.

```bash
# Build a static Storybook site (output: dist/storybook/)
npm run build:storybook
```

### Lint, fix and format code with Prettier in the OpenMFP Web Components Library

To lint the code of the OpenMFP Web Components Library, fix linting issues, and format or check the formatting with Prettier, use these commands:

```bash
# Lint code
npm run lint

# Fix linting issues
npm run lint:fix

# Format code with Prettier
npm run format

# Check code formatting
npm run check-format
```

### Use the OpenMFP components as native web components (Angular Elements)

The OpenMFP components can be exported as native web components with Angular Elements, so they are framework-agnostic.

The npm package `@openmfp/webcomponents` contains the framework-agnostic custom-element bundles. It is built from `dist/webcomponents`. Use the `mfp-wc-*` tags from the table under "Available components: Angular tags, web component tags and documentation", for example `<mfp-wc-declarative-table>`.

## Available components: Angular tags, web component tags and documentation

The OpenMFP Web Components Library provides these components. Each one has an Angular tag and a web component tag:

| Angular tag                    | Web Component tag                 | Documentation                                                    |
| ------------------------------ | --------------------------------- | ---------------------------------------------------------------- |
| `<mfp-declarative-table>`      | `<mfp-wc-declarative-table>`      | [docs/declarative-table.md](docs/declarative-table.md)           |
| `<mfp-declarative-form>`       | `<mfp-wc-declarative-form>`       | [docs/declarative-form.md](docs/declarative-form.md)             |
| `<mfp-declarative-table-card>` | `<mfp-wc-declarative-table-card>` | [docs/declarative-table-card.md](docs/declarative-table-card.md) |
| `<mfp-data-fetch-table-card>`  | `<mfp-wc-data-fetch-table-card>`  | [docs/mfp-cards.md](docs/mfp-cards.md)                           |
| `<mfp-data-fetch-list-card>`   | `<mfp-wc-data-fetch-list-card>`   | [docs/mfp-cards.md](docs/mfp-cards.md#datafetchlist-card)        |
| `<mfp-dashboard>`              | `<mfp-wc-dashboard>`              | [docs/dashboard.md](docs/dashboard.md)                           |
| `<mfp-error-view>`             | `<mfp-wc-error-view>`             | [docs/error-view.md](docs/error-view.md)                         |

## Publishing and versioning of @openmfp/ngx and @openmfp/webcomponents

The OpenMFP Web Components repository publishes two npm packages from a single release:

| Package                  | Built from           | Contents                                             |
| ------------------------ | -------------------- | ---------------------------------------------------- |
| `@openmfp/ngx`           | `dist/ngx`           | The Angular library (components, directives, models) |
| `@openmfp/webcomponents` | `dist/webcomponents` | The framework-agnostic custom-element bundles        |

**The versions of the two packages are locked together.** The release workflow computes one version from the conventional-commit history and applies it to both packages before it publishes them. This means `@openmfp/ngx` and `@openmfp/webcomponents` always have the same version number.

The release workflow applies the version as follows:

- CI sets the version in the root `package.json`. The `dist/webcomponents/package.json` of `@openmfp/webcomponents` takes its version from the root `package.json`.
- For `@openmfp/ngx`, CI writes the version into `dist/ngx/package.json`, which is the build output. CI does not run `npm version` on `projects/ngx/package.json`.

The `version` fields committed in `package.json` and `projects/ngx/package.json` are placeholders. The published packages get the computed release version. Consumers can therefore install matching versions of the two packages without checking a compatibility table.

## Licensing of the OpenMFP Web Components Library

Copyright 2025 SAP SE or an SAP affiliate company and openMFP contributors. Please see our [LICENSE](LICENSE) for copyright and license information. Detailed information, including third-party components and their licensing and copyright information, is available [via the REUSE tool](https://api.reuse.software/info/github.com/openmfp/webcomponents).

## OpenMFP Web Components Library and the NeoNephos Foundation

The OpenMFP Web Components Library is part of the [NeoNephos Foundation](https://neonephos.org), a Linux Foundation Europe initiative.

<p align="center"><img alt="Bundesministerium für Wirtschaft und Energie (BMWE)-EU funding logo" src="https://apeirora.eu/assets/img/BMWK-EU.png" width="400"/></p>
