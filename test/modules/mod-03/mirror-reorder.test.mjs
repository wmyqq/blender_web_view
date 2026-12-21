import assert from 'node:assert/strict'
import {test} from 'node:test'
import {once} from 'node:events'
import {execFileSync,spawn} from 'node:child_process'
import fs from 'node:fs/promises'
import path from 'node:path'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('../../../',import.meta.url))
const blender=process.env.BLENDER_BIN||'blender'
const mirror='Only this Mirror', array='Keep this Array'
const original=[mirror,array], swapped=[array,mirror]
const run=args=>execFileSync(blender,['-b','-Y','-t','2','--python-exit-code','13',...args],{cwd:root,encoding:'utf8',timeout:25000,stdio:['ignore','pipe','pipe']})
const fixture=`
import bpy,sys
bpy.ops.wm.read_factory_settings(use_empty=True)
m=bpy.data.meshes.new("Triangle")
m.from_pydata([(1,0,0),(1.25,1,0),(1.5,0,0)],[],[(0,1,2)])
o=bpy.data.objects.new("Witness",m)
bpy.context.collection.objects.link(o)
o.select_set(True)
bpy.context.view_layer.objects.active=o
o.modifiers.new("Only this Mirror","MIRROR").use_mirror_merge=False
a=o.modifiers.new("Keep this Array","ARRAY")
a.count=2
a.use_relative_offset=False
a.use_constant_offset=True
a.constant_offset_displace=(4,0,0)
bpy.ops.wm.save_as_mainfile(filepath=sys.argv[-1])
`
test('MOD-03 selected mirror reorder, rejection and immutable undo/redo',{timeout:90000},async t=>{
  const dir=await fs.mkdtemp(path.join(tmpdir(),'link-mod03-'))
  let child
  t.after(async()=>{if(child?.exitCode===null&&child.signalCode===null){const exit=once(child,'exit');child.kill();await exit}await fs.rm(dir,{recursive:true,force:true})})
  const source=path.join(dir,'witness.blend')
  run(['--python-expr',fixture,'--',source])
  child=spawn(process.execPath,['server/index.mjs'],{cwd:root,env:{...process.env,BLENDER_BIN:blender,MODELER_DATA:path.join(dir,'work'),BLEND_SOURCE:source,PORT:'0'}})
  const url=await new Promise((resolve,reject)=>{
    let src='',err=''
    const timer=setTimeout(()=>reject(Error(err||'preview start timeout')),20000)
    child.once('error',e=>{clearTimeout(timer);reject(e)})
    child.once('exit',()=>{clearTimeout(timer);reject(Error(err||'preview exited'))})
    child.stderr.on('data',b=>{err=(err+b).slice(-2000)})
    child.stdout.on('data',b=>{src=(src+b).slice(-2000);const hit=src.match(/MODELER_READY (http:\/\/\S+)\s/);if(hit){clearTimeout(timer);resolve(hit[1])}})
  })
  const state=()=>fetch(url+'/api/state').then(r=>r.json())
  const s0=await state()
  const dl=async()=>Buffer.from(await (await fetch(url+'/api/download')).arrayBuffer())
  const apply=async(op,data,revision,code=200)=>{
    const r=await fetch(url+'/api/edit',{method:'POST',headers:{origin:url,'content-type':'application/json','x-modeler-token':s0.token},body:JSON.stringify({object:'Witness',op,data,revision})})
    const body=await r.json();assert.equal(r.status,code,JSON.stringify(body).slice(0,350));return body
  }
  const order=x=>x.mesh.modifierInfo.map(m=>m.name)
  const r0=await dl()
  assert.deepEqual(order(s0),original)
  for(const invalid of [{modifier:array,order:original,direction:'DOWN'},{modifier:mirror,order:swapped,direction:'DOWN'},{modifier:mirror,order:original,direction:'UP'}]){
    await apply('mirror_reorder',invalid,0,422)
    assert.equal((await state()).revision,0);assert.deepEqual(await dl(),r0)
  }
  const s1=await apply('mirror_reorder',{modifier:mirror,order:original,direction:'DOWN'},0)
  assert.equal(s1.revision,1);assert.deepEqual(order(s1),swapped);assert.deepEqual(s1.mesh.vertices,s0.mesh.vertices)
  const r1=await dl(), file=path.join(dir,'r1.blend');await fs.writeFile(file,r1)
  run([file,'--python-expr',"import bpy; o=bpy.data.objects['Witness']; a=o.modifiers[0]; assert a.name=='Keep this Array' and a.count==2 and tuple(a.constant_offset_displace)==(4,0,0); m=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data; assert sorted(v.co.x for v in m.vertices)==[-5.5,-5.25,-5,-1.5,-1.25,-1,1,1.25,1.5,5,5.25,5.5]; assert len(m.polygons)==4"])
  await apply('mirror_bake',{modifier:mirror},1,422)
  assert.deepEqual(await dl(),r1)
  assert.deepEqual(order(await apply('undo',{},1)),original);assert.deepEqual(await dl(),r0)
  assert.deepEqual(order(await apply('redo',{},2)),swapped);assert.deepEqual(await dl(),r1)
  assert.deepEqual(order(await apply('mirror_reorder',{modifier:mirror,order:swapped,direction:'UP'},3)),original)
})
