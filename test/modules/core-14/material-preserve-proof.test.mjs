import test from 'node:test'
import assert from 'node:assert/strict'
import {createMaterialPreserveProof,validPreserveName,materialPreservePolicy} from '../../../server/modules/core-object-delete/material-preserve-proof.mjs'
const context={entry:'archive-1',revision:3},name='独占网格'
const selection={mode:'OBJECT',selected:[name]}
const receipt={object:name,data:'Cage',collection:'Collection',
 scopeSignature:'a'.repeat(64),material:{name:'Warm',users:1,fakeUser:false,realUsers:1,disposition:materialPreservePolicy}}
const command=proof=>({...selection,confirm:true,material:'Warm',materialDisposition:materialPreservePolicy,sequence:19,proof})
const issue=p=>p.issue(context,name,19,selection,receipt)
test('CORE14 exact exclusive native receipt issues once, only explicit preserve policy and bound signature accepted',()=>{
 const p=createMaterialPreserveProof()
 const token=issue(p);assert.match(token,/^[0-9a-f]{64}$/)
 assert.deepEqual(p.consume(context,name,command(token)),{
  mode:'OBJECT',selected:[name],confirm:true,material:'Warm',materialDisposition:'PRESERVE_FAKE_USER',scopeSignature:receipt.scopeSignature})
 assert.equal(p.consume(context,name,command(token)),null)
 assert.equal(validPreserveName('网格'),true);assert.equal(validPreserveName('a'.repeat(64)),false)
 assert.equal(validPreserveName('x\u0000y'),false);assert.equal(validPreserveName('\ud800'),false)
})
test('CORE14 malformed, missing, conflicting material, orphan policy and wrong scope never produce a native write',()=>{
 const p=createMaterialPreserveProof()
 for(const r of [{...receipt,object:'Other'},{...receipt,scopeSignature:'bad'},
  {...receipt,material:{...receipt.material,users:2}},{...receipt,material:{...receipt.material,fakeUser:true}},
  {...receipt,material:{...receipt.material,realUsers:0}},{...receipt,material:{...receipt.material,disposition:'ALLOW_NATIVE_ORPHAN'}},
  {...receipt,material:{...receipt.material,extra:1}}]){
  assert.equal(p.issue(context,name,19,selection,r),null)
 }
 for(const patch of [{confirm:false},{confirm:1},{material:'Other'},{materialDisposition:'ALLOW_NATIVE_ORPHAN'},
  {selected:['Other']},{selected:[name,'Other']},{mode:'EDIT'},{sequence:20},{extra:true},{scopeSignature:'a'.repeat(64)},
  {proof:'b'.repeat(64)}]){
  const token=issue(p);assert.equal(p.consume(context,name,{...command(token),...patch}),null)
  assert.equal(p.consume(context,name,command(token)),null)
 }
 for(const c of [{entry:'archive-2',revision:3},{entry:'archive-1',revision:4}]){
  const token=issue(p);assert.equal(p.consume(c,name,command(token)),null)
 }
})
test('CORE14 prior proof invalidated by new preview, exact cancellation, other object and unrelated edit',()=>{
 const p=createMaterialPreserveProof()
 let first=issue(p),second=issue(p);assert.notEqual(first,second)
 assert.equal(p.consume(context,name,command(first)),null)
 assert.equal(p.consume(context,name,command(second)),null)
 first=issue(p);assert.equal(p.cancel(context,name,20,first),false)
 assert.equal(p.cancel(context,name,19,first),true);assert.equal(p.consume(context,name,command(first)),null)
 first=issue(p);p.observeObject('Other');assert.equal(p.consume(context,name,command(first)),null)
 first=issue(p);p.invalidate();assert.equal(p.consume(context,name,command(first)),null)
})
