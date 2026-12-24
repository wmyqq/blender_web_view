import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync,spawn} from 'node:child_process'
import fs from 'node:fs/promises'
import path from 'node:path'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'
import {bisectEligibility,validBisectReceipt} from '../../../src/modules/mesh-32/bisect-ui.mjs'
const root=fileURLToPath(new URL('../../../',import.meta.url)),fixture=fileURLToPath(new URL('bisect-fixture.py',import.meta.url))
test('native Bisect keeps both/one side, native cap UV/material/marks, cut ring and byte-exact undo',{
 timeout:180000},async t=>{
 const temp=await fs.mkdtemp(path.join(tmpdir(),'blender-web-mesh32-')),archive=path.join(temp,'archive'),source=path.join(temp,'source.blend')
 const bin=process.env.BLENDER_BIN||'blender',blender=/[\\/]/.test(bin)?path.resolve(bin):bin,env={...process.env,BLENDER_USER_CONFIG:path.join(temp,'config')}
 const native=(mode,out,blend=[],extra=[])=>execFileSync(blender,['-b','--factory-startup','-Y','-t','1','--python-exit-code','17',...blend,
 '--python',fixture,'--',mode,out,...extra],{timeout:25000,encoding:'utf8',env,maxBuffer:1024*1024})
 native('create',source);const originalSource=await fs.readFile(source)
 let child,closed
 t.after(async()=>{if(child?.exitCode===null&&child.signalCode===null)child.kill()
 if(closed){const timer=setTimeout(()=>child.kill('SIGKILL'),5000);try{await closed}finally{clearTimeout(timer)}}
 await fs.rm(temp,{recursive:true,force:true})})
 child=spawn(process.execPath,['server/index.mjs'],{cwd:root,env:{...env,MODELER_DATA:archive,BLEND_SOURCE:source,PORT:'0',BLENDER_BIN:blender},stdio:['ignore','pipe','pipe']})
 closed=new Promise(resolve=>child.once('close',resolve))
 const origin=await new Promise((resolve,reject)=>{let out='',err='';const timer=setTimeout(()=>reject(Error(err)),28000)
 child.stdout.on('data',b=>{out=(out+b).slice(-8192);const m=out.match(/MODELER_READY (http:\/\/127\.0\.0\.1:\d+)\s/);if(m){clearTimeout(timer);resolve(m[1])}})
 child.stderr.on('data',b=>{err=(err+b).slice(-8192)});child.once('exit',code=>{clearTimeout(timer);reject(Error(code+err))})})
 const request=(url,opts={})=>fetch(origin+url,{...opts,headers:{...opts.headers,Connection:'close'},signal:AbortSignal.timeout(23000)})
 const state=async(object)=>(await request('/api/state'+(object?'?object='+encodeURIComponent(object):''))).json()
 const download=async()=>Buffer.from(await(await request('/api/download')).arrayBuffer())
 const initial=await state();assert.equal(initial.mesh.bisectBlock,null)
 const original=await download();let revision=0
 const headers={Origin:origin,'Content-Type':'application/json','X-Modeler-Token':initial.token}
 const edit=(data,op='bisect_mesh',rev=revision,patch={},object='Bisect Shell')=>request('/api/edit',{method:'POST',headers:{...headers,...patch},body:JSON.stringify({op,data,object,revision:rev})})
 const good={mode:'f',ids:[0,1,2,3,4,5],axis:'X',offset:.25,keep:'NEGATIVE',fill:true}
 for(const data of [{...good,ids:[0]},{...good,ids:[0,1,2,3,4,4]},{...good,axis:'OTHER'},{...good,offset:1},{...good,offset:2},{...good,offset:true},
 {...good,keep:'BOTH',fill:true},{...good,fill:1},{...good,extra:true}]){
  const r=await edit(data);assert.equal(r.status,422,await r.clone().text());assert.deepEqual(await download(),original)
 }
 assert.equal((await edit(good,'bisect_mesh',1)).status,409)
 assert.equal((await edit(good,'bisect_mesh',0,{Origin:'https://example.invalid'})).status,403)
 const cases=[['X','BOTH',false,[12,20,10],8],['X','NEGATIVE',true,[8,12,6],5],['X','POSITIVE',true,[8,12,6],3],['Y','NEGATIVE',false,[8,12,5],null]]
 // Direct Blender-version witness determines which extra native cases exist;
 // the HTTP API has no way to silently bypass the original schema guards.
 const initialWitness=path.join(temp,'initial-schema.json')
 native('inspect',initialWitness,[source])
 const schema=JSON.parse(await fs.readFile(initialWitness,'utf8'))
 if(schema.sharedUV){
  assert.match(native('guard53',initialWitness,[source]),/BISECT_SCHEMA53_PASS 12 cases/)
  for(const [name,reason] of [['Bisect authored UV selected',/非空共享 UV/],['Bisect partial UV flags',/缺失或无 UV/]]){
   const snapshot=await state(name);assert.match(snapshot.mesh.bisectBlock,reason)
   const response=await edit(good,'bisect_mesh',revision,{},name);assert.equal(response.status,422,await response.clone().text())
   assert.match((await response.json()).error,reason);assert.equal((await state()).revision,revision);assert.deepEqual(await download(),original)
  }
  cases.push(['X','NEGATIVE',true,[8,12,6],5,'Bisect absent UV flags',true],
             ['X','NEGATIVE',true,[8,12,6],5,'Bisect no UV',false])
 }
 for(const [axis,keep,fill,count,volume,object='Bisect Shell',hasUvs=true] of cases){
  const data={...good,axis,keep,fill}
  const before=await state(object),scope=bisectEligibility({enabled:true,mode:'f',ids:good.ids,mesh:before.mesh,object,revision,epoch:0,workspace:'layout'})
  const res=await edit(data,'bisect_mesh',revision,{},object),reply=await res.json()
  assert.equal(res.status,200,JSON.stringify(reply));assert.equal(reply.revision,++revision)
  assert.deepEqual(reply.mesh.count,count);assert.equal(reply.selected.length,4)
  assert.ok(validBisectReceipt(reply,scope,data),JSON.stringify(reply.bisect))
  const actual=path.join(temp,'actual.blend'),oracle=path.join(temp,'oracle.blend'),a=path.join(temp,'a.json'),b=path.join(temp,'b.json')
  const resultBytes=await download();await fs.writeFile(actual,resultBytes);assert.notDeepEqual(resultBytes,original)
  native('oracle',oracle,[source],[axis,String(data.offset),keep,String(fill),object]);native('inspect',a,[actual],[object]);native('inspect',b,[oracle],[object])
  const got=JSON.parse(await fs.readFile(a,'utf8')),truth=JSON.parse(await fs.readFile(b,'utf8'))
  assert.deepEqual(got,truth)
  assert.deepEqual(got.uv,hasUvs?['UVMap']:[]);assert.equal(got.selected,4)
  if(schema.sharedUV){
   for(const [key,shape]of Object.entries(got.sharedUV)){
    if(hasUvs){assert.equal(shape[0],key.endsWith('face')?'FACE':'CORNER');assert.equal(shape[1],'BOOLEAN');assert.ok(shape[2].every(v=>v===false))}
    else assert.equal(shape,null)
   }
  }
  assert.deepEqual(reply.objectSelection,before.objectSelection)
  if(volume!==null)assert.equal(got.volume,volume)
  assert.equal(got.boundary,keep!=='BOTH'&&!fill?4:0)
  const undo=await edit({},'undo');assert.equal(undo.status,200);assert.equal((await undo.json()).revision,++revision)
  assert.deepEqual(await download(),original)
 }
 assert.deepEqual(await fs.readFile(source),originalSource)
})
