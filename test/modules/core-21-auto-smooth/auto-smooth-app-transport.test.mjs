import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {parseVueApp,appDeclarations,runAppExtraction} from '../core-12/app-extraction.mjs'
import * as ui from '../../../src/modules/core-21-auto-smooth/auto-smooth-ui.mjs'
import {fixture,fixtureState} from './synthetic-ui-fixture.mjs'
const {ref,shallowRef,computed}=createRequire(import.meta.url)('vue')
const app=parseVueApp(await readFile(new URL('../../../src/App.vue',import.meta.url),'utf8'),'App.vue')
const extraction=appDeclarations(app,['edit','desc'])
const p=fixture(30),makeState=(after=false)=>fixtureState(p,after)
function harness(){
 const requests=[],accepted=[],current=shallowRef(makeState()),selection=shallowRef({active:p.object,selected:[p.object]})
 const generation=ref(0),angleGeneration=ref(0),owner=shallowRef(null),canvas={isConnected:true},busy=ref(false)
 const args={beautifyOwner:ref(null),beautifyEntry:null,name:ref(p.object),objectDeleteOpen:ref(false),autoSmoothOwner:owner,stockAngleOwner:ref(null),geometryOriginOwner:shallowRef(null),originToGeometryOwner:ref(null),originToSurfaceOwner:ref(null),originToVolumeOwner:ref(null),
  objectActiveSnapOwner:shallowRef(null),objectIndividualSnapOwner:shallowRef(null),objectKeepOffsetOwner:shallowRef(null),localTarget:ref(null),numericTransform:ref(null),
  previewing:ref(false),inCamera:ref(false),online:ref(true),busy,state:current,readOnlyObject:ref(null),modelLocked:ref(false),
  objectPicked:ref(true),status:ref(''),err:ref(''),objectSelection:selection,mesh:computed(()=>current.value.mesh),
  mode:ref('v'),display:ref('object'),sel:ref([]),auth:'test',
  api(url,opts){return new Promise(resolve=>requests.push({url,body:JSON.parse(opts.body),resolve}))},
  accept(reply,fit,ids){accepted.push({reply,fit,ids,owner:owner.value});current.value=reply}
 }
 const api=runAppExtraction(extraction,args,['edit'],{auditNames:['desc']})
 function prepare(sequence){
  const liveNow=allowBusy=>({enabled:!busy.value||allowBusy,state:current.value,mesh:current.value.mesh,object:p.object,
   selection:selection.value,display:'object',tool:'select',workspace:'layout',camera:'iso',projection:'persp',epoch:1,generation:generation.value,
   canvas,angleDegrees:30,angleGeneration:angleGeneration.value})
  const scope=ui.captureAutoSmoothScope(liveNow(false)),intent=ui.captureAutoSmoothIntent(scope,liveNow(false))
  const reply={...structuredClone(p),revision:5,sequence,proof:String(sequence).padStart(64,'a')}
  const approval=ui.acceptAutoSmoothPreflight(reply,intent,liveNow(false),sequence)
  const authority=ui.createAutoSmoothAuthority({approval,intent,sequence,confirmation:{plan:approval.plan,sequence,confirm:true},liveNow});assert.ok(authority)
  const wrapped=Object.freeze({...authority,finish:()=>{if(owner.value?.authority!==wrapped)return false;owner.value=null;return true}})
  owner.value={authority:wrapped,stage:'ready'}
  return wrapped
 }
 return {args,api,requests,accepted,current,selection,generation,angleGeneration,owner,prepare}
}
test('CORE21 actual App edit transport forbids param/ready/no-authority/peer and malformed actual native stock or evaluated receipt; finish before accept',async()=>{
 const h=harness(),initial=h.selection.value
 const a=h.prepare(1),{op,data,object}=a.command
 assert.equal(await h.api.edit(op,data,object,a),false);h.owner.value.stage='commit'
 assert.equal(await h.api.edit(op,data,object),false)
 for(const peer of ['object_shading','face_shading','geometry_to_origin','objects_to_active','objects_to_cursor_individual','objects_to_cursor_keep_offset','origin_to_cursor','cursor_place','undo'])
  assert.equal(await h.api.edit(peer,{},object,a),false)
 assert.equal(await h.api.edit(op,{...data,confirm:false},object,a),false);assert.equal(h.requests.length,0)
 const b=h.prepare(2);h.owner.value.stage='commit'
 const pending=h.api.edit(b.command.op,b.command.data,b.command.object,b)
 assert.deepEqual(h.requests[0].body,b.command);assert.equal(h.requests[0].url,'/api/edit')
 const bad=makeState(true);delete bad.mesh.evaluated.triNormals
 h.requests[0].resolve(bad);assert.equal(await pending,false);assert.equal(h.accepted.length,0)
 assert.match(h.args.status.value,/需核验/)
 const c=h.prepare(3);h.owner.value.stage='commit'
 const late=h.api.edit(c.command.op,c.command.data,c.command.object,c);h.angleGeneration.value+=2
 h.requests[1].resolve(makeState(true));assert.equal(await late,false);assert.equal(h.accepted.length,0)
 const fresh=h.prepare(4);h.owner.value.stage='commit'
 const applied=h.api.edit(fresh.command.op,fresh.command.data,fresh.command.object,fresh)
 const result=makeState(true);h.requests[2].resolve(result)
 assert.equal(await applied,true);assert.deepEqual(h.accepted,[{reply:result,fit:false,ids:[],owner:null}])
 assert.equal(h.current.value.revision,6);assert.equal(h.selection.value,initial);assert.equal(h.args.busy.value,false)
 assert.equal(await h.api.edit(fresh.command.op,fresh.command.data,fresh.command.object,fresh),false);assert.equal(h.requests.length,3)
})
test('CORE21 actual App dedicated result refresh/restore guard does not fake native corner normals or interfere with previous generic modifier path',()=>{
 const s=makeState(true)
 assert.equal(ui.autoSmoothViewportMesh(s),s.mesh)
 for(const tamper of [x=>delete x.mesh.evaluated.triNormals,x=>x.mesh.objectAutoSmoothStock.stock.relation.groupLinkedPacked=false,
  x=>delete x.mesh.objectAutoSmoothStock,x=>delete x.objectAutoSmoothEnabled]){
  const bad=makeState(true);tamper(bad)
  const display=ui.autoSmoothViewportMesh(bad)
  assert.equal(display.evaluated,null);assert.deepEqual(display.vertices,bad.mesh.vertices)
  assert.notEqual(display,bad.mesh);assert.ok(bad.mesh.evaluated,'source state not modified')
 }
 const generic={mesh:{modifiers:['NODES'],evaluated:{surfaceSource:'EVALUATED'}}}
 assert.equal(ui.autoSmoothViewportMesh(generic),generic.mesh,'no new generic NODES route or change to prior behavior')
 assert.match(app.source,/vp\?\.setMesh\(autoSmoothViewportMesh\(value\),fit,value.context/)
 assert.match(app.source,/vp\?\.setMesh\(autoSmoothViewportMesh\(state.value\),false,state.value.context/)
 assert.match(app.source,/vp\?\.setMesh\(autoSmoothViewportMesh\(result\),false,result.context/)
})
