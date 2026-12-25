import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync,spawn} from 'node:child_process'
import fs from 'node:fs/promises'
import path from 'node:path'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'
import {spinWireEligibility,spinWireCommand,validSpinWireReceipt} from '../../../src/modules/mesh-41/spin-wire-ui.mjs'
const root=fileURLToPath(new URL('../../../',import.meta.url))
const fixture=fileURLToPath(new URL('spin-fixture.py',import.meta.url))
test('actual native Spin, exact independent Blender oracle, transforms, bounds and byte undo',{timeout:250000},async t=>{
 const temp=await fs.mkdtemp(path.join(tmpdir(),'blender-link-mesh41-'))
 const archive=path.join(temp,'archive'),source=path.join(temp,'source.blend'),out=path.join(temp,'result.blend'),oracle=path.join(temp,'oracle.json')
 const bin=process.env.BLENDER_BIN||'blender'
 const native=(mode,args,blend=[])=>execFileSync(bin,['-b','-t','2','--factory-startup','-Y','--python-exit-code','13',...blend,'--python',fixture,'--',mode,...args],{encoding:'utf8',timeout:25000})
 native('create',[source]);native('oracle',[oracle],[source]);const sourceOld=await fs.readFile(source)
 const child=spawn(process.execPath,['server/index.mjs'],{cwd:root,env:{...process.env,MODELER_DATA:archive,BLEND_SOURCE:source,BLENDER_BIN:bin,PORT:'0'},stdio:['ignore','pipe','pipe']})
 const closed=new Promise(r=>child.once('close',r));t.after(async()=>{child.kill();await closed;await fs.rm(temp,{recursive:true,force:true})})
 const origin=await new Promise((resolve,reject)=>{let out='',err='';const timer=setTimeout(()=>reject(Error(err)),28000)
 child.stdout.on('data',b=>{out+=b;const m=out.match(/MODELER_READY (http:\/\/127\.0\.0\.1:\d+)\s/);if(m){clearTimeout(timer);resolve(m[1])}})
 child.stderr.on('data',b=>err+=b);child.once('exit',code=>{clearTimeout(timer);reject(Error(code+err))})})
 const req=(r,op={})=>fetch(origin+r,op)
 const state=async name=>await(await req('/api/state?object='+encodeURIComponent(name))).json()
 const first=await state('Z rich');assert.equal(first.mesh.spinWireBlock,null)
 const headers={Origin:origin,'x-modeler-token':first.token,'Content-Type':'application/json'};let revision=first.revision
 const post=(op,object,data)=>req('/api/edit',{method:'POST',headers,body:JSON.stringify({op,object,revision,data})})
 const down=async()=>Buffer.from(await(await req('/api/download')).arrayBuffer())
 const base={mode:'e',ids:[0,1],axis:'Z',center:[0,0,0],angle:90,steps:4,flipNormals:false,autoMerge:false}
 const before=await down()
 for(const [name,data] of [['Z rich',{...base,angle:0}],['Z rich',{...base,steps:0}],['Z rich',{...base,angle:361}],['Z rich',{...base,ids:[]}],
   ['Z rich',{...base,ids:[0,0]}],['Z rich',{...base,steps:30000}],['Z rich',{...base,autoMerge:'yes'}]]){
  const r=await post('spin_wire',name,data);assert.equal(r.status,422,await r.text());assert.deepEqual(await down(),before)
 }
 const versions=[before]
 const cases=[['Z rich',base,[15,22,8]],['X transform',{...base,mode:'v',ids:[0,1,2],axis:'X',center:[.2,.5,-.5],angle:-90,flipNormals:true},[15,22,8]],
 ['Max wire',{...base,ids:Array.from({length:15},(_,i)=>i),angle:315,steps:16},[272,511,240]],
 ['Large subset',{...base,ids:Array.from({length:15},(_,i)=>i+3),angle:-120,steps:6},[117,206,90]],
 ['Axis full',{...base,ids:[0,1,2],angle:360,steps:8,autoMerge:true},[32,56,24]],
 ['Nonuniform',{...base,ids:[0,1,2,3],angle:-90,steps:5},[30,49,20]],
 ['Closed profile',{...base,ids:[0,1,2,3],angle:360,steps:8,autoMerge:true,flipNormals:true},[32,64,32]],
 ['Point only',{...base,mode:'v',ids:[0],angle:-90},[6,4,0]],
 ['Multi UV',{...base,ids:[0,1,2,3]},[34,48,17]],
 ['Mixed direction',base,[15,22,8]]]
 for(const [name,data,count] of cases){
  const s=await state(name);assert.equal(s.mesh.spinWireBlock,null)
  const live={enabled:true,mode:data.mode,ids:[...data.ids].reverse(),mesh:s.mesh,object:name,revision,epoch:1,workspace:'layout'}
  const scope=spinWireEligibility(live).scope;assert.ok(scope)
  const draft={axis:data.axis,center:data.center.map(String),angle:String(data.angle),steps:String(data.steps),flipNormals:data.flipNormals,autoMerge:data.autoMerge}
  assert.equal(spinWireCommand(scope,{...live,epoch:2},draft),null)
  assert.equal(spinWireCommand(scope,live,{...draft,angle:'361'}),null)
  const command=spinWireCommand(scope,live,draft);assert.deepEqual(command.data,data)
  const r=await post(command.op,name,command.data);const result=await r.json();assert.equal(r.status,200,JSON.stringify(result));assert.equal(result.revision,++revision)
  assert.deepEqual(result.mesh.count,count);const rec=result.spinWire;assert.deepEqual(rec.sourceIds,data.ids);assert.deepEqual(result.selected,rec.selected)
  assert.equal(rec.ringVertices.length,data.steps+1);assert.equal(rec.ringEdges.length,data.steps+1);assert.equal(rec.faces.length,count[2]-s.mesh.count[2])
  if(name==='Axis full'||name==='Closed profile'){assert.equal(rec.mergedSeam,true);assert.deepEqual(rec.ringVertices.at(-1),rec.ringVertices[0])}
  assert.equal(validSpinWireReceipt(result,scope,data),true)
  const tampered=structuredClone(result);tampered.spinWire.ringVertices.at(-1)[0]=9999;assert.equal(validSpinWireReceipt(tampered,scope,data),false)
  versions.push(await down())
 }
 await fs.writeFile(out,versions.at(-1));assert.match(native('check',[oracle],[out]),/MESH41_NATIVE_ORACLE_ARCHIVE_PASS/)
 for(let i=versions.length-2;i>=0;i--){const r=await post('undo','Z rich',{});assert.equal(r.status,200);revision++;assert.deepEqual(await down(),versions[i])}
 assert.deepEqual(await fs.readFile(source),sourceOld)
})
