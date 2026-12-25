import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync,spawn} from 'node:child_process'
import fs from 'node:fs/promises'
import path from 'node:path'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'
import {outsetEligibility,validOutsetReceipt} from '../../../src/modules/mesh-42/outset-ui.mjs'
const root=fileURLToPath(new URL('../../../',import.meta.url)),fixture=fileURLToPath(new URL('outset-fixture.py',import.meta.url)),name='Outset Grid'
test('Native Outset selected regions: rectangular, irregular, concave, boundary, n-gon, thick, UV/marks/material and undo',{timeout:240000},async t=>{
 const tmp=await fs.mkdtemp(path.join(tmpdir(),'blender-web-mesh42-')),archive=path.join(tmp,'archive'),source=path.join(tmp,'source.blend')
 const bin=process.env.BLENDER_BIN||'blender',blender=/[\\/]/.test(bin)?path.resolve(bin):bin,env={...process.env,BLENDER_USER_CONFIG:path.join(tmp,'config')}
 const native=(mode,out,blend=[],extra=[])=>execFileSync(blender,['-b','--factory-startup','-Y','-t','1','--python-exit-code','17',...blend,'--python',fixture,'--',mode,out,...extra],
    {timeout:25000,encoding:'utf8',env,maxBuffer:1024*1024})
 const createLog=native('create',source),compat53=/OUTSET_VERSION 5\.3\.1(?:\s|$)/.test(createLog);const originalSource=await fs.readFile(source)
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
 for(const data of [{...good,ids:[4,4]},{...good,ids:[99]},{...good,ids:[0,1,2,3,4,5,6,7,8]},{...good,ids:[true]},{...good,mode:'e'},
  {...good,thickness:0},{...good,thickness:-.1},{...good,thickness:1e13},{...good,even:1},{...good,selectOuter:'true'},{...good,extra:true}]){
  const r=await edit(data);assert.equal(r.status,422,await r.clone().text());assert.deepEqual(await download(),original)
 }
 const bad=await state('Isolated');assert.match(bad.mesh.outsetBlock,/邻面/)
 const rejected=await edit({...good,ids:[0]},'Isolated');assert.equal(rejected.status,422);assert.deepEqual(await download(),original)
 for(const label of ['Hidden patch']){
  const blocked=await state(label);assert.equal(typeof blocked.mesh.outsetBlock,'string')
  const r=await edit(good,label);assert.equal(r.status,422,await r.clone().text());assert.deepEqual(await download(),original)
 }
 assert.equal((await edit(good,name,'outset_faces',1)).status,409)
 assert.equal((await edit(good,name,'outset_faces',0,{Origin:'http://example.invalid'})).status,403)
 const inspect=async(target,file=source)=>{
  const dest=path.join(tmp,'inspect-source.json');native('inspect',dest,[file],[target]);return JSON.parse(await fs.readFile(dest,'utf8'))
 }
 const expectedShared=(truth,{
   absent=false,authored=false,partial=false
 }={})=>{
  const keys=['.uv_select_edge','.uv_select_face','.uv_select_vert']
  assert.deepEqual(Object.keys(truth.shared).sort(),absent||!truth.uv.length?[]:partial?keys.slice(1):keys)
  for(const [name,row]of Object.entries(truth.shared)){
   const domain=name==='.uv_select_face'?'FACE':'CORNER'
   assert.equal(row.domain,domain);assert.equal(row.kind,'BOOLEAN')
   assert.equal(row.size,domain==='FACE'?truth.count[2]:truth.count[2]*4)
   assert.equal(row.trueCount,authored?(domain==='FACE'?1:4):0)
  }
 }
 const cases=[[true,false,name,[4],.2],[false,true,name,[4],.2],[true,true,name,[4],.2],[false,false,name,[4],.2],
  [true,false,'Non-affine UV',[4],.3],[true,false,'Nonrectangular patch',[4],.2],[true,false,'Custom attribute',[4],.2],
  [true,true,'Larger mesh',[6,7,11],.15],[false,true,'Larger mesh',[12,13],.15],[false,false,'Larger mesh',[0],.15],
  [true,false,'Larger mesh',[12],.8],[true,true,'Pentagon band',[0],.15]]
 const isolatedIsland=await edit({...good,ids:[25]},'Larger mesh');assert.equal(isolatedIsland.status,422);assert.deepEqual(await download(),original)
 if(compat53){
  const baseline=await inspect(name);expectedShared(baseline,{absent:true})
  assert.deepEqual(baseline.attrs.find(a=>a[0]==='uv_seam'),['uv_seam','EDGE','BOOLEAN',24])
  expectedShared(await inspect('Outset allfalse'))
  expectedShared(await inspect('Outset authored'),{authored:true})
  expectedShared(await inspect('Outset partial'),{partial:true})
  expectedShared(await inspect('Outset no UV'),{absent:true})
  const two=await inspect('Outset two UVs');assert.equal(two.uv.length,2);expectedShared(two,{absent:true})
  const wrong=await inspect('Outset wrong seam');assert.ok(wrong.attrs.some(a=>a[0]==='uv_seam'&&a[1]==='POINT'))
  const pinned=await inspect('Outset pinned UV');assert.ok(pinned.attrs.some(a=>a[0]==='.pn.UV'&&a[1]==='CORNER'&&a[2]==='BOOLEAN'))
  for(const [label,reason]of [['Outset authored',/非空共享/],['Outset partial',/部分/],['Outset wrong seam',/原生属性异常/]]){
   assert.match((await state(label)).mesh.outsetBlock,reason)
   const r=await edit(good,label);assert.equal(r.status,422,await r.clone().text())
   assert.equal((await state(label)).revision,revision);assert.deepEqual(await download(),original)
  }
  cases.push([true,false,'Outset allfalse',[4],.2],[false,true,'Outset two UVs',[4],.2],[true,true,'Outset no UV',[4],.2])
 }
 for(const [even,selectOuter,target,ids,thickness]of cases){
  const data={...good,ids,thickness,even,selectOuter},before=await state(target),scope=outsetEligibility({enabled:true,object:target,mesh:before.mesh,mode:'f',ids,revision,epoch:0,workspace:'layout'})
  assert.ok(scope)
  const response=await edit(data,target),reply=await response.json();assert.equal(response.status,200,JSON.stringify(reply));assert.equal(reply.revision,++revision)
  assert.ok(validOutsetReceipt(reply,scope,data),JSON.stringify(reply.outset))
  const actual=path.join(tmp,'actual.blend'),oracle=path.join(tmp,'oracle.blend'),a=path.join(tmp,'a.json'),b=path.join(tmp,'b.json')
  const changed=await download();assert.notDeepEqual(changed,original);await fs.writeFile(actual,changed)
  native('oracle',oracle,[source],[String(even),String(selectOuter),String(data.thickness),target,JSON.stringify(ids)])
  native('inspect',a,[actual],[target]);native('inspect',b,[oracle],[target])
  const got=JSON.parse(await fs.readFile(a,'utf8')),truth=JSON.parse(await fs.readFile(b,'utf8'))
  assert.deepEqual(got,truth,target+' '+JSON.stringify(data));assert.equal(got.selected,reply.selected.length);t.diagnostic(target+' '+JSON.stringify(ids)+' '+before.mesh.count.join('/')+'→'+reply.mesh.count.join('/')+' selected '+got.selected)
  if(compat53&&target===name){expectedShared(got);assert.deepEqual(got.attrs.find(a=>a[0]==='uv_seam'),['uv_seam','EDGE','BOOLEAN',32])}
  const undo=await edit({},target,'undo');assert.equal(undo.status,200);assert.equal((await undo.json()).revision,++revision);assert.deepEqual(await download(),original)
 }
 assert.deepEqual(await fs.readFile(source),originalSource)
})
