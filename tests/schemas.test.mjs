import assert from 'node:assert/strict'
import { mkdtemp, mkdir, readFile, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'

const root = await mkdtemp(join(tmpdir(), 'principia-schemas-'))
const cli = fileURLToPath(new URL('../bin/create-principia.mjs', import.meta.url))
const schemaDir = '.principia/schemas/v0.22'
const json = async path => JSON.parse(await readFile(path, 'utf8'))
const run = (dir, args = [], fail = false) => {
  const result = spawnSync(process.execPath, [cli, dir, ...args], { encoding: 'utf8' })
  assert.equal(result.error, undefined)
  assert.equal(result.status === 0, !fail, result.stderr || result.stdout)
  return result
}
const fixture = async name => {
  const dir = join(root, name)
  await mkdir(dir)
  await writeFile(join(dir, 'package.json'), '{"name":"demo","version":"1.0.0","module":"dist/index.js","style":"dist/index.css"}')
  return dir
}
async function verifyReference(dir, file, schemaName) {
  const path = join(dir, file)
  const data = await json(path)
  const expected = await readFile(new URL(`../schemas/v0.22/${schemaName}`, import.meta.url))
  const actual = resolve(dirname(path), data.$schema)
  assert.equal(actual, join(dir, schemaDir, schemaName))
  assert.deepEqual(await readFile(actual), expected)
  assert.equal(data.$schema.includes('\\'), false)
}
try {
  for (const [name, args, manifest] of [
    ['docs', [], null],
    ['config-only', ['--config-only'], null],
    ['external', ['--source', 'acme/docs'], null],
    ['css', ['--playground','css'], '.principia/playground.json'],
    ['module', ['--playground','module'], '.principia/playground.json'],
    ['dom', ['--playground','dom'], '.principia/playground.json'],
    ['nested', ['--playground','module','--manifest','custom config/nested/play.json'], 'custom config/nested/play.json'],
    ['root', ['--playground','module','--manifest','play.json'], 'play.json'],
  ]) {
    const dir = await fixture(name)
    run(dir, args)
    await verifyReference(dir, 'principia.config.json', 'principia.schema.json')
    if (manifest) await verifyReference(dir, manifest, 'playground.schema.json')
    else await assert.rejects(readFile(join(dir, schemaDir, 'playground.schema.json')), {code:'ENOENT'})
    const config = await readFile(join(dir,'principia.config.json'))
    run(dir, args)
    assert.deepEqual(await readFile(join(dir,'principia.config.json')),config)
  }
  const hosted = await fixture('hosted')
  run(hosted,['--playground','module','--schema-base','https://example.com/schemas/v0.22/'])
  assert.equal((await json(join(hosted,'principia.config.json'))).$schema,'https://example.com/schemas/v0.22/principia.schema.json')
  assert.equal((await json(join(hosted,'.principia/playground.json'))).$schema,'https://example.com/schemas/v0.22/playground.schema.json')
  await assert.rejects(readFile(join(hosted,schemaDir,'principia.schema.json')), {code:'ENOENT'})
  const legacy = await fixture('legacy')
  const old = '{"title":"Legacy","$schema":"https://example.com/old.json","playground":{"manifest":"legacy/play.json"}}'
  await writeFile(join(legacy,'scriptoria.config.json'),old)
  run(legacy,['--playground','module'])
  assert.equal(await readFile(join(legacy,'scriptoria.config.json'),'utf8'),old)
  await verifyReference(legacy,'legacy/play.json','playground.schema.json')
  await assert.rejects(readFile(join(legacy,schemaDir,'principia.schema.json')), {code:'ENOENT'})
  const conflict = await fixture('conflict')
  await mkdir(join(conflict,schemaDir),{recursive:true})
  const conflictPath = join(conflict,schemaDir,'playground.schema.json')
  await writeFile(conflictPath,'{"custom":true}')
  for (const args of [[],['--force']]) {
    assert.match(run(conflict,['--playground','module',...args],true).stderr,/Existing schema differs/)
    assert.equal(await readFile(conflictPath,'utf8'),'{"custom":true}')
    await assert.rejects(readFile(join(conflict,'principia.config.json')), {code:'ENOENT'})
    await assert.rejects(readFile(join(conflict,schemaDir,'principia.schema.json')), {code:'ENOENT'})
  }
  const collision = await fixture('collision')
  assert.match(run(collision,['--playground','module','--manifest',`${schemaDir}/principia.schema.json`],true).stderr,/conflicts with a bundled schema/)
  await assert.rejects(readFile(join(collision,'principia.config.json')), {code:'ENOENT'})
  for (const name of ['basic','complete','multi-root']) {
    const path=fileURLToPath(new URL(`../examples/${name}.json`,import.meta.url))
    const config=await json(path)
    assert.equal(resolve(dirname(path),config.$schema),fileURLToPath(new URL('../schemas/v0.22/principia.schema.json',import.meta.url)))
  }
  console.log('PASS local schema references, custom paths, hosted overrides, legacy preservation, conflicts, and examples')
} finally { await rm(root,{recursive:true,force:true}) }
