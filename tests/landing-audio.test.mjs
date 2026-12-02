import assert from 'node:assert/strict'
import { mkdtemp, mkdir, readFile, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'
const root = await mkdtemp(join(tmpdir(), 'principia-landing-audio-'))
const cli = fileURLToPath(new URL('../bin/create-principia.mjs', import.meta.url))
const json = async path => JSON.parse(await readFile(path,'utf8'))
const run = (dir,args, expected) => {
  const result = spawnSync(process.execPath,[cli,dir,...args],{encoding:'utf8'})
  assert.ifError(result.error)
  if (expected) { assert.notEqual(result.status,0); assert.match(result.stderr,expected) }
  else assert.equal(result.status,0,result.stderr)
}
const fixture = async name => {
  const dir=join(root,name); await mkdir(dir)
  await writeFile(join(dir,'package.json'),JSON.stringify({name:'@fixture/music',version:'1.0.0',module:'dist/index.js',description:'Example package'}))
  return dir
}
async function schema(dir,file,version,name) {
  const path=join(dir,file);const data=await json(path)
  const local=resolve(dirname(path),data.$schema)
  assert.equal(local,join(dir,'.principia','schemas',version,name))
  assert.deepEqual(await readFile(local),await readFile(new URL(`../schemas/${version}/${name}`,import.meta.url)))
  return data
}
try {
  for (const layout of ['minimal','cinematic','terminal','showcase']) {
    const dir=await fixture(layout)
    run(dir,['--landing',layout,...(layout==='minimal'?[]:['--landing-default']),'--landing-title','Listen','--landing-description','A player','--landing-logo','assets/logo.webp','--landing-install','npm install demo'])
    const config=await schema(dir,'principia.config.json','v0.23.3','principia.schema.json')
    assert.deepEqual(config.landing,{enabled:true,default:layout!=='minimal',layout,hero:{title:'Listen',description:'A player',logo:'assets/logo.webp',install:'npm install demo'},actions:[{label:'Documentation',target:'docs'}]})
  }
  const dir=await fixture('combined')
  run(dir,['--landing','cinematic','--landing-default','--playground','dom','--local-audio','--manifest','config/nested/play.json'])
  const config=await schema(dir,'principia.config.json','v0.23.3','principia.schema.json')
  const manifest=await schema(dir,'config/nested/play.json','v0.23','playground.schema.json')
  assert.equal(config.landing.actions[1].target,'playground')
  assert.equal(config.landing.hero.install,'npm install @fixture/music')
  const plugin=manifest.plugins[0], starter=plugin.examples[0]
  assert.equal(starter.localAudio,true);assert.equal(starter.autoRun,false)
  const runnerPath=join(dir,plugin.examplesRoot,'starter','main.js')
  const runner=await readFile(runnerPath,'utf8')
  const html=await readFile(join(dir,plugin.examplesRoot,'starter','index.html'),'utf8')
  assert.match(html,/type="file"/);assert.doesNotMatch(html,/<audio|<script/)
  // Execute the generated runner against a small controlled DOM fixture, with
  // real Blob URL creation and revocation. Browser decode is a host test.
  class Element extends EventTarget { value=''; files=[]; textContent=''; src=''; pause(){} load(){} removeAttribute(){this.src=''} append(child){this.child=child} remove(){this.removed=true} }
  const picker=new Element(), clear=new Element(),host=new Element(),status=new Element(),audio=new Element()
  const elements={'#principia-audio-file':picker,'#principia-audio-clear':clear,'#principia-audio-player':host,'#principia-audio-status':status}
  globalThis.document={querySelector:id=>elements[id],createElement:tag=>{assert.equal(tag,'audio');return audio}}
  try {
    const {run:runAudio}=await import(`data:text/javascript;base64,${Buffer.from(runner).toString('base64')}`)
    const cleanup=runAudio({module:{}})
    assert.equal(audio.controls,true);assert.equal(host.child,audio)
    picker.files=[new File(['sound'],'song.wav',{type:'audio/wav'})];picker.dispatchEvent(new Event('change'))
    const first=audio.src;assert.match(first,/^blob:/);assert.equal(status.textContent,'song.wav');assert.equal(await (await fetch(first)).text(),'sound')
    picker.files=[new File(['sound2'],'second.mp3')];picker.dispatchEvent(new Event('change'))
    const second=audio.src;assert.notEqual(second,first);await assert.rejects(fetch(first));assert.equal(await (await fetch(second)).text(),'sound2')
    clear.dispatchEvent(new Event('click'));await assert.rejects(fetch(second));assert.equal(audio.src,'')
    picker.files=[{size:101*1024*1024,type:'audio/wav',name:'huge.wav'}];picker.dispatchEvent(new Event('change'));assert.match(status.textContent,/100 MiB/)
    picker.files=[new File(['x'],'bad.txt',{type:'text/plain'})];picker.dispatchEvent(new Event('change'));assert.equal(audio.src,'')
    picker.files=[new File(['sound'],'last.wav',{type:'audio/wav'})];picker.dispatchEvent(new Event('change'));const last=audio.src;cleanup();await assert.rejects(fetch(last));assert.equal(audio.removed,true)
  } finally {delete globalThis.document}
  const existing=await fixture('existing')
  run(existing,['--playground','dom'])
  const before=await json(join(existing,'principia.config.json'))
  const oldManifest=await json(join(existing,'.principia/playground.json'))
  const existingRunner=join(existing,oldManifest.plugins[0].examplesRoot,'starter','main.js')
  const original=await readFile(existingRunner)
  run(existing,['--landing','minimal','--landing-default'])
  let updated=await schema(existing,'principia.config.json','v0.23.3','principia.schema.json')
  assert.deepEqual(updated.playground,before.playground);assert.equal(updated.landing.actions[1].target,'playground')
  updated.landing.features=[{title:'Custom',icon:'star'}];updated.landing.hero.title='Custom title'
  await writeFile(join(existing,'principia.config.json'),JSON.stringify(updated))
  run(existing,['--landing','showcase'])
  updated=await json(join(existing,'principia.config.json'));assert.equal(updated.landing.default,true);assert.equal(updated.landing.hero.title,'Custom title');assert.equal(updated.landing.features[0].title,'Custom')
  run(existing,['--add-example','music','--local-audio'])
  const extended=await schema(existing,'.principia/playground.json','v0.23','playground.schema.json')
  assert.deepEqual(extended.plugins[0].examples[0],oldManifest.plugins[0].examples[0]);assert.equal(extended.plugins[0].examples[1].localAudio,true);assert.deepEqual(await readFile(existingRunner),original)
  run(existing,['--add-example','music','--local-audio'])
  assert.deepEqual(await json(join(existing,'.principia/playground.json')),extended)
  run(existing,['--add-example','starter','--local-audio'],/new example id/)
  assert.deepEqual(await readFile(existingRunner),original)
  run(existing,['--playground','dom','--local-audio'],/Existing Playground preserved/)
  const invalid=await fixture('invalid')
  for(const [args,error] of [
    [['--landing','bogus'],/--landing must/], [['--landing-default'],/require --landing/],
    [['--landing','minimal','--landing-logo','https://bad.test/a.png'],/safe repository-relative/],
    [['--landing','minimal','--landing-logo','a/../b.png'],/safe repository-relative/],
    [['--landing','minimal','--landing-title','x'.repeat(121)],/120 characters/],
    [['--landing','minimal','--schema-base','https://example.com'],/bundled versioned schemas/],
    [['--local-audio','--playground','css'],/requires --playground dom/],
    [['--local-audio','--playground','auto'],/requires --playground dom/],
  ]) {run(invalid,args,error);await assert.rejects(readFile(join(invalid,'principia.config.json')),{code:'ENOENT'})}
  run(invalid,['--playground','module'])
  run(invalid,['--add-example','music','--local-audio'],/DOM plugin/)
  const conflict=await fixture('conflict');const conflictDir=join(conflict,'.principia/schemas/v0.23.3');await mkdir(conflictDir,{recursive:true});await writeFile(join(conflictDir,'principia.schema.json'),'{}')
  run(conflict,['--landing','minimal','--force'],/Existing schema differs/);await assert.rejects(readFile(join(conflict,'principia.config.json')),{code:'ENOENT'})
  console.log('PASS four landing layouts, safe opt-in updates, local audio scaffolding and lifecycle, schema versioning, invalid inputs and preservation')
} finally {await rm(root,{recursive:true,force:true})}
