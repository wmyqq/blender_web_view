import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync,spawn} from 'node:child_process'
import fs from 'node:fs/promises'
import path from 'node:path'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'
import {outsetEligibility,validOutsetReceipt} from '../../../src/modules/mesh-42/outset-ui.mjs'
const root=fileURLToPath(new URL('../../../',import.meta.url)),fixture=fileURLToPath(new URL('outset-fixture.py',import.meta.url)),name='Outset Grid'
test('Native Outset complete patch: four native Even/Select Outer cases, UV/marks/material and no-write refusals',{timeout:180000},async t=>{
 const tmp=await fs.mkdtemp(path.join(tmpdir(),'blender-web-mesh42-')),archive=path.join(tmp,'archive'),source=path.join(tmp,'source.blend')
 const bin=process.env.BLENDER_BIN||'blender',blender=/[\\/]/.test(bin)?path.resolve(bin):bin,env={...process.env,BLENDER_USER_CONFIG:path.join(tmp,'config')}
 const native=(mode,out,blend=[],extra=[])=>execFileSync(blender,['-b','--factory-startup','-Y','-t','1','--python-exit-code','17',...blend,'--python',fixture,'--',mode,out,...extra],
    {timeout:25000,encoding:'utf8',env,maxBuffer:1024*1024})
 native('create',source);const originalSource=await fs.readFile(source)
 let child,closed
 t.after(async()=>{if(child?.exitCode===null&&child.signalCode===null)child.kill()
 if(closed){const timer=setTimeout(()=>child.kill('SIGKILL'),5000);try{await closed}finally{clearTimeout(timer)}}
 await fs.rm(tmp,{recursive:true,force:true})})
 child=spawn(process.execPath,['server/index.mjs'],{cwd:root,env:{...env,MODELER_DATA:archive,BLEND_SOURCE:source,PORT:'0',BLENDER_BIN:blender},stdio:['ignore','pipe','pipe']})
 closed=new Promise(resolve=>child.once('close',resolve))
 const origin=await new Promise((resolve,reject)=>{let out='',err='';const timer=setTimeout(()=>reject(Error(err)),28000)
 child.stdout.on('data',b=>{out=(out+b).slice(-8192);const m=out.match(/MODELER_READY (http:\/\/127\.0\.0\.1:\d+)\s/);if(m){clearTimeout(timer);resolve(m[1])}})
 child.stderr.on('data',b=>{err=(err+b).slice(-8192)});child.once('exit',code=>{clearTimeout(timer);reject(Error(code+err))})})
 const request=(url,opts={})=>fetch(origin+url,{...opts,headers:{...opts.headers,Connection:'close'},signal:AbortSignal.timeout(23000)})
 const state=async object=>(await request('/api/state?object='+encodeURIComponent(object??name))).json()
 const download=async()=>Buffer.from(await(await request('/api/download')).arrayBuffer())
 const initial=await state();assert.equal(initial.mesh.outsetBlock,null);const original=await download();let revision=0
 const headers={Origin:origin,'Content-Type':'application/json','X-Modeler-Token':initial.token}
 const edit=(data,object=name,op='outset_faces',rev=revision,patch={})=>request('/api/edit',{method:'POST',headers:{...headers,...patch},body:JSON.stringify({op,data,object,revision:rev})})
 const good={mode:'f',ids:[4],thickness:.2,even:true,selectOuter:false}
 for(const data of [{...good,ids:[0]},{...good,ids:[4,5]},{...good,ids:[0,1,2,3,4,5,6,7,8]},{...good,ids:[true]},{...good,mode:'e'},
  {...good,thickness:0},{...good,thickness:-.1},{...good,thickness:.3},{...good,even:1},{...good,selectOuter:'true'},{...good,extra:true}]){
  const r=await edit(data);assert.equal(r.status,422,await r.clone().text());assert.deepEqual(await download(),original)
 }
 const bad=await state('Isolated');assert.match(bad.mesh.outsetBlock,/3×3/)
 const rejected=await edit({...good,ids:[0]},'Isolated');assert.equal(rejected.status,422);assert.deepEqual(await download(),original)
 for(const label of ['Non-affine UV','Nonrectangular patch','Hidden patch','Custom attribute']){
  const blocked=await state(label);assert.equal(typeof blocked.mesh.outsetBlock,'string')
  const r=await edit(good,label);assert.equal(r.status,422,await r.clone().text());assert.deepEqual(await download(),original)
 }
 assert.equal((await edit(good,name,'outset_faces',1)).status,409)
 assert.equal((await edit(good,name,'outset_faces',0,{Origin:'http://example.invalid'})).status,403)
 for(const [even,selectOuter]of [[true,false],[false,true],[true,true],[false,false]]){
  const data={...good,even,selectOuter},before=await state(),scope=outsetEligibility({enabled:true,object:name,mesh:before.mesh,mode:'f',ids:[4],revision,epoch:0,workspace:'layout'})
  assert.ok(scope)
  const response=await edit(data),reply=await response.json();assert.equal(response.status,200,JSON.stringify(reply));assert.equal(reply.revision,++revision)
  assert.deepEqual(reply.mesh.count,[20,32,13]);assert.ok(validOutsetReceipt(reply,scope,data),JSON.stringify(reply.outset))
  const actual=path.join(tmp,'actual.blend'),oracle=path.join(tmp,'oracle.blend'),a=path.join(tmp,'a.json'),b=path.join(tmp,'b.json')
  const changed=await download();assert.notDeepEqual(changed,original);await fs.writeFile(actual,changed)
  native('oracle',oracle,[source],[String(even),String(selectOuter),String(data.thickness)])
  native('inspect',a,[actual]);native('inspect',b,[oracle])
  const got=JSON.parse(await fs.readFile(a,'utf8')),truth=JSON.parse(await fs.readFile(b,'utf8'))
  assert.deepEqual(got,truth);assert.equal(got.areas,27.5);assert.equal(got.selected,selectOuter?4:1)
  const undo=await edit({},name,'undo');assert.equal(undo.status,200);assert.equal((await undo.json()).revision,++revision);assert.deepEqual(await download(),original)
 }
 assert.deepEqual(await fs.readFile(source),originalSource)
})
