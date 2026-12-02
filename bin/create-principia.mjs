#!/usr/bin/env node

import { existsSync } from 'node:fs'
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { basename, dirname, join, posix, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const templateRoot = join(packageRoot, 'template')
const SCHEMA_VERSION = 'v0.22'
const LANDING_SCHEMA_VERSION = 'v0.23.3'
const AUDIO_SCHEMA_VERSION = 'v0.23'
const LANDING_LAYOUTS = ['minimal', 'cinematic', 'terminal', 'showcase']
const DEFAULT_MANIFEST_PATH = '.principia/playground.json'
const LEGACY_MANIFEST_PATH = '.scriptoria/playground.json'
const PRIMARY_CONFIG_NAME = 'principia.config.json'
const LEGACY_CONFIG_NAME = 'scriptoria.config.json'

const CORE_THEME_IDS = ['principia', 'graphite', 'ocean', 'forest']
const KIREIX_THEME_IDS = [
  'kireix',
  'kireix-obsidian',
  'kireix-pearl',
  'kireix-aurora',
  'kireix-oceanic',
  'kireix-verdant',
  'kireix-rosewood',
  'kireix-ember',
  'kireix-midnight',
  'kireix-nordic',
  'kireix-sandstone',
  'kireix-sakura',
]

function printThemes() {
  console.log('\nCore Principia themes:')
  for (const id of CORE_THEME_IDS) console.log(`  ${id}`)
  console.log('\nKireix premium themes (requires @blcklab/kireix in the Principia host):')
  for (const id of KIREIX_THEME_IDS) console.log(`  ${id}`)
  console.log('\nCustom host-registered ids are also accepted.\n')
}

function printHelp() {
  console.log(`
Create Principia configuration in an existing repository.

Usage:
  create-principia [target] [options]
  npm create @blcklab/principia@latest -- [target] [options]

Arguments:
  target                         Repository directory (default: current directory)

Documentation:
  --title <name>                 Project title (detected from package.json)
  --description <text>           Documentation description
  --root <directory>             Single documentation root (default: docs)
  --roots <a,b,c>                Automatic multi-root navigation
  --entry <file>                 Initial document (default: index.md)
  --ref <git-ref>                Default branch, tag, or commit
  --source <owner/repo>          Load docs from another public repository
  --project <label>              Displayed project identity
  --project-url <url>            Project/repository link
  --theme <id>                   Registered default theme (default: principia)
  --list-themes                  Show core and Kireix preset ids
  --logo <path>                  Logo relative to docs root, or /repo/path
  --favicon <path>               Favicon relative to docs root, or /repo/path
  --version <label=ref>          Add a version; append * to mark default
  --no-edit-link                 Hide the Edit link
  --project-files-root <dir>     README/community-file root override
  --no-project-files             Hide repository project-file tabs
  --schema-base <url>            Hosted schema base URL (default: bundled local v0.22 schemas)

Landing page (Principia 0.23.3+):
  --landing <layout>             Enable Overview: minimal, cinematic, terminal, showcase
  --landing-default              Open Overview instead of documentation
  --landing-title <text>         Hero headline (default: project title)
  --landing-description <text>   Hero description
  --landing-logo <path>          Repository-relative PNG, WebP, JPEG, AVIF or GIF
  --landing-install <command>    Copyable install command (never executed)

Playground:
  --local-audio                  Scaffold a DOM local-file audio example (0.23.2+)
  --playground <none|auto|css|module|dom> Generate a modular playground
  --package <npm-name>           Playground npm package (detected locally)
  --package-version <version>    Exact npm version or latest (detected locally)
  --sync-package-version         Update existing manifest assets from package.json
  --asset-path <path>            Published CSS/ESM entry (detected locally)
  --plugin-id <id>               Playground plugin id
  --plugin-label <label>         Playground plugin label
  --manifest <path>              Manifest path (default: .principia/playground.json)
  --examples-root <path>         Folder containing example directories
  --module-mode <mode>           controls, editor, or hybrid (default: editor)
  --output <json|html>           Generated module result mode (default: json)
  --output-field <name>          Top-level HTML field for --output html
  --read-only-code               Disable editing for generated module code
  --add-example <id>             Add an example to an existing playground
  --add-import <id>              Add a universal runtime import to module or DOM
  --import-package <npm-name>     Runtime import package
  --import-version <version>      Runtime import exact version or latest
  --import-path <path>            Runtime import browser ESM path
  --example-label <label>        Sidebar label for the added example
  --group <label>                Sidebar group for the added example
  --order <number>               Sidebar order for the added example

Output:
  --config-only                  Do not create starter Markdown
  --force                        Overwrite generated files
  -h, --help                     Show this help

Examples:
  npm create @blcklab/principia@latest -- .
  npm create @blcklab/principia@latest -- . --playground auto
  npm create @blcklab/principia@latest -- . --playground module
  npm create @blcklab/principia@latest -- . --playground dom
  npm create @blcklab/principia@latest -- . --landing cinematic --landing-default
  npm create @blcklab/principia@latest -- . --playground dom --local-audio
  npm create @blcklab/principia@latest -- . --add-example local-music --local-audio
  npm create @blcklab/principia@latest -- . --playground module --output html --output-field html
  npm create @blcklab/principia@latest -- . --add-example buttons --group Components
  npm create @blcklab/principia@latest -- . --add-import renderer --import-package @blcklab/renderer --import-version 1.2.0 --import-path dist/index.js
  npm create @blcklab/principia@latest -- . --sync-package-version
  npm create @blcklab/principia@latest -- . --roots docs,notes,changelog
  npm create @blcklab/principia@latest -- . --source acme/public-docs
  npm create @blcklab/principia@latest -- . --theme kireix-aurora
  npm create @blcklab/principia@latest -- . --schema-base http://localhost:5173/schemas/v0.22
  npm create @blcklab/principia@latest -- . --version "Current=main*" --version "1.0.0=v1.0.0"
`)
}

function parseArguments(args) {
  const options = {
    target: '.',
    title: undefined,
    description: undefined,
    root: 'docs',
    rootExplicit: false,
    roots: undefined,
    entry: 'index.md',
    ref: undefined,
    source: undefined,
    project: undefined,
    projectUrl: undefined,
    theme: 'principia',
    themeExplicit: false,
    logo: undefined,
    favicon: undefined,
    versions: [],
    editLink: true,
    projectFilesRoot: undefined,
    projectFilesEnabled: true,
    schemaBase: undefined,
    landing: undefined,
    landingDefault: false,
    landingTitle: undefined,
    landingDescription: undefined,
    landingLogo: undefined,
    landingInstall: undefined,
    localAudio: false,
    playground: 'none',
    packageName: undefined,
    packageVersion: undefined,
    assetPath: undefined,
    pluginId: undefined,
    pluginLabel: undefined,
    manifest: DEFAULT_MANIFEST_PATH,
    manifestExplicit: false,
    examplesRoot: undefined,
    moduleMode: 'editor',
    moduleEditable: true,
    output: 'json',
    outputExplicit: false,
    outputField: undefined,
    addExample: undefined,
    addImport: undefined,
    importPackage: undefined,
    importVersion: undefined,
    importPath: undefined,
    syncPackageVersion: false,
    exampleLabel: undefined,
    group: undefined,
    order: undefined,
    configOnly: false,
    force: false,
    listThemes: false,
  }

  const values = new Set([
    '--landing', '--landing-title', '--landing-description', '--landing-logo', '--landing-install',
    '--title', '--description', '--root', '--roots', '--entry', '--ref',
    '--source', '--project', '--project-url', '--theme', '--logo', '--favicon', '--version',
    '--project-files-root', '--schema-base', '--playground', '--package', '--package-version',
    '--asset-path', '--plugin-id', '--plugin-label', '--manifest', '--examples-root', '--module-mode',
    '--output', '--output-field', '--add-example', '--add-import', '--import-package', '--import-version', '--import-path', '--example-label', '--group', '--order',
  ])

  let positionalUsed = false

  for (let index = 0; index < args.length; index += 1) {
    const argument = args[index]

    if (argument === '-h' || argument === '--help') {
      printHelp()
      process.exit(0)
    }
    if (argument === '--landing-default') { options.landingDefault = true; continue }
    if (argument === '--local-audio') { options.localAudio = true; continue }
    if (argument === '--force') { options.force = true; continue }
    if (argument === '--list-themes') { options.listThemes = true; continue }
    if (argument === '--config-only') { options.configOnly = true; continue }
    if (argument === '--no-edit-link') { options.editLink = false; continue }
    if (argument === '--no-project-files') { options.projectFilesEnabled = false; continue }
    if (argument === '--read-only-code') { options.moduleEditable = false; continue }
    if (argument === '--sync-package-version') { options.syncPackageVersion = true; continue }

    if (values.has(argument)) {
      const value = args[index + 1]
      if (!value || value.startsWith('--')) throw new Error(`${argument} requires a value.`)
      index += 1

      if (argument === '--landing') options.landing = value
      if (argument === '--landing-title') options.landingTitle = value
      if (argument === '--landing-description') options.landingDescription = value
      if (argument === '--landing-logo') options.landingLogo = value
      if (argument === '--landing-install') options.landingInstall = value
      if (argument === '--title') options.title = value
      if (argument === '--description') options.description = value
      if (argument === '--root') { options.root = value; options.rootExplicit = true }
      if (argument === '--roots') options.roots = value
      if (argument === '--entry') options.entry = value
      if (argument === '--ref') options.ref = value
      if (argument === '--source') options.source = value
      if (argument === '--project') options.project = value
      if (argument === '--project-url') options.projectUrl = value
      if (argument === '--theme') { options.theme = value; options.themeExplicit = true }
      if (argument === '--logo') options.logo = value
      if (argument === '--favicon') options.favicon = value
      if (argument === '--version') options.versions.push(value)
      if (argument === '--project-files-root') options.projectFilesRoot = value
      if (argument === '--schema-base') options.schemaBase = value
      if (argument === '--playground') options.playground = value
      if (argument === '--package') options.packageName = value
      if (argument === '--package-version') options.packageVersion = value
      if (argument === '--asset-path') options.assetPath = value
      if (argument === '--plugin-id') options.pluginId = value
      if (argument === '--plugin-label') options.pluginLabel = value
      if (argument === '--manifest') { options.manifest = value; options.manifestExplicit = true }
      if (argument === '--examples-root') options.examplesRoot = value
      if (argument === '--module-mode') options.moduleMode = value
      if (argument === '--output') { options.output = value; options.outputExplicit = true }
      if (argument === '--output-field') options.outputField = value
      if (argument === '--add-example') options.addExample = value
      if (argument === '--add-import') options.addImport = value
      if (argument === '--import-package') options.importPackage = value
      if (argument === '--import-version') options.importVersion = value
      if (argument === '--import-path') options.importPath = value
      if (argument === '--example-label') options.exampleLabel = value
      if (argument === '--group') options.group = value
      if (argument === '--order') options.order = value
      continue
    }

    if (argument.startsWith('-')) throw new Error(`Unknown option: ${argument}`)
    if (positionalUsed) throw new Error(`Unexpected argument: ${argument}`)
    options.target = argument
    positionalUsed = true
  }

  if (options.roots && options.rootExplicit) throw new Error('Use either --root or --roots, not both.')
  if (!['none', 'auto', 'css', 'module', 'dom'].includes(options.playground)) {
    throw new Error('--playground must be none, auto, css, module, or dom.')
  }
  if (!['controls', 'editor', 'hybrid'].includes(options.moduleMode)) {
    throw new Error('--module-mode must be controls, editor, or hybrid.')
  }
  if (!['json', 'html'].includes(options.output)) {
    throw new Error('--output must be json or html.')
  }
  if (options.outputField && options.output !== 'html') {
    throw new Error('--output-field requires --output html.')
  }
  if (options.outputField && !/^[A-Za-z_$][A-Za-z0-9_$-]*$/.test(options.outputField)) {
    throw new Error('--output-field must be a top-level property name without dots.')
  }
  if (!['module', 'auto'].includes(options.playground) && (options.moduleMode !== 'editor' || !options.moduleEditable)) {
    throw new Error('--module-mode and --read-only-code require --playground module.')
  }
  if ([options.addExample, options.addImport, options.syncPackageVersion].filter(Boolean).length > 1) {
    throw new Error('Choose only one maintenance command: --add-example, --add-import, or --sync-package-version.')
  }
  if (options.addImport && (options.playground !== 'none' || !options.importPackage || !options.importVersion || !options.importPath)) {
    throw new Error('--add-import requires --import-package, --import-version, and --import-path, without --playground.')
  }
  if (!options.addImport && (options.importPackage || options.importVersion || options.importPath)) {
    throw new Error('Runtime import options require --add-import.')
  }
  if (options.addExample && options.playground !== 'none') {
    throw new Error('--add-example cannot be combined with --playground.')
  }
  if (options.syncPackageVersion && options.playground !== 'none') {
    throw new Error('--sync-package-version cannot be combined with --playground.')
  }
  if (options.syncPackageVersion && options.addExample) {
    throw new Error('--sync-package-version cannot be combined with --add-example.')
  }
  if (!options.addExample && (options.exampleLabel || options.group || options.order !== undefined)) {
    throw new Error('--example-label, --group, and --order require --add-example.')
  }
  if (options.order !== undefined) {
    const order = Number(options.order)
    if (!Number.isFinite(order)) throw new Error('--order must be a finite number.')
    options.order = order
  }

  if (options.landing && !LANDING_LAYOUTS.includes(options.landing)) throw new Error('--landing must be minimal, cinematic, terminal, or showcase.')
  if (!options.landing && (options.landingDefault || options.landingTitle || options.landingDescription || options.landingLogo || options.landingInstall)) throw new Error('Landing options require --landing.')
  if (options.landing && (options.addExample || options.addImport || options.syncPackageVersion)) throw new Error('Use --landing separately from maintenance commands.')
  if (options.localAudio && (!options.addExample && options.playground !== 'dom' || options.addImport || options.syncPackageVersion)) throw new Error('--local-audio requires --playground dom or --add-example for a DOM plugin.')
  if ((options.landing || options.localAudio) && options.schemaBase !== undefined) throw new Error('Landing and local audio require their bundled versioned schemas; omit --schema-base.')
  return options
}

function normalizePath(value, label) {
  const normalized = value.trim().replace(/\\/g, '/').replace(/^\/+|\/+$/g, '')
  if (!normalized || normalized === '.') return '.'
  if (/[\x00-\x1f<>:"|?*]/.test(normalized) || normalized.split('/').includes('..')) throw new Error(`${label} must stay inside the repository.`)
  return normalized.split('/').filter(part => part && part !== '.').join('/') || '.'
}

function normalizeAssetPath(value) {
  const path = normalizePath(value, 'Published asset path')
  if (path === '.' || path.includes('#')) throw new Error('Published asset path must name a file inside the npm package.')
  return path
}

function normalizeThemeId(value) {
  const id = value.trim()
  if (!/^[a-z0-9][a-z0-9-]*$/.test(id)) {
    throw new Error('--theme must use lowercase letters, numbers, and hyphens.')
  }
  return id
}

function normalizeRoots(value) {
  const roots = value.split(',').map((item) => normalizePath(item, 'Content root')).filter(Boolean)
  if (!roots.length) throw new Error('--roots requires at least one directory.')
  if (new Set(roots.map((root) => root.toLowerCase())).size !== roots.length) {
    throw new Error('--roots contains duplicate directories.')
  }
  if (roots.length > 1 && roots.includes('.')) {
    throw new Error('The repository root cannot be combined with other roots.')
  }
  return roots
}

function parseRepository(value, optionName) {
  const normalized = value.trim()
    .replace(/^https?:\/\/github\.com\//i, '')
    .replace(/^\/+|\/+$/g, '')
  const [owner, repo, ...extra] = normalized.split('/')
  if (!owner || !repo || extra.length) throw new Error(`${optionName} must use owner/repository format.`)
  return { owner, repo: repo.replace(/\.git$/i, '') }
}

function validateUrl(value, label) {
  const url = new URL(value)
  if (!['http:', 'https:'].includes(url.protocol)) throw new Error(`${label} must use http:// or https://.`)
  return url.toString()
}

function normalizeSchemaBase(value) {
  const normalized = validateUrl(value.trim(), '--schema-base')
  const url = new URL(normalized)

  if (url.search || url.hash) {
    throw new Error('--schema-base must not contain a query string or fragment.')
  }

  url.pathname = url.pathname.replace(/\/+$/g, '')
  return url.toString().replace(/\/+$/g, '')
}

// A relative editor reference is resolved from the JSON file, not the working directory.
function schemaReference(configFile, file, hostedBase, version = SCHEMA_VERSION) {
  if (hostedBase !== undefined) return `${hostedBase}/${file}`
  const relative = posix.relative(posix.dirname(configFile), `.principia/schemas/${version}/${file}`)
  return relative.startsWith('../') ? relative : `./${relative}`
}

async function prepareLocalSchemas(target, files, generatedManifest) {
  const planned = []
  for (const item of files) {
    const [file, version] = Array.isArray(item) ? item : [item, SCHEMA_VERSION]
    const relative = `.principia/schemas/${version}/${file}`
    // Use case-insensitive comparisons for portability to Windows.
    const schemaPath = relative.toLowerCase()
    const manifestPath = generatedManifest?.toLowerCase()
    if (manifestPath && (manifestPath === schemaPath || manifestPath.startsWith(`${schemaPath}/`) || schemaPath.startsWith(`${manifestPath}/`))) {
      throw new Error('Playground manifest conflicts with a bundled schema path. Choose another manifest path.')
    }
    const path = join(target, relative)
    const contents = await readFile(join(packageRoot, 'schemas', version, file), 'utf8')
    // Never replace user-owned schema files, even under --force. Compare parsed
    // documents to tolerate editor formatting and Git line-ending conversion.
    let existing
    try { existing = await readFile(path, 'utf8') }
    catch (error) { if (error?.code !== 'ENOENT') throw error }
    if (existing !== undefined) {
      let matches = false
      try { matches = JSON.stringify(JSON.parse(existing)) === JSON.stringify(JSON.parse(contents)) } catch {}
      if (!matches) throw new Error(`Existing schema differs: ${relative}. Move it aside or use --schema-base; it will not be overwritten.`)
      continue
    }
    planned.push([path, contents])
  }
  return planned
}

function landingText(value, label, max) {
  const text = value.trim()
  if (!text || text.length > max) throw new Error(`${label} requires 1–${max} characters.`)
  return text
}

function landingConfig(options, title, description, packageName, hasPlayground) {
  if (!options.landing) return undefined
  const logo = options.landingLogo?.trim()
  if (logo !== undefined && (logo.length > 240 || !/^(?:[A-Za-z0-9_][A-Za-z0-9_.-]*\/)*[A-Za-z0-9_][A-Za-z0-9_.-]*\.(?:png|webp|jpe?g|avif|gif)$/i.test(logo))) throw new Error('--landing-logo must be a safe repository-relative raster image path.')
  return {
    enabled: true, default: options.landingDefault, layout: options.landing,
    hero: {
      title: landingText(options.landingTitle ?? title, '--landing-title', 120),
      ...(options.landingDescription !== undefined || description ? { description: landingText(options.landingDescription ?? description, '--landing-description', 500) } : {}),
      ...(logo ? { logo } : {}),
      ...(options.landingInstall !== undefined || packageName ? { install: landingText(options.landingInstall ?? `npm install ${packageName}`, '--landing-install', 240) } : {}),
    },
    actions: [{label: 'Documentation', target: 'docs'}, ...(hasPlayground ? [{label: 'Try Playground', target: 'playground'}] : [])],
  }
}

function humanize(value) {
  return value
    .replace(/^@[^/]+\//, '')
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((part) => {
      const lower = part.toLowerCase()
      if (['api', 'cli', 'css', 'html', 'js', 'npm', 'sdk', 'ui'].includes(lower)) {
        return lower.toUpperCase()
      }
      if (lower.endsWith('css') && lower.length > 3) {
        const prefix = part.slice(0, -3)
        return `${prefix[0]?.toUpperCase() ?? ''}${prefix.slice(1)}CSS`
      }
      return `${part[0]?.toUpperCase() ?? ''}${part.slice(1)}`
    })
    .join(' ')
}

function slugify(value) {
  const slug = value
    .replace(/^@[^/]+\//, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return slug || 'plugin'
}

function parseVersion(value) {
  const separator = value.indexOf('=')
  if (separator <= 0 || separator === value.length - 1) {
    throw new Error('--version must use label=ref, optionally ending in * for the default.')
  }
  const label = value.slice(0, separator).trim()
  let ref = value.slice(separator + 1).trim()
  const isDefault = ref.endsWith('*')
  if (isDefault) ref = ref.slice(0, -1).trim()
  if (!label || !ref) throw new Error('--version requires a non-empty label and ref.')
  return { label, ref, ...(isDefault ? { default: true } : {}) }
}

function assertPackageVersion(value) {
  if (value === 'latest') return
  const exact = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/
  if (!exact.test(value)) {
    throw new Error(`Playground package version must be exact or "latest", received "${value}".`)
  }
}

function stringCandidates(value, result = []) {
  if (typeof value === 'string') {
    result.push(value)
    return result
  }
  if (!value || typeof value !== 'object') return result
  for (const candidate of Object.values(value)) stringCandidates(candidate, result)
  return result
}

function findExportImport(exportsValue) {
  if (typeof exportsValue === 'string') return exportsValue
  if (!exportsValue || typeof exportsValue !== 'object') return undefined
  const root = exportsValue['.'] ?? exportsValue
  if (typeof root === 'string') return root
  if (!root || typeof root !== 'object') return undefined
  return root.browser ?? root.import ?? root.default ?? root.require
}

function findCssExport(packageJson) {
  if (typeof packageJson.style === 'string') return packageJson.style
  if (typeof packageJson.unpkg === 'string' && packageJson.unpkg.endsWith('.css')) return packageJson.unpkg
  return stringCandidates(packageJson.exports).find((candidate) => /\.css(?:$|\?)/i.test(candidate))
}

function inferPlaygroundAdapter(packageJson) {
  if (typeof packageJson.style === 'string') return 'css'
  if (typeof packageJson.unpkg === 'string' && packageJson.unpkg.endsWith('.css')) return 'css'
  if (findExportImport(packageJson.exports) || packageJson.module || packageJson.main) return 'module'
  if (findCssExport(packageJson)) return 'css'
  throw new Error('Unable to detect a CSS or browser module entry. Use --playground css|module|dom and --asset-path.')
}

async function readPackageMetadata(target) {
  const file = join(target, 'package.json')
  if (!existsSync(file)) return {}
  try {
    return JSON.parse(await readFile(file, 'utf8'))
  } catch {
    throw new Error('The target package.json is not valid JSON.')
  }
}

function inferAssetPath(packageJson, adapter) {
  if (adapter === 'css') {
    const css = findCssExport(packageJson)
    if (typeof css === 'string') return normalizeAssetPath(css)
    return 'dist/index.css'
  }

  const exported = findExportImport(packageJson.exports)
  if (typeof exported === 'string') return normalizeAssetPath(exported)
  if (typeof packageJson.module === 'string') return normalizeAssetPath(packageJson.module)
  if (typeof packageJson.main === 'string') return normalizeAssetPath(packageJson.main)
  return 'dist/index.js'
}

async function writeFileAtomic(path, contents) {
  await mkdir(dirname(path), { recursive: true })
  const temporary = `${path}.tmp-${process.pid}-${Date.now()}`

  try {
    await writeFile(temporary, contents, 'utf8')

    try {
      await rename(temporary, path)
    } catch (error) {
      if (!existsSync(path) || !['EEXIST', 'EPERM'].includes(error?.code)) throw error
      await rm(path, { force: true })
      await rename(temporary, path)
    }
  } catch (error) {
    await rm(temporary, { force: true }).catch(() => {})
    throw error
  }
}

async function writeGeneratedFile(path, contents, force, created, skipped) {
  if (existsSync(path) && !force) {
    skipped.push(path)
    return false
  }

  await writeFileAtomic(path, contents)
  created.push(path)
  return true
}

function cssStarterHtml(pluginLabel) {
  return `<main class="container section">
  <section class="rounded-xl border p-6 shadow-md">
    <p class="font-semibold">${pluginLabel} Playground</p>
    <h1 class="mt-2 text-3xl font-bold">Build and test instantly.</h1>
    <p class="mt-3">Edit this HTML using classes from your published stylesheet.</p>
    <button class="mt-6 rounded-lg px-4 py-2">Get started</button>
  </section>
</main>
`
}

function cssStarterStyles() {
  return `body {
  background: #f8fafc;
}
`
}

function domStarterHtml(pluginLabel) {
  return `<div id="playground-root" class="playground-root">
  <section id="demo-widget" class="demo-widget">
    <header class="demo-widget__header">${pluginLabel}</header>
    <div class="demo-widget__content">Interact with this browser DOM example.</div>
  </section>
</div>
`
}

function domStarterStyles() {
  return `html,
body {
  margin: 0;
  min-height: 100%;
}

body {
  padding: 24px;
  background: #f5f7fb;
  color: #172033;
  font-family: system-ui, sans-serif;
}

.playground-root {
  position: relative;
  min-height: 420px;
  overflow: hidden;
  border: 1px solid #d8deea;
  border-radius: 16px;
  background: white;
}

.demo-widget {
  position: absolute;
  inset: 40px auto auto 40px;
  width: 280px;
  min-height: 160px;
  border: 1px solid #cbd3e1;
  border-radius: 14px;
  background: white;
  box-shadow: 0 18px 45px rgb(23 32 51 / 14%);
}

.demo-widget__header {
  padding: 12px 14px;
  cursor: grab;
  user-select: none;
  border-bottom: 1px solid #e4e8f0;
  font-weight: 700;
}

.demo-widget__content {
  padding: 16px;
}
`
}

function domRunner() {
  return `export function run({ module, imports, inputs }) {
  const target = document.querySelector('#demo-widget')

  if (!(target instanceof HTMLElement)) {
    throw new Error('The demo element was not found.')
  }

  console.info('Package exports:', Object.keys(module).sort())
  console.info('Runtime imports:', Object.keys(imports).sort())
  console.info('Control values:', inputs)

  // Initialize your package here. Package exports are available through module.
  // const instance = module.create(target, inputs)

  return () => {
    // instance?.destroy?.()
  }
}
`
}

function audioStarterHtml() {
  return `<main class="audio-demo">
  <h1>Import local music</h1>
  <p>Select one audio file you trust this example and its imported packages to read. Maximum 100 MiB. No upload or autoplay.</p>
  <label for="principia-audio-file">Choose music</label>
  <input id="principia-audio-file" type="file">
  <button id="principia-audio-clear" type="button">Clear</button>
  <div id="principia-audio-player"></div>
  <p id="principia-audio-status" aria-live="polite">No file selected.</p>
</main>
`
}

function audioStarterStyles() {
  return `body { margin: 0; padding: 24px; font: 15px system-ui, sans-serif; background: #151518; color: #eee; }
.audio-demo { max-width: 520px; margin: auto; display: grid; gap: 14px; }
.audio-demo h1, .audio-demo p { margin: 0; }
.audio-demo input, .audio-demo audio { width: 100%; min-width: 0; }
.audio-demo button { padding: 10px; border-radius: 8px; cursor: pointer; }
`
}

function audioRunner() {
  return `export function run({ module }) {
  const picker = document.querySelector('#principia-audio-file')
  const clear = document.querySelector('#principia-audio-clear')
  const host = document.querySelector('#principia-audio-player')
  const status = document.querySelector('#principia-audio-status')
  if (!picker || !clear || !host || !status) throw new Error('Audio controls are missing.')
  const audio = document.createElement('audio')
  audio.controls = true
  audio.preload = 'metadata'
  picker.accept = 'audio/*,.mp3,.wav,.ogg,.flac,.m4a,.aac,.opus'
  host.append(audio)
  let url
  function release() {
    audio.pause()
    audio.removeAttribute('src')
    audio.load()
    if (url) URL.revokeObjectURL(url)
    url = undefined
  }
  function reset() {
    release()
    picker.value = ''
    status.textContent = 'No file selected.'
  }
  function choose() {
    const file = picker.files?.[0]
    if (!file) return
    release()
    if (file.size > 100 * 1024 * 1024 || !file.size ||
      !(file.type.startsWith('audio/') || (!file.type && /\\.(mp3|wav|ogg|flac|m4a|aac|opus)$/i.test(file.name)))) {
      picker.value = ''
      status.textContent = 'Select a supported audio file up to 100 MiB.'
      return
    }
    url = URL.createObjectURL(file)
    audio.src = url
    status.textContent = file.name
  }
  function failed() { if (url) status.textContent = 'This browser could not decode the selected audio.' }
  picker.addEventListener('change', choose)
  clear.addEventListener('click', reset)
  audio.addEventListener('error', failed)
  // Replace the native audio player with your package's public API here.
  console.info('Available package exports:', Object.keys(module).sort())
  return () => {
    picker.removeEventListener('change', choose)
    clear.removeEventListener('click', reset)
    audio.removeEventListener('error', failed)
    release()
    audio.remove()
  }
}
`
}

function moduleRunner(output = 'json', outputField) {
  if (output === 'html') {
    const field = JSON.stringify(outputField || 'html')
    return `function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character])
}

export async function run({ module, imports }) {
  const exports = Object.keys(module).sort()
  const html = [
    '<pre aria-label="Published package exports">',
    exports.map((name) => '<span style="color:#6366f1">' + escapeHtml(name) + '</span>').join('\n'),
    '</pre>',
  ].join('')

  return ${outputField ? `{ [${field}]: html, exports }` : 'html'}
}
`
  }

  return `export async function run({ module, imports }) {
  return {
    module: Object.entries(module)
    .map(([name, value]) => ({
      name,
      type: typeof value,
    }))
    .sort((left, right) => left.name.localeCompare(right.name)),
    imports: Object.keys(imports).sort(),
  }
}
`
}

function documentationPlaygroundSnippet(adapter) {
  if (adapter === 'dom') {
    return `
## Interactive DOM Playground

This project includes saved multi-file DOM examples under \`.principia/playground/\`.
They provide editable HTML, CSS, and JavaScript inside a fresh sandboxed iframe.
`
  }

  if (adapter === 'css') {
    return `
## Try it in the Playground

Edit this exact snippet without leaving the documentation page.

\`\`\`html playground
<section class="container section">
  <h2 class="text-3xl font-bold">Interactive example</h2>
</section>
\`\`\`
`
  }

  return `
## Try it in the Playground

Run this exact browser-safe snippet beside the documentation page.

\`\`\`javascript playground
return Object.keys(module).sort()
\`\`\`
`
}

function moduleMetadata(pluginLabel, mode, editable) {
  if (mode === 'editor' && editable) return undefined
  return {
    description: `Try ${pluginLabel} with browser-safe JavaScript.`,
    mode,
    editable,
  }
}

function outputMetadata(options) {
  if (!options.outputExplicit && !options.outputField) return undefined
  return {
    mode: options.output,
    ...(options.outputField ? { field: options.outputField } : {}),
  }
}

function resolveConfigPath(target) {
  const primary = join(target, PRIMARY_CONFIG_NAME)
  if (existsSync(primary)) return primary

  const legacy = join(target, LEGACY_CONFIG_NAME)
  return existsSync(legacy) ? legacy : primary
}

async function resolveManifestPathForTarget(options, target, initializing = false) {
  const requested = normalizePath(options.manifest, 'Playground manifest')
  if (requested === '.') throw new Error('Playground manifest must name a file.')
  const configPath = resolveConfigPath(target)
  let configured
  if (existsSync(configPath) && !(initializing && options.force)) {
    let config
    try { config = JSON.parse(await readFile(configPath, 'utf8')) }
    catch { throw new Error(`Existing ${basename(configPath)} is invalid JSON. Fix it or use --force to replace it.`) }
    if (!config || typeof config !== 'object' || Array.isArray(config)) throw new Error('Existing configuration must be an object.')
    if (config.playground?.manifest !== undefined) {
      if (typeof config.playground.manifest !== 'string' || !config.playground.manifest.trim()) throw new Error('Configured Playground manifest must be a path.')
      configured = normalizePath(config.playground.manifest, 'Configured Playground manifest')
      if (configured === '.') throw new Error('Configured Playground manifest must name a file.')
    }
  }
  if (options.manifestExplicit) {
    if (initializing && configured && requested !== configured) throw new Error('Existing configuration points to another Playground manifest. Use its path or --force.')
    return requested
  }
  if (configured) return configured
  const modern = join(target, DEFAULT_MANIFEST_PATH)
  const legacy = join(target, LEGACY_MANIFEST_PATH)
  return !existsSync(modern) && existsSync(legacy) ? LEGACY_MANIFEST_PATH : DEFAULT_MANIFEST_PATH
}

async function writeRootConfig(
  path,
  config,
  manifest,
  theme,
  themeExplicit,
  options,
  force,
  created,
  updated,
  skipped,
) {
  if (!existsSync(path) || force) {
    await writeGeneratedFile(path, `${JSON.stringify(config, null, 2)}
`, force, created, skipped)
    return
  }

  let existing
  try {
    existing = JSON.parse(await readFile(path, 'utf8'))
  } catch {
    throw new Error(`Existing ${basename(path)} is invalid JSON. Fix it or use --force to replace it.`)
  }

  if (!existing || typeof existing !== 'object' || Array.isArray(existing)) {
    throw new Error(`Existing ${basename(path)} must contain a JSON object. Fix it or use --force to replace it.`)
  }

  let changed = false

  if (manifest && !existing.playground?.manifest) {
    if (existing.playground !== undefined && (!existing.playground || typeof existing.playground !== 'object' || Array.isArray(existing.playground))) throw new Error('Existing playground must be an object.')
    existing.playground = { ...existing.playground, manifest }
    changed = true
  }

  if (themeExplicit) {
    const currentAppearance = existing.appearance
    if (
      currentAppearance !== undefined
      && (!currentAppearance || typeof currentAppearance !== 'object' || Array.isArray(currentAppearance))
    ) {
      throw new Error(`Existing ${basename(path)} "appearance" must be an object before --theme can update it.`)
    }

    if (currentAppearance?.theme !== theme) {
      existing.appearance = {
        ...(currentAppearance || {}),
        theme,
      }
      changed = true
    }
  }

  if (options.landing) {
    const current = existing.landing
    if (current !== undefined && (!current || typeof current !== 'object' || Array.isArray(current))) throw new Error('Existing landing must be an object.')
    if (current?.hero !== undefined && (!current.hero || typeof current.hero !== 'object' || Array.isArray(current.hero))) throw new Error('Existing landing hero must be an object.')
    const next = config.landing
    existing.landing = {
      ...next, ...current, enabled: true, layout: next.layout,
      default: options.landingDefault || current?.default === true,
      hero: { ...next.hero, ...current?.hero,
        ...(options.landingTitle !== undefined ? {title: next.hero.title} : {}),
        ...(options.landingDescription !== undefined ? {description: next.hero.description} : {}),
        ...(options.landingLogo !== undefined ? {logo: next.hero.logo} : {}),
        ...(options.landingInstall !== undefined ? {install: next.hero.install} : {}),
      },
    }
    existing.$schema = config.$schema
    changed = true
  }
  if (!changed) {
    skipped.push(path)
    return
  }

  await writeFileAtomic(path, `${JSON.stringify(existing, null, 2)}
`)
  updated.push(path)
}

function normalizeExampleId(value) {
  const id = slugify(value.trim())
  if (!id) throw new Error('--add-example requires a valid example id.')
  return id
}

async function addExampleToPlayground(options, target) {
  const manifestPath = await resolveManifestPathForTarget(options, target)
  const fullManifestPath = join(target, manifestPath)

  if (!existsSync(fullManifestPath)) {
    throw new Error(`Playground manifest not found: ${manifestPath}`)
  }

  const originalManifestSource = await readFile(fullManifestPath, 'utf8')
  let manifest

  try {
    manifest = JSON.parse(originalManifestSource)
  } catch {
    throw new Error(`Playground manifest is not valid JSON: ${manifestPath}`)
  }

  if (!manifest || !Array.isArray(manifest.plugins) || !manifest.plugins.length) {
    throw new Error('Playground manifest must contain at least one plugin.')
  }

  const requestedPlugin = options.pluginId?.trim() || manifest.defaultPlugin
  const plugin = requestedPlugin
    ? manifest.plugins.find((candidate) => candidate?.id === requestedPlugin)
    : manifest.plugins.length === 1 ? manifest.plugins[0] : undefined

  if (!plugin) {
    throw new Error('Unable to choose a plugin. Pass --plugin-id with an id from playground.json.')
  }
  if (!['css', 'module', 'dom'].includes(plugin.adapter)) {
    throw new Error(`Unsupported playground adapter: ${plugin.adapter}`)
  }
  if (plugin.adapter !== 'module' && (options.outputExplicit || options.outputField)) {
    throw new Error('--output is supported only for module Playground examples.')
  }

  if (options.localAudio && plugin.adapter !== 'dom') throw new Error('--local-audio requires a DOM plugin.')
  const exampleId = normalizeExampleId(options.addExample)
  const exampleLabel = options.exampleLabel?.trim() || humanize(exampleId)
  const examplesRoot = normalizePath(
    options.examplesRoot?.trim() || plugin.examplesRoot || `.principia/playground/${plugin.id}/examples`,
    'Examples root',
  )
  const examples = Array.isArray(plugin.examples) ? plugin.examples : []
  const existing = examples.find((candidate) => candidate?.id === exampleId)
  if (existing && (existing.source || existing.runner || existing.html !== undefined || existing.css !== undefined)) {
    throw new Error('Existing example uses explicit content; edit it directly or choose a new id.')
  }
  const exampleDirectory = existing?.directory
    ? normalizePath(existing.directory, 'Existing example directory')
    : posix.join(examplesRoot, exampleId)
  if (options.localAudio && existing && !existing.localAudio && !options.force) throw new Error('Choose a new example id or explicitly use --force to replace an existing runner.')
  const audio = options.localAudio || existing?.localAudio === true
  const pluginLabel = plugin.label || humanize(plugin.id)
  const generatedFiles = plugin.adapter === 'css'
    ? [[join(target, exampleDirectory, 'index.html'), cssStarterHtml(pluginLabel)]]
    : plugin.adapter === 'dom'
      ? [
          [join(target, exampleDirectory, 'index.html'), audio ? audioStarterHtml() : domStarterHtml(pluginLabel)],
          [join(target, exampleDirectory, 'style.css'), audio ? audioStarterStyles() : domStarterStyles()],
          [join(target, exampleDirectory, 'main.js'), audio ? audioRunner() : domRunner()],
        ]
      : [[
          join(target, exampleDirectory, 'main.js'),
          moduleRunner(options.output, options.outputField),
        ]]

  const metadata = {
    ...(existing && typeof existing === 'object' ? existing : {}),
    id: exampleId,
    ...(options.localAudio ? {localAudio: true, autoRun: false} : {}),
    label: options.exampleLabel?.trim() || existing?.label || exampleLabel,
    ...(!plugin.examplesRoot || (options.examplesRoot && examplesRoot !== plugin.examplesRoot) || existing?.directory ? { directory: exampleDirectory } : {}),
    ...(options.group?.trim() ? { group: options.group.trim() } : {}),
    ...(options.order !== undefined ? { order: options.order } : {}),
    ...(outputMetadata(options) ? { output: outputMetadata(options) } : {}),
  }

  if (existing && options.examplesRoot && !existing.directory && plugin.examplesRoot && examplesRoot !== plugin.examplesRoot) throw new Error('Existing example already uses another directory; edit it directly or choose a new id.')
  if (existing && options.outputExplicit && !options.force && existsSync(join(target, exampleDirectory, 'main.js'))) throw new Error('Changing output of an existing runner requires --force or a direct edit.')
  if (existing) Object.assign(existing, metadata)
  else examples.push(metadata)
  plugin.examples = examples
  const localSchemas = options.localAudio ? await prepareLocalSchemas(target, [['playground.schema.json', AUDIO_SCHEMA_VERSION]], manifestPath) : []
  if (options.localAudio) {
    manifest.$schema = schemaReference(manifestPath, 'playground.schema.json', undefined, AUDIO_SCHEMA_VERSION)
    if (!existing && !options.force && generatedFiles.some(([file]) => existsSync(file))) throw new Error('Local audio example files already exist; choose another example id.')
  }

  const created = []
  const updated = []
  const skipped = []
  const backups = []

  try {
    for (const [filePath, contents] of [...localSchemas, ...generatedFiles]) {
      const exists = existsSync(filePath)
      if (exists && !options.force) {
        skipped.push(filePath)
        continue
      }

      backups.push({
        path: filePath,
        contents: exists ? await readFile(filePath, 'utf8') : undefined,
      })
      await writeFileAtomic(filePath, contents)
      created.push(filePath)
    }

    await writeFileAtomic(fullManifestPath, `${JSON.stringify(manifest, null, 2)}\n`)
    updated.push(fullManifestPath)
  } catch (error) {
    for (const backup of backups.reverse()) {
      if (backup.contents !== undefined) {
        await writeFileAtomic(backup.path, backup.contents).catch(() => {})
      } else {
        await rm(backup.path, { force: true }).catch(() => {})
      }
    }
    await writeFileAtomic(fullManifestPath, originalManifestSource).catch(() => {})
    throw error
  }

  console.log(`\nPrincipia example "${exampleId}" prepared for ${plugin.label || plugin.id}`)
  if (created.length) {
    console.log('\nCreated:')
    for (const filePath of created) console.log(`  + ${filePath}`)
  }
  if (updated.length) {
    console.log('\nUpdated safely:')
    for (const filePath of updated) console.log(`  ~ ${filePath}`)
  }
  if (skipped.length) {
    console.log('\nSkipped existing files:')
    for (const filePath of skipped) console.log(`  - ${filePath}`)
    console.log('\nUse --force only when you intend to replace them.')
  }
  console.log(`\nEdit ${exampleDirectory} and commit the new example.\n`)
}


async function syncPlaygroundPackageVersion(options, target) {
  const manifestPath = await resolveManifestPathForTarget(options, target)
  const fullManifestPath = join(target, manifestPath)

  if (!existsSync(fullManifestPath)) {
    throw new Error(`Playground manifest not found: ${manifestPath}`)
  }

  const packageJson = await readPackageMetadata(target)
  const packageName = options.packageName?.trim() || packageJson.name?.trim()
  const packageVersion = options.packageVersion?.trim() || packageJson.version?.trim()

  if (!packageVersion) {
    throw new Error('Version sync needs --package-version or package.json version.')
  }
  assertPackageVersion(packageVersion)

  const original = await readFile(fullManifestPath, 'utf8')
  let manifest
  try {
    manifest = JSON.parse(original)
  } catch {
    throw new Error(`${manifestPath} is invalid JSON.`)
  }

  if (!manifest || typeof manifest !== 'object' || !Array.isArray(manifest.plugins) || !manifest.plugins.length) {
    throw new Error(`${manifestPath} must contain a non-empty plugins array.`)
  }

  let selected
  if (options.pluginId) {
    selected = manifest.plugins.filter((plugin) => plugin?.id === options.pluginId)
    if (!selected.length) {
      throw new Error(`Playground plugin "${options.pluginId}" was not found.`)
    }
  } else if (packageName) {
    selected = manifest.plugins.filter((plugin) => plugin?.asset?.package === packageName)
  }

  if (!selected?.length) {
    if (manifest.plugins.length === 1 && !packageName) {
      selected = [manifest.plugins[0]]
    } else if (!packageName) {
      throw new Error('Unable to choose a plugin. Pass --plugin-id or provide package.json name.')
    } else {
      throw new Error(`No Playground plugin uses npm package "${packageName}". Pass --plugin-id to choose one.`)
    }
  }

  for (const plugin of selected) {
    if (!plugin || typeof plugin !== 'object' || !plugin.asset || typeof plugin.asset !== 'object') {
      throw new Error(`Playground plugin "${plugin?.id || 'unknown'}" does not contain an asset object.`)
    }
    if (plugin.asset.provider !== 'jsdelivr-npm') {
      throw new Error(`Playground plugin "${plugin.id || 'unknown'}" does not use jsdelivr-npm.`)
    }
  }

  const changed = selected.filter((plugin) => plugin.asset.version !== packageVersion)
  if (!changed.length) {
    console.log(`\nPlayground package version is already ${packageVersion}.\n`)
    return
  }

  for (const plugin of changed) plugin.asset.version = packageVersion
  await writeFileAtomic(fullManifestPath, `${JSON.stringify(manifest, null, 2)}\n`)

  console.log(`\nSynchronized Playground package version to ${packageVersion}`)
  console.log(`Updated: ${fullManifestPath}`)
  for (const plugin of changed) {
    console.log(`  ~ ${plugin.id || plugin.asset.package}: ${plugin.asset.package}@${packageVersion}`)
  }
  console.log('')
}

async function addRuntimeImport(options, target) {
  const manifestPath = await resolveManifestPathForTarget(options, target)
  const fullManifestPath = join(target, manifestPath)
  if (!existsSync(fullManifestPath)) {
    throw new Error(`Playground manifest not found: ${fullManifestPath}`)
  }

  let manifest
  try {
    manifest = JSON.parse(await readFile(fullManifestPath, 'utf8'))
  } catch {
    throw new Error('The existing Playground manifest is not valid JSON.')
  }

  if (!manifest || !Array.isArray(manifest.plugins) || !manifest.plugins.length) {
    throw new Error('The existing Playground manifest must contain plugins.')
  }

  const plugin = options.pluginId
    ? manifest.plugins.find((candidate) => candidate?.id === options.pluginId)
    : manifest.plugins.find((candidate) => candidate?.id === manifest.defaultPlugin) || manifest.plugins[0]
  if (!plugin) throw new Error('The requested Playground plugin was not found.')
  if (plugin.adapter === 'css') throw new Error('CSS Playground plugins do not support runtime imports.')

  const id = slugify(options.addImport)
  if (id !== options.addImport) {
    throw new Error('--add-import must use lowercase kebab-case.')
  }
  assertPackageVersion(options.importVersion)
  const assetPath = normalizeAssetPath(options.importPath)
  const imports = Array.isArray(plugin.imports) ? plugin.imports : []
  if (imports.some((candidate) => candidate?.id === id)) {
    throw new Error(`Runtime import "${id}" already exists in plugin "${plugin.id}".`)
  }
  if (imports.length >= 8) throw new Error('A Playground plugin supports at most 8 runtime imports.')

  plugin.imports = [...imports, {
    id,
    asset: {
      provider: 'jsdelivr-npm',
      package: options.importPackage.trim(),
      version: options.importVersion.trim(),
      path: assetPath,
    },
  }]

  await writeFileAtomic(fullManifestPath, `${JSON.stringify(manifest, null, 2)}\n`)
  console.log(`\nAdded runtime import ${id} to ${plugin.id}`)
  console.log(`Updated: ${fullManifestPath}\n`)
}

async function main() {
  const options = parseArguments(process.argv.slice(2))
  if (options.listThemes) {
    printThemes()
    return
  }

  const target = resolve(process.cwd(), options.target)
  if (options.syncPackageVersion) {
    await syncPlaygroundPackageVersion(options, target)
    return
  }
  if (options.addExample) {
    await addExampleToPlayground(options, target)
    return
  }
  if (options.addImport) {
    await addRuntimeImport(options, target)
    return
  }
  const packageJson = await readPackageMetadata(target)
  const title = options.title?.trim() || humanize(packageJson.name || basename(target)) || 'My Project'
  const description = options.description?.trim() || packageJson.description?.trim()
  const root = normalizePath(options.root, 'Content root')
  const roots = options.roots ? normalizeRoots(options.roots) : undefined
  const entryPath = normalizePath(options.entry, 'Entry path')
  if (!/\.(md|markdown|mdown|mkdn|mkd)$/i.test(entryPath)) throw new Error('Entry path must name a Markdown file.')
  const entry = options.entry.trim().startsWith('/') ? `/${entryPath}` : entryPath
  const source = options.source ? parseRepository(options.source, '--source') : undefined
  const projectUrl = options.projectUrl ? validateUrl(options.projectUrl, '--project-url') : undefined
  const theme = normalizeThemeId(options.theme)
  const projectFilesRoot = options.projectFilesRoot
    ? normalizePath(options.projectFilesRoot, 'Project-files root')
    : undefined
  const manifest = await resolveManifestPathForTarget(options, target, true)
  const schemaBase = options.schemaBase === undefined ? undefined : normalizeSchemaBase(options.schemaBase)
  const rootSchema = schemaReference(PRIMARY_CONFIG_NAME, 'principia.schema.json', schemaBase, options.landing ? LANDING_SCHEMA_VERSION : SCHEMA_VERSION)
  const playgroundSchema = schemaReference(manifest, 'playground.schema.json', schemaBase, options.localAudio ? AUDIO_SCHEMA_VERSION : SCHEMA_VERSION)
  const versions = options.versions.map(parseVersion)
  if (versions.filter((version) => version.default).length > 1) {
    throw new Error('Only one --version may be marked as default.')
  }

  const playgroundAdapter = options.playground === 'auto'
    ? inferPlaygroundAdapter(packageJson)
    : options.playground
  const hasPlayground = playgroundAdapter !== 'none'
  if (hasPlayground && playgroundAdapter !== 'module' && (options.outputExplicit || options.outputField)) {
    throw new Error('--output is supported only for module Playground examples.')
  }
  const configPath = resolveConfigPath(target)
  const hadConfig = existsSync(configPath)
  if (options.localAudio && existsSync(join(target, manifest)) && !options.force) throw new Error('Existing Playground preserved. Use --add-example local-music --local-audio instead.')
  const playgroundSetup = hasPlayground
    ? (() => {
        const packageName = options.packageName?.trim() || packageJson.name?.trim()
        const packageVersion = options.packageVersion?.trim() || packageJson.version?.trim()
        if (!packageName) throw new Error('Playground setup needs --package or package.json name.')
        if (!packageVersion) throw new Error('Playground setup needs --package-version or package.json version.')
        assertPackageVersion(packageVersion)

        const pluginId = slugify(options.pluginId?.trim() || packageName)
        const pluginLabel = options.pluginLabel?.trim() || title
        const assetPath = normalizeAssetPath(
          options.assetPath?.trim() || inferAssetPath(packageJson, playgroundAdapter),
        )
        const examplesRoot = normalizePath(
          options.examplesRoot?.trim() || `.principia/playground/${pluginId}/examples`,
          'Examples root',
        )
        const exampleId = 'starter'
        const exampleDirectory = posix.join(examplesRoot, exampleId)
        const playgroundManifest = {
          $schema: playgroundSchema,
          title: `${pluginLabel} Playground`,
          description: `Interactive examples for ${pluginLabel}.`,
          defaultPlugin: pluginId,
          plugins: [
            {
              id: pluginId,
              label: pluginLabel,
              ...(description ? { description } : {}),
              adapter: playgroundAdapter,
              asset: {
                provider: 'jsdelivr-npm',
                package: packageName,
                version: packageVersion,
                path: assetPath,
              },
              examplesRoot,
              defaultExample: exampleId,
              examples: [{
                id: exampleId,
                label: options.localAudio ? 'Import local music' : 'Starter',
                ...(options.localAudio ? {localAudio: true, autoRun: false} : {}),
                ...(outputMetadata(options) ? { output: outputMetadata(options) } : {}),
              }],
            },
          ],
        }

        return { exampleDirectory, playgroundManifest, pluginLabel }
      })()
    : undefined

  const existingConfig = hadConfig && !options.force && options.landing ? JSON.parse(await readFile(configPath, 'utf8')) : undefined
  const landing = landingConfig(options, existingConfig?.title || title, existingConfig?.description || description, packageJson.private ? undefined : options.packageName || packageJson.name, hasPlayground || Boolean(existingConfig?.playground?.manifest))
  const config = {
    $schema: rootSchema,
    ...(landing ? {landing} : {}),
    title,
    ...(description ? { description } : {}),
    appearance: { theme },
    ...(source ? { source } : {}),
    ...(options.project || projectUrl
      ? {
          project: {
            ...(options.project ? { label: options.project.trim() } : {}),
            ...(projectUrl ? { url: projectUrl } : {}),
          },
        }
      : {}),
    ...(!options.projectFilesEnabled || projectFilesRoot
      ? {
          projectFiles: {
            ...(!options.projectFilesEnabled ? { enabled: false } : {}),
            ...(projectFilesRoot ? { root: projectFilesRoot } : {}),
          },
        }
      : {}),
    ...(hasPlayground ? { playground: { manifest } } : {}),
    ...(options.ref?.trim() ? { ref: options.ref.trim() } : {}),
    ...(roots ? { content: { roots } } : root === 'docs' ? {} : { content: { root } }),
    ...(options.logo?.trim() ? { logo: options.logo.trim() } : {}),
    ...(options.favicon?.trim() ? { favicon: options.favicon.trim() } : {}),
    ...(entry !== 'index.md' ? { entry } : {}),
    ...(!options.editLink ? { editLink: false } : {}),
    ...(versions.length ? { versions } : {}),
  }

  const created = []
  const updated = []
  const skipped = []
  const writesRoot = !hadConfig || options.force || Boolean(options.landing)
  const writesPlayground = Boolean(playgroundSetup) && (!existsSync(join(target, manifest)) || options.force)
  if (options.localAudio && !options.force && ['index.html','style.css','main.js'].some(file => existsSync(join(target, playgroundSetup.exampleDirectory, file)))) throw new Error('Local audio starter files already exist; choose a different examples root.')
  const schemaFiles = [
    ...(writesRoot ? [['principia.schema.json', options.landing ? LANDING_SCHEMA_VERSION : SCHEMA_VERSION]] : []),
    ...(writesPlayground ? [['playground.schema.json', options.localAudio ? AUDIO_SCHEMA_VERSION : SCHEMA_VERSION]] : []),
  ]
  const localSchemas = schemaBase === undefined
    ? await prepareLocalSchemas(target, schemaFiles, writesPlayground || options.landing ? manifest : undefined)
    : []

  await writeRootConfig(
    configPath,
    config,
    hasPlayground ? manifest : undefined,
    theme,
    options.themeExplicit,
    options,
    options.force,
    created,
    updated,
    skipped,
  )

  for (const [path, contents] of localSchemas) {
    await writeGeneratedFile(path, contents, false, created, skipped)
  }

  if (playgroundSetup && existsSync(join(target, manifest)) && !options.force) {
    skipped.push(join(target, manifest))
    console.log('Existing Playground preserved; use --add-example to extend it.')
  } else if (playgroundSetup) {
    const { exampleDirectory, playgroundManifest, pluginLabel } = playgroundSetup

    await writeGeneratedFile(
      join(target, manifest),
      `${JSON.stringify(playgroundManifest, null, 2)}
`,
      options.force,
      created,
      skipped,
    )

    if (playgroundAdapter === 'css') {
      await writeGeneratedFile(
        join(target, exampleDirectory, 'index.html'),
        cssStarterHtml(pluginLabel),
        options.force,
        created,
        skipped,
      )
      await writeGeneratedFile(
        join(target, exampleDirectory, 'style.css'),
        cssStarterStyles(),
        options.force,
        created,
        skipped,
      )
    } else if (playgroundAdapter === 'dom') {
      await writeGeneratedFile(
        join(target, exampleDirectory, 'index.html'),
        options.localAudio ? audioStarterHtml() : domStarterHtml(pluginLabel),
        options.force,
        created,
        skipped,
      )
      await writeGeneratedFile(
        join(target, exampleDirectory, 'style.css'),
        options.localAudio ? audioStarterStyles() : domStarterStyles(),
        options.force,
        created,
        skipped,
      )
      await writeGeneratedFile(
        join(target, exampleDirectory, 'main.js'),
        options.localAudio ? audioRunner() : domRunner(),
        options.force,
        created,
        skipped,
      )
    } else {
      await writeGeneratedFile(
        join(target, exampleDirectory, 'main.js'),
        moduleRunner(options.output, options.outputField),
        options.force,
        created,
        skipped,
      )
      const metadata = moduleMetadata(pluginLabel, options.moduleMode, options.moduleEditable)
      if (metadata) {
        await writeGeneratedFile(
          join(target, exampleDirectory, 'example.json'),
          `${JSON.stringify(metadata, null, 2)}
`,
          options.force,
          created,
          skipped,
        )
      }
    }
  }

  const configOnly = options.configOnly || Boolean(source) || hadConfig
  if (!configOnly) {
    const contentRoots = roots ?? [root]
    for (const [index, contentRoot] of contentRoots.entries()) {
      const directory = contentRoot === '.' ? target : join(target, contentRoot)
      const files = index === 0 && !roots
        ? ['index.md', 'getting-started.md', 'customization.md']
        : ['index.md']

      for (const file of files) {
        const template = await readFile(join(templateRoot, 'docs', file), 'utf8')
        const section = roots
          ? humanize(contentRoot.split('/').pop() || 'Documentation')
          : title
        const heading = index === 0 ? title : `${title} ${section}`
        let contents = template.replace(/^# My Project$/m, `# ${heading}`)

        if (hasPlayground && index === 0 && file === 'index.md') {
          contents += documentationPlaygroundSnippet(playgroundAdapter)
        }

        const primaryRoot = contentRoot === '.' ? '' : contentRoot
        const isEntry = index === 0 && file === 'index.md'
        const entryAtRoot = entry.startsWith('/') || !primaryRoot || entry.toLowerCase().startsWith(`${primaryRoot.toLowerCase()}/`)
        const outputPath = isEntry ? (entryAtRoot ? join(target, entryPath) : join(directory, entryPath)) : join(directory, file)
        await writeGeneratedFile(
          outputPath,
          contents,
          options.force,
          created,
          skipped,
        )
      }
    }
  }

  console.log(`\nPrincipia ${hasPlayground ? `${playgroundAdapter} playground` : 'documentation'} prepared in ${target}`)
  if (created.length) {
    console.log('\nCreated:')
    for (const path of created) console.log(`  + ${path}`)
  }
  if (updated.length) {
    console.log('\nUpdated safely:')
    for (const path of updated) console.log(`  ~ ${path}`)
  }
  if (skipped.length) {
    console.log('\nSkipped existing files:')
    for (const path of skipped) console.log(`  - ${path}`)
    console.log('\nUse --force only when you intend to replace them.')
  }
  console.log('\nNext steps:')
  console.log(`  1. Review ${basename(configPath)}`)
  if (hasPlayground) console.log(`  2. Edit the normal files under ${options.examplesRoot || `${posix.dirname(manifest)}/playground/<plugin>/examples`}`)
  console.log('  3. Commit and push the generated files')
  console.log('  4. Open /owner/repository in Principia\n')
}

main().catch((error) => {
  console.error(`\nPrincipia setup failed: ${error instanceof Error ? error.message : String(error)}\n`)
  process.exitCode = 1
})
