import test from 'node:test'
import assert from 'node:assert/strict'
import {createCollapseController} from '../../../src/modules/mesh-43/collapse-controller.mjs'
import {createCollapsePreviewProof} from '../../../server/modules/mesh-43/preview-proof.mjs'

// Synthetic server proof unit coupling, not the native HTTP/Blender oracle.
const mesh={name:'Wires',collapseWireBlock:null,vertices:[[0,0,0],[2,0,0],[7,0,0]],edges:[[0,1]],faces:[],hidden:{v:[],e:[],f:[]}}
function harness(){
 const live={enabled:true,mesh,object:'Wires',revision:3,epoch:1,workspace:'layout',generation:1,mode:'v',ids:[0,1]}
 const states=[],previews=[],cancels=[],writes=[],proof=createCollapsePreviewProof(),archive={revision:3,entry:'r3.blend'}
 let blocked=false,onPublish=()=>{},commitFailure=false,commitError
 const controller=createCollapseController({
  getLive:()=>live,blocked:()=>blocked,
  preview:cmd=>new Promise((resolve,reject)=>previews.push({cmd,resolve,reject})),
  cancel:async cmd=>{cancels.push(cmd);return {cancelled:proof.cancel(archive,cmd.object,cmd.sequence,cmd.proof)}},
  commit:async (cmd,receipt)=>{
   writes.push({cmd,receipt});if(commitFailure)throw Error('network uncertain')
   return !!proof.consume(archive,cmd.object,cmd.data)
  },
  onState:s=>{states.push(s);onPublish(s)},onCommitError:e=>{commitError=e.message}
 })
 function reply(job){
  const c={kind:'COLLAPSE',object:job.cmd.object,sourceIds:[0,1],components:[{source:[0,1],vertex:1,co:[1,0,0]}],
   before:[3,1,0],after:[2,0,0],moves:[[[0,0,0],[1,0,0]],[[2,0,0],[1,0,0]]],selected:[1]}
  return {...c,revision:job.cmd.revision,sequence:job.cmd.sequence,
   proof:proof.issue(archive,job.cmd.object,job.cmd.sequence,job.cmd.collapse,c)}
 }
 return {live,states,previews,cancels,writes,proof,archive,controller,reply,
  block:v=>{blocked=v},publish:f=>{onPublish=f},failCommit:()=>{commitFailure=true},error:()=>commitError}
}
const flush=async()=>{for(let i=0;i<8;i++)await Promise.resolve()}
test('controller proof is one-shot, no confirmation no write, and recheck after committing publication',async()=>{
 const h=harness(),c=h.controller
 assert.ok(c.open());let job=h.previews[0],reply=h.reply(job);job.resolve(reply);await flush()
 const ready=c.getState();assert.equal(ready.phase,'ready')
 assert.equal(await c.apply(ready,false),false);assert.equal(h.writes.length,0)
 h.publish(s=>{if(s.phase==='committing')h.live.generation++})
 assert.equal(await c.apply(ready,true),false);assert.equal(h.writes.length,0);assert.equal(c.getState().phase,'idle')
 assert.equal(h.cancels.length,1);assert.equal(h.cancels[0].proof,reply.proof)
 h.publish(()=>{});assert.ok(c.open());job=h.previews.at(-1);reply=h.reply(job);job.resolve(reply);await flush()
 const confirmed=c.getState();assert.deepEqual(await Promise.all([c.apply(confirmed,true),c.apply(confirmed,true)]),[true,false])
 assert.equal(h.writes.length,1);assert.equal(c.getState().phase,'idle')
 assert.equal(h.proof.consume(h.archive,'Wires',h.writes[0].cmd.data),null)
})
test('stale preview retirement waits for matching token, no newer proof while unsettled; transport failures never auto retry',async()=>{
 const h=harness(),c=h.controller
 assert.ok(c.open());const first=h.previews[0],old=h.reply(first)
 c.cancel();assert.equal(c.open(),false)
 first.resolve(old);await flush();assert.equal(c.getState().phase,'idle')
 assert.deepEqual(h.cancels,[{object:'Wires',revision:3,sequence:old.sequence,proof:old.proof}])
 assert.ok(c.open());h.previews.at(-1).reject(Error('preview transport'))
 await flush();assert.equal(c.getState().phase,'error');assert.equal(await c.apply(c.getState(),true),false)
 c.cancel();assert.ok(c.open())
 const fresh=h.previews.at(-1);fresh.resolve(h.reply(fresh));await flush()
 const ready=c.getState();h.failCommit()
 assert.equal(await c.apply(ready,true),false);assert.equal(h.error(),'network uncertain')
 assert.equal(h.writes.length,1);assert.equal(c.getState().phase,'idle')
 assert.equal(await c.apply(ready,true),false);assert.equal(h.writes.length,1)
})
test('malformed native preview with exact token retired; mismatched envelope cannot cancel unrelated proof or enable Apply',async()=>{
 const h=harness(),c=h.controller
 assert.ok(c.open());const job=h.previews[0],reply=h.reply(job);reply.before=[9,9,9]
 job.resolve(reply);await flush();assert.equal(c.getState().phase,'error')
 assert.equal(h.cancels.length,1);assert.equal(h.cancels[0].proof,reply.proof)
 assert.equal(await c.apply(c.getState(),true),false)
 c.cancel();assert.ok(c.open());const second=h.previews.at(-1),wrong=h.reply(second);wrong.sequence++
 second.resolve(wrong);await flush();assert.equal(c.getState().phase,'error');assert.equal(h.cancels.length,1)
 assert.equal(h.writes.length,0)
})
