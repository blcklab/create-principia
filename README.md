<p align="left">
  <img src="https://raw.githubusercontent.com/blcklab/create-principia/HEAD/docs/principia.webp" alt="Principia emblem" width="96" />
</p>

# Create Principia

<p align="left">
  <img src="https://img.shields.io/npm/v/@blcklab/create-principia?style=flat-square" alt="npm version" />
  <img src="https://img.shields.io/npm/dm/@blcklab/create-principia?style=flat-square" alt="downloads" />
  <img src="https://github.com/blcklab/create-principia/actions/workflows/test.yml/badge.svg?style=flat-square" alt="tests" />
  <img src="https://img.shields.io/github/license/blcklab/create-principia?style=flat-square&amp;v=2" alt="license" />
</p>

Set up documentation and interactive playgrounds for your project with Principia.

## Getting started

You'll need Node.js 20.11 or newer. Run this inside your repository:

```bash
npm create @blcklab/principia@latest -- .
```

To include a Playground for your CSS or browser JavaScript package:

```bash
npm create @blcklab/principia@latest -- . --playground auto
```

To add an optional repository Overview (Principia 0.23.3+):

```bash
npm create @blcklab/principia@latest -- . --landing minimal --landing-default
```

For local music examples, use `--playground dom --local-audio` (Principia 0.23.2+).

Review the generated files, commit and push them to your public GitHub repository, then open the repository in Principia.

Existing documentation is preserved by default. No dependencies are added to your project.

These commands use the stable npm release. To try a published release candidate, replace `@latest` with `@next`.

## What you can do

- Create documentation or use your existing Markdown files.
- Add CSS, JavaScript and interactive DOM examples, including local audio.
- Choose from four optional landing layouts.
- Customize navigation, themes and documentation versions.
- Keep Playground examples in sync with package releases.

## Documentation

- [Getting started](https://github.com/blcklab/create-principia/blob/HEAD/docs/getting-started.md)
- [Configuration](https://github.com/blcklab/create-principia/blob/HEAD/docs/configuration.md)
- [Playground](https://github.com/blcklab/create-principia/blob/HEAD/docs/playground.md)
- [Examples](https://github.com/blcklab/create-principia/blob/HEAD/docs/examples.md)
- [Commands](https://github.com/blcklab/create-principia/blob/HEAD/docs/commands.md)
- [Maintenance](https://github.com/blcklab/create-principia/blob/HEAD/docs/maintenance.md)

## License

MIT

An invention of BLCK LAB.
