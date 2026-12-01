# Getting started

Create Principia adds the files needed to open your project in Principia. It does not install a documentation framework, publish your package or deploy a website.

## Set up your repository

Use Node.js 20.11 or newer. Open a terminal in your project and run:

```bash
npm create @blcklab/principia@latest -- .
```

The dot means the current directory. You can also pass a path to another project.

For a new configuration with the default documentation folder, the CLI creates:

```text
principia.config.json
.principia/schemas/v0.22/principia.schema.json
docs/index.md
docs/getting-started.md
docs/customization.md
```

If you already have Markdown files, keep them. The CLI skips existing files by default. If you already have a Principia configuration, it does not create starter Markdown.

## Add a Playground

For a package that publishes CSS or browser-compatible JavaScript:

```bash
npm create @blcklab/principia@latest -- . --playground auto
```

The CLI reads your package name, version and asset entry from `package.json`. Check that the asset is actually published and works in a browser. Use an explicit adapter if automatic detection picks the wrong one.

## Open your documentation

1. Edit `principia.config.json` and your Markdown as needed.
2. Commit and push the generated files, including the local schemas, to a public GitHub repository.
3. In Principia, enter `owner/repository` or paste its GitHub URL.

Your repository does not need a separate GitHub Pages deployment. Playground assets need to be available from the published npm package.

For configuration-only setup, add `--config-only`. If you need more than one documentation folder or a custom entry page, see [Configuration](configuration.md).

The commands in these guides target the stable release. Use `@next` for a published release candidate.
