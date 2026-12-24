import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync,spawn} from 'node:child_process'
import fs from 'node:fs/promises'
import path from 'node:path'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'
import {extrudeNormalsEligibility,extrudeNormalsCommand,validExtrudeNormalsReceipt} from '../../../src/modules/mesh-35/extrude-normals-ui.mjs'
const root=fileURLToPath(new URL('../../../',import.meta.url))
const fixture=fileURLToPath(new URL('extrude-normals-fixture.py',import.meta.url))
test('real native region extrusion and local normal-offset translation: closed cube archive, refusal and exact undo',{timeout:60000},async t=>{
 const temp=await fs.mkdtemp(path.join(tmpdir(),'blender-link-mesh35-'))
 const archive=path.join(temp,'archive'),source=path.join(temp,'source.blend'),out=path.join(temp,'result.blend'),oracle=path.join(temp,'oracle.json')
 const bin=process.env.BLENDER_BIN||'blender'
 const native=(mode,args,blend=[])=>execFileSync(bin,['-b','-t','2','--factory-startup','-Y','--python-exit-code','13',...blend,'--python',fixture,'--',mode,...args],{encoding:'utf8',timeout:15000})
 native('create',[source]);native('oracle',[oracle],[source]);const truth=JSON.parse(await fs.readFile(oracle,'utf8'));const is53=truth.version.join('.')==='5.3.1'
 const sourceOld=await fs.readFile(source)
 const child=spawn(process.execPath,['server/index.mjs'],{cwd:root,env:{...process.env,MODELER_DATA:archive,BLEND_SOURCE:source,BLENDER_BIN:bin,PORT:'0'},stdio:['ignore','pipe','pipe']})
 const closed=new Promise(r=>child.once('close',r));t.after(async()=>{child.kill();await closed;await fs.rm(temp,{recursive:true,force:true})})
 const origin=await new Promise((resolve,reject)=>{let out='',err='';const timer=setTimeout(()=>reject(Error(err)),20000)
 child.stdout.on('data',b=>{out+=b;const m=out.match(/MODELER_READY (http:\/\/127\.0\.0\.1:\d+)\s/);if(m){clearTimeout(timer);resolve(m[1])}})
 child.stderr.on('data',b=>err+=b);child.once('exit',code=>{clearTimeout(timer);reject(Error(code+err))})})
 const req=(r,op={})=>fetch(origin+r,op)
 const state=await (await req('/api/state?object=CubeTest')).json()
 assert.equal(state.mesh.extrudeNormalsBlock,null)
 const headers={Origin:origin,'x-modeler-token':state.token,'Content-Type':'application/json'}
 const post=(op,data,revision=state.revision,object='CubeTest')=>req('/api/edit',{method:'POST',headers,body:JSON.stringify({op,object,revision,data})})
 const down=async()=>Buffer.from(await (await req('/api/download')).arrayBuffer())
 const before=await down()
 for(const data of [{mode:'f',ids:[1,5],distance:-.2},{mode:'f',ids:[1,3],distance:.2},{mode:'f',ids:[1,5],distance:1},{mode:'f',ids:[1,1],distance:.2}]){
  const r=await post('extrude_along_normals',data);assert.equal(r.status,422,await r.text());assert.deepEqual(await down(),before)
 }
 if(is53){
  assert.deepEqual(Object.values(truth['Absent shared'].sharedCountsBefore),[null,null,null])
  assert.deepEqual(Object.values(truth['Absent shared'].sharedCountsAfter),[0,0,0])
  assert.deepEqual(Object.values(truth['Selected source'].sharedCountsBefore),[8,8,2])
  assert.deepEqual(Object.values(truth['Selected source'].sharedCountsAfter),[0,0,0])
  assert.deepEqual(Object.values(truth['Selected untouched'].sharedCountsBefore),[4,4,1])
  assert.deepEqual(Object.values(truth['Selected untouched'].sharedCountsAfter),[4,4,1])
  for(const name of ['Selected source','Selected untouched']){
    const s=await(await req('/api/state?object='+encodeURIComponent(name))).json();assert.equal(s.mesh.extrudeNormalsBlock,null)
    const r=await post('extrude_along_normals',{mode:'f',ids:[1,5],distance:.2},state.revision,name)
    assert.equal(r.status,422,await r.clone().text());assert.match((await r.json()).error,/原始保留属性|原生新帽|共享 UV/)
    assert.deepEqual(await down(),before)
  }
 }
 const live={enabled:true,mode:'f',ids:[5,1],mesh:state.mesh,object:'CubeTest',revision:state.revision,epoch:1,workspace:'layout'}
 const scope=extrudeNormalsEligibility(live).scope;assert.ok(scope)
 assert.equal(extrudeNormalsEligibility({...live,ids:[1,3]}).scope,null)
 assert.equal(extrudeNormalsCommand(scope,{...live,epoch:2},{distance:'.2'}),null)
 assert.equal(extrudeNormalsCommand(scope,live,{distance:'-.2'}),null)
 const command=extrudeNormalsCommand(scope,live,{distance:'.2'});assert.ok(command)
 const r=await post(command.op,command.data);const result=await r.json();assert.equal(r.status,200,JSON.stringify(result))
 assert.deepEqual(result.mesh.count,[14,24,12]);assert.equal(result.extrudeNormals.faces.length,2);assert.equal(result.extrudeNormals.edges.length,7)
 assert.equal(result.extrudeNormals.sideFaces.length,6);assert.deepEqual(result.selected,result.extrudeNormals.faces)
 assert.equal(validExtrudeNormalsReceipt(result,scope,command.data),true)
 const tampered=structuredClone(result);tampered.mesh.vertices[tampered.extrudeNormals.vertices[0]][0]+=.01;assert.equal(validExtrudeNormalsReceipt(tampered,scope,command.data),false)
 const vv=result.extrudeNormals.vertices.map(i=>result.mesh.vertices[i])
 assert.equal(vv.filter(v=>Math.abs(v[1]-1.141421)<2e-6&&Math.abs(v[2]-1.141421)<2e-6).length,2)
 await fs.writeFile(out,await down());assert.match(native('check',[out,'CubeTest',oracle],[out]),/MESH35_ARCHIVE_PASS/)
 let latest=result.revision
 if(is53){
   const previous=await down(),s=await(await req('/api/state?object=Absent%20shared')).json()
   const scope2=extrudeNormalsEligibility({...live,mesh:s.mesh,object:'Absent shared',revision:latest}).scope;assert.ok(scope2)
   const cmd=extrudeNormalsCommand(scope2,{...live,mesh:s.mesh,object:'Absent shared',revision:latest},{distance:'.2'})
   const response=await post(cmd.op,cmd.data,latest,'Absent shared'),body=await response.json()
   assert.equal(response.status,200,JSON.stringify(body));assert.equal(body.revision,++latest)
   assert.ok(validExtrudeNormalsReceipt(body,scope2,cmd.data))
   await fs.writeFile(out,await down());assert.match(native('check',[out,'Absent shared',oracle],[out]),/MESH35_ARCHIVE_PASS/)
   const u=await post('undo',{},latest);assert.equal(u.status,200);latest++;assert.deepEqual(await down(),previous)
 }
 const undo=await post('undo',{},latest);assert.equal(undo.status,200);assert.deepEqual(await down(),before)
 assert.deepEqual(await fs.readFile(source),sourceOld)
})
