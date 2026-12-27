import test from 'node:test'
import assert from 'node:assert/strict'
import {prepareReferenceFile,referenceImageHeader,referenceFileType,REFERENCE_IMAGE_MAX_BYTES} from '../../../src/modules/ref-01/reference-image-file.mjs'
import {referenceState,captureReferenceScope,referenceImageDraft,referenceImageOptions,referenceImageIntent,validReferenceReceipt,
 referenceUploadRequest,referenceContentUrl,referenceContentRequest} from '../../../src/modules/ref-01/reference-image-ui.mjs'
import {createReferenceImageController} from '../../../src/modules/ref-01/reference-image-controller.mjs'

const b64='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9Z4NcAAAAASUVORK5CYII='
const bytes=Buffer.from(b64,'base64')
const imgFile=()=>new File([bytes],'蓝图 #1.png',{type:'image/png'})
const descriptor=file=>Object.freeze({file,mime:'image/png',name:file.name,width:1,height:1,url:'data:image/png;base64,'+b64})
const fields=(patch={})=>({name:'Blueprint',imageName:'Blueprint.png',packed:true,kind:'REFERENCE',format:'PNG',
 dimensions:[1,1],displaySize:5,opacity:1,editable:true,useAlpha:true,depth:'DEFAULT',side:'DOUBLE_SIDED',...patch})
const entry=(patch={})=>{
 const r=fields(patch)
 return {name:r.name,kind:'EMPTY',inspection:{type:'IMAGE',referenceImage:r}}
}
const addLive=()=>({enabled:true,blocked:false,display:'object',active:null,selected:[],revision:7,epoch:3,workspace:'layout'})
const editLive=()=>({...addLive(),active:'Blueprint',selected:['Blueprint'],target:entry()})
const serverReply=(intent,fieldsPatch={})=>{
 const {kind,...opts}=intent.options
 const wrap=entry({...opts,...(kind?{kind}:{}),...fieldsPatch})
 return {revision:intent.revision+1,objects:[wrap],referenceImage:wrap.inspection.referenceImage,objectSelection:{active:wrap.name,selected:[wrap.name]}}
}
const tick=()=>new Promise(r=>setImmediate(r))
function deferred(){let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b});return {resolve,reject,promise}}

test('image chooser validates the named raster and PNG/JPEG headers, rejects a disguised document before decoding',async()=>{
 const valid=imgFile()
 assert.equal(referenceFileType(valid),'image/png')
 assert.equal(referenceFileType(new File(['<svg/>'],'x.svg',{type:'image/svg+xml'})),null)
 assert.equal(referenceFileType(new File([bytes],'../x.png')),null)
 assert.equal(referenceFileType(new File([bytes],'x.png',{type:'image/svg+xml'})),null)
 assert.equal(referenceFileType(new File([new Uint8Array(REFERENCE_IMAGE_MAX_BYTES+1)],'huge.png')),null)
 assert.deepEqual(referenceImageHeader(new Uint8Array(bytes),'image/png'),{width:1,height:1})
 const jpeg=Uint8Array.of(255,216,255,224,0,4,0,0,255,194,0,8,8,0,3,0,5,1,255,217)
 assert.deepEqual(referenceImageHeader(jpeg,'image/jpeg'),{width:5,height:3})
 let read=0,decode=0
 const deps={read:async()=>{read++;return descriptor(valid).url},decode:async()=>{decode++;return {width:1,height:1}}}
 await assert.rejects(prepareReferenceFile(new File(['<svg/>'],'x.png',{type:'image/png'}),deps),/图片头/)
 const oversized=Buffer.from(bytes);oversized.writeUInt32BE(0x10000,16)
 await assert.rejects(prepareReferenceFile(new File([oversized],'too-wide.png',{type:'image/png'}),deps),/尺寸/)
 assert.equal(read+decode,0)
 assert.deepEqual(await prepareReferenceFile(valid,deps),descriptor(valid));assert.equal(read+decode,2)
 await assert.rejects(prepareReferenceFile(valid,{...deps,decode:()=>({width:2,height:1})}),/不一致/)
})

test('captured add and edit intent reject stale, ambiguous, read-only and unchanged selection',()=>{
 const live=addLive(),file=imgFile(),draft={displaySize:'.001',opacity:'0',kind:'BACKGROUND'}
 assert.deepEqual(referenceImageOptions(draft,'add'),{displaySize:.001,opacity:0,kind:'BACKGROUND'})
 for(const invalid of [{displaySize:''},{displaySize:'NaN'},{displaySize:'0'},{opacity:'-1'},{opacity:'1.01'},{kind:'OTHER'}])
  assert.equal(referenceImageOptions({...draft,...invalid},'add'),null)
 assert.equal(referenceState({kind:'EMPTY',inspection:null}),null)
 assert.equal(captureReferenceScope({...live,display:'edit'},'add'),null)
 const scope=captureReferenceScope(live,'add')
 assert.equal(referenceImageIntent(scope,live,draft,null,true),null)
 assert.equal(referenceImageIntent(scope,live,draft,{mime:null},true),null)
 assert.equal(referenceImageIntent(scope,live,draft,descriptor(file),false),null)
 assert.equal(referenceImageIntent(scope,{...live,revision:8},draft,descriptor(file),true),null)
 assert.equal(referenceImageIntent(scope,{...live,active:'Other',selected:['Other']},draft,descriptor(file),true),null)
 assert.equal(referenceImageIntent(scope,live,draft,descriptor(file),true).file,file)
 const liveEdit=editLive(),edit=captureReferenceScope(liveEdit,'edit')
 assert.equal(captureReferenceScope({...liveEdit,selected:['Blueprint','Other']},'edit'),null)
 assert.equal(captureReferenceScope({...liveEdit,target:{...liveEdit.target,referenceImageEditable:false}},'edit'),null)
 assert.equal(referenceImageIntent(edit,liveEdit,referenceImageDraft(edit),null,true),null)
 const desired={displaySize:'2.75',opacity:'.15'}
 assert.deepEqual(referenceImageIntent(edit,liveEdit,desired,null,true).request,
  {op:'reference_image_update',object:'Blueprint',revision:7,data:{displaySize:2.75,opacity:.15}})
 const low=entry({displaySize:Math.fround(.0001),opacity:Math.fround(.3)})
 assert.equal(referenceImageDraft(captureReferenceScope({...liveEdit,target:low},'edit')).displaySize,'.0001'.replace(/^\./,'0.'))
})

test('binary upload uses only assigned route, source File and safe encoded parameters',()=>{
 const live=addLive(),scope=captureReferenceScope(live,'add'),file=imgFile()
 const intent=referenceImageIntent(scope,live,referenceImageDraft(scope),descriptor(file),true)
 const {url,init}=referenceUploadRequest(intent,'owner-token')
 const parsed=new URL(url,'http://127.0.0.1')
 assert.equal(parsed.pathname,'/api/reference-image')
 assert.deepEqual(Object.fromEntries(parsed.searchParams),{revision:'7',filename:file.name,displaySize:'5',opacity:'1',kind:'REFERENCE'})
 assert.equal(init.body,file)
 assert.equal(init.headers['Content-Type'],'application/octet-stream')
 assert.equal(init.headers['X-Modeler-Token'],'owner-token')
 assert.equal(referenceUploadRequest(intent,'bad\r\nheader'),null)
 assert.equal(referenceUploadRequest({...intent,file:null,mime:null,filename:null},'owner-token'),null)
})

test('receipt checks archive revision, native inspector identity, requested parameters, packed raster and image immutability on edit',()=>{
 const live=addLive(),scope=captureReferenceScope(live,'add'),file=imgFile()
 const intent=referenceImageIntent(scope,live,{displaySize:'2.37',opacity:'.15',kind:'REFERENCE'},descriptor(file),true)
 const reply=serverReply(intent,{displaySize:Math.fround(2.37),opacity:Math.fround(.15)})
 assert.ok(validReferenceReceipt(reply,intent))
 assert.equal(validReferenceReceipt({...reply,revision:7},intent),false)
 assert.equal(validReferenceReceipt({...reply,objects:[]},intent),false)
 for(const patch of [{packed:false},{format:'JPEG'},{opacity:.65},{dimensions:[2,1]},{kind:'BACKGROUND'}])
  assert.equal(validReferenceReceipt(serverReply(intent,patch),intent),false)
 const liveEdit=editLive(),edit=captureReferenceScope(liveEdit,'edit')
 const changed=referenceImageIntent(edit,liveEdit,{displaySize:'4',opacity:'.6'},null,true)
 assert.ok(validReferenceReceipt(serverReply(changed),changed))
 assert.equal(validReferenceReceipt(serverReply(changed,{imageName:'unexpected.png'}),changed),false)
})

test('packed-only authenticated inspector response never accepts arbitrary payload or stale content',()=>{
 const r=referenceState(entry()),rev=7
 assert.equal(referenceContentRequest(r,rev,'token').url,'/api/reference-image-content?object=Blueprint&revision=7')
 assert.equal(referenceContentRequest({...r,packed:false},rev,'token'),null)
 const reply={revision:7,object:r.name,mime:'image/png',imageBase64:b64}
 assert.equal(referenceContentUrl(reply,r,rev),'data:image/png;base64,'+b64)
 for(const patch of [{mime:'image/svg+xml'},{imageBase64:'javascript:bad'},{revision:8},{object:'Different'}])
  assert.equal(referenceContentUrl({...reply,...patch},r,rev),null)
 assert.equal(referenceContentUrl(reply,{...r,packed:false},rev),null)
})

test('controller previews locally, stops stale asynchronous decode, and performs one explicit owned write',async()=>{
 let live=addLive(),wrote=[],receipts=[],files=new Map(),pending=deferred()
 const state=()=>controller.getState()
 const controller=createReferenceImageController({getLive:()=>live,onState:()=>{},commit:async i=>{wrote.push(i);return serverReply(i)},
  onReceipt:r=>receipts.push(r),prepareFile:f=>files.get(f)?.promise??Promise.resolve(descriptor(f))})
 assert.ok(controller.open('add'))
 const slow=imgFile();files.set(slow,pending)
 const delayed=controller.choose(slow)
 assert.equal(state().phase,'reading')
 const fast=imgFile();assert.ok(await controller.choose(fast))
 pending.resolve(descriptor(slow));assert.equal(await delayed,false);assert.equal(state().descriptor.file,fast)
 assert.equal(wrote.length,0)
 const old=state();controller.configure({...old.draft,opacity:'.7'})
 assert.equal(await controller.apply(old,true),false)
 assert.equal(await controller.apply(state(),false),false)
 const owned=state(),result=controller.apply(owned,true)
 assert.equal(await controller.apply(owned,true),false)
 assert.ok(await result);assert.equal(wrote.length,1);assert.equal(receipts.length,1)
 assert.equal(wrote[0].file,fast);assert.equal(state().open,false)
 assert.ok(controller.open('add'));assert.ok(await controller.choose(imgFile()))
 live={...live,revision:8};controller.observe()
 assert.equal(state().open,false);assert.equal(await controller.apply(state(),true),false);assert.equal(wrote.length,1)
 assert.ok(controller.open('add'))
 const cancelled=deferred(),closing=imgFile();files.set(closing,cancelled)
 const decode=controller.choose(closing);controller.close();cancelled.resolve(descriptor(closing));assert.equal(await decode,false)
})

test('version changes during commit prevent accepting a completed archive and never auto-retry',async()=>{
 let live=editLive(),accepted=0,calls=0
 const hold=deferred()
 const c=createReferenceImageController({getLive:()=>live,onState:()=>{},onReceipt:()=>accepted++,commit:async intent=>{
  calls++;await hold.promise;return serverReply(intent)
 }})
 c.open('edit');c.configure({displaySize:'4',opacity:'.7'})
 const applying=c.apply(c.getState(),true)
 assert.equal(c.getState().phase,'committing')
 assert.equal(c.close(),false)
 live={...live,epoch:live.epoch+1}
 c.observe();hold.resolve();await tick()
 assert.equal(await applying,false);assert.equal(c.getState().phase,'uncertain')
 assert.equal(await c.apply(c.getState(),true),false)
 assert.equal(calls,1);assert.equal(accepted,0)
})
