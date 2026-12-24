import {test} from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync,spawn} from 'node:child_process'
import fs from 'node:fs/promises'
import path from 'node:path'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'
import {sphereScope,validSphereReceipt} from '../../../src/modules/mesh-33/to-sphere.mjs'
const root=fileURLToPath(new URL('../../../',import.meta.url)),fixture=fileURLToPath(new URL('sphere-fixture.py',import.meta.url))
test('To Sphere uses real Blender transform, median and explicit scene cursor; coordinate-only original write and undo', {timeout:160000},async t=>{
 const temp=await fs.mkdtemp(path.join(tmpdir(),'blender-link-sphere-')),archive=path.join(temp,'archive'),source=path.join(temp,'source.blend')
 const bin=process.env.BLENDER_BIN||'blender',blender=/[\\/]/.test(bin)?path.resolve(bin):bin
 const env={...process.env,XDG_CONFIG_HOME:path.join(temp,'config'),BLENDER_USER_CONFIG:path.join(temp,'config')}
 const native=(mode,output,blend=[],extra=[])=>execFileSync(blender,['-b','--factory-startup','-Y','-t','2',...blend,
   '--python-exit-code','13','--python',fixture,'--',mode,output,...extra],{timeout:22000,encoding:'utf8',env})
 let child,closed
 t.after(async()=>{if(child?.exitCode===null&&child.signalCode===null)child.kill()
   if(closed){const timer=setTimeout(()=>child.kill('SIGKILL'),5000);try{await closed}finally{clearTimeout(timer)}}
   await fs.rm(temp,{force:true,recursive:true})})
 native('make',source)
 const before=await fs.readFile(source),oracle=path.join(temp,'oracle.json')
 native('oracle',oracle,[source])
 const rows=JSON.parse(await fs.readFile(oracle,'utf8'))
 child=spawn(process.execPath,['server/index.mjs'],{cwd:root,env:{...env,MODELER_DATA:archive,BLEND_SOURCE:source,BLENDER_BIN:blender,PORT:'0'},stdio:['ignore','pipe','pipe']})
 closed=new Promise(resolve=>child.once('close',resolve))
 const origin=await new Promise((resolve,reject)=>{
   let out='',err='';const timer=setTimeout(()=>reject(Error('startup '+err)),25000)
   child.stdout.on('data',b=>{out=(out+b).slice(-8192);const m=out.match(/MODELER_READY (http:\/\/127\.0\.0\.1:\d+)\s/);if(m){clearTimeout(timer);resolve(m[1])}})
   child.stderr.on('data',b=>{err=(err+b).slice(-8192)})
   child.once('error',error=>{clearTimeout(timer);reject(error)})
   child.once('exit',code=>{clearTimeout(timer);reject(Error('server exited '+code+' '+err))})
 })
 const get=(p,o={})=>fetch(origin+p,{...o,headers:{...o.headers,Connection:'close'},signal:AbortSignal.timeout(20000)})
 const state=async object=>await(await get('/api/state?object='+encodeURIComponent(object))).json()
 const download=async()=>Buffer.from(await(await get('/api/download')).arrayBuffer())
 const init=await state('Diamond'),headers={Origin:origin,'Content-Type':'application/json','x-modeler-token':init.token}
 let revision=init.revision
 const initial=await download()
 const edit=(object,data,op='to_sphere',r=revision,heads=headers)=>get('/api/edit',{method:'POST',headers:heads,body:JSON.stringify({object,data,op,revision:r})})
 const standard={mode:'v',ids:[0,1,2,3],factor:1,pivot:'MEDIAN_POINT',cursor:null}
 for(const invalid of [{...standard,factor:0},{...standard,factor:1.5},{...standard,factor:true},{...standard,ids:[0,1,2]},
   {...standard,ids:[0,1,2,2]},{...standard,mode:'e'},{...standard,pivot:'INDIVIDUAL_ORIGINS'},
   {...standard,pivot:'CURSOR',cursor:[0,0,0]}]){
   const r=await edit('Diamond',invalid);assert.equal(r.status,422,JSON.stringify(await r.json()))
 }
 for(const object of ['Hidden','Nonuniform','Equal']){
   const r=await edit(object,standard);assert.equal(r.status,422,JSON.stringify(await r.json()))
 }
 const concave=await edit('Concave',{...standard,ids:[0,1,2,3,4]});assert.equal(concave.status,422,JSON.stringify(await concave.json()))
 assert.equal((await edit('Diamond',standard,'to_sphere',revision+1)).status,409)
 assert.equal((await edit('Diamond',standard,'to_sphere',revision,{...headers,Origin:'http://example.invalid'})).status,403)
 assert.deepEqual(await download(),initial)
 const close=(a,b)=>assert.ok(Math.abs(a-b)<=2e-5,JSON.stringify([a,b]))
 const stamps=new Map(),file=path.join(temp,'stamp.json')
 for(const row of rows){
   if(!stamps.has(row.name)){native('stamp',file,[source],[row.name]);stamps.set(row.name,JSON.parse(await fs.readFile(file,'utf8')))}
   const s=await state(row.name)
   const d={...standard,ids:row.coords.map((_,i)=>i),factor:row.factor,pivot:row.pivot,cursor:row.pivot==='CURSOR'?s.transformPivot.cursorWorld:null}
   const scope=sphereScope({enabled:true,mesh:s.mesh,object:row.name,revision,epoch:1,workspace:'layout',
     mode:'v',ids:d.ids,pivot:d.pivot,cursor:d.cursor});assert.ok(scope,JSON.stringify(d))
   const r=await edit(row.name,d),body=await r.json()
   assert.equal(r.status,200,JSON.stringify(body).slice(0,500));assert.equal(body.revision,++revision)
   assert.deepEqual(body.selected,d.ids)
   assert.equal(validSphereReceipt(body,scope,d),true,JSON.stringify({row,receipt:body.toSphere}))
   body.mesh.vertices.forEach((p,i)=>p.forEach((v,j)=>close(v,row.coords[i][j])))
   const out=path.join(temp,'out.blend');await fs.writeFile(out,await download())
   native('stamp',file,[out],[row.name]);const actual=JSON.parse(await fs.readFile(file,'utf8'))
   actual.coords.forEach((p,i)=>p.forEach((v,j)=>close(v,row.coords[i][j])))
   const previous=stamps.get(row.name)
   assert.deepEqual({...actual,coords:previous.coords},previous)
   const undo=await edit(row.name,{},'undo'),undoBody=await undo.json()
   assert.equal(undo.status,200,JSON.stringify(undoBody).slice(0,500));assert.equal(undoBody.revision,++revision)
   assert.deepEqual(await download(),initial)
 }
 assert.deepEqual(await fs.readFile(source),before)
})
