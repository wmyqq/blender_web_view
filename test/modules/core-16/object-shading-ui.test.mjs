import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {parseVueApp,appDeclarations,runAppExtraction} from '../core-12/app-extraction.mjs'
import * as logic from '../../../src/modules/core-16/object-shading-ui.mjs'
const {ref,shallowRef,computed}=createRequire(import.meta.url)('vue')
const app=parseVueApp(await readFile(new URL('../../../src/App.vue',import.meta.url),'utf8'),'App.vue')
const extraction=appDeclarations(app,['edit','desc'])
const object='NativeObject',row={name:object,kind:'MESH',editable:true,hidden:false,viewportHidden:false,viewportGloballyHidden:false,
 selectableInView:true,count:[4,5,2],collections:['Collection'],parent:null,renderHidden:false}
const mesh={name:object,editable:true,objectHidden:false,count:[4,5,2],vertices:[[0,0,0],[1,0,0],[1,1,0],[0,1,0]],
 edges:[[0,1],[1,2],[2,3],[3,0],[0,2]],faces:[[0,1,2],[0,2,3]],tri:[[0,1,2,0],[0,2,3,1]],
 hidden:{v:[],e:[],f:[]},modifiers:[],matrix:[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],position:[0,0,0],rotation:[0,0,0],scale:[1,1,1],
 objectShade:{block:null,faceCount:2,smoothCount:1}}
const state={objectShadeEnabled:true,revision:7,scene:'Scene',frame:1,objects:[row],mesh,objectSelection:{active:null,selected:[]}}
const selection={active:object,selected:[object]}
const live=(extra={})=>({enabled:true,state,mesh,object,selection,display:'object',epoch:1,workspace:'layout',camera:'iso',projection:'persp',generation:0,...extra})
function expected(source,smooth){
 const newMesh={...source.mesh,objectShade:{block:null,faceCount:2,smoothCount:smooth?2:0}}
 if(smooth)newMesh.triNormals=[[[0,0,1],[0,0,1],[0,0,1]],[[0,0,1],[0,0,1],[0,0,1]]]
 return {...source,revision:source.revision+1,mesh:newMesh,objectShading:{kind:'OBJECT_SHADING',object,smooth,keepSharpEdges:true,faceCount:2,smoothBefore:1,smoothAfter:smooth?2:0}}
}

test('CORE16 pure contract strict capability, native counters, visibility, singleton and no-op; no edit-face alias',()=>{
 const scope=logic.captureObjectShadeScope(live())
 assert.ok(scope);assert.ok(logic.objectShadeAllowed(scope,true));assert.ok(logic.objectShadeAllowed(scope,false))
 assert.deepEqual(logic.objectShadeCommand(scope,live(),true),{op:'object_shading',object,data:{mode:'OBJECT',selected:[object],smooth:true,keepSharpEdges:true}})
 for(const change of [{enabled:false},{display:'edit'},{selection:{active:null,selected:[object]}},{selection:{active:object,selected:[object,'Other']}},{generation:-1},
  {state:{...state,objectShadeEnabled:false}},{state:{...state,objects:[{...row,viewportHidden:null}]}},{state:{...state,objects:[{...row,selectableInView:false}]}}])
  assert.equal(logic.captureObjectShadeScope(live(change)),null)
 for(const m of [{block:'unsupported',smoothCount:null,faceCount:null},{block:null,smoothCount:3,faceCount:2},
  {block:null,smoothCount:1,faceCount:3},{block:null,smoothCount:1,faceCount:2,unknown:true},{block:null,smoothCount:NaN,faceCount:2}]){
  const changed={...mesh,objectShade:m};assert.equal(logic.captureObjectShadeScope(live({mesh:changed,state:{...state,mesh:changed}})),null)
 }
 for(const [amount,smooth] of [[0,false],[2,true]]){
  const changed={...mesh,objectShade:{...mesh.objectShade,smoothCount:amount}},fresh=live({mesh:changed,state:{...state,mesh:changed}})
  const capture=logic.captureObjectShadeScope(fresh)
  assert.ok(capture);assert.equal(logic.objectShadeCommand(capture,fresh,smooth),null)
  assert.ok(logic.objectShadeCommand(capture,fresh,!smooth))
 }
 assert.equal(logic.objectShadeCommand(scope,live({generation:1}),true),null)
 assert.ok(logic.validObjectShadeReceipt(expected(state,true),scope,true))
 assert.ok(logic.validObjectShadeReceipt(expected(state,false),scope,false))
 assert.equal(logic.validObjectShadeReceipt({...expected(state,true),objectShading:{kind:'FACE_SHADING'}},scope,true),false)
})

test('real App edit() transports exact CORE16 command, refuses unauthorized/stale/forged response before accept; prior selection retained',async()=>{
 const requests=[],accepted=[],current=shallowRef(state),currentSelection=shallowRef(selection),generation=ref(0)
 const args={beautifyOwner:ref(null),beautifyEntry:null,name:ref(object),objectDeleteOpen:ref(false),objectKeepOffsetOwner:shallowRef(null),objectIndividualSnapOwner:shallowRef(null),objectActiveSnapOwner:shallowRef(null),geometryOriginOwner:ref(null),originToGeometryOwner:ref(null),originToSurfaceOwner:ref(null),originToVolumeOwner:ref(null),autoSmoothOwner:ref(null),stockAngleOwner:ref(null),localTarget:ref(null),numericTransform:ref(null),previewing:ref(false),inCamera:ref(false),
  online:ref(true),busy:ref(false),state:current,readOnlyObject:ref(null),modelLocked:ref(false),objectPicked:ref(true),status:ref(''),err:ref(''),
  objectSelection:currentSelection,mesh:computed(()=>current.value.mesh),mode:ref('v'),display:ref('object'),sel:ref([]),auth:'test',
  api(url,opts){return new Promise(resolve=>requests.push({url,body:JSON.parse(opts.body),resolve}))},
  accept(reply,fit,ids){accepted.push({reply,fit,ids});current.value=reply},
 }
 const api=runAppExtraction(extraction,args,['edit'],{auditNames:['desc']})
 function authority(smooth){
  const liveNow=()=>live({state:current.value,mesh:current.value.mesh,selection:currentSelection.value,generation:generation.value})
  const scope=logic.captureObjectShadeScope(liveNow()),command=logic.objectShadeCommand(scope,liveNow(),smooth)
  return {command,authority:{kind:'OBJECT_SHADING',checkRequest:(op,data,objectName)=>{
   const fresh=logic.objectShadeCommand(scope,liveNow(),smooth)
   return fresh?.op===op&&fresh.object===objectName&&JSON.stringify(fresh.data)===JSON.stringify(data)
  },checkReceipt:reply=>logic.sameObjectShadeScope(scope,logic.captureObjectShadeScope(liveNow()))&&logic.validObjectShadeReceipt(reply,scope,smooth)}}
 }
 const first=authority(true),{command}=first
 assert.equal(await api.edit(command.op,command.data,object),false);assert.equal(requests.length,0)
 assert.equal(await api.edit(command.op,{...command.data,keepSharpEdges:false},object,first.authority),false);assert.equal(requests.length,0)
 generation.value++;assert.equal(await api.edit(command.op,command.data,object,first.authority),false)
 const next=authority(true),sent=api.edit(next.command.op,next.command.data,object,next.authority)
 assert.equal(requests[0].url,'/api/edit')
 assert.deepEqual(requests[0].body,{op:'object_shading',revision:7,object,data:next.command.data})
 requests[0].resolve({...expected(state,true),objectShading:{...expected(state,true).objectShading,smoothAfter:1}})
 assert.equal(await sent,false);assert.equal(accepted.length,0);assert.match(args.status.value,/需核验/)
 const stale=authority(true),late=api.edit(stale.command.op,stale.command.data,object,stale.authority)
 generation.value++;requests[1].resolve(expected(state,true));assert.equal(await late,false);assert.equal(accepted.length,0)
 const fresh=authority(true),applied=api.edit(fresh.command.op,fresh.command.data,object,fresh.authority)
 const reply=expected(state,true);requests[2].resolve(reply);assert.equal(await applied,true)
 assert.equal(accepted.length,1);assert.equal(accepted[0].reply,reply);assert.equal(accepted[0].fit,false)
 assert.equal(currentSelection.value,selection);assert.equal(current.value.revision,8)
})
