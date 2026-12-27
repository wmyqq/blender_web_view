// Real server/native regression. Uses only a newly-generated temporary workspace.
// Usage: npm run build && node qa/core-edit-box-f9/guard.mjs
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtemp,readFile,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'

const root=fileURLToPath(new URL('../../',import.meta.url))
const data=await mkdtemp(join(tmpdir(),'blender-link-edit-box-f9-'))
const sha=b=>createHash('sha256').update(b).digest('hex')
let child,base
async function stop(){
 if(!child)return
 const p=child;child=null
 if(p.exitCode===null&&p.signalCode===null){const done=once(p,'exit');p.kill();await done}
}
async function start(){
 child=spawn(process.execPath,['server/index.mjs'],{cwd:root,env:{...process.env,MODELER_DATA:data,BLEND_SOURCE:'',PORT:'0'},stdio:['ignore','pipe','pipe']})
 const p=child
 base=await new Promise((resolve,reject)=>{
   let stdout='',stderr=''
   const timer=setTimeout(()=>reject(new Error('Server startup timeout')),120000)
   const done=(fn,v)=>{clearTimeout(timer);fn(v)}
   p.stdout.on('data',buf=>{
     stdout+=buf;const ready=stdout.match(/MODELER_READY (http:\/\/127\.0\.0\.1:\d+)/)
     if(ready)done(resolve,ready[1])
   })
   p.stderr.on('data',buf=>{stderr+=buf})
   p.once('error',e=>done(reject,e))
   p.once('exit',()=>done(reject,new Error(stdout+'\n'+stderr)))
 })
}
async function state(){return (await fetch(base+'/api/state')).json()}
async function hash(){return sha(Buffer.from(await(await fetch(base+'/api/download')).arrayBuffer()))}
async function call(op,object,data,status){
 const s=await state()
 const response=await fetch(base+'/api/edit',{method:'POST',headers:{'content-type':'application/json',origin:base,'x-modeler-token':s.token},body:JSON.stringify({op,object,revision:s.revision,data})})
 const body=await response.json();assert.equal(response.status,status,JSON.stringify(body));return body
}
async function blocked(object,replay){
 const before=await state(),bytes=await hash()
 const error=await call('adjust_primitive',object,replay,409)
 assert.match(error.error,/F9/)
 assert.equal((await state()).revision,before.revision);assert.equal(await hash(),bytes)
}
async function undo(object,original){await call('undo',object,{},200);assert.equal(await hash(),original)}
try{
 await start()
 const initial=await state(),original=await hash(),object=initial.mesh.name,cursor=initial.transformPivot.cursorWorld
 assert.equal(initial.revision,0)
 const box={kind:'cube',geometryMode:'edit',selectMode:'v',placement:'TOP_ORTHO_EDIT_BOX',
   params:{width:2,depth:1,height:2,uv:true},at:[cursor[0]+2,cursor[1]+2,Math.fround(cursor[2]+1)],rotation:[0,0,0]}
 const size={kind:'cube',geometryMode:'edit',selectMode:'v',params:{size:1.25,uv:true},at:box.at,rotation:box.rotation}
 let s=await call('primitive',object,box,200)
 assert.equal(s.lastAdd.f9Disabled,true);await blocked(object,size);await undo(object,original)
 s=await call('primitive',object,box,200)
 assert.equal(s.lastAdd.f9Disabled,true)
 const legacy=await hash(),revision=s.revision
 await stop()
 // Emulate the exact older persisted metadata shape, not an untrusted client field.
 // Only the disposable test journal is changed; the native archive is left untouched.
 const journal=join(data,'history.json'),old=JSON.parse(await readFile(journal,'utf8'))
 assert.equal(old.lastAdd.settings.f9Disabled,true)
 delete old.lastAdd.settings.f9Disabled
 await writeFile(journal,JSON.stringify(old))
 await start()
 s=await state();assert.equal(s.revision,revision);assert.equal(s.lastAdd.f9Disabled,undefined);assert.equal(await hash(),legacy)
 await blocked(object,size);await undo(object,original)
 const fixed={...size,params:{size:2,uv:true}}
 s=await call('primitive',object,fixed,200)
 assert.notEqual(s.lastAdd.f9Disabled,true);const count=s.history.length
 s=await call('adjust_primitive',object,size,200)
 assert.deepEqual(s.lastAdd.params,size.params);assert.equal(s.history.length,count)
 await undo(object,original)
 console.log(JSON.stringify({passed:3,newBox409:true,legacyBox409:true,fixedCubeF9AndUndo:true,temporaryWorkspace:data}))
}finally{await stop()}
