import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

// Run npm through its JS entry point rather than a platform-specific shell.
const npm = process.env.npm_execpath
assert.ok(npm, 'Run this check via npm run pack:check')
const cwd = fileURLToPath(new URL('../', import.meta.url))
const result = spawnSync(process.execPath, [npm, 'pack', '--dry-run', '--json', '--ignore-scripts'], {
  cwd, encoding: 'utf8',
})
if (result.error) throw result.error
assert.equal(result.status, 0, result.stderr || result.stdout)
const [pack] = JSON.parse(result.stdout)
const manifest = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'))
assert.equal(pack.name, '@blcklab/create-principia')
assert.equal(pack.version, manifest.version)
assert.deepEqual(manifest.bin, { 'create-principia': './bin/create-principia.mjs' })
const expected = [
  'CHANGELOG.md', 'LICENSE', 'README.md', 'package.json',
  'bin/create-principia.mjs',
  'schemas/v0.22/playground.schema.json', 'schemas/v0.22/principia.schema.json',
  'schemas/v0.23/playground.schema.json', 'schemas/v0.23.3/principia.schema.json',
  'template/docs/customization.md', 'template/docs/getting-started.md', 'template/docs/index.md',
].sort()
assert.deepEqual(pack.files.map(file => file.path).sort(), expected,
  'Only executable, bundled schemas, starter templates and essential metadata may ship')
console.log(`PASS npm package allowlist: ${expected.length} files, ${pack.size} packed bytes, no internal docs or tests`)
