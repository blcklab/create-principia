# create-principia 0.18.0

- Renames the initializer and CLI from create-scriptoria to create-principia.
- Generates `principia.config.json` and `.principia/playground.json` for new repositories.
- Defaults generated `$schema` links to Principia v0.22 schemas from the Principia repository.
- Preserves existing `scriptoria.config.json` and `.scriptoria/playground.json` in place when operating on repositories created before the rename.
- Keeps theme, Playground, add-example, add-import, and package-version synchronization behavior backward compatible.
- Keeps zero runtime dependencies.
