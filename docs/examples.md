# Examples

Run these commands from your project directory. Replace the sample package names, asset paths and versions with your own published values.

## Documentation only

```bash
npm create @blcklab/principia@latest -- . --title "My Project" --config-only
```

This creates configuration and local schema files without starter Markdown.

## CSS library

```bash
npm create @blcklab/principia@latest -- . --playground css --package @blcklab/edencss --package-version 1.0.1 --asset-path dist/edencss.css
```

Edit the starter HTML and CSS, then add another example:

```bash
npm create @blcklab/principia@latest -- . --add-example buttons --example-label "Buttons" --group Components
```

## JavaScript library

```bash
npm create @blcklab/principia@latest -- . --playground module --module-mode hybrid
```

The CLI uses local package metadata. Edit `main.js` to call your package and return the result you want readers to see.

## Interactive widget

```bash
npm create @blcklab/principia@latest -- . --playground dom
```

Use `index.html` for your markup and `main.js` to initialize the widget. Select a browser-compatible module entry with `--asset-path` if needed.

## Custom locations

```bash
npm create @blcklab/principia@latest -- . --playground module --manifest config/playground.json --examples-root examples/playground
```

The generated configuration points to the custom manifest. Example paths and schema references are set by the CLI.

## Separate documentation repository

```bash
npm create @blcklab/principia@latest -- . --source acme/public-docs --project "My Project"
```

Replace `acme/public-docs` with a public repository containing the actual documentation. No starter Markdown is generated in this mode.

## Configuration samples

The repository includes three JSON examples:

- [Basic](../examples/basic.json): title, pages and theme.
- [Multi-root](../examples/multi-root.json): navigation across several folders.
- [Complete](../examples/complete.json): external source, branding, versions and Playground settings.

Use these as references rather than copying their schema paths verbatim. The sample schema paths are relative to the `examples/` folder in this repository.
