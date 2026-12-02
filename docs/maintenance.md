# Maintain your project

You can run Create Principia again as your documentation grows. The CLI keeps existing configuration and example files by default. Review changes in Git before committing them.

## Add or update examples

```bash
npm create @blcklab/principia@latest -- . --add-example charts --example-label "Charts"
```

This adds files for the existing adapter. A repeated command keeps the current label unless you provide another one. Edit explicit-source examples directly. To change an existing runner's output mode, edit it directly or use `--force` deliberately.

## Keep package versions in sync

Playgrounds use the exact local package version by default. After updating `package.json`, run:

```bash
npm create @blcklab/principia@latest -- . --sync-package-version
```

Only plugin assets matching the local package name (or `--package`) are updated. Extra runtime imports are left alone. If no package name is available, a single plugin can be selected automatically. To update a particular plugin, use `--plugin-id`.

If you prefer the moving npm `latest` tag, pass `--package-version latest` explicitly. Version ranges are not supported.

Commit the package version and manifest together before tagging the release. Ensure the matching npm version has been published; otherwise the example cannot load it.

## Existing configurations and custom manifests

Maintenance commands use `--manifest` if provided, then the existing config's manifest path, then the default `.principia/playground.json` (or a recognized legacy manifest).

Rerunning initialization preserves the existing manifest. Use `--add-example` or `--add-import` to extend it. A conflicting explicit manifest path is rejected during non-force initialization. Legacy configuration filenames are recognized and are not automatically renamed.

Malformed JSON stops the command rather than being silently replaced. Generated JSON is written using atomic file replacement, but the CLI is not a multi-file transaction. Run it only in a trusted repository.

Use `--force` only when you intend to replace generated files. It does not automatically recreate starter Markdown when an existing configuration is detected, and conflicting local schema files are never overwritten.

## Update older schema references

Copy the matching schema files from the installed package's `schemas/v0.22/` into `.principia/schemas/v0.22/`. Edit only the `$schema` values:

- In `principia.config.json`: `./.principia/schemas/v0.22/principia.schema.json`
- In `.principia/playground.json`: `./schemas/v0.22/playground.schema.json`

Adjust the relative path for a custom manifest location. Do not replace a different schema file without checking it. Existing references do not have to be migrated for runtime validation to work.

See [Configuration](configuration.md) for hosted schema overrides.

For Overview or local audio, use the respective opt-in CLI commands. They install the newer schema only for the affected configuration. Existing v0.22 schema files are retained.
