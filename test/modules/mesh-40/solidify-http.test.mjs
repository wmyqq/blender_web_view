import {test} from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync,spawn} from 'node:child_process'
import fs from 'node:fs/promises'
import path from 'node:path'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'
import {solidifyFacesEligibility,validSolidifyFacesReceipt} from '../../../src/modules/mesh-40/solidify-faces.mjs'
const root=fileURLToPath(new URL('../../../',import.meta.url)),fixture=fileURLToPath(new URL('solidify-fixture.py',import.meta.url))
test('native Solidify Faces selected regions match Blender topology, UV/materials/markers and undo', {timeout:260000},async t=>{
 const temp=await fs.mkdtemp(path.join(tmpdir(),'blender-link-solidify-faces-')),archive=path.join(temp,'archive'),source=path.join(temp,'source.blend')
 const bin=process.env.BLENDER_BIN||'blender',blender=/[\\/]/.test(bin)?path.resolve(bin):bin
 const env={...process.env,XDG_CONFIG_HOME:path.join(temp,'config'),BLENDER_USER_CONFIG:path.join(temp,'config')}
 const native=(mode,output,blend=[],extra=[])=>execFileSync(blender,['-b','--factory-startup','-Y','-t','2',...blend,
   '--python-exit-code','13','--python',fixture,'--',mode,output,...extra],{timeout:22000,encoding:'utf8',env})
 let child,closed
 t.after(async()=>{if(child?.exitCode===null&&child.signalCode===null)child.kill()
  if(closed){const timer=setTimeout(()=>child.kill('SIGKILL'),5000);try{await closed}finally{clearTimeout(timer)}}
  await fs.rm(temp,{force:true,recursive:true})})
 native('make',source);const before=await fs.readFile(source),oracle=path.join(temp,'oracle.json')
 native('oracle',oracle,[source]);const rows=JSON.parse(await fs.readFile(oracle,'utf8'))
 assert.equal(rows[0].expected.vol,2);assert.equal(rows[0].expected.vertices.length,12);assert.equal(rows[0].expected.faces.length,10)
 child=spawn(process.execPath,['server/index.mjs'],{cwd:root,env:{...env,MODELER_DATA:archive,BLEND_SOURCE:source,BLENDER_BIN:blender,PORT:'0'},stdio:['ignore','pipe','pipe']})
 closed=new Promise(resolve=>child.once('close',resolve))
 const origin=await new Promise((resolve,reject)=>{
  let out='',err='';const timer=setTimeout(()=>reject(Error('startup '+err)),25000)
  child.stdout.on('data',b=>{out=(out+b).slice(-8192);const m=out.match(/MODELER_READY (http:\/\/127\.0\.0\.1:\d+)\s/);if(m){clearTimeout(timer);resolve(m[1])}})
  child.stderr.on('data',b=>{err=(err+b).slice(-8192)})
  child.once('error',error=>{clearTimeout(timer);reject(error)})
  child.once('exit',code=>{clearTimeout(timer);reject(Error('server exited '+code+' '+err))})
 })
 const get=(p,o={})=>fetch(origin+p,{...o,headers:{...o.headers,Connection:'close'},signal:AbortSignal.timeout(26000)})
 const state=async object=>await(await get('/api/state?object='+encodeURIComponent(object))).json()
 const download=async()=>Buffer.from(await(await get('/api/download')).arrayBuffer())
 const init=await state('Disc'),headers={Origin:origin,'Content-Type':'application/json','x-modeler-token':init.token},original=await download()
 let revision=init.revision
 const edit=(object,data,op='solidify_faces',r=revision,heads=headers)=>get('/api/edit',{method:'POST',headers:heads,body:JSON.stringify({object,data,op,revision:r})})
 const standard={mode:'f',ids:[0,1],thickness:.25}
 for(const invalid of [{...standard,thickness:0},{...standard,thickness:-10001},{...standard,thickness:10001},{...standard,thickness:true},
  {...standard,ids:[]},{...standard,ids:[0,0]},{...standard,mode:'e'},{...standard,extra:false}]){
  const r=await edit('Disc',invalid);assert.equal(r.status,422,JSON.stringify(await r.json()))
 }
 for(const name of ['Hidden','Modifier']){
  const s=await state(name);assert.ok(s.mesh.solidifyFacesBlock,name)
  const r=await edit(name,{...standard,ids:s.mesh.faces.map((_,i)=>i)})
  assert.equal(r.status,422,JSON.stringify(await r.json()))
 }
 assert.equal((await edit('Disc',standard,'solidify_faces',revision+1)).status,409)
 assert.equal((await edit('Disc',standard,'solidify_faces',revision,{...headers,Origin:'http://example.invalid'})).status,403)
 assert.deepEqual(await download(),original)
 const is53=rows[0].version?.join('.')==='5.3.1'
 if(is53){
  const absent=rows.find(x=>x.name==='Disc'),empty=rows.find(x=>x.name==='False shared'),noUV=rows.find(x=>x.name==='Triangle'),authored=rows.find(x=>x.name==='Selected UV source')
  assert.deepEqual(Object.values(absent.sharedBefore),[null,null,null]);assert.deepEqual(Object.values(absent.sharedAfter),[0,0,0])
  assert.deepEqual(Object.values(empty.sharedBefore),[0,0,0]);assert.deepEqual(Object.values(empty.sharedAfter),[0,0,0])
  assert.deepEqual(Object.values(noUV.sharedBefore),[null,null,null]);assert.deepEqual(Object.values(noUV.sharedAfter),[null,null,null])
  assert.deepEqual(Object.values(authored.sharedBefore),[8,8,2]);assert.deepEqual(Object.values(authored.sharedAfter),[8,8,2])
  // In Blender 5.3 retained original caps stay selected in UV but newly
  // copied cap and side loops do not copy authored true flags; fail closed.
  assert.ok(authored.expected.exactAttrs['.uv_select_face'][2].filter(x=>x[1]).every(x=>x[0].every(p=>p[2]===0)))
  const s=await state('Selected UV source');assert.equal(s.mesh.solidifyFacesBlock,null)
  const refusal=await edit('Selected UV source',standard);assert.equal(refusal.status,422,await refusal.clone().text())
  assert.match((await refusal.json()).error,/原始保留属性|原生新帽|共享 UV/)
  assert.deepEqual(await download(),original)
 }
 for(const row of rows){
  if(row.name==='Selected UV source')continue
  if(['Disc','Triangle','Grid','Reverse','False shared'].includes(row.name))assert.ok(row.expected.sideUVAreas.every(([,area])=>area===0),'native side UV must remain collapsed')
  const initial=await state(row.name),ids=row.ids
  const scope=solidifyFacesEligibility({enabled:true,mesh:initial.mesh,object:row.name,revision,epoch:2,workspace:'layout',mode:'f',ids}).scope
  assert.ok(scope,JSON.stringify(initial.mesh.solidifyFacesBlock))
  const data={mode:'f',ids,thickness:row.thickness}
  const r=await edit(row.name,data),body=await r.json()
  assert.equal(r.status,200,JSON.stringify(body).slice(0,700));assert.equal(body.revision,++revision)
  assert.equal(validSolidifyFacesReceipt(body,scope,data),true,JSON.stringify(body.solidifyFaces))
  assert.deepEqual(body.selected,body.solidifyFaces.faces)
  if(row.name==='Large subset')assert.ok(body.solidifyFaces.sideFaces.some(i=>!ids.includes(body.solidifyFaces.faceSources[i])))
  assert.deepEqual(body.objectSelection,init.objectSelection)
  const out=path.join(temp,'out.blend'),stamp=path.join(temp,'stamp.json');await fs.writeFile(out,await download())
  native('stamp',stamp,[out],[row.name]);const actual=JSON.parse(await fs.readFile(stamp,'utf8'))
  assert.deepEqual(actual,row.expected)
  const undo=await edit(row.name,{},'undo'),undoBody=await undo.json()
  assert.equal(undo.status,200,JSON.stringify(undoBody).slice(0,500));assert.equal(undoBody.revision,++revision)
  assert.deepEqual(await download(),original)
 }
 assert.deepEqual(await fs.readFile(source),before)
})
