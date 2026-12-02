# Changelog

## 0.20.0

- Add opt-in repository Overview generation with four landing layouts and hero customization.
- Scaffold local audio DOM examples for new or existing Playgrounds.
- Bundle host v0.23.3 configuration and v0.23 Playground schemas without changing v0.22 defaults.
- Preserve existing configurations, examples and zero runtime dependencies.


## 0.19.0

- Bundle Principia v0.22 schemas with local editor references. Custom hosted schemas remain supported.
- Support custom documentation entry paths, custom Playground manifests, and maintenance commands while preserving existing configurations.
- Protect existing schema files and reject invalid paths before writing files.
- Keep legacy configuration recognition for existing projects.
- Simplify the README, add the Principia emblem and badges, and organize user guides by topic.
- Keep npm distribution limited to the CLI, schemas, starter documentation and essential metadata.
- Organize regression tests by responsibility and retain the package allowlist check.

The initializer remains dependency-free.
