import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import {tmpdir} from 'node:os'
import {createTextureStaging,MAX_TEXTURE_BYTES} from '../../../server/modules/mat-21-core/texture-staging.mjs'
const scope={revision:1,object:'Cube',index:0,fromCount:1,material:'Mat',filename:'x.png'}
const stream=b=>(async function*(){yield Buffer.from(b)})()
const rejects=(p,status)=>assert.rejects(p,e=>e.status===status)
async function temp(fn){
 const d=await fs.mkdtemp(path.join(tmpdir(),'mat21-stage-test-'))
 let now=100
 const m=createTextureStaging(d,{now:()=>now,ttl:10_000,maxOutstanding:3})
 try{await m.init();await fn(m,d,v=>now=v)}finally{await m.close();await fs.rm(d,{recursive:true,force:true})}
}
test('private staged bytes are one-shot and exact; validation alone is not commit',async()=>temp(async m=>{
 const r=await m.stage(stream('image bytes'),scope)
 assert.match(r.uploadId,/^[a-f0-9]{48}$/)
 assert.deepEqual((await m.inspect(r.uploadId)).raw,Buffer.from('image bytes'))
 m.markValidated(r.uploadId)
 const data=await m.consume(r.uploadId,scope)
 assert.equal(data.filename,scope.filename);assert.equal(Buffer.from(data.imageBase64,'base64').toString(),'image bytes')
 await rejects(m.consume(r.uploadId,scope),409)
}))
test('wrong target burns ID, unvalidated, expired, stale revision and cancelled fail closed',async()=>temp(async(m,d,setNow)=>{
 const make=()=>m.stage(stream('x'),scope)
 let r=await make();m.markValidated(r.uploadId);await rejects(m.consume(r.uploadId,{...scope,material:'Wrong'}),409);await rejects(m.consume(r.uploadId,scope),409)
 r=await make();await rejects(m.consume(r.uploadId,scope),409)
 r=await make();m.markValidated(r.uploadId);await m.invalidate(2);await rejects(m.consume(r.uploadId,scope),409)
 r=await make();await m.discard(r.uploadId);await rejects(m.consume(r.uploadId,scope),409)
 r=await make();m.markValidated(r.uploadId);setNow(11000);await m.sweep();await rejects(m.consume(r.uploadId,scope),409)
 const dirs=await fs.readdir(d);assert.equal(dirs.length,1);assert.deepEqual(await fs.readdir(path.join(d,dirs[0])),['owner.marker'])
}))
test('empty, oversize, interrupted streams cleaned; no client-path access',async()=>temp(async(m,d)=>{
 await rejects(m.stage((async function*(){})(),scope),422)
 await rejects(m.stage(stream(Buffer.alloc(MAX_TEXTURE_BYTES+1)),scope),413)
 await assert.rejects(m.stage((async function*(){yield Buffer.from('partial');throw Error('disconnect')})(),scope),/disconnect/)
 await rejects(m.consume('../outside',scope),422)
 const dirs=await fs.readdir(d);assert.deepEqual(await fs.readdir(path.join(d,dirs[0])),['owner.marker'])
}))
test('restart cleans only marked private orphan directories',async()=>{
 const d=await fs.mkdtemp(path.join(tmpdir(),'mat21-restart-test-'));let m
 try{
  const old=path.join(d,'.mat21-stage-AbCd12');await fs.mkdir(old);await fs.writeFile(path.join(old,'owner.marker'),'modeler-mat21-staging-v1')
  await fs.writeFile(path.join(old,'a'.repeat(48)+'.blob'),'old')
  const user=path.join(d,'.mat21-stage-AbCd13');await fs.mkdir(user);await fs.writeFile(path.join(user,'user.txt'),'keep')
  m=createTextureStaging(d);await m.init();await assert.rejects(fs.stat(old),{code:'ENOENT'})
  assert.equal(await fs.readFile(path.join(user,'user.txt'),'utf8'),'keep')
 }finally{await m?.close();await fs.rm(d,{recursive:true,force:true})}
})
