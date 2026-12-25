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
// Independent Blender can assign different final indices to equivalent side
// walls; compare native geometry and every domain attribute canonically.
function canonical(s){
 const byKey=(k,v)=>[k,v]
 const coord=s.co.map(v=>JSON.stringify(v))
 const edge=s.edges.map(e=>e.map(i=>coord[i]).sort().join('|'))
 const face=s.faces.map(f=>{const row=f.map(i=>coord[i]);return row.map((_,i)=>[...row.slice(i),...row.slice(0,i)].join('|')).sort()[0]})
 const corner=s.faces.flatMap((f,i)=>f.map(v=>face[i]+'@'+coord[v]))
 const sort=rows=>rows.sort((a,b)=>String(a[0]).localeCompare(String(b[0])))
 const keys={POINT:coord,EDGE:edge,FACE:face,CORNER:corner}
 const domain=name=>name.split(' ').at(-1)
 const defaultLayer=([n,d,k])=>
   (n==='material_index'&&d==='FACE'&&k==='INT'&&s.faceMeta.every(v=>v[0]===0))||
   (n==='sharp_face'&&d==='FACE'&&k==='BOOLEAN'&&s.faceMeta.every(v=>v[1]))||
   (n==='sharp_edge'&&d==='EDGE'&&k==='BOOLEAN'&&s.edgeMeta.every(v=>!v[1]))||
   ((n==='.uv_seam'||n==='uv_seam')&&d==='EDGE'&&k==='BOOLEAN'&&s.edgeMeta.every(v=>!v[0]))
 // Blender may omit only an implicit all-default builtin; the server retains
 // original layer presence, while direct macro can elide it. face/edgeMeta
 // still compare all effective authored values.

 return {coords:[...coord].sort(),edges:[...edge].sort(),faces:[...face].sort(),
  selected:s.selected.map((indices,i)=>indices.map(j=>[coord,edge,face][i][j]).sort()),
  attrs:Object.fromEntries(Object.entries(s.attrs).map(([n,rows])=>[n,sort(rows.map((v,i)=>byKey(keys[domain(n)][i],v)))])),
  edgeMeta:sort(s.edgeMeta.map((v,i)=>byKey(edge[i],v))),faceMeta:sort(s.faceMeta.map((v,i)=>byKey(face[i],v))),
  normals:sort(s.normals.map((v,i)=>byKey(face[i],v))),uv:sort(s.uv.map((v,i)=>byKey(corner[i],v))),
  pins:sort(s.pins.map((v,i)=>byKey(corner[i],v))),role:s.role,uvRoles:s.uvRoles,schema:s.schema.filter(row=>!defaultLayer(row))}
}
test('real Blender macro: open/closed, adjacent/folded, signed distance, Even, n-gon, interior region/complete shell with exact undo',{timeout:240000},async t=>{
 const temp=await fs.mkdtemp(path.join(tmpdir(),'blender-link-mesh35-'))
 const archive=path.join(temp,'archive'),source=path.join(temp,'source.blend'),out=path.join(temp,'result.blend'),oracle=path.join(temp,'oracle.blend'),a=path.join(temp,'actual.json'),b=path.join(temp,'truth.json')
 const bin=process.env.BLENDER_BIN||'blender'
 const native=(mode,args,blend=[])=>execFileSync(bin,['-b','-t','1','--factory-startup','-Y','--python-exit-code','13',...blend,'--python',fixture,'--',mode,...args],{encoding:'utf8',timeout:25000,maxBuffer:1024*1024})
 native('create',[source]);const sourceOld=await fs.readFile(source)
 const child=spawn(process.execPath,['server/index.mjs'],{cwd:root,env:{...process.env,MODELER_DATA:archive,BLEND_SOURCE:source,BLENDER_BIN:bin,PORT:'0'},stdio:['ignore','pipe','pipe']})
 const closed=new Promise(r=>child.once('close',r));t.after(async()=>{child.kill();const timer=setTimeout(()=>child.kill('SIGKILL'),5000);try{await closed}finally{clearTimeout(timer)};await fs.rm(temp,{recursive:true,force:true})})
 const origin=await new Promise((resolve,reject)=>{let out='',err='';const timer=setTimeout(()=>reject(Error(err)),28000)
 child.stdout.on('data',b=>{out=(out+b).slice(-8192);const m=out.match(/MODELER_READY (http:\/\/127\.0\.0\.1:\d+)\s/);if(m){clearTimeout(timer);resolve(m[1])}})
 child.stderr.on('data',b=>err=(err+b).slice(-8192));child.once('exit',code=>{clearTimeout(timer);reject(Error(code+err))})})
 const req=(url,opts={})=>fetch(origin+url,{...opts,headers:{...opts.headers,Connection:'close'},signal:AbortSignal.timeout(23000)})
 const get=async target=>(await req('/api/state?object='+encodeURIComponent(target))).json()
 const initial=await get('cube adjacent');let rev=initial.revision
 assert.equal(initial.mesh.extrudeNormalsBlock,null)
 const headers={Origin:origin,'x-modeler-token':initial.token,'Content-Type':'application/json'}
 const post=(op,data,object='cube adjacent',revision=rev)=>req('/api/edit',{method:'POST',headers,body:JSON.stringify({op,object,revision,data})})
 const down=async()=>Buffer.from(await (await req('/api/download')).arrayBuffer())
 const before=await down()
 for(const data of [{mode:'f',ids:[0,0],distance:.2},{mode:'f',ids:[99],distance:.2},{mode:'f',ids:[0],distance:0},
   {mode:'f',ids:[true],distance:.2},{mode:'e',ids:[0],distance:.2},{mode:'f',ids:[0],distance:.2,even:1},
   {mode:'f',ids:[0],distance:1e-40},{mode:'f',ids:[0],distance:1e100},{mode:'f',ids:[],distance:.2}]){
  const r=await post('extrude_along_normals',data);assert.equal(r.status,422,await r.clone().text());assert.deepEqual(await down(),before)
 }
 assert.match((await get('Hidden mesh')).mesh.extrudeNormalsBlock,/隐藏/)
 assert.equal((await post('extrude_along_normals',{mode:'f',ids:[0],distance:.2},'Hidden mesh')).status,422)
 assert.equal((await post('extrude_along_normals',{mode:'f',ids:[0],distance:.2},'cube adjacent',rev+1)).status,409)
 const cases=[
  ['cube adjacent',[0,1],.25,false,[14,24,12]],['single open',[0],-.25,false,[8,12,6]],
  ['folded open',[0,1],.25,false,[15,24,10]],['folded open',[0,1],.25,true,[15,24,10]],
  ['separate regions',[0,1],.25,false,[18,27,11]],['ngon open',[0],.25,false,[10,15,7]],
  ['grid selected interior',[5,6,9,10],.25,false,[33,56,24]],['cube all',[0,1,2,3,4,5],.25,false,[16,24,12]]
 ]
 for(const [target,ids,distance,even,counts]of cases){
  const state=await get(target),live={enabled:true,mode:'f',ids,mesh:state.mesh,object:target,revision:rev,epoch:1,workspace:'layout'}
  const scope=extrudeNormalsEligibility(live).scope;assert.ok(scope,state.mesh.extrudeNormalsBlock)
  const command=extrudeNormalsCommand(scope,live,{distance:String(distance),even});assert.ok(command)
  assert.equal(extrudeNormalsCommand(scope,{...live,epoch:2},{distance:String(distance),even}),null)
  const data=target==='cube adjacent'?{mode:'f',ids,distance}:command.data
  const r=await post(command.op,data,target);const result=await r.json();assert.equal(r.status,200,JSON.stringify(result))
  assert.equal(result.revision,++rev);assert.deepEqual(result.mesh.count,counts)
  assert.ok(validExtrudeNormalsReceipt(result,scope,data),JSON.stringify(result.extrudeNormals))
  assert.deepEqual(result.selected,result.extrudeNormals.faces)
  for(const corrupt of [x=>x.extrudeNormals.even=!even,x=>x.extrudeNormals.capVertices[0][1]=-1,x=>x.extrudeNormals.originalVertices[0][1]=-1,
   x=>x.extrudeNormals.capFaces[0][1]=-1,x=>x.selected=[]]){
   const tampered=structuredClone(result);corrupt(tampered);assert.equal(validExtrudeNormalsReceipt(tampered,scope,data),false)
  }
  const changed=await down();assert.notDeepEqual(changed,before);await fs.writeFile(out,changed)
  native('oracle',[oracle,target,JSON.stringify(ids),String(distance),String(even)],[source])
  native('inspect',[a,target],[out]);native('inspect',[b,target],[oracle])
  const actual=JSON.parse(await fs.readFile(a,'utf8')),truth=JSON.parse(await fs.readFile(b,'utf8'))
  assert.deepEqual(canonical(actual),canonical(truth),target+' '+JSON.stringify(data))
  t.diagnostic(target+' '+JSON.stringify(ids)+' '+state.mesh.count.join('/')+'→'+counts.join('/')+' Even='+even+' d='+distance)
  const undo=await post('undo',{},target);assert.equal(undo.status,200);assert.equal((await undo.json()).revision,++rev);assert.deepEqual(await down(),before)
 }
 assert.deepEqual(await fs.readFile(source),sourceOld)
})
