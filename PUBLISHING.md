# Publish Create Principia

The public CLI has no dependencies and is released independently of the private application.

```bash
npm ci
npm run check
```

Run the cross-repository compatibility check before release (see the private engineering notes in the source checkout). Confirm that the package contains both v0.22 schemas. Push a matching version tag to use the existing publish workflow; prereleases use the `next` dist-tag and stable versions use `latest`. Configure the repository's npm publishing credential before tagging.

```bash
git tag v0.19.0-rc.2
git push origin v0.19.0-rc.2
```

Do not tag the stable version until the stable version is committed and checked.
