import test from 'node:test'
import assert from 'node:assert/strict'
import {nativeCanonical,nativeDigest,verifyPrivateNativeJob,privateNativeEvidenceAvailable,actualSelection} from '../../../server/modules/mesh-beautify-faces/beautify-private-native-receipt.mjs'
import {createBeautifyPrivateWorkflow,parsePreflight,parseCommit,parseCancel,publicProjection,publicProjectionDigest} from '../../../server/modules/mesh-beautify-faces/beautify-private-workflow.mjs'
// Public synthetic contract/no-access tests only. No private native evidence,
// measured layout, archive snapshots, raw-derived values or fixture digests.
const selection={mode:'f',ids:[0,1],activeFace:1,angle:'DEFAULT_180'}
const req={object:'SyntheticPanel',revision:3,sequence:1,selection}
const commit={op:'beautify_faces',object:req.object,revision:3,data:{...selection,sequence:1,proof:'a'.repeat(64),confirm:true}}
const cancel={object:req.object,revision:3,sequence:1,proof:'a'.repeat(64)}
test('public safe source has no private reference availability and never reads host even explicitly enabled',async()=>{
 assert.equal(privateNativeEvidenceAvailable(),false)
 let touches=0;const fail=()=>{touches++;throw Error('must not touch host')}
 const host=new Proxy({}, {get:fail,getOwnPropertyDescriptor:fail,getPrototypeOf:fail,ownKeys:fail})
 for(const enabled of [false,true]){
  const flow=createBeautifyPrivateWorkflow({host,enabled})
  assert.equal(await flow.preflight(req),null)
  assert.equal(await flow.cancel(cancel),false)
  assert.deepEqual(await flow.apply(commit),{ok:false,resyncRequired:false})
  flow.invalidate()
  assert.equal(await flow.preflight(req),null)
  assert.equal(flow.isPoisoned(),false);assert.equal(flow.quarantinedCount(),0)
 }
 assert.equal(touches,0)
})
test('public source private receipt refuses even trusted-looking caller attestation without reading job/context/options',()=>{
 let touches=0;const fail=()=>{touches++;throw Error('private input touched')}
 const p=new Proxy({}, {get:fail,getOwnPropertyDescriptor:fail,getPrototypeOf:fail,ownKeys:fail})
 assert.equal(verifyPrivateNativeJob(p,p,p),null)
 assert.equal(verifyPrivateNativeJob({}, {}, {attest(){touches++;return true}}),null)
 assert.equal(touches,0)
})
test('synthetic public request parsing strict, no private path, stale extra data or alternative angle',()=>{
 assert.ok(parsePreflight(req));assert.ok(parseCommit(commit));assert.ok(parseCancel(cancel))
 assert.equal(actualSelection({...selection,ids:[1,0],activeFace:0}),false)
 for(const selection of [{...req.selection,angle:'ZERO'},{...req.selection,ids:[0,0]},{...req.selection,ids:[-0,1]},{...req.selection,activeFace:0}])assert.equal(parsePreflight({...req,selection}),null)
 assert.equal(parsePreflight({...req,source:'/non-admitted-source'}),null)
 assert.equal(parseCommit({...commit,nativeEvidence:{}}),null)
 assert.equal(parseCommit({...commit,data:{...commit.data,confirm:false}}),null)
 assert.equal(parseCancel({...cancel,other:true}),null)
})
test('synthetic Python canonical native scalar contract and public journal metadata separation',()=>{
 assert.equal(nativeCanonical({'😀':2,'中':'🙂','a':1}),'{"a":1,"\\u4e2d":"\\ud83d\\ude42","\\ud83d\\ude00":2}')
 assert.throws(()=>nativeCanonical({n:1.5}));assert.throws(()=>nativeCanonical([-0]))
 assert.equal(nativeDigest({b:2,a:1}),nativeDigest({a:1,b:2}))
 const x={scene:'SyntheticScene',mesh:{count:[3,3,1]},revision:1,history:['mock'],token:'mock',meshBeautifyFaces:{mock:true}}
 const p=publicProjection(x)
 assert.deepEqual(p,{scene:'SyntheticScene',mesh:{count:[3,3,1]}})
 assert.equal(publicProjectionDigest(x),publicProjectionDigest({...x,revision:2,history:[],token:'different'}))
 assert.notEqual(publicProjectionDigest(x),publicProjectionDigest({...x,mesh:{count:[4,4,1]}}))
})
