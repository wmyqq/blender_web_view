import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync,spawn} from 'node:child_process'
import {once} from 'node:events'
import fs from 'node:fs/promises'
import path from 'node:path'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('../../../',import.meta.url))
const file=n=>fileURLToPath(new URL(n,import.meta.url))
const LOCAL='Knife · 普通单面', PATH='Knife · 普通跨面'

test('Knife preflight refuses real Mesh/Object library overrides and runtime owners, native archives stay unchanged',
  {timeout:75000},async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'knife-override-'))
  const source=path.join(dir,'source.blend'), library=path.join(dir,'knife-native-library.blend')
  const data=path.join(dir,'data'), journal=path.join(data,'history.json')
  const blender=process.env.BLENDER_BIN||'blender'
  let proc,done
  t.after(async()=>{
    if(proc?.exitCode===null&&proc.signalCode===null)proc.kill()
    if(done)await done.catch(()=>{})
    await fs.rm(dir,{recursive:true,force:true})
  })
  const args=['-b','--factory-startup','-Y','-t','2','--python-exit-code','13']
  let log=execFileSync(blender,[...args,'--python',file('knife-override-fixture.py'),'--',source],
    {timeout:17000,maxBuffer:512*1024,encoding:'utf8'})
  assert.match(log,/KNIFE_OVERRIDE_FIXTURE_REAL_NATIVE/)
  const compat53=/KNIFE_OVERRIDE_FIXTURE_REAL_NATIVE 5\.3\.1(?:\s|$)/.test(log)
  log=execFileSync(blender,[...args,source,'--python',file('knife-override-native-scope.py')],
    {timeout:17000,maxBuffer:512*1024,encoding:'utf8'})
  assert.match(log,/KNIFE_SCOPE_NATIVE_OWNER_PASS/)
  const sourceBefore=await fs.readFile(source),libraryBefore=await fs.readFile(library)
  proc=spawn(process.execPath,['server/index.mjs'],{cwd:root,env:{...process.env,MODELER_DATA:data,
    BLEND_SOURCE:source,BLENDER_BIN:blender,PORT:'0',XDG_CONFIG_HOME:path.join(dir,'xdg')},stdio:['ignore','pipe','pipe']})
  done=once(proc,'exit')
  const origin=await new Promise((resolve,reject)=>{
    let out='',err=''
    const timer=setTimeout(()=>reject(Error('startup timed out: '+err)),24000)
    proc.stdout.on('data',b=>{
      out=(out+b).slice(-8192);const m=out.match(/MODELER_READY (http:\/\/[^\s]+)\s/)
      if(m){clearTimeout(timer);resolve(m[1])}
    })
    proc.stderr.on('data',b=>{err=(err+b).slice(-8192)})
    proc.once('exit',code=>{clearTimeout(timer);reject(Error('startup exit '+code+': '+err))})
    proc.once('error',e=>{clearTimeout(timer);reject(e)})
  })
  const request=(r,opts={})=>fetch(origin+r,{...opts,signal:AbortSignal.timeout(15000),
    headers:{...opts.headers,Connection:'close'}})
  async function state(object){
    const r=await request('/api/state?object='+encodeURIComponent(object)),out=await r.json()
    assert.equal(r.status,200,JSON.stringify(out).slice(0,400));assert.equal(out.mesh.name,object);return out
  }
  async function download(){
    const r=await request('/api/download');assert.equal(r.status,200);return Buffer.from(await r.arrayBuffer())
  }
  const init=await state(LOCAL),bytes0=await download(),journal0=await fs.readFile(journal)
  const list=async()=>(await fs.readdir(data)).filter(n=>n.endsWith('.blend')).sort()
  const files0=await list()
  const headers={Origin:origin,'x-modeler-token':init.token,'Content-Type':'application/json'}
  assert.equal(init.mesh.knifeBlock,null)
  const pathSupported=Object.hasOwn(init.mesh,'knifePathBlock')
  if(pathSupported)assert.equal(init.mesh.knifePathBlock,null)
  const single={face:0,points:[{v:0},{v:3}]}
  const line=mesh=>({faces:[0,1],points:[[0,1],[4,5]].map(([from,b])=>({
    e:mesh.edges.findIndex(e=>e.includes(from)&&e.includes(b)),from,t:.5}))})
  const edit=(object,revision,op,data)=>request('/api/edit',{method:'POST',headers,body:
    JSON.stringify({object,revision,op,data})})
  const originalCounts=[6,7,2]
  for(const name of [compat53?'Knife source Object':'Knife · 本地对象绑定覆写 Mesh','Knife · 覆写 Object','Knife · 本地对象绑定链接 Mesh']){
    const st=await state(name)
    assert.deepEqual(st.mesh.count,originalCounts)
    // The fixture independently proves nominal native RNA editability; CORE-10 now denies geometry in the public snapshot.
    assert.equal(st.mesh.editable,false)
    assert.match(st.mesh.knifeBlock,/库覆写/)
    if(pathSupported)assert.match(st.mesh.knifePathBlock,/库覆写/)
    const operations=[['knife_segment',single]]
    if(pathSupported)operations.push(['knife_path',line(st.mesh)])
    for(const [op,request] of operations){
      const r=await edit(name,init.revision,op,request),out=await r.json()
      assert.equal(r.status,422,JSON.stringify(out).slice(0,450));assert.match(out.error,/(库覆写|库覆盖)/)
      assert.deepEqual(await fs.readFile(journal),journal0)
      assert.deepEqual(await list(),files0)
      assert.deepEqual(await download(),bytes0)
      assert.deepEqual((await state(name)).mesh.count,originalCounts)
    }
  }
  const first=await edit(LOCAL,init.revision,'knife_segment',single)
  let now=await first.json()
  assert.equal(first.status,200,JSON.stringify(now).slice(0,450))
  assert.deepEqual(now.mesh.count,[6,8,3])
  assert.equal(now.revision,init.revision+1)
  if(pathSupported){
    const second=await state(PATH), r=await edit(PATH,now.revision,'knife_path',line(second.mesh))
    now=await r.json()
    assert.equal(r.status,200,JSON.stringify(now).slice(0,450))
    assert.deepEqual(now.mesh.count,[9,12,4])
    assert.equal(now.selected.length,2)
    assert.equal(now.revision,init.revision+2)
  }
  const delivery=path.join(dir,'reopened')
  await fs.mkdir(delivery)
  const reopened=path.join(delivery,'archive-native.blend')
  await fs.writeFile(reopened,await download())
  // Downloads contain a relative library reference. A sibling working
  // directory has precisely the same relative layout as the archive store.
  log=execFileSync(blender,[...args,reopened,'--python',file('knife-override-reopen.py')],
    {timeout:17000,maxBuffer:512*1024,encoding:'utf8',
      env:{...process.env,KNIFE_SCOPE_PATH:pathSupported?'1':'0'}})
  assert.match(log,/KNIFE_SCOPE_ARCHIVE_PASS/)
  assert.deepEqual(await fs.readFile(source),sourceBefore)
  assert.deepEqual(await fs.readFile(library),libraryBefore)
})
