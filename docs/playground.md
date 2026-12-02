# Playground

A Playground lets readers try a published library directly from its documentation. The CLI prepares starter examples; you supply the actual library usage.

## Choose an adapter

```bash
npm create @blcklab/principia@latest -- . --playground auto
```

Automatic detection chooses CSS or module based on your package metadata. Choose explicitly when needed:

| Adapter | Use it for | Command option |
| --- | --- | --- |
| CSS | Stylesheets and visual examples | `--playground css` |
| Module | Browser ESM functions and structured results | `--playground module` |
| DOM | Interactive widgets that need a document | `--playground dom` |

For DOM examples, select `dom` explicitly. Verify that the package entry is browser-compatible ESM for module and DOM adapters. Use `--package`, `--package-version` and `--asset-path` to override detected metadata.

## Edit the example files

The default layout is `.principia/playground/<plugin>/examples/starter/`. The manifest is `.principia/playground.json`.

| Adapter | Required files | Optional files |
| --- | --- | --- |
| CSS | `index.html` | `style.css`, `example.json` |
| Module | `main.js` | `controls.json`, `example.json` |
| DOM | `index.html`, `main.js` | `style.css`, `controls.json`, `example.json` |

A CSS starter includes `style.css`, but additional CSS examples can use just `index.html`. Add examples with:

```bash
npm create @blcklab/principia@latest -- . --add-example buttons --group Components --order 20
```

Principia discovers immediate example directories. Use manifest metadata for labels, groups and ordering. Each example can be opened directly by its URL.

## Write a runner

Module runners export `run`, which receives the package API through `module`. Extra runtime packages are available through `imports`, and configured controls through `inputs`. For instance:

```js
export function run({ module }) {
  return { exports: Object.keys(module).sort() }
}
```

DOM runners also receive these arguments and can use the preview's `document` and `window`. Return a cleanup function for instances you create. Put your HTML body fragment in `index.html`.

The DOM preview runs in a fresh, isolated script-enabled iframe. It cannot access the parent page's DOM or storage, open popups, navigate the parent, submit forms, download files or make arbitrary network requests. Do not use bare imports in editable runners; use the injected module APIs.

## Editor and output options

Module examples open in editable mode by default. Use `--module-mode controls`, `--module-mode hybrid`, or `--read-only-code` as needed. Non-default settings may create `example.json`.

For a module that produces visual HTML, scaffold with:

```bash
npm create @blcklab/principia@latest -- . --playground module --output html --output-field html
```

Return an object with a top-level `html` string (or the field you specified). Dotted field paths are not supported. Principia sanitizes HTML output and displays it in a no-script iframe.

To add a browser ESM dependency to an existing module or DOM plugin:

```bash
npm create @blcklab/principia@latest -- . --add-import renderer --import-package @blcklab/renderer --import-version 1.2.0 --import-path dist/index.js
```

Replace the example package, version and entry with your own published dependency. Use it through `imports.renderer`. CSS plugins do not support these runtime imports.

## Let readers try a snippet

Add the `playground` marker to a supported HTML, CSS or JavaScript fence in your Markdown:

````markdown
```html playground
<p>Hello from the Playground.</p>
```
````

Principia displays **Try in Playground** for supported snippets. New CSS and module starter documentation includes a runnable snippet; existing Markdown is not rewritten.

See [Examples](examples.md) for more commands and [Maintenance](maintenance.md) for version synchronization.

## Local audio

Principia 0.23.2 and later support visitor-approved local audio in DOM examples.

For a new DOM Playground:

```bash
npm create @blcklab/principia@latest -- . --playground dom --local-audio
```

For an existing DOM plugin:

```bash
npm create @blcklab/principia@latest -- . --add-example local-music --local-audio
```

Use `--plugin-id` when selecting a particular plugin. The initializer sets `localAudio: true` and `autoRun: false`, installs the v0.23 Playground schema, and creates an HTML file picker, CSS and a native audio runner. It is a working browser-native starter, not a package-specific player integration. Replace the native audio element with your library's API as needed. The package must still expose a browser-compatible ESM entry and be accessible through the host's asset resolver.

Enable local audio in Principia, run the example and choose a file. The starter accepts one file up to 100 MiB, creates a temporary blob URL, and revokes it on replacement, clearing or disposal. It does not upload music, autoplay or enable remote streaming. Browser codec support varies. Only select files you trust the example and its imported code to read. Principia's sandbox is not a guarantee of file confidentiality against untrusted code.

Existing Playgrounds are not replaced automatically. Use a new example ID to avoid overwriting a runner. Ordinary examples retain their existing media policy.
