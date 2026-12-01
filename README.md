# Create Principia

A zero-dependency initializer that adds Principia documentation, convention-based playgrounds, and new examples to an existing repository.

## Fastest setup

Run this inside a JavaScript or CSS library:

```bash
npm create @blcklab/principia@latest -- . --playground auto
```

The initializer reads the local `package.json` and detects:

- npm package name
- current package version
- CSS, browser ESM, or explicit interactive DOM adapter
- published stylesheet or module entry
- a safe plugin id and display label

It does not add a dependency to the target project. Generated code opens in Principia’s lightweight Yuirinx-highlighted Playground editor.

## Folder-based examples

A CSS package generates normal editable files:

```text
.principia/
├── playground.json
└── playground/
    └── <plugin>/
        └── examples/
            └── starter/
                ├── index.html
                └── style.css
```

A browser module package generates:

```text
.principia/
├── playground.json
└── playground/
    └── <plugin>/
        └── examples/
            └── starter/
                └── main.js
```


An interactive DOM package created with `--playground dom` generates:

```text
.principia/
├── playground.json
└── playground/
    └── <plugin>/
        └── examples/
            └── starter/
                ├── index.html
                ├── style.css
                └── main.js
```

Add another example with the initializer:

```bash
npm create @blcklab/principia@latest -- . --add-example buttons
```

For sidebar metadata:

```bash
npm create @blcklab/principia@latest -- . \
  --add-example buttons \
  --group Components \
  --order 20
```

The command detects the existing plugin adapter. CSS examples receive only `index.html`; `style.css` remains optional. Module examples receive `main.js`. DOM examples receive `index.html`, `style.css`, and `main.js`. Principia discovers immediate child directories automatically and shows multiple examples in a desktop sidebar or mobile drawer. Each example has a shareable URL.

Optional navigation metadata can be added to `playground.json` without repeating file paths:

```json
{
  "examples": [
    { "id": "starter", "label": "Starter", "group": "Getting Started", "order": 10 },
    { "id": "buttons", "label": "Buttons", "group": "Components", "order": 20 }
  ]
}
```

One-example plugins stay full-width and do not show unnecessary navigation.

### CSS conventions

```text
example-name/
├── index.html    required
├── style.css     optional
└── example.json  optional metadata
```

### Module conventions

```text
example-name/
├── main.js       required
├── controls.json optional generated controls
└── example.json  optional mode/output metadata
```


### DOM conventions

```text
example-name/
├── index.html    required body fragment
├── main.js       required run({ module, inputs }) export
├── style.css     optional
├── controls.json optional
└── example.json  optional viewport and presentation metadata
```

DOM examples run in a fresh `sandbox="allow-scripts"` opaque-origin iframe on every Run and Reset. They can use the preview's `window` and `document`, but cannot access Principia's parent DOM or storage, open popups, navigate the parent, submit forms, download files, or make arbitrary network requests. The package API is injected as `module`; editable code does not use bare imports.

## Try examples from documentation

When the initializer creates new starter documentation and a Playground together, the generated `docs/index.md` includes a code fence that runs the exact visible snippet:

````markdown
```html playground
<section class="container section">...</section>
```
````

Principia adds **Try in Playground** beside Copy. The exact snippet opens in a focused editor and preview drawer without navigating away from the documentation. Existing documentation is never rewritten; add the bare `playground` marker manually to any supported HTML, CSS, or JavaScript fence you want readers to test.

## Safe existing-project behavior

The initializer validates package and Playground inputs before writing files. Existing JSON configuration is merged only when it is valid; malformed `principia.config.json` files stop the command with a non-zero exit instead of leaving a partially generated setup. Generated JSON files use atomic replacement.

## Existing documentation

The initializer safely adds the Playground entry to an existing `principia.config.json` without replacing its documentation settings:

```bash
npm create @blcklab/principia@latest -- . --playground auto
```

When an existing Principia config is found, starter Markdown files are not created.

For repositories created before the Principia rename, the initializer also recognizes `scriptoria.config.json` and `.scriptoria/playground.json`. It updates those legacy files in place instead of creating duplicate Principia configuration. New repositories always use the Principia filenames.

## Explicit adapter

```bash
npm create @blcklab/principia@latest -- . --playground css
npm create @blcklab/principia@latest -- . --playground module
npm create @blcklab/principia@latest -- . --playground dom
```

Override detected package metadata:

```bash
npm create @blcklab/principia@latest -- . \
  --playground css \
  --package @blcklab/edencss \
  --package-version 1.0.1 \
  --asset-path dist/edencss.css
```

## npm version behavior

The local exact `package.json#version` is used by default for reproducible examples.

To always follow the npm `latest` dist-tag:

```bash
npm create @blcklab/principia@latest -- . \
  --playground auto \
  --package-version latest
```

Principia accepts exact semantic versions and `latest`. Version ranges remain rejected.

### Synchronize an existing manifest before release

After updating the local package version, synchronize every Playground plugin that uses the same npm package:

```bash
npm create @blcklab/principia@latest -- . --sync-package-version
```

The command reads `package.json#name` and `package.json#version`, updates only matching `asset.version` fields in the configured Playground manifest (default `.principia/playground.json`), and writes the manifest atomically.

Override the value explicitly when needed:

```bash
npm create @blcklab/principia@latest -- . \
  --sync-package-version \
  --package-version latest
```

For manifests containing several unrelated packages, select one plugin:

```bash
npm create @blcklab/principia@latest -- . \
  --sync-package-version \
  --plugin-id secondary-plugin \
  --package-version 2.1.0
```

Recommended release flow:

```bash
npm version 2.1.0 --no-git-tag-version
npm create @blcklab/principia@latest -- . --sync-package-version
git add package.json package-lock.json .principia/playground.json
git commit -m "release: v2.1.0"
git tag v2.1.0
git push origin main --tags
```

Principia's documentation version selector then loads the manifest from `v2.1.0`, which points to npm package `2.1.0`.

## Module layout

The default folder-based module example opens `main.js` in editable mode.

```bash
npm create @blcklab/principia@latest -- . \
  --playground module \
  --module-mode hybrid
```

Use read-only code:

```bash
npm create @blcklab/principia@latest -- . \
  --playground module \
  --read-only-code
```

Non-default mode settings are stored in the example folder’s optional `example.json`.

## Documentation only

```bash
npm create @blcklab/principia@latest -- .
```

This creates a small automatic-navigation configuration and starter Markdown under `docs/`.

## Default documentation theme

New configurations include the core `principia` theme:

```json
{
  "appearance": {
    "theme": "principia"
  }
}
```

Choose a premium Kireix preset while generating the configuration:

```bash
npm create @blcklab/principia@latest -- . --theme kireix-aurora
```

Show all first-party ids:

```bash
npm create @blcklab/principia@latest -- --list-themes
```

Core ids are `principia`, `graphite`, `ocean`, and `forest`. Premium Kireix ids begin with `kireix` and require the Principia deployment to install and register `@blcklab/kireix`.

For an existing valid configuration, `--theme kireix-verdant` updates only `appearance.theme` and preserves the remaining documentation and Playground settings. Without an explicit `--theme`, existing theme settings are left untouched.

Remote URLs and package names are not accepted as theme ids. Repository configuration selects only a theme already registered by the Principia host.

## Other options

```bash
# Select a premium Kireix theme
npm create @blcklab/principia@latest -- . --theme kireix-oceanic

# Custom docs folder
npm create @blcklab/principia@latest -- . --root guide

# Multi-root docs
npm create @blcklab/principia@latest -- . --roots docs,notes,changelog

# Custom examples location
npm create @blcklab/principia@latest -- . \
  --playground auto \
  --examples-root examples/playground

# Override the schema host
npm create @blcklab/principia@latest -- . \
  --schema-base http://localhost:5173/schemas/v0.22

# Full option list
npx @blcklab/create-principia@latest --help
```

## Configuration schemas

New configurations use the bundled Principia v0.22 JSON Schemas, copied into `.principia/schemas/v0.22/` as needed. Commit these files with your configuration. Editor validation does not require access to the Principia application repository. The Playground schema reference is relative to the manifest, including custom manifest paths.

To use a verified hosted schema endpoint instead, pass `--schema-base <url>`. The CLI does not fetch it or copy local schemas in that mode. Existing configurations and their `$schema` values are preserved unless you explicitly replace them with `--force`.

To migrate an existing repository without replacing its configuration, copy the matching schema files from this package's `schemas/v0.22/` into `.principia/schemas/v0.22/` and edit only the `$schema` references. For example, use `./.principia/schemas/v0.22/principia.schema.json` in the root config and `./schemas/v0.22/playground.schema.json` in `.principia/playground.json`. Adjust relative paths for custom manifests. Do not overwrite conflicting schema files.

`$schema` is an optional editor hint. Principia validates configuration independently at runtime.

## Safety

- Existing example files are skipped unless `--force` is supplied.
- Existing Principia documentation settings are preserved.
- Only the trusted built-in `css`, `module`, and `dom` adapters are generated.
- Exact npm versions are the default.
- `latest` must be selected explicitly.
- Version ranges and arbitrary adapter URLs are rejected.
- No runtime dependency is added to the target repository.

## Scaffold secure HTML module output

For packages that return static visual HTML:

```bash
npm create @blcklab/principia@latest -- . \
  --playground module \
  --output html \
  --output-field html
```

This writes output metadata on the generated manifest example and creates a browser-safe starter runner that returns an HTML field plus structured data. The Principia host sanitizes the HTML and renders it only in a dedicated no-script iframe.

Add another HTML example later:

```bash
npm create @blcklab/principia@latest -- . \
  --add-example colored-ascii \
  --plugin-id sumijs \
  --output html \
  --output-field html
```

`--output-field` accepts one top-level property name. It does not support nested dot paths. HTML scaffolding is available only for module adapters.


## Universal runtime imports

Add an additional browser ESM package to an existing module or DOM plugin:

```bash
npm create @blcklab/principia@latest -- . \
  --add-import renderer \
  --import-package @blcklab/renderer \
  --import-version 1.2.0 \
  --import-path dist/index.js
```

The generated manifest exposes the module through `imports.renderer`. CSS plugins are rejected and no framework-specific behavior is added.

## Maintaining existing repositories

See [Maintenance and compatibility](docs/maintenance.md) for custom manifest paths, repeated initialization, safe package version synchronization, and legacy Scriptoria repositories. The default schema contract remains Principia v0.22.
