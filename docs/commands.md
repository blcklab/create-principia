# Commands

The CLI can be run from npm without installing it globally:

```bash
npx @blcklab/create-principia@latest --help
```

Most examples use `npm create @blcklab/principia@latest -- .` followed by the options below. Replace `.` with your target directory if needed.

## Documentation

| Option | Purpose |
| --- | --- |
| `--title`, `--description` | Set project text |
| `--root`, `--roots` | Select one folder or a comma-separated list |
| `--entry` | Choose the initial Markdown file |
| `--ref` | Set the default Git ref |
| `--version` | Add a `label=ref` version; append `*` for the default |
| `--source` | Read docs from a separate public `owner/repo` |
| `--project`, `--project-url` | Set displayed project identity |
| `--theme`, `--list-themes` | Select a registered theme or list first-party IDs |
| `--logo`, `--favicon` | Set image paths |
| `--no-edit-link` | Hide the Edit link |
| `--project-files-root`, `--no-project-files` | Change or hide project-file tabs |
| `--schema-base` | Use a hosted schema base URL |

## Repository Overview

| Option | Purpose |
| --- | --- |
| `--landing` | Enable `minimal`, `cinematic`, `terminal` or `showcase` |
| `--landing-default` | Open Overview by default |
| `--landing-title`, `--landing-description` | Hero copy |
| `--landing-logo` | Safe repository-relative raster image |
| `--landing-install` | Copyable install command |

Requires Principia 0.23.3+. These options use the bundled v0.23.3 schema, not `--schema-base`.

## Playground

| Option | Purpose |
| --- | --- |
| `--playground` | `none`, `auto`, `css`, `module` or `dom` |
| `--local-audio` | Generate a visitor-approved local file audio example with `--playground dom` or `--add-example` (Principia 0.23.2+) |
| `--package`, `--package-version` | Set the npm package and exact version or `latest` |
| `--asset-path` | Published CSS or browser ESM file |
| `--plugin-id`, `--plugin-label` | Set or select the plugin |
| `--manifest`, `--examples-root` | Set manifest and example locations |
| `--module-mode` | `controls`, `editor` or `hybrid` |
| `--read-only-code` | Disable code editing for generated module examples |
| `--output`, `--output-field` | Module output (`json` or `html`) and optional HTML field |
| `--add-example` | Add an example by ID |
| `--example-label`, `--group`, `--order` | Set example navigation metadata |
| `--add-import` | Add a runtime import by ID |
| `--import-package`, `--import-version`, `--import-path` | Describe the imported browser ESM package |
| `--sync-package-version` | Synchronize existing plugin asset versions |

## Output and help

| Option | Purpose |
| --- | --- |
| `--config-only` | Do not generate starter Markdown |
| `--force` | Allow replacing generated files; review or commit first |
| `-h`, `--help` | Print the complete option list |

Most initialization options apply when creating a new configuration. Existing settings are preserved unless explicitly updated or replaced. For safe updates, see [Maintenance](maintenance.md).
