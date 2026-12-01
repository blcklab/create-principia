# Maintain a Principia repository

Use `npm create @blcklab/principia@latest -- .` from your repository. Existing configuration and Markdown are preserved unless you explicitly request replacement. The CLI is dependency-free and does not publish or deploy your files.

## Choose the manifest

Maintenance commands use `--manifest` when explicitly provided, otherwise the path in the existing Principia (or legacy Scriptoria) configuration. If neither is available, the CLI uses `.principia/playground.json`, falling back to the existing `.scriptoria/playground.json` when appropriate. Existing legacy config filenames remain in place; there is no automatic migration or rename.

Running `--playground module` (or another adapter) again preserves an existing manifest and its example files. Use `--add-example` or `--add-import` to extend it. `--force` intentionally replaces generated configuration and files; review or commit your changes first. An explicit manifest path that conflicts with an existing config is rejected during non-force initialization.

## Add an example

```sh
npm create @blcklab/principia@latest -- . --add-example charts --example-label "Charts"
```

Custom `--examples-root` locations are registered using an explicit example directory when necessary. Repeating the command preserves an existing label unless you supply a new one. Existing explicit-source examples should be edited directly. Changing the output mode of an existing runner requires `--force` or a direct edit.

## Synchronize a version

```sh
npm create @blcklab/principia@latest -- . --sync-package-version
```

Only plugins matching the local package name (or `--package`) are updated. Use `--plugin-id` to select a different package deliberately. A single plugin is selected automatically only when no package name is available. Existing runtime imports are not changed by this operation.

## Custom documentation entry

```sh
npm create @blcklab/principia@latest -- . --root docs --entry guide/start.md
```

The initial file is created at `docs/guide/start.md`. Paths starting with `/` refer to the repository root. Existing configuration, `--config-only`, and external source initialization do not create starter Markdown.

The generator accepts the host's supported Markdown extensions (`.md`, `.markdown`, `.mdown`, `.mkdn`, `.mkd`). Paths with parent traversal or invalid portable filename characters are rejected. Run the CLI in a trusted repository; this is not a sandbox or a multi-file transaction.

## Schema references

New files reference versioned local schema copies by default. Existing files keep their current schema references. See the [schema guide](../README.md#configuration-schemas) for manual migration and hosted overrides. The initializer never replaces a differing local schema, even with `--force`.
