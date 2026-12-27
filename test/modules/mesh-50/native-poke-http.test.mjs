import {test} from 'node:test'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {fileURLToPath} from 'node:url'

const CASES={convex5:{vertices:6,edges:10,faces:5},concave6:{vertices:7,edges:12,faces:6},nonplanar5:{vertices:6,edges:10,faces:5}}

test('MESH-50: native n-gon poke through HTTP, reopen, and atomic rejection', {timeout:120000}, async t=>{
  const testDir=path.dirname(fileURLToPath(import.meta.url))
  const appDir=fileURLToPath(new URL('../../../',import.meta.url))
  const project=await fs.mkdtemp(path.join(tmpdir(),'blender-mesh50-'))
  t.after(()=>fs.rm(project,{recursive:true,force:true}))
  const source=path.join(project,'reference.blend')
  const fixture=path.join(testDir,'native-poke-generalized.py')
  const bin=process.env.BLENDER_BIN||'blender'
  const config=path.join(project,'xdg')
  const native=argv=>execFileSync(bin,['--factory-startup','-b','-Y','-t','2',...argv],{encoding:'utf8',timeout:30000,env:{...process.env,XDG_CONFIG_HOME:config}})
  native(['--python-exit-code','13','--python',fixture,'--','create',source])
  const sourceBefore=await fs.readFile(source)
  const child=spawn(process.execPath,['server/index.mjs'],{cwd:appDir,env:{...process.env,MODELER_DATA:project,BLENDER_BIN:bin,XDG_CONFIG_HOME:config,BLEND_SOURCE:source,PORT:'0'},stdio:['ignore','pipe','pipe']})
  const done=once(child,'exit')
  t.after(async()=>{if(child.exitCode===null&&child.signalCode===null)child.kill();await done})
  const base=await new Promise((resolve,reject)=>{
    let logs='',stderr=''
    child.stderr.on('data',x=>stderr+=x)
    child.stdout.on('data',x=>{logs+=x;const m=logs.match(/MODELER_READY (http:\/\/[^\s]+)\s/);if(m){clearTimeout(timer);resolve(m[1])}})
    child.once('exit',code=>{clearTimeout(timer);reject(new Error('startup '+code+': '+stderr))})
    const timer=setTimeout(()=>{child.kill();reject(new Error(stderr||'startup timeout'))},30000)
  })
  const get=async url=>await (await fetch(base+url)).json()
  const archive=async()=>Buffer.from(await (await fetch(base+'/api/download')).arrayBuffer())
  const first=await get('/api/state?object=convex5')
  const token=first.token
  let revision=first.revision
  async function request(op,object,data,code=200){
    const res=await fetch(base+'/api/edit',{method:'POST',headers:{origin:base,'content-type':'application/json','x-modeler-token':token},body:JSON.stringify({op,object,data,revision})})
    const body=await res.json()
    assert.equal(res.status,code,JSON.stringify(body).slice(0,500))
    if(code===200) revision=body.revision
    return body
  }
  async function report(bytes,name){
    const file=path.join(project,name+'.blend')
    await fs.writeFile(file,bytes)
    return JSON.parse(native([file,'--python-exit-code','13','--python',fixture,'--','report',file]).split('\n').find(x=>x.startsWith('MESH50REPORT ')).slice(12))
  }
  try{
    const initial=await archive()
    const bad=await request('poke_faces','concave6',{mode:'e',ids:[0]},422)
    assert.match(JSON.stringify(bad),/面中心细分只支持面选择模式/)
    assert.deepEqual(await archive(),initial)

    const single=await request('poke_faces','convex5',{mode:'f',ids:[0]})
    assert.deepEqual(single.mesh.count,[6,10,5])
    assert.equal(single.selected.length,5)
    const undo=await request('undo','convex5',{})
    assert.equal(undo.revision,revision)
    const undone=await archive()
    const undoneReport=await report(undone,'undone')
    assert.deepEqual(undoneReport.convex5.counts,[5,5,1])
    assert.deepEqual(undoneReport.concave6.counts,[6,6,1])
    assert.deepEqual(undoneReport.nonplanar5.counts,[5,5,1])

    for(const name of Object.keys(CASES)){
      const body=await request('poke_faces',name,{mode:'f',ids:[0]})
      assert.deepEqual(body.mesh.count,[CASES[name].vertices,CASES[name].edges,CASES[name].faces])
      assert.equal(body.selected.length,CASES[name].faces)
    }
    const expanded=await archive()
    const expandedReport=await report(expanded,'expanded')
    for(const [name,c] of Object.entries(CASES)){
      assert.deepEqual(expandedReport[name].counts,[c.vertices,c.edges,c.faces])
      assert.equal(expandedReport[name].selected,c.faces)
      assert.equal(expandedReport[name].finite,true)
      assert.equal(expandedReport[name].triangles,true)
    }
    assert.notDeepEqual(expanded,sourceBefore)
    await request('poke_faces','convex5',{mode:'e',ids:[0]},422)
    assert.deepEqual(await archive(),expanded)
  }finally{child.kill();await done}
})
