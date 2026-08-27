import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { spawnSync } from 'node:child_process'

const root = await mkdtemp(join(tmpdir(), 'create-principia-'))
const cli = new URL('./bin/create-principia.mjs', import.meta.url)

function run(target, args = []) {
  const result = spawnSync(process.execPath, [cli.pathname, target, ...args], {
    encoding: 'utf8',
  })
  assert.equal(result.status, 0, result.stderr || result.stdout)
  return result
}

function runFailure(target, args = []) {
  const result = spawnSync(process.execPath, [cli.pathname, target, ...args], {
    encoding: 'utf8',
  })
  assert.notEqual(result.status, 0, 'Expected the initializer to fail.')
  return result
}

try {

  const themesResult = run('.', ['--list-themes'])
  assert.match(themesResult.stdout, /Core Principia themes:/)
  assert.match(themesResult.stdout, /kireix-aurora/)
  assert.match(themesResult.stdout, /kireix-sakura/)
  const docsTarget = join(root, 'docs-only')
  run(docsTarget, ['--title', 'Docs Only'])
  const docsConfig = JSON.parse(await readFile(join(docsTarget, 'principia.config.json'), 'utf8'))
  assert.equal(docsConfig.$schema, 'https://raw.githubusercontent.com/blcklab/principia/main/public/schemas/v0.22/principia.schema.json')
  assert.equal(docsConfig.title, 'Docs Only')
  assert.deepEqual(docsConfig.appearance, { theme: 'principia' })
  assert.equal('pages' in docsConfig, false)
  assert.match(await readFile(join(docsTarget, 'docs/index.md'), 'utf8'), /# Docs Only/)

  const themedTarget = join(root, 'themed')
  run(themedTarget, ['--theme', 'kireix-aurora'])
  const themedConfig = JSON.parse(await readFile(join(themedTarget, 'principia.config.json'), 'utf8'))
  assert.deepEqual(themedConfig.appearance, { theme: 'kireix-aurora' })

  const invalidThemeTarget = join(root, 'invalid-theme')
  const invalidThemeResult = runFailure(invalidThemeTarget, ['--theme', 'https://example.com/theme.js'])
  assert.match(invalidThemeResult.stderr, /--theme must use lowercase letters, numbers, and hyphens/)
  await assert.rejects(readFile(join(invalidThemeTarget, 'principia.config.json')), /ENOENT/)

  const localSchemaTarget = join(root, 'local-schema')
  run(localSchemaTarget, ['--schema-base', 'http://localhost:5173/schemas/v0.16/'])
  const localSchemaConfig = JSON.parse(await readFile(join(localSchemaTarget, 'principia.config.json'), 'utf8'))
  assert.equal(localSchemaConfig.$schema, 'http://localhost:5173/schemas/v0.16/principia.schema.json')

  const invalidSchemaResult = runFailure(join(root, 'invalid-schema'), [
    '--schema-base', 'ftp://localhost/schemas/v0.16',
  ])
  assert.match(invalidSchemaResult.stderr, /must use http:\/\/ or https:\/\//)

  const cssTarget = join(root, 'css')
  await mkdir(cssTarget, { recursive: true })
  await writeFile(join(cssTarget, 'package.json'), JSON.stringify({
    name: '@blcklab/edencss',
    version: '1.0.1',
    description: 'CSS utilities',
    style: './dist/edencss.css',
  }))
  run(cssTarget, ['--playground', 'auto'])
  const cssManifest = JSON.parse(await readFile(join(cssTarget, '.principia/playground.json'), 'utf8'))
  assert.equal(cssManifest.$schema, 'https://raw.githubusercontent.com/blcklab/principia/main/public/schemas/v0.22/playground.schema.json')
  assert.equal(cssManifest.plugins[0].asset.path, 'dist/edencss.css')
  assert.equal(cssManifest.plugins[0].adapter, 'css')
  assert.equal(cssManifest.plugins[0].examplesRoot, '.principia/playground/edencss/examples')
  assert.deepEqual(cssManifest.plugins[0].examples, [{ id: 'starter', label: 'Starter' }])
  assert.match(
    await readFile(join(cssTarget, '.principia/playground/edencss/examples/starter/index.html'), 'utf8'),
    /EdenCSS Playground/,
  )
  assert.match(
    await readFile(join(cssTarget, '.principia/playground/edencss/examples/starter/style.css'), 'utf8'),
    /background/,
  )
  assert.match(
    await readFile(join(cssTarget, 'docs/index.md'), 'utf8'),
    /html playground/,
  )


  run(cssTarget, ['--add-example', 'buttons', '--group', 'Components', '--order', '20'])
  assert.match(
    await readFile(join(cssTarget, '.principia/playground/edencss/examples/buttons/index.html'), 'utf8'),
    /EdenCSS Playground/,
  )
  await assert.rejects(
    readFile(join(cssTarget, '.principia/playground/edencss/examples/buttons/style.css')),
    /ENOENT/,
  )
  const cssManifestWithExample = JSON.parse(await readFile(join(cssTarget, '.principia/playground.json'), 'utf8'))
  assert.deepEqual(cssManifestWithExample.plugins[0].examples, [
    { id: 'starter', label: 'Starter' },
    { id: 'buttons', label: 'Buttons', group: 'Components', order: 20 },
  ])

  const moduleTarget = join(root, 'module')
  await mkdir(moduleTarget, { recursive: true })
  await writeFile(join(moduleTarget, 'package.json'), JSON.stringify({
    name: '@blcklab/helios',
    version: '1.1.5',
    exports: { '.': { import: './dist/index.js' } },
  }))
  run(moduleTarget, ['--playground', 'auto'])
  const moduleManifest = JSON.parse(await readFile(join(moduleTarget, '.principia/playground.json'), 'utf8'))
  assert.equal(moduleManifest.plugins[0].asset.path, 'dist/index.js')
  assert.equal(moduleManifest.plugins[0].adapter, 'module')
  assert.equal(moduleManifest.plugins[0].examplesRoot, '.principia/playground/helios/examples')
  assert.deepEqual(moduleManifest.plugins[0].examples, [{ id: 'starter', label: 'Starter' }])
  const runner = await readFile(join(moduleTarget, '.principia/playground/helios/examples/starter/main.js'), 'utf8')
  assert.match(runner, /export async function run/)
  assert.match(
    await readFile(join(moduleTarget, 'docs/index.md'), 'utf8'),
    /javascript playground/,
  )


  run(moduleTarget, ['--add-example', 'solar-position', '--example-label', 'Solar Position'])
  assert.match(
    await readFile(join(moduleTarget, '.principia/playground/helios/examples/solar-position/main.js'), 'utf8'),
    /export async function run/,
  )
  const moduleManifestWithExample = JSON.parse(await readFile(join(moduleTarget, '.principia/playground.json'), 'utf8'))
  assert.deepEqual(moduleManifestWithExample.plugins[0].examples, [
    { id: 'starter', label: 'Starter' },
    { id: 'solar-position', label: 'Solar Position' },
  ])

  const htmlOutputTarget = join(root, 'html-output')
  await mkdir(htmlOutputTarget, { recursive: true })
  await writeFile(join(htmlOutputTarget, 'package.json'), JSON.stringify({
    name: '@blcklab/sumijs',
    version: '1.0.0',
    module: './dist/index.js',
  }))
  run(htmlOutputTarget, [
    '--playground', 'module',
    '--output', 'html',
    '--output-field', 'html',
  ])
  const htmlOutputManifest = JSON.parse(await readFile(
    join(htmlOutputTarget, '.principia/playground.json'),
    'utf8',
  ))
  assert.deepEqual(htmlOutputManifest.plugins[0].examples[0].output, {
    mode: 'html',
    field: 'html',
  })
  const htmlOutputRunner = await readFile(
    join(htmlOutputTarget, '.principia/playground/sumijs/examples/starter/main.js'),
    'utf8',
  )
  assert.match(htmlOutputRunner, /style="color:#6366f1"/)
  assert.match(htmlOutputRunner, /\["html"\]: html/)

  run(htmlOutputTarget, [
    '--add-example', 'colored-ascii',
    '--output', 'html',
    '--output-field', 'html',
  ])
  const htmlOutputManifestWithExample = JSON.parse(await readFile(
    join(htmlOutputTarget, '.principia/playground.json'),
    'utf8',
  ))
  assert.deepEqual(htmlOutputManifestWithExample.plugins[0].examples[1].output, {
    mode: 'html',
    field: 'html',
  })

  const invalidNestedField = runFailure(htmlOutputTarget, [
    '--add-example', 'invalid-field',
    '--output', 'html',
    '--output-field', 'result.html',
  ])
  assert.match(invalidNestedField.stderr, /top-level property name without dots/)

  const invalidCssOutput = runFailure(cssTarget, [
    '--add-example', 'invalid-html',
    '--output', 'html',
  ])
  assert.match(invalidCssOutput.stderr, /supported only for module Playground examples/)

  const domTarget = join(root, 'dom')
  await mkdir(domTarget, { recursive: true })
  await writeFile(join(domTarget, 'package.json'), JSON.stringify({
    name: '@blcklab/freedom',
    version: '0.2.1',
    exports: { '.': { import: './dist/index.js' } },
  }))
  run(domTarget, ['--playground', 'dom'])
  const domManifest = JSON.parse(await readFile(join(domTarget, '.principia/playground.json'), 'utf8'))
  assert.equal(domManifest.$schema, 'https://raw.githubusercontent.com/blcklab/principia/main/public/schemas/v0.22/playground.schema.json')
  assert.equal(domManifest.plugins[0].adapter, 'dom')
  assert.equal(domManifest.plugins[0].asset.path, 'dist/index.js')
  assert.match(
    await readFile(join(domTarget, '.principia/playground/freedom/examples/starter/index.html'), 'utf8'),
    /demo-widget/,
  )
  assert.match(
    await readFile(join(domTarget, '.principia/playground/freedom/examples/starter/style.css'), 'utf8'),
    /playground-root/,
  )
  assert.match(
    await readFile(join(domTarget, '.principia/playground/freedom/examples/starter/main.js'), 'utf8'),
    /export function run\(\{ module, imports, inputs \}\)/,
  )
  assert.match(await readFile(join(domTarget, 'docs/index.md'), 'utf8'), /Interactive DOM Playground/)
  assert.doesNotMatch(await readFile(join(domTarget, 'docs/index.md'), 'utf8'), /dom playground/)

  run(domTarget, ['--add-example', 'resizable-window', '--group', 'Windows'])
  for (const file of ['index.html', 'style.css', 'main.js']) {
    await readFile(join(domTarget, `.principia/playground/freedom/examples/resizable-window/${file}`), 'utf8')
  }
  const domManifestWithExample = JSON.parse(await readFile(join(domTarget, '.principia/playground.json'), 'utf8'))
  assert.deepEqual(domManifestWithExample.plugins[0].examples, [
    { id: 'starter', label: 'Starter' },
    { id: 'resizable-window', label: 'Resizable Window', group: 'Windows' },
  ])

  const invalidDomOutput = runFailure(domTarget, [
    '--add-example', 'invalid-output',
    '--output', 'html',
  ])
  assert.match(invalidDomOutput.stderr, /supported only for module Playground examples/)


  run(domTarget, [
    '--add-import', 'renderer',
    '--import-package', '@blcklab/renderer',
    '--import-version', '1.2.0',
    '--import-path', 'dist/index.js',
  ])
  const domManifestWithImport = JSON.parse(await readFile(join(domTarget, '.principia/playground.json'), 'utf8'))
  assert.deepEqual(domManifestWithImport.plugins[0].imports, [{
    id: 'renderer',
    asset: {
      provider: 'jsdelivr-npm',
      package: '@blcklab/renderer',
      version: '1.2.0',
      path: 'dist/index.js',
    },
  }])

  const duplicateImport = runFailure(domTarget, [
    '--add-import', 'renderer',
    '--import-package', '@blcklab/renderer',
    '--import-version', '1.2.1',
    '--import-path', 'dist/index.js',
  ])
  assert.match(duplicateImport.stderr, /already exists/)

  const cssImportFailure = runFailure(cssTarget, [
    '--add-import', 'runtime',
    '--import-package', 'runtime',
    '--import-version', '1.0.0',
    '--import-path', 'dist/index.js',
  ])
  assert.match(cssImportFailure.stderr, /do not support runtime imports/)

  const hybridTarget = join(root, 'hybrid')
  await mkdir(hybridTarget, { recursive: true })
  await writeFile(join(hybridTarget, 'package.json'), JSON.stringify({
    name: 'hybrid-package',
    version: '2.0.0',
    module: './dist/index.js',
  }))
  run(hybridTarget, ['--playground', 'module', '--module-mode', 'hybrid'])
  const hybridMetadata = JSON.parse(await readFile(
    join(hybridTarget, '.principia/playground/hybrid-package/examples/starter/example.json'),
    'utf8',
  ))
  assert.equal(hybridMetadata.mode, 'hybrid')
  assert.equal(hybridMetadata.editable, true)

  const latestTarget = join(root, 'latest')
  await mkdir(latestTarget, { recursive: true })
  await writeFile(join(latestTarget, 'package.json'), JSON.stringify({
    name: 'latest-package',
    version: '1.0.0',
    style: './dist/index.css',
  }))
  run(latestTarget, ['--playground', 'css', '--package-version', 'latest'])
  const latestManifest = JSON.parse(await readFile(join(latestTarget, '.principia/playground.json'), 'utf8'))
  assert.equal(latestManifest.plugins[0].asset.version, 'latest')

  await writeFile(join(cssTarget, 'package.json'), JSON.stringify({
    name: '@blcklab/edencss',
    version: '1.0.2',
    description: 'CSS utilities',
    style: './dist/edencss.css',
  }))
  run(cssTarget, ['--sync-package-version'])
  const syncedCssManifest = JSON.parse(await readFile(join(cssTarget, '.principia/playground.json'), 'utf8'))
  assert.equal(syncedCssManifest.plugins[0].asset.version, '1.0.2')

  run(cssTarget, ['--sync-package-version', '--package-version', 'latest'])
  const latestSyncedCssManifest = JSON.parse(await readFile(join(cssTarget, '.principia/playground.json'), 'utf8'))
  assert.equal(latestSyncedCssManifest.plugins[0].asset.version, 'latest')

  const multiSyncTarget = join(root, 'multi-sync')
  await mkdir(join(multiSyncTarget, '.principia'), { recursive: true })
  await writeFile(join(multiSyncTarget, 'package.json'), JSON.stringify({
    name: '@blcklab/shared-package',
    version: '3.2.1',
  }))
  await writeFile(join(multiSyncTarget, '.principia/playground.json'), JSON.stringify({
    plugins: [
      {
        id: 'css',
        adapter: 'css',
        asset: { provider: 'jsdelivr-npm', package: '@blcklab/shared-package', version: '3.0.0', path: 'dist/index.css' },
        examples: [{ id: 'starter', label: 'Starter', html: '<p>CSS</p>' }],
      },
      {
        id: 'module',
        adapter: 'module',
        asset: { provider: 'jsdelivr-npm', package: '@blcklab/shared-package', version: '3.0.0', path: 'dist/index.js' },
        examples: [{ id: 'starter', label: 'Starter', runner: 'main.js' }],
      },
      {
        id: 'other',
        adapter: 'module',
        asset: { provider: 'jsdelivr-npm', package: 'other-package', version: '1.0.0', path: 'dist/index.js' },
        examples: [{ id: 'starter', label: 'Starter', runner: 'main.js' }],
      },
    ],
  }, null, 2))
  run(multiSyncTarget, ['--sync-package-version'])
  const multiSynced = JSON.parse(await readFile(join(multiSyncTarget, '.principia/playground.json'), 'utf8'))
  assert.equal(multiSynced.plugins[0].asset.version, '3.2.1')
  assert.equal(multiSynced.plugins[1].asset.version, '3.2.1')
  assert.equal(multiSynced.plugins[2].asset.version, '1.0.0')

  run(multiSyncTarget, ['--sync-package-version', '--plugin-id', 'other', '--package-version', '1.1.0'])
  const pluginSynced = JSON.parse(await readFile(join(multiSyncTarget, '.principia/playground.json'), 'utf8'))
  assert.equal(pluginSynced.plugins[2].asset.version, '1.1.0')

  const missingSyncPlugin = runFailure(multiSyncTarget, [
    '--sync-package-version', '--plugin-id', 'missing',
  ])
  assert.match(missingSyncPlugin.stderr, /was not found/)

  const existingTarget = join(root, 'existing')
  await mkdir(existingTarget, { recursive: true })
  await writeFile(join(existingTarget, 'package.json'), JSON.stringify({
    name: 'existing-css',
    version: '1.0.0',
    style: './dist/index.css',
  }))
  await writeFile(join(existingTarget, 'principia.config.json'), JSON.stringify({
    title: 'Existing Docs',
    content: { root: 'guide' },
  }, null, 2))
  run(existingTarget, ['--playground', 'auto'])
  const mergedConfig = JSON.parse(await readFile(join(existingTarget, 'principia.config.json'), 'utf8'))
  assert.equal(mergedConfig.title, 'Existing Docs')
  assert.deepEqual(mergedConfig.content, { root: 'guide' })
  assert.equal('appearance' in mergedConfig, false)
  assert.deepEqual(mergedConfig.playground, { manifest: '.principia/playground.json' })
  await assert.rejects(readFile(join(existingTarget, 'docs/index.md')), /ENOENT/)

  run(existingTarget, ['--theme', 'ocean'])
  const themedExistingConfig = JSON.parse(await readFile(join(existingTarget, 'principia.config.json'), 'utf8'))
  assert.equal(themedExistingConfig.title, 'Existing Docs')
  assert.deepEqual(themedExistingConfig.content, { root: 'guide' })
  assert.deepEqual(themedExistingConfig.appearance, { theme: 'ocean' })

  const legacyTarget = join(root, 'legacy-scriptoria')
  await mkdir(join(legacyTarget, '.scriptoria'), { recursive: true })
  await writeFile(join(legacyTarget, 'package.json'), JSON.stringify({
    name: 'legacy-css',
    version: '2.0.0',
    style: './dist/index.css',
  }))
  await writeFile(join(legacyTarget, 'scriptoria.config.json'), JSON.stringify({
    title: 'Legacy Docs',
    content: { root: 'docs' },
  }, null, 2))
  await writeFile(join(legacyTarget, '.scriptoria/playground.json'), JSON.stringify({
    plugins: [
      {
        id: 'legacy-css',
        label: 'Legacy CSS',
        adapter: 'css',
        asset: { provider: 'jsdelivr-npm', package: 'legacy-css', version: '1.9.0', path: 'dist/index.css' },
        examplesRoot: '.scriptoria/playground/legacy-css/examples',
      },
    ],
  }, null, 2))
  run(legacyTarget, ['--theme', 'ocean'])
  const legacyConfig = JSON.parse(await readFile(join(legacyTarget, 'scriptoria.config.json'), 'utf8'))
  assert.equal(legacyConfig.title, 'Legacy Docs')
  assert.deepEqual(legacyConfig.appearance, { theme: 'ocean' })
  await assert.rejects(readFile(join(legacyTarget, 'principia.config.json')), /ENOENT/)
  run(legacyTarget, ['--sync-package-version'])
  const legacyManifest = JSON.parse(await readFile(join(legacyTarget, '.scriptoria/playground.json'), 'utf8'))
  assert.equal(legacyManifest.plugins[0].asset.version, '2.0.0')
  await assert.rejects(readFile(join(legacyTarget, '.principia/playground.json')), /ENOENT/)

  const invalidConfigTarget = join(root, 'invalid-existing-config')
  await mkdir(invalidConfigTarget, { recursive: true })
  await writeFile(join(invalidConfigTarget, 'package.json'), JSON.stringify({
    name: 'invalid-existing-css',
    version: '1.0.0',
    style: './dist/index.css',
  }))
  await writeFile(join(invalidConfigTarget, 'principia.config.json'), '{ invalid json')
  const invalidConfigFailure = runFailure(invalidConfigTarget, ['--playground', 'auto'])
  assert.match(invalidConfigFailure.stderr, /principia\.config\.json is invalid JSON/)
  await assert.rejects(
    readFile(join(invalidConfigTarget, '.principia/playground.json')),
    /ENOENT/,
  )

  const multiTarget = join(root, 'multi')
  run(multiTarget, ['--roots', 'docs,notes,changelog'])
  const multiConfig = JSON.parse(await readFile(join(multiTarget, 'principia.config.json'), 'utf8'))
  assert.deepEqual(multiConfig.content.roots, ['docs', 'notes', 'changelog'])

  const invalidAutoTarget = join(root, 'invalid-auto')
  await mkdir(invalidAutoTarget, { recursive: true })
  await writeFile(join(invalidAutoTarget, 'package.json'), JSON.stringify({
    name: 'no-entry',
    version: '1.0.0',
  }))
  const autoFailure = runFailure(invalidAutoTarget, ['--playground', 'auto'])
  assert.match(autoFailure.stderr, /Unable to detect a CSS or browser module entry/)
  await assert.rejects(readFile(join(invalidAutoTarget, 'principia.config.json')), /ENOENT/)

  const missingManifestFailure = runFailure(join(root, 'missing-manifest'), ['--add-example', 'demo'])
  assert.match(missingManifestFailure.stderr, /Playground manifest not found/)

  console.log('All initializer tests passed.')
} finally {
  await rm(root, { recursive: true, force: true })
}
