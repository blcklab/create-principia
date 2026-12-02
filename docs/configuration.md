# Configuration

`principia.config.json` tells Principia where your documentation lives and how to display it. You can edit the file directly after initialization.

## Documentation folders

Use a different folder instead of `docs/`:

```bash
npm create @blcklab/principia@latest -- . --root guide
```

Or create navigation from several folders:

```bash
npm create @blcklab/principia@latest -- . --roots docs,notes,changelog
```

Choose a custom starting page:

```bash
npm create @blcklab/principia@latest -- . --root docs --entry guide/start.md
```

The entry is relative to the documentation root. Prefix a path with `/` to make it repository-relative. The CLI creates `docs/guide/start.md` for the example above in a new project. Markdown extensions `.md`, `.markdown`, `.mdown`, `.mkdn` and `.mkd` are supported.

## Themes

```bash
npm create @blcklab/principia@latest -- . --theme graphite
```

The built-in themes are `principia`, `graphite`, `ocean` and `forest`. Kireix themes such as `kireix-aurora` are available when the Principia host registers them. A theme ID selects an existing host theme; it is not a URL or a package to download.

List the first-party theme IDs with:

```bash
npm create @blcklab/principia@latest -- --list-themes
```

An explicit `--theme` updates only the theme in an existing valid configuration. Without it, your current theme is preserved.

## Versions and project identity

Use `--ref` for a default branch, tag or commit. To configure a version selector, add `--version` once per version. A trailing `*` marks the default:

```bash
npm create @blcklab/principia@latest -- . --version "Current=main*" --version "1.0.0=v1.0.0"
```

Use actual refs from your repository. For branding, `--title`, `--description`, `--logo` and `--favicon` are available. Logo and favicon paths are relative to the docs root unless they begin with `/`.

To keep docs in a separate public repository, use `--source owner/repository`. Use `--project` and `--project-url` for the displayed project identity; the project URL may point to private code, but the documentation source must be public.

## Schema validation

The CLI copies the v0.22 JSON Schemas into `.principia/schemas/v0.22/` as needed. Keep these files in Git so your editor can validate the configuration locally.

The root config uses `./.principia/schemas/v0.22/principia.schema.json`. The default Playground manifest uses `./schemas/v0.22/playground.schema.json`. Custom manifest locations get their own relative path.

If you already host compatible schemas, use `--schema-base` with their base URL. The CLI uses that URL without fetching schemas or writing local copies. Existing `$schema` values stay unchanged unless the relevant configuration is replaced explicitly.

`$schema` is an optional editor hint, not a requirement for Principia's runtime validation. See [Maintenance](maintenance.md) for migrating older references safely.

For manual configuration examples, see [Examples](examples.md). For every CLI option, see [Commands](commands.md).

## Optional repository landing page

With Principia 0.23.3 or newer, add an Overview to your repository:

```bash
npm create @blcklab/principia@latest -- . --landing minimal
```

Choose `minimal`, `cinematic`, `terminal` or `showcase`. Add `--landing-default` to make Overview the initial page instead of Docs. Supply `--landing-title`, `--landing-description`, `--landing-logo` or `--landing-install` to customize the hero. The logo must be a repository-relative raster image path; the install command is displayed, never executed.

```bash
npm create @blcklab/principia@latest -- . --landing cinematic --landing-default --landing-title "Explore the source."
```

The initializer adds the `landing` object and its v0.23.3 schema. On an existing configuration it preserves other settings, custom features and actions, and existing hero values unless you explicitly provide replacements. It also preserves an existing default Overview when changing layouts. Edit `landing.default` or `landing.enabled` directly to turn either off. Add up to six feature items in the JSON file; see the bundled schema for supported icons.

Legacy commands still use v0.22. New landing and audio options use the bundled versioned schemas rather than `--schema-base`; the two new schemas are published by the host in different directories.
