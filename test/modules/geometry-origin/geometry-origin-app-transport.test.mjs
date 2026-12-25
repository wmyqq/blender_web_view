import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {parseVueApp,appDeclarations,runAppExtraction} from '../core-12/app-extraction.mjs'
import * as ui from '../../../src/modules/geometry-origin/geometry-origin-ui.mjs'
import {fixture,fixtureState} from './synthetic-ui-fixture.mjs'
const {ref,shallowRef,computed}=createRequire(import.meta.url)('vue')
const app=parseVueApp(await readFile(new URL('../../../src/App.vue',import.meta.url),'utf8'),'App.vue')
const extraction=appDeclarations(app,['edit','desc'])
const p=fixture('CURSOR',[5,3,1]),makeState=(after=false)=>fixtureState(p,after)
function harness(){
 const requests=[],accepted=[],current=shallowRef(makeState()),selection=shallowRef({active:p.object,selected:[p.object]})
 const generation=ref(0),owner=shallowRef(null),canvas={isConnected:true},busy=ref(false)
 const args={beautifyOwner:ref(null),beautifyEntry:null,name:ref(p.object),objectDeleteOpen:ref(false),geometryOriginOwner:owner,originToGeometryOwner:ref(null),originToSurfaceOwner:ref(null),originToVolumeOwner:ref(null),autoSmoothOwner:ref(null),stockAngleOwner:ref(null),objectActiveSnapOwner:shallowRef(null),objectIndividualSnapOwner:shallowRef(null),objectKeepOffsetOwner:shallowRef(null),localTarget:ref(null),numericTransform:ref(null),
  previewing:ref(false),inCamera:ref(false),online:ref(true),busy,state:current,readOnlyObject:ref(null),modelLocked:ref(false),
  objectPicked:ref(true),status:ref(''),err:ref(''),objectSelection:selection,mesh:computed(()=>current.value.mesh),
  mode:ref('v'),display:ref('object'),sel:ref([]),auth:'test',
  api(url,opts){return new Promise(resolve=>requests.push({url,body:JSON.parse(opts.body),resolve}))},
  accept(reply,fit,ids){accepted.push({reply,fit,ids,owner:owner.value});current.value=reply}
 }
 const api=runAppExtraction(extraction,args,['edit'],{auditNames:['desc']})
 function prepare(sequence){
  const liveNow=allowBusy=>({enabled:!busy.value||allowBusy,state:current.value,mesh:current.value.mesh,object:p.object,
   selection:selection.value,display:'object',tool:'select',workspace:'layout',camera:'iso',projection:'persp',epoch:1,generation:generation.value,canvas})
  const scope=ui.captureGeometryOriginScope(liveNow(false))
  const reply={...structuredClone(p),revision:5,sequence,proof:String(sequence).padStart(64,'a')}
  const authority=ui.createGeometryOriginAuthority({reply,scope,sequence,liveNow});assert.ok(authority)
  const wrapped=Object.freeze({...authority,finish:()=>{if(owner.value?.authority!==wrapped)return false;owner.value=null;return true}})
  owner.value={authority:wrapped,stage:'ready'}
  return wrapped
 }
 return {args,api,requests,accepted,current,selection,generation,owner,prepare}
}
test('CORE20 actual edit transport rejects pending/ready owner, unconfirmed/legacy/peer, exact one-use native receipt before accept',async()=>{
 const h=harness(),initial=h.selection.value
 const a=h.prepare(1),{op,data,object}=a.command
 assert.equal(await h.api.edit(op,data,object,a),false);assert.equal(h.requests.length,0)
 h.owner.value.stage='commit'
 assert.equal(await h.api.edit(op,data,object),false)
 for(const peer of ['objects_to_active','objects_to_cursor_individual','objects_to_cursor_keep_offset','origin_to_cursor','cursor_place','undo'])
  assert.equal(await h.api.edit(peer,{},object,a),false)
 assert.equal(await h.api.edit(op,{...data,confirm:false},object,a),false);assert.equal(h.requests.length,0)
 const b=h.prepare(2);h.owner.value.stage='commit'
 const pending=h.api.edit(b.command.op,b.command.data,b.command.object,b)
 assert.deepEqual(h.requests[0].body,b.command);assert.equal(h.requests[0].url,'/api/edit')
 const bad=makeState(true);bad.mesh.geometryOrigin.protectedDigest='d'.repeat(64)
 h.requests[0].resolve(bad);assert.equal(await pending,false);assert.equal(h.accepted.length,0)
 assert.match(h.args.status.value,/需核验/)
 const c=h.prepare(3);h.owner.value.stage='commit'
 const late=h.api.edit(c.command.op,c.command.data,c.command.object,c);h.generation.value+=2
 h.requests[1].resolve(makeState(true));assert.equal(await late,false);assert.equal(h.accepted.length,0)
 const fresh=h.prepare(4);h.owner.value.stage='commit'
 const applied=h.api.edit(fresh.command.op,fresh.command.data,fresh.command.object,fresh)
 const result=makeState(true);h.requests[2].resolve(result)
 assert.equal(await applied,true);assert.deepEqual(h.accepted,[{reply:result,fit:false,ids:[],owner:null}])
 assert.equal(h.current.value.revision,6);assert.equal(h.selection.value,initial);assert.equal(h.args.busy.value,false)
 assert.equal(await h.api.edit(fresh.command.op,fresh.command.data,fresh.command.object,fresh),false);assert.equal(h.requests.length,3)
})
test('CORE20 native Geometry to Origin separate from existing Origin to Cursor and legacy Shift+S',()=>{
 const origin=app.source.slice(app.source.indexOf('function openOriginToCursor'),app.source.indexOf('const canMakeSingleUser'))
 assert.match(origin,/edit\('origin_to_cursor',\{\},params.object\)/)
 assert.doesNotMatch(origin,/geometry_to_origin|runGeometryOrigin/)
 const snap=app.source.slice(app.source.indexOf('const snapDialog=ref('),app.source.indexOf('function placeCursorFromView'))
 assert.match(snap,/edit\('objects_to_cursor',\{objects:targets\}\)/);assert.doesNotMatch(snap,/geometry_to_origin|runGeometryOrigin/)
})
