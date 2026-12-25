import test from 'node:test'
import assert from 'node:assert/strict'
import {EventEmitter} from 'node:events'
import {PassThrough} from 'node:stream'
import {parseUniqueJSON,decodeTerminalFrame,validateKnownRequest,validateDescriptor,bindTrustedHelperProcess,createLinuxColdSelectionBroker,KNOWN_ARCHIVE_SHA,QUALIFICATION_SCOPE} from '../../../server/modules/ui-30-broker/linux-broker-launcher.mjs'

const nonce='1'.repeat(32)
const role='ACT'
const request={protocol:'UI30_COLD_SELECTION_V1',role,requestId:'2'.repeat(32),operationId:'3'.repeat(32),sourceSha256:KNOWN_ARCHIVE_SHA,seed:{selectedIds:['A'],activeId:'A'},action:'SELECT'}
const row=selected=>({native:{all:['A','B','C'],active:'A',selected}})
const receipt={...request,runtime:[5,3,1],buildHash:'6dba84d904e6',block:null,seedWrites:4,nativeDispatch:1,nativeStatus:'FINISHED',archiveWritten:false,before:row(['A']),seeded:row(['A']),after:row(['A','B','C'])}
const terminal=(o={})=>({schema:'UI30_LINUX_BROKER_RESULT_V1',nonce,role,status:'OK',reaped:true,receipt,...o})
const frame=(o=terminal(),n=nonce)=>Buffer.from('UI30_LINUX_BROKER_V1:'+n+':'+JSON.stringify(o)+'\n')
class Fake extends EventEmitter{
 constructor(){super();this.stdout=new PassThrough();this.stderr=new PassThrough();this.stdin=new PassThrough();this.kills=[]}
 kill(sig){this.kills.push(sig);return true}
 finish(code=0,signal=null){this.stdout.end();this.stderr.end();this.emit('close',code,signal)}
}
const bind=(child,signal)=>bindTrustedHelperProcess(child,{nonce,role,request,signal,watchdogMs:60000,abortGraceMs:1000})
test('private fixed known fixture descriptor and request only',()=>{
 const e='12345678-1234-1234-1234-123456789abc',root='/private/archive'
 const d={path:root+'/'+e+'.blend',entry:e,revision:1,sourceSha256:KNOWN_ARCHIVE_SHA,mainGeneration:'4'.repeat(32),writeEpoch:0}
 assert.deepEqual(validateDescriptor(d,root),d)
 for(const x of [{...d,path:'/elsewhere.blend'},{...d,path:root+'/../'+e+'.blend'},{...d,sourceSha256:'0'.repeat(64)},{...d,entry:'bad'},{...d,writeEpoch:-1}])assert.throws(()=>validateDescriptor(x,root))
 assert.equal(validateKnownRequest(request,nonce),request)
 for(const x of [{...request,action:'INVERT'},{...request,seed:{selectedIds:['B'],activeId:'A'}},{...request,role:'SAVE'},{...request,requestId:nonce},{...request,sourceSha256:'0'.repeat(64)},{...request,path:'/foreign'}])assert.throws(()=>validateKnownRequest(x,nonce))
 const gets={...request};Object.defineProperty(gets,'action',{enumerable:true,get(){throw Error('must not invoke getter')}})
 assert.throws(()=>validateKnownRequest(gets,nonce),/BROKER_NOT_FIXED_FIXTURE_REQUEST/)
})
test('strict unique JSON parser is bounded, rejects duplicate/unsafe/non-finite',()=>{
 assert.equal(parseUniqueJSON('{"s":"a","n":1,"b":true,"v":[null,false]}').s,'a')
 for(const x of ['{"a":1,"a":2}','{"x":{"a":1,"a":2}}','{"__proto__":1}','{"constructor":1}','{"n":NaN}','{"n":1e9999}','{"n":1}extra','[1,]','{"s":"\\uD800"}'])assert.throws(()=>parseUniqueJSON(x))
 assert.throws(()=>parseUniqueJSON('[1,2,3]',{maxNodes:2}))
})
test('terminal exact nonce, role, frame count, status and reaped fields',()=>{
 const out=decodeTerminalFrame(frame(),nonce,role)
 assert.equal(out.status,'OK');assert.equal(out.receipt.nativeDispatch,1)
 for(const x of [frame(terminal(),'9'.repeat(32)),Buffer.concat([frame(),frame()]),frame(terminal({role:'OBSERVE'})),frame(terminal({reaped:false})),frame(terminal({status:'REFUSED'})),Buffer.from('other'),Buffer.concat([frame(),Buffer.from('x')]),Buffer.from([255])])assert.throws(()=>decodeTerminalFrame(x,nonce,role))
 const validRefused=decodeTerminalFrame(frame(terminal({status:'REFUSED',receipt:null})),nonce,role);assert.equal(validRefused.reaped,true)
})
test('main broker readiness permanently false; cannot claim from config',async()=>{
 const b=createLinuxColdSelectionBroker({qualificationScope:QUALIFICATION_SCOPE,sandboxActuallyVerified:true})
 assert.deepEqual(b.readiness(),{runtime:'5.3.1',buildHash:'6dba84d904e6',sandboxActuallyVerified:false,nativeBrokerActuallyVerified:false,archiveQualificationActuallyVerified:false})
 assert.equal(b.qualification({}),null);await assert.rejects(b.pinArchive({}));await assert.rejects(b.inspectPin({}));assert.throws(()=>b.startChild({}));assert.equal(await b.releasePin({}),false)
})
test('normal fake helper exit with exact terminal frame accepts actual-shaped receipt; pure mock only',async()=>{
 const c=new Fake(),h=bind(c);c.stdout.write(frame().subarray(0,25));c.stdout.write(frame().subarray(25));c.finish()
 assert.equal(await h.reaped,true);const out=await h.result
 assert.equal(out.frameCount,1);assert.equal(out.exitCode,0);assert.equal(out.receipt.nativeStatus,'FINISHED');assert.deepEqual([...out.receipt.after.native.selected],['A','B','C'])
})
test('valid old frame followed by abnormal exit or no frame NEVER proves reap/selection',async()=>{
 for(const f of [true,false]){
  const c=new Fake(),h=bind(c);if(f)c.stdout.write(frame());c.finish(f?null:0,f?'SIGKILL':null)
  assert.equal(await h.reaped,false);await assert.rejects(h.result)
 }
})
test('valid refused terminal after normal exit proves cleanup only, no selection',async()=>{
 const c=new Fake(),h=bind(c);c.stdout.write(frame(terminal({status:'REFUSED',receipt:null})));c.finish()
 assert.equal(await h.reaped,true);await assert.rejects(h.result)
})
test('wrong native stock result after normal reaped terminal cannot publish',async()=>{
 const c=new Fake(),h=bind(c);c.stdout.write(frame(terminal({receipt:{...receipt,nativeDispatch:0}})));c.finish()
 assert.equal(await h.reaped,true);await assert.rejects(h.result)
})
test('abort is idempotent and even later valid fake success cannot publish',async()=>{
 const c=new Fake(),ctl=new AbortController(),h=bind(c,ctl.signal);ctl.abort();h.abort();assert.deepEqual(c.kills,['SIGTERM']);c.stdout.write(frame());c.finish()
 assert.equal(await h.reaped,true);await assert.rejects(h.result)
})
test('stderr cap aborts and malformed/duplicate frame never proves reap',async()=>{
 const c=new Fake(),h=bind(c);c.stderr.write(Buffer.alloc(65537));c.stdout.write(frame());c.finish()
 assert.deepEqual(c.kills,['SIGTERM']);assert.equal(await h.reaped,false);await assert.rejects(h.result)
 const d=new Fake(),hd=bind(d);d.stdout.write(Buffer.concat([frame(),frame()]));d.finish()
 assert.equal(await hd.reaped,false);await assert.rejects(hd.result)
})
