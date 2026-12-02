import assert from 'node:assert/strict'
import { mkdtemp, mkdir, readFile, writeFile, rm, readdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'
const root = await mkdtemp(join(tmpdir(), 'principia-compatibility-'))
const cli = fileURLToPath(new URL('../bin/create-principia.mjs', import.meta.url))
const read = (dir, path) => readFile(join(dir,path),'utf8')
const json = async (dir,path) => JSON.parse(await read(dir,path))
const run = (dir,args=[],fail=false) => {
  const r = spawnSync(process.execPath,[cli,dir,...args],{encoding:'utf8'})
  assert.equal(r.error,undefined)
  assert.equal(r.status===0,!fail,r.stderr || r.stdout)
  return r
}
const fixture = async name => {const d=join(root,name);await mkdir(d);await writeFile(join(d,'package.json'),JSON.stringify({name:'demo',version:'1.2.3',module:'dist/index.js'}));return d}
const snapshot = async (dir) => Object.fromEntries(await Promise.all((await readdir(dir,{recursive:true,withFileTypes:true})).filter(x=>x.isFile()).map(async x=>{const p=join(x.parentPath??x.path,x.name);return [p,await readFile(p,'base64')]})))
try {
  const custom=await fixture('custom path with spaces')
  const manifest='configuration/playground.json'
  run(custom,['--playground','module','--manifest',manifest])
  const original=await snapshot(custom)
  run(custom,['--playground','dom','--plugin-id','unrelated'])
  assert.deepEqual(await snapshot(custom),original)
  run(custom,['--playground','module','--manifest','.principia/playground.json'],true)
  assert.deepEqual(await snapshot(custom),original)
  run(custom,['--add-example','custom','--examples-root','examples/custom','--example-label','My example'])
  run(custom,['--add-example','custom'])
  let m=await json(custom,manifest)
  assert.deepEqual(m.plugins[0].examples[1],{id:'custom',label:'My example',directory:'examples/custom/custom'})
  await read(custom,'examples/custom/custom/main.js')
  run(custom,['--add-import','renderer','--import-package','renderer','--import-version','1.0.0','--import-path','./dist/index.js'])
  run(custom,['--sync-package-version','--package-version','2.0.0'])
  m=await json(custom,manifest)
  assert.equal(m.plugins[0].asset.version,'2.0.0');assert.equal(m.plugins[0].imports[0].asset.path,'dist/index.js')
  await assert.rejects(read(custom,'.principia/playground.json'),/ENOENT/)
  const before=await snapshot(custom)
  run(custom,['--sync-package-version','--package','other','--package-version','3.0.0'],true)
  run(custom,['--add-example','custom','--output','html'],true)
  run(custom,['--add-import','bad'],true)
  run(custom,['--add-import','bad','--import-package','bad','--import-version','1.0.0','--import-path','../dist/index.js'],true)
  run(custom,['--sync-package-version','--add-example','bad'],true)
  assert.deepEqual(await snapshot(custom),before)
  console.log('PASS custom manifest, idempotence, maintenance, invalid operations')
  for(const [name,entry,expected] of [['nested','guide/start.md','docs/guide/start.md'],['absolute','/intro.md','intro.md'],['prefixed','docs/intro.markdown','docs/intro.markdown']]) {
    const d=await fixture(name);run(d,['--entry',entry]);await read(d,expected);assert.equal((await json(d,'principia.config.json')).entry,entry)
  }
  console.log('PASS custom entry paths')
  const legacy=await fixture('legacy');await writeFile(join(legacy,'scriptoria.config.json'),JSON.stringify({title:'Legacy',playground:{enabled:false,manifest:'legacy/play.json'}}));run(legacy,['--playground','module']);run(legacy,['--add-example','extra']);assert.deepEqual((await json(legacy,'scriptoria.config.json')).playground,{enabled:false,manifest:'legacy/play.json'});await assert.rejects(read(legacy,'principia.config.json'),/ENOENT/);await read(legacy,'legacy/play.json')
  console.log('PASS legacy custom manifest and disabled setting preservation')
  const explicit=await fixture('explicit');await mkdir(join(explicit,'.principia'));await writeFile(join(explicit,'.principia/playground.json'),JSON.stringify({plugins:[{id:'demo',label:'Demo',adapter:'module',asset:{provider:'jsdelivr-npm',package:'demo',version:'1.0.0',path:'dist/index.js'},examples:[{id:'original',label:'Original',runner:'main.js'}]}]}));run(explicit,['--add-example','added']);assert.equal((await json(explicit,'.principia/playground.json')).plugins[0].examples[1].directory,'.principia/playground/demo/examples/added');run(explicit,['--add-example','original'],true)
  console.log('PASS explicit examples without examplesRoot')
  for(const [name,args] of [['traversal',['--root','../outside']],['windows',['--root','C:\\outside']],['invalid-asset',['--playground','module','--asset-path','../index.js']],['unsupported-entry',['--entry','index.mdx']]]) {const d=await fixture(name);const b=await snapshot(d);run(d,args,true);assert.deepEqual(await snapshot(d),b)}
  console.log('PASS invalid paths rejected before writes')
} finally {await rm(root,{recursive:true,force:true})}
