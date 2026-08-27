# Publishing create-principia 0.18.0

```bash
npm test
npm pack --dry-run
npm publish --access public
```

The package has zero runtime dependencies. The `--add-import` command updates the detected Principia playground manifest and preserves unrelated configuration. Legacy `.scriptoria/playground.json` manifests remain supported in place.
