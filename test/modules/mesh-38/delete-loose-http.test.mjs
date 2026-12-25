import assert from 'node:assert/strict'
import {isDeepStrictEqual} from 'node:util'
import {test} from 'node:test'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import fs from 'node:fs/promises'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('../../../',import.meta.url)), fixture=fileURLToPath(new URL('./delete-loose-fixture.py',import.meta.url))
test('native Delete Loose: exact selected scope, default and isolated face opt-in, attrs and byte undo',{timeout:240000},async t=>{
 const dir=await fs.mkdtemp(path.join(tmpdir(),'delete-loose-')),source=path.join(dir,'source.blend'),file=path.join(dir,'download.blend')
 const env={...process.env,BLENDER_BIN:process.env.BLENDER_BIN||'blender',BLEND_SOURCE:source,MODELER_DATA:path.join(dir,'work'),PORT:'0',XDG_CONFIG_HOME:path.join(dir,'xdg')}
 const native=(load,mode,...args)=>execFileSync(env.BLENDER_BIN,['-b','--factory-startup','-Y','-t','2','--python-exit-code','13',...load,'--python',fixture,'--',mode,source,...args],{env,encoding:'utf8',timeout:20000})
 const read=(load,mode,...args)=>JSON.parse(native([load],mode,...args).split('\n').find(l=>l.startsWith('LOOSE_NATIVE ')).slice(13))
 const createLog=native([],'create'),compat53=/LOOSE_VERSION 5\.3\.1(?:\s|$)/.test(createLog);const sourceBytes=await fs.readFile(source),control=read(source,'inspect','Independent control')
 const expected=[read(source,'oracle','false'),read(source,'oracle','true')]
 const child=spawn(process.execPath,['server/index.mjs'],{cwd:root,env});const done=once(child,'exit')
 t.after(async()=>{if(child.exitCode===null)child.kill();await done;await fs.rm(dir,{recursive:true,force:true})})
 const url=await new Promise((resolve,reject)=>{let data='',err='';const timer=setTimeout(()=>reject(Error(err)),25000)
 child.stdout.on('data',b=>{data+=b;const m=data.match(/MODELER_READY (http:\/\/[^\s]+)\s/);if(m){clearTimeout(timer);resolve(m[1])}})
 child.stderr.on('data',b=>err+=b);child.once('exit',c=>{clearTimeout(timer);reject(Error('server '+c+' '+err))})})
 const request=(route,opts={})=>fetch(url+route,{...opts,headers:{...opts.headers,connection:'close'},signal:AbortSignal.timeout(25000)})
 const state=async object=>(await request('/api/state?object='+encodeURIComponent(object))).json()
 const object='Loose target',initial=await state(object),headers={origin:url,'x-modeler-token':initial.token,'content-type':'application/json'}
 const dl=async()=>Buffer.from(await (await request('/api/download')).arrayBuffer())
 let revision=initial.revision
 const edit=(data,op='delete_loose',name=object,at=revision)=>request('/api/edit',{method:'POST',headers,body:JSON.stringify({object:name,op,revision:at,data})})
 assert.equal(initial.mesh.deleteLooseBlock,null)
 const meshSubset=m=>Object.fromEntries(['name','vertices','edges','faces','count','hidden','modifierInfo','deleteLooseBlock'].map(k=>[k,m[k]]))
 const uiFixture={source:meshSubset(initial.mesh)}
 const base=await dl(),good={mode:'v',ids:Array.from({length:12},(_,i)=>i),vertices:true,edges:true,faces:false}
 const refuse=async(data,name=object,status=422,at=revision)=>{const r=await edit(data,'delete_loose',name,at);assert.equal(r.status,status,await r.clone().text());assert.equal((await state(object)).revision,revision);assert.deepEqual(await dl(),base)}
 for(const d of [{...good,ids:[9]},{...good,ids:[11,11]},{...good,ids:[200]},{...good,vertices:false,edges:false},{...good,faces:'true'},{...good,mode:[]},{...good,extra:1}])await refuse(d)
 await refuse(good,'Hidden target');await refuse(good,object,409,revision+1)
 for(const [i,faces]of [false,true].entries()){
  const response=await edit({...good,faces});assert.equal(response.status,200,await response.clone().text());const r=await response.json();revision++
  assert.equal(r.revision,revision);assert.deepEqual(r.selected,[])
  uiFixture[faces?'faces':'default']={revision:7,mesh:meshSubset(r.mesh),selected:r.selected,deleteLoose:r.deleteLoose}
  assert.deepEqual(r.mesh.count,expected[i].counts);assert.deepEqual(r.deleteLoose.removed.vertices,faces?[6,7,8,9,10,11]:[9,10,11])
  assert.deepEqual(r.deleteLoose.before,[12,11,3]);assert.equal(r.deleteLoose.removed.faces.length,Number(faces))
  await fs.writeFile(file,await dl());assert.deepEqual(read(file,'inspect',object),expected[i]);assert.deepEqual(read(file,'inspect','Independent control'),control)
  const undo=await edit({},'undo');assert.equal(undo.status,200);revision++;assert.deepEqual(await dl(),base)
 }
 const response=await edit({...good,ids:[11],edges:false});assert.equal(response.status,200,await response.clone().text())
 assert.deepEqual((await response.json()).deleteLoose.removed,{vertices:[11],edges:[],faces:[]});revision++
 const undo=await edit({},'undo');assert.equal(undo.status,200);assert.deepEqual(await dl(),base)
 revision++
 const edge=initial.mesh.edges.findIndex(e=>e.includes(9)&&e.includes(10))
 assert.ok(edge>=0)
 for(const [data,want]of [
  [{mode:'e',ids:[edge],vertices:false,edges:true,faces:false},[9,10]],
  [{mode:'f',ids:[2],vertices:false,edges:false,faces:true},[6,7,8]]
 ]){
  const res=await edit(data);assert.equal(res.status,200,await res.clone().text());const r=await res.json();revision++
  assert.deepEqual(r.deleteLoose.removed.vertices,want);assert.deepEqual(r.selected,[])
  const undo=await edit({},'undo');assert.equal(undo.status,200);revision++;assert.deepEqual(await dl(),base)
 }
 // Native general geometry: selected boundary face corner-sharing an unselected
 // face and a bare edge; a coincident but different unselected point survives.
 // Non-manifold untouched geometry must not veto the edit.
 for(const [name,data,want,counts] of [
  ['Shared corner',{mode:'f',ids:[0],vertices:false,edges:false,faces:true},[2],[14,12,4]],
  ['All loose',{mode:'v',ids:[0,1,2],vertices:true,edges:true,faces:false},[0,1,2],[0,0,0]]
 ]){
  const b=await state(name),truth=read(source,'general-oracle',name,JSON.stringify(data))
  assert.equal(b.mesh.deleteLooseBlock,null)
  const r=await edit(data,'delete_loose',name);assert.equal(r.status,200,await r.clone().text())
  const result=await r.json();assert.equal(result.revision,++revision)
  assert.deepEqual(result.mesh.count,truth.counts)
  assert.deepEqual(result.mesh.count,counts)
  assert.deepEqual(result.deleteLoose.removed.vertices,want)
  assert.deepEqual(result.selected,[])
  const kept=result.deleteLoose.survivors.vertices
  assert.deepEqual([...kept].sort((a,b)=>a-b),b.mesh.vertices.flatMap((_,i)=>want.includes(i)?[]:[i]))
  assert.deepEqual(result.mesh.vertices,kept.map(i=>b.mesh.vertices[i]))
  assert.equal(result.mesh.name,name)
  await fs.writeFile(file,await dl());assert.deepEqual(read(file,'inspect',name),truth)
  assert.deepEqual(read(file,'inspect','Independent control'),control)
  const undo=await edit({},'undo',name);assert.equal(undo.status,200);assert.equal((await undo.json()).revision,++revision)
  assert.deepEqual(await dl(),base)
 }
 if(compat53){
  const shapes={'.uv_select_vert':'CORNER','.uv_select_edge':'CORNER','.uv_select_face':'FACE'}
  const sourceOriginal=read(source,'inspect',object)
  assert.deepEqual(sourceOriginal.shared,{})
  const complete=(snapshot,counts=0)=>{
   assert.deepEqual(Object.keys(snapshot.shared).sort(),Object.keys(shapes).sort())
   for(const [name,domain]of Object.entries(shapes)){
    const row=snapshot.shared[name]
    assert.equal(row.domain,domain);assert.equal(row.kind,'BOOLEAN')
    assert.equal(row.size,domain==='FACE'?snapshot.counts[2]:snapshot.uv.reduce((n,f)=>n+f[1].length,0))
    assert.equal(row.trueCount,counts?(domain==='FACE'?1:4):0)
   }
  }
  complete(expected[0]);complete(expected[1])
  const partial=read(source,'inspect','Loose partial')
  assert.equal(Object.keys(partial.shared).length,2)
  assert.match((await state('Loose partial')).mesh.deleteLooseBlock,/部分/)
  await refuse(good,'Loose partial')
  for(const variant of ['Loose allfalse','Loose authored','Loose no UV']){
   const before=read(source,'inspect',variant),truth=read(source,'oracle','false',variant)
   if(variant==='Loose allfalse'){complete(before);complete(truth)}
   if(variant==='Loose no UV'){assert.deepEqual(before.shared,{});assert.deepEqual(truth.shared,{})}
   if(variant==='Loose authored')complete(before,1)
   // Native may not retain authored flags. The source has identical faces
   // and corners after default deletion, so the independent oracle fixes the
   // required result: exact surviving authored bits or mandatory refusal.
   if(variant==='Loose authored'&&!isDeepStrictEqual(truth.shared,before.shared)){
    const r=await edit(good,'delete_loose',variant)
    assert.equal(r.status,422,await r.clone().text());assert.equal((await state(variant)).revision,revision)
    assert.deepEqual(await dl(),base)
    continue
   }
   const response=await edit(good,'delete_loose',variant);assert.equal(response.status,200,await response.clone().text())
   const r=await response.json();assert.equal(r.revision,++revision)
   assert.deepEqual(r.mesh.count,[9,10,3]);assert.deepEqual(r.selected,[])
   await fs.writeFile(file,await dl());const actual=read(file,'inspect',variant)
   assert.deepEqual(actual,truth)
   if(variant==='Loose authored')assert.deepEqual(actual.shared,before.shared)
   assert.deepEqual(read(file,'inspect','Independent control'),control)
   const undo=await edit({},'undo');assert.equal(undo.status,200);assert.equal((await undo.json()).revision,++revision)
   assert.deepEqual(await dl(),base)
  }
 }
 assert.deepEqual(await fs.readFile(source),sourceBytes)
 if(process.env.DELETE_LOOSE_FIXTURE_OUTPUT)await fs.writeFile(process.env.DELETE_LOOSE_FIXTURE_OUTPUT,JSON.stringify(uiFixture,null,2)+'\n')
})
