import {test} from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync,spawn} from 'node:child_process'
import fs from 'node:fs/promises'
import path from 'node:path'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'

const root=fileURLToPath(new URL('../../../',import.meta.url))
const fixture=fileURLToPath(new URL('checker-fixture.py',import.meta.url))
test('native Checker Deselect matches original Blender point/edge/face selection oracles, never writes', {timeout:85000},async t=>{
  const temp=await fs.mkdtemp(path.join(tmpdir(),'blender-link-checker-'))
  const source=path.join(temp,'strip.blend'),oracle=path.join(temp,'oracle.json'),archive=path.join(temp,'archive')
  const bin=process.env.BLENDER_BIN||'blender',blender=/[\\/]/.test(bin)?path.resolve(bin):bin
  const env={...process.env,XDG_CONFIG_HOME:path.join(temp,'config'),BLENDER_USER_CONFIG:path.join(temp,'config')}
  const run=(action,file,blend=[])=>execFileSync(blender,['-b','--factory-startup','-Y','-t','2',
    ...blend,'--python-exit-code','13','--python',fixture,'--',action,file],{timeout:20000,encoding:'utf8',env})
  let child,closed
  t.after(async()=>{
    if(child?.exitCode===null&&child.signalCode===null)child.kill()
    if(closed){const timeout=setTimeout(()=>child.kill('SIGKILL'),5000);try{await closed}finally{clearTimeout(timeout)}}
    await fs.rm(temp,{force:true,recursive:true})
  })
  run('make',source)
  const sourceBytes=await fs.readFile(source)
  run('oracle',oracle,[source])
  const rows=JSON.parse(await fs.readFile(oracle,'utf8'))
  assert.equal(rows.length,18)
  assert.deepEqual(rows[0].ids,[1,3,5])
  assert.deepEqual(rows[1].ids,[0,2,4,6])
  assert.equal(rows[6].ids.length,3)
  assert.equal(rows[12].ids.length,3)
  assert.ok(rows.some(r=>r.ids.length===0))
  child=spawn(process.execPath,['server/index.mjs'],{cwd:root,env:{...env,BLEND_SOURCE:source,BLENDER_BIN:blender,
    MODELER_DATA:archive,PORT:'0'},stdio:['ignore','pipe','pipe']})
  closed=new Promise(resolve=>child.once('close',resolve))
  const url=await new Promise((resolve,reject)=>{
    let stdout='',stderr=''
    const timer=setTimeout(()=>reject(new Error('Application startup timed out '+stderr)),25000)
    child.stdout.on('data',chunk=>{stdout=(stdout+chunk).slice(-8192);const m=stdout.match(/MODELER_READY (http:\/\/127\.0\.0\.1:\d+)\s/)
      if(m){clearTimeout(timer);resolve(m[1])}})
    child.stderr.on('data',chunk=>{stderr=(stderr+chunk).slice(-8192)})
    child.once('error',error=>{clearTimeout(timer);reject(error)})
    child.once('exit',code=>{clearTimeout(timer);reject(new Error('Application exited '+code+' '+stderr))})
  })
  const get=(route,opts={})=>fetch(url+route,{...opts,headers:{...opts.headers,Connection:'close'},signal:AbortSignal.timeout(8000)})
  const object='Checker Strip',state=async()=>await(await get('/api/state?object='+encodeURIComponent(object))).json()
  const first=await state(),revision=first.revision
  assert.equal(first.mesh.name,object)
  const stamp=async()=>({files:(await fs.readdir(archive)).filter(name=>name.endsWith('.blend')).sort(),
    journal:await fs.readFile(path.join(archive,'history.json')),
    bytes:Buffer.from(await(await get('/api/download')).arrayBuffer())})
  const initial=await stamp()
  const select=(selection,overrides={},headers={})=>get('/api/select-checker',{method:'POST',
    headers:{Origin:url,'x-modeler-token':first.token,'Content-Type':'application/json',...headers},
    body:JSON.stringify({selection,object,revision,...overrides})})
  for(const {selection,ids,active} of rows){
    const response=await select(selection),result=await response.json()
    assert.equal(response.status,200,JSON.stringify({selection,result}))
    assert.deepEqual(result,{object,revision,mode:selection.mode,seed:selection.active,ids,active,
      skip:selection.skip,nth:selection.nth,offset:selection.offset})
  }
  const base=rows[0].selection
  async function reject(selection,overrides={},pattern,code=422){
    const response=await select(selection,overrides),json=await response.json()
    assert.equal(response.status,code,JSON.stringify({selection,json}))
    if(pattern)assert.match(json.error,pattern)
  }
  for(const bad of [{...base,mode:'x'},{...base,ids:[0]},{...base,ids:[0,0]},{...base,ids:[0,99]},
    {...base,active:99},{...base,active:null},{...base,skip:0},{...base,nth:65},{...base,offset:129},
    {...base,offset:-129},{...base,skip:true},{...base,nth:1.5},{...base,nth:'2'},{...base,extra:true}])
    await reject(bad,{},/间隔取消选择/)
  for(const [name,ids,mode,pattern] of [
    ['Checker Branch',[0,1,2,3],'v',/分叉/],['Checker Branch',[0,1,2],'e',/分叉/],
    ['Checker Cycle',[0,1,2],'v',/开放链/],['Checker Separate',[0,1,2,3],'v',/开放链/],
    ['Checker Hidden',[0,1,2],'v',/隐藏/],['Checker Unselectable',[0,1],'v',/可编辑/],
    ['Checker Nonmanifold',[0,1],'f',/非流形/]
  ])await reject({...base,mode,ids},{object:name},pattern)
  await reject({...base,ids:[0,2,4]}, {}, /开放链/)
  await reject(base,{revision:revision+1},/版本/,409)
  await reject(base,{revision:'0'},/请求/,400)
  await reject(base,{extra:true},/请求/,400)
  assert.equal((await select(base,{}, {Origin:'http://example.invalid'})).status,403)
  assert.equal((await select(base,{}, {'x-modeler-token':'wrong'})).status,403)
  assert.equal((await select(base,{}, {'Content-Type':'text/plain'})).status,403)
  assert.deepEqual(await stamp(),initial)
  const current=await state()
  assert.equal(current.revision,revision)
  assert.deepEqual(current.objects,first.objects)
  assert.deepEqual(current.mesh,first.mesh)
  assert.deepEqual(await fs.readFile(source),sourceBytes)
})
