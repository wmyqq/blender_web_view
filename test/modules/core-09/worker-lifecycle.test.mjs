import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import test from 'node:test'
import {setTimeout as delay} from 'node:timers/promises'

const fixtures = fileURLToPath(new URL('../../../qa/modules/core-09/fixtures/',import.meta.url))
const project = fileURLToPath(new URL('../../../',import.meta.url))

async function waitUntil(probe, message, ms=5000) {
  const end = Date.now()+ms
  do {
    const value = await probe()
    if (value) return value
    await delay(15)
  } while (Date.now()<end)
  throw Error(message)
}

async function fixture(t) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(),'blender-link-rpc-lifecycle-'))
  const work = path.join(dir,'workspace'), log = path.join(dir,'events.jsonl')
  const readLog = async () => {
    const content = await fs.readFile(log,'utf8').catch(e=>{if(e.code==='ENOENT')return '';throw e})
    // The final line may still be committed by another process.
    return content.slice(0,content.lastIndexOf('\n')+1).split('\n').filter(Boolean).map(line=>JSON.parse(line))
  }
  const child = spawn(process.execPath,['--import',path.join(fixtures,'inject-test-faults.mjs'),'server/index.mjs'],{
    cwd:project,
    env:{...process.env, BLEND_SOURCE:'', MODELER_DATA:work, BLENDER_BIN:path.join(fixtures,'fake-blender.mjs'),
      MODELER_FAKE_CONTROL:dir,PORT:'0'},
  })
  const exited = once(child,'exit').catch(()=>[])
  let stdout='',stderr=''
  child.stdout.on('data',b=>{stdout+=b})
  child.stderr.on('data',b=>{stderr+=b})
  t.after(async () => {
    for (const {pid} of (await readLog()).filter(record=>record.event==='spawn')) {
      // Release any held fixture before server shutdown, even if an assertion failed.
      await fs.rm(path.join(dir,`hold-${pid}`),{force:true})
      await fs.writeFile(path.join(dir,`release-${pid}`),'release')
      await fs.writeFile(path.join(dir,`exit-${pid}`),'exit')
    }
    if (child.exitCode===null&&child.signalCode===null) {
      child.kill()
      const graceful = await Promise.race([exited.then(()=>true),delay(1200,false,{ref:false})])
      if (!graceful) { child.kill('SIGKILL'); await exited }
    }
    await fs.rm(dir,{recursive:true,force:true})
  })
  const url = await waitUntil(() => {
    const found=stdout.match(/MODELER_READY (http:\/\/127\.0\.0\.1:\d+)\s/)
    if (found) return found[1]
    assert.equal(child.exitCode,null,`fixture server exited: ${stderr}`)
  },'Fixture server did not publish MODELER_READY.',18000)
  let token
  async function request(route,status=200,body) {
    const res = await fetch(url+route, {signal:AbortSignal.timeout(7000),headers:{connection:'close',...(body ? {
      origin:url,'content-type':'application/json','x-modeler-token':token,
    } : {})},...(body ? {method:'POST',body:JSON.stringify(body)} : {})})
    const bytes = Buffer.from(await res.arrayBuffer())
    assert.equal(res.status,status,`${route}: ${bytes}`)
    return route.startsWith('/api/download') ? bytes : JSON.parse(bytes)
  }
  const state = async (name,status) => request(name ? '/api/state?object='+encodeURIComponent(name) : '/api/state',status)
  const initial = await state()
  token = initial.token
  assert.equal(initial.revision,0)
  assert.equal(initial.mesh.vertices[0][0],0)
  function edit(revision,delta,status=200,fault) {
    return request('/api/edit',status,{op:'move',revision,object:'Cube',data:{mode:'v',ids:[0],delta:[delta,0,0],fault}})
  }
  const events = async () => (await readLog()).filter(({event})=>event==='command')
  const snapshot = async (revision) => ({journal:await fs.readFile(path.join(work,'history.json')),
    download:await request('/api/download?rev='+revision), checkpoints:(await fs.readdir(work)).filter(name=>name.endsWith('.blend')).sort()})
  const checkpointPath = (snapshot) => {
    const journal = JSON.parse(snapshot.journal)
    return path.join(work,journal.entries[journal.cursor]+'.blend')
  }
  return {dir, initial, state, edit, snapshot, checkpointPath, events, readLog,
    mark:name=>fs.writeFile(path.join(dir,name),'arm'),
    marked:async name=>fs.access(path.join(dir,name)).then(()=>true,()=>false)}
}

function assertMesh(state,revision,x,pid=state.fixturePid) {
  assert.equal(state.revision,revision)
  assert.equal(state.mesh.vertices[0][0],x)
  assert.equal(state.fixturePid,pid)
}

test('worker lifecycle: native 422 rolls back to committed checkpoint without replacing worker', {timeout:35000}, async t => {
  const f = await fixture(t)
  const g1 = f.initial.fixturePid
  assertMesh(await f.edit(0,2),1,2,g1)
  const committed = await f.snapshot(1)
  const error = await f.edit(1,90,422,'422')
  assert.equal(error.error,'测试中的原生422')
  assert.deepEqual(await f.snapshot(1),committed)
  assertMesh(await f.state('force-current-worker'),1,2,g1)
  assert.deepEqual((await f.events()).slice(-3).map(r=>[r.pid,r.op,r.path]),[
    [g1,'move',undefined],[g1,'load',f.checkpointPath(committed)],[g1,'read',undefined],
  ])
  assertMesh(await f.edit(1,1),2,3,g1)
})

test('worker lifecycle: timeout is not replayed; late worker reply/close cannot retire replacement', {timeout:35000}, async t => {
  const f = await fixture(t)
  const g1 = f.initial.fixturePid
  assertMesh(await f.edit(0,2),1,2,g1)
  const committed = await f.snapshot(1)
  await f.mark(`hold-${g1}`)
  await f.mark('short-next-rpc')
  await f.edit(1,90,503,'late')
  assert.deepEqual(await f.snapshot(1),committed)
  assertMesh(await f.state(),1,2,g1) // Cached state must not be mistaken for proof of worker recovery.
  const recovered = await f.state('force-uncached-A')
  const g2 = recovered.fixturePid
  assert.notEqual(g2,g1)
  assertMesh(recovered,1,2,g2)
  await waitUntil(async()=>(await f.readLog()).find(r=>r.event==='hold-kill'&&r.pid===g1),'No retirement kill was issued.')
  const {output} = (await f.events()).find(r=>r.pid===g1&&r.fault==='late')
  await assert.rejects(fs.stat(output),{code:'ENOENT'})
  await f.mark(`release-${g1}`)
  const late = await waitUntil(async()=>(await f.readLog()).find(r=>r.event==='late-write'&&r.pid===g1),
    'Old process never recreated the uncommitted output.')
  assert.equal(late.output,output)
  assert.equal(await fs.readFile(output,'utf8'),'BLENDER-v432{"x":92}')
  await f.mark(`exit-${g1}`)
  await waitUntil(()=>f.marked(`closed-${g1}`),'Old process failed to close after emitting its late reply.')
  await waitUntil(()=>fs.stat(output).then(()=>false,e=>{if(e.code==='ENOENT')return true;throw e}),
    'Uncommitted output recreated by the retired worker was not removed after its close.')
  assert.ok((await f.readLog()).some(r=>r.event==='late-reply'&&r.pid===g1))
  assertMesh(await f.state('force-uncached-B'),1,2,g2)
  assert.deepEqual(await f.snapshot(1),committed)
  const events=await f.events(), i=events.findIndex(r=>r.fault==='late')
  assert.ok(i>=0)
  assert.deepEqual(events.slice(i).map(r=>[r.pid,r.op,r.path]),[
    [g1,'move',undefined],[g2,'load',f.checkpointPath(committed)],[g2,'read',undefined],[g2,'read',undefined],
  ])
  assertMesh(await f.edit(1,1),2,3,g2)
})

for (const what of ['bad-frame','epipe']) {
  test(`worker lifecycle: ${what} returns 503, discards the worker and does not replay the edit`, {timeout:35000}, async t => {
    const f = await fixture(t)
    const g1 = f.initial.fixturePid
    assertMesh(await f.edit(0,2),1,2,g1)
    const committed = await f.snapshot(1)
    if(what==='epipe') await f.mark('inject-next-epipe')
    await f.edit(1,90,503,what)
    assert.deepEqual(await f.snapshot(1),committed)
    const recovered = await f.state('force-uncached')
    const g2 = recovered.fixturePid
    assertMesh(recovered,1,2,g2)
    assert.notEqual(g1,g2)
    const events=await f.events()
    assert.deepEqual(events.slice(3).map(r=>[r.pid,r.op,r.path]),[
      ...(what==='bad-frame'?[[g1,'move',undefined]]:[]),
      [g2,'load',f.checkpointPath(committed)],[g2,'read',undefined],
    ])
    if (what==='epipe') assert.ok((await f.readLog()).some(r=>r.event==='epipe'&&r.pid===g1&&r.op==='move'))
    assertMesh(await f.edit(1,1),2,3,g2)
  })
}

test('worker lifecycle: a replacement that exits during checkpoint load is not reused', {timeout:35000}, async t => {
  const f = await fixture(t)
  const g1 = f.initial.fixturePid
  assertMesh(await f.edit(0,2),1,2,g1)
  const committed = await f.snapshot(1)
  await f.mark('inject-next-epipe')
  await f.edit(1,90,503,'epipe')
  await f.mark('exit-next-load')
  await f.state('fail-before-read',503)
  const aborted = (await f.readLog()).find(r=>r.event==='load-aborted')
  assert.ok(aborted)
  const g2 = aborted.pid
  assert.notEqual(g2,g1)
  assert.deepEqual(await f.snapshot(1),committed)
  const recovered = await f.state('retry-uncached')
  const g3 = recovered.fixturePid
  assert.notEqual(g3,g1)
  assert.notEqual(g3,g2)
  assertMesh(recovered,1,2,g3)
  assert.deepEqual((await f.events()).slice(3).map(r=>[r.pid,r.op,r.path]),[
    [g2,'load',f.checkpointPath(committed)],
    [g3,'load',f.checkpointPath(committed)],[g3,'read',undefined],
  ])
  assertMesh(await f.edit(1,1),2,3,g3)
})
