import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync,spawn} from 'node:child_process'
import fs from 'node:fs/promises'
import path from 'node:path'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'
import {validObjectShadingReceipt} from '../../../server/modules/core-16/object-shading-contract.mjs'
const root=fileURLToPath(new URL('../../../',import.meta.url)),fixture=fileURLToPath(new URL('object-shading-fixture.py',import.meta.url))
const rich='Shade rich',sibling='Archived sibling',plain='Shade no UV',absent='Shade no shared group'
const base=(object,smooth=true)=>({mode:'OBJECT',selected:[object],smooth,keepSharpEdges:true})
function nativeNormalsEqual(a,b){
 assert.equal(a.length,b.length)
 for(let i=0;i<a.length;i++)for(let j=0;j<a[i].length;j++)for(let k=0;k<3;k++)assert.ok(Math.abs(a[i][j][k]-b[i][j][k])<=2e-6,`native corner normal ${i}/${j}/${k}: ${a[i][j][k]} vs ${b[i][j][k]}`)
}
function exactArchive(actual,wanted){
 assert.deepEqual(actual.selection,wanted.selection)
 assert.deepEqual(Object.keys(actual.objects),Object.keys(wanted.objects))
 for(const n of Object.keys(wanted.objects)){
  const {normals:a,...aa}=actual.objects[n],{normals:b,...bb}=wanted.objects[n]
  assert.deepEqual(aa,bb,n);nativeNormalsEqual(a,b)
 }
}
test('CORE16 actual native object shade Smooth/Flat, exact typed attributes and selection, no-op/refusal, source/undo/redo byte identity and default-off gate',{timeout:300000},async t=>{
 const tmp=await fs.mkdtemp(path.join(tmpdir(),'blender-link-core16-')),source=path.join(tmp,'source.blend'),oracleFile=path.join(tmp,'oracle.json'),written=path.join(tmp,'inspect.blend'),capture=path.join(tmp,'inspect.json')
 const bin=process.env.BLENDER_BIN||'blender',blender=/[\\/]/.test(bin)?path.resolve(bin):bin
 const native=(mode,args,blend=[])=>execFileSync(blender,['-b','-t','2','--factory-startup','-Y','--python-exit-code','13',...blend,'--python',fixture,'--',mode,...args],
  {encoding:'utf8',timeout:35000,env:{...process.env,BLENDER_USER_CONFIG:path.join(tmp,'config')}})
 let child,closed
 const stop=async()=>{if(child?.exitCode===null&&child.signalCode===null)child.kill();if(closed){const timer=setTimeout(()=>child.kill('SIGKILL'),5000);try{await closed}finally{clearTimeout(timer)}}}
 t.after(async()=>{await stop();await fs.rm(tmp,{recursive:true,force:true})})
 native('create',[source]);native('oracle',[oracleFile],[source]);const original=await fs.readFile(source),oracle=JSON.parse(await fs.readFile(oracleFile,'utf8'))
 async function reread(bytes){await fs.writeFile(written,bytes);native('inspect',[capture],[written]);return JSON.parse(await fs.readFile(capture,'utf8'))}
 async function launch(mode){
  const archive=path.join(tmp,mode),env={...process.env,BLENDER_USER_CONFIG:path.join(tmp,'config'),MODELER_DATA:archive,BLEND_SOURCE:source,BLENDER_BIN:blender,PORT:'0'}
  delete env.MODELER_ENABLE_DRAFT_OBJECT_SHADING;delete env.MODELER_DISABLE_OBJECT_SHADING
  if(mode!=='default-off')env.MODELER_ENABLE_DRAFT_OBJECT_SHADING='1'
  if(mode==='kill-switch')env.MODELER_DISABLE_OBJECT_SHADING='1'
  child=spawn(process.execPath,['server/index.mjs'],{cwd:root,env,stdio:['ignore','pipe','pipe']});closed=new Promise(resolve=>child.once('close',resolve))
  const origin=await new Promise((resolve,reject)=>{let out='',err='';const timer=setTimeout(()=>reject(Error(err)),35000);child.stdout.on('data',b=>{out=(out+b).slice(-8192);const m=out.match(/MODELER_READY (http:\/\/127\.0\.0\.1:\d+)\s/);if(m){clearTimeout(timer);resolve(m[1])}});child.stderr.on('data',b=>{err=(err+b).slice(-8192)});child.once('exit',code=>{clearTimeout(timer);reject(Error(code+err))})})
  const req=(p,opt={})=>fetch(origin+p,{...opt,headers:{...opt.headers,Connection:'close'},signal:AbortSignal.timeout(30000)})
  const state=async name=>(await req('/api/state?object='+encodeURIComponent(name))).json(),init=await state(rich)
  const headers={Origin:origin,'Content-Type':'application/json','X-Modeler-Token':init.token}
  const down=async()=>Buffer.from(await(await req('/api/download')).arrayBuffer())
  const stamp=async()=>({bytes:await down(),journal:await fs.readFile(path.join(archive,'history.json')),files:(await fs.readdir(archive)).filter(f=>f.endsWith('.blend')).sort()})
  const post=(raw,h=headers)=>req('/api/edit',{method:'POST',headers:h,body:JSON.stringify(raw)})
  return {state,init,headers,down,stamp,post}
 }
 const s=await launch('opt-in');assert.equal(s.init.objectShadeEnabled,true);assert.deepEqual(s.init.mesh.objectShade,{block:null,smoothCount:1,faceCount:3})
 let revision=s.init.revision,stamp=await s.stamp(),versions=[stamp.bytes]
 exactArchive(await reread(stamp.bytes),oracle.before)
 const edit=(object,data=base(object),rev=revision,op='object_shading',headers=s.headers)=>s.post({op,object,data,revision:rev},headers)
 async function refuse(object,data=base(object),status=422,rev=revision,headers=s.headers){const r=await edit(object,data,rev,'object_shading',headers);assert.equal(r.status,status,object+': '+await r.clone().text());assert.deepEqual(await s.stamp(),stamp)}
 for(const d of [{...base(rich),smooth:1},{...base(rich),keepSharpEdges:false},{...base(rich),selected:[rich,sibling]},{...base(rich),selected:[sibling]},{...base(rich),mode:'f'},{...base(rich),extra:0}])await refuse(rich,d)
 await refuse(rich,base(rich),409,revision-1);await refuse(rich,base(rich),403,revision,{...s.headers,Origin:'http://invalid.example'})
 const blocked=['Shade hidden face','Shade hidden object','Shade wire','Shade nonplanar','Shade custom','Shade shape keys','Shade modifier','Shade shared','Shade linked object','Shade linked mesh','Shade object override']
 const is53=oracle.version.join('.')==='5.3.1';if(is53)blocked.push('Shade partial shared','Shade malformed shared','Shade no UV shared');if(oracle.meshOverride)blocked.push('Shade mesh override');else assert.equal(is53,true)
 for(const n of blocked)await refuse(n)
 // Actual native oracle demonstrated this active generic role drift. Refuse
 // atomically after native operation rather than silently repairing its identity.
 if(oracle.roleDrift){assert.notEqual(oracle.roleDriftBefore,oracle.roleDriftAfter);await refuse('Shade role drift')}
 if(is53)assert.equal(oracle.roleDrift,true)
 for(const n of ['Shade modifier','Shade nonplanar','Shade custom','Shade shared']){
  const state=await s.state(n);assert.equal(typeof state.mesh.objectShade.block,'string',n);assert.equal(state.mesh.objectShade.faceCount,null);assert.equal(state.mesh.objectShade.smoothCount,null)
 }
 const targets=[[rich,true,oracle.smoothed,1],[rich,false,oracle.flat,3],[plain,true,oracle.plain,1],...(is53?[[absent,true,oracle.absent,1]]:[])]
 for(const [object,smooth,wanted,before]of targets){
  const raw={object,data:base(object,smooth),revision,op:'object_shading'},response=await s.post(raw),result=await response.json();assert.equal(response.status,200,JSON.stringify(result).slice(0,600));assert.equal(result.revision,++revision)
  assert.ok(validObjectShadingReceipt(result,raw),JSON.stringify(result.objectShading));assert.deepEqual(result.objectSelection,oracle.before.selection)
  assert.equal(result.objectShading.smoothBefore,before);assert.equal(result.objectShading.smoothAfter,smooth?3:0)
  stamp=await s.stamp();versions.push(stamp.bytes);const actual=await reread(stamp.bytes);exactArchive(actual,wanted)
  const record=actual.objects[object],old=oracle.before.objects[object]
  assert.deepEqual(record.smooth,smooth?[true,true,true]:[false,false,false]);assert.deepEqual(record.sharp,old.sharp);assert.deepEqual(record.seams,old.seams)
  assert.equal(Object.hasOwn(record.attrs,'sharp_face'),!smooth);if(!smooth)assert.deepEqual(record.attrs.sharp_face,['FACE','BOOLEAN',[true,true,true]])
  assert.deepEqual(Object.fromEntries(Object.entries(record.attrs).filter(([k])=>k!=='sharp_face')),Object.fromEntries(Object.entries(old.attrs).filter(([k])=>k!=='sharp_face')))
  if(smooth){
   nativeNormalsEqual(result.mesh.triNormals,record.normals)
   const at=(face,vertex)=>record.normals[face][record.tri[face][0].indexOf(vertex)]
   assert.ok(at(0,0)[1]>.6&&at(0,0)[2]>.6);assert.deepEqual(at(0,0),at(1,0));assert.deepEqual(at(2,0),[1,0,0])
  }else assert.equal(result.mesh.triNormals,undefined)
  await refuse(object,base(object,smooth));await refuse(object,base(object,smooth),409,revision-1)
 }
 for(let i=versions.length-2;i>=0;i--){const r=await edit(rich,{},revision,'undo');assert.equal(r.status,200,await r.clone().text());assert.equal((await r.json()).revision,++revision);assert.deepEqual(await s.down(),versions[i])}
 for(let i=1;i<versions.length;i++){const r=await edit(rich,{},revision,'redo');assert.equal(r.status,200,await r.clone().text());assert.equal((await r.json()).revision,++revision);assert.deepEqual(await s.down(),versions[i])}
 assert.deepEqual(await fs.readFile(source),original);await stop()
 for(const mode of ['default-off','kill-switch']){
  const d=await launch(mode);assert.equal(d.init.objectShadeEnabled,undefined);assert.equal(d.init.mesh.objectShade,undefined)
  const before=await d.stamp(),r=await d.post({op:'object_shading',object:rich,data:base(rich),revision:d.init.revision});assert.equal(r.status,422,await r.clone().text());assert.deepEqual(await d.stamp(),before);await stop()
 }
 assert.deepEqual(await fs.readFile(source),original)
})
