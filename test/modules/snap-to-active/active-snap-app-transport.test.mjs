import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {parseVueApp,appDeclarations,runAppExtraction} from '../core-12/app-extraction.mjs'
import * as ui from '../../../src/modules/snap-to-active/active-snap-ui.mjs'
import {fixture,fixtureState} from './synthetic-ui-fixture.mjs'
const {ref,shallowRef,computed}=createRequire(import.meta.url)('vue')
const app=parseVueApp(await readFile(new URL('../../../src/App.vue',import.meta.url),'utf8'),'App.vue')
const extraction=appDeclarations(app,['edit','desc'])
const p=fixture('CURSOR')
const makeState=(after=false)=>fixtureState(p,after)
function harness(){
 const requests=[],accepted=[],current=shallowRef(makeState()),selection=shallowRef({active:p.active,selected:[...p.objects]})
 const generation=ref(0),owner=shallowRef(null),canvas={isConnected:true},busy=ref(false)
 const args={beautifyOwner:ref(null),beautifyEntry:null,name:ref(p.active),objectDeleteOpen:ref(false),objectActiveSnapOwner:owner,geometryOriginOwner:ref(null),originToGeometryOwner:ref(null),originToSurfaceOwner:ref(null),originToVolumeOwner:ref(null),autoSmoothOwner:ref(null),stockAngleOwner:ref(null),objectIndividualSnapOwner:shallowRef(null),objectKeepOffsetOwner:shallowRef(null),localTarget:ref(null),numericTransform:ref(null),
  previewing:ref(false),inCamera:ref(false),online:ref(true),busy,state:current,readOnlyObject:ref(null),modelLocked:ref(true),
  objectPicked:ref(false),status:ref(''),err:ref(''),objectSelection:selection,mesh:computed(()=>current.value.mesh),
  mode:ref('v'),display:ref('object'),sel:ref([]),auth:'test',
  api(url,opts){return new Promise(resolve=>requests.push({url,body:JSON.parse(opts.body),resolve}))},
  accept(reply,fit,ids){accepted.push({reply,fit,ids,owner:owner.value});current.value=reply}
 }
 const api=runAppExtraction(extraction,args,['edit'],{auditNames:['desc']})
 function prepare(sequence){
  const liveNow=allowBusy=>({enabled:!busy.value||allowBusy,state:current.value,mesh:current.value.mesh,object:p.active,
   selection:selection.value,display:'object',tool:'select',workspace:'layout',camera:'iso',projection:'persp',epoch:1,generation:generation.value,canvas})
  const scope=ui.captureActiveSnapScope(liveNow(false))
  const reply={...structuredClone(p),revision:7,sequence,proof:String(sequence).padStart(64,'a')}
  const authority=ui.createActiveSnapAuthority({reply,scope,sequence,liveNow})
  assert.ok(authority)
  const wrapped=Object.freeze({...authority,finish:()=>{
   if(owner.value?.authority!==wrapped)return false
   owner.value=null;return true
  }})
  owner.value={authority:wrapped}
  return wrapped
 }
 return {args,api,requests,accepted,current,selection,generation,owner,prepare}
}
test('CORE19 actual App edit transport authorizes only the live one-use owner, no peer writes, exact request/receipt prior to accept',async()=>{
 const h=harness(),initial=h.selection.value
 const a=h.prepare(1),{op,data,object}=a.command
 assert.equal(await h.api.edit(op,data,object),false);assert.equal(h.requests.length,0)
 assert.equal(await h.api.edit('objects_to_cursor_keep_offset',data,object,a),false);
 assert.equal(await h.api.edit('objects_to_cursor_individual',data,object,a),false);
 assert.equal(await h.api.edit('cursor_place',{target:'ORIGIN_MATRIX'}),false);assert.equal(h.requests.length,0)
 assert.equal(await h.api.edit(op,{...data,objects:[...data.objects].reverse()},object,a),false)
 assert.equal(h.requests.length,0)
 const b=h.prepare(2)
 const pending=h.api.edit(b.command.op,b.command.data,b.command.object,b)
 assert.deepEqual(h.requests[0].body,b.command)
 assert.equal(h.requests[0].url,'/api/edit');assert.equal(h.args.busy.value,true)
 assert.equal(await h.api.edit(b.command.op,b.command.data,b.command.object,b),undefined)
 const bad=makeState(true);bad.objectActiveSnap.members.find(m=>m.object===p.active).afterBits[0]='00000000'
 h.requests[0].resolve(bad);assert.equal(await pending,false);assert.equal(h.accepted.length,0)
 assert.match(h.args.status.value,/需核验/)
 const c=h.prepare(3),late=h.api.edit(c.command.op,c.command.data,c.command.object,c)
 h.generation.value+=2
 h.requests[1].resolve(makeState(true));assert.equal(await late,false);assert.equal(h.accepted.length,0)
 const fresh=h.prepare(4),applied=h.api.edit(fresh.command.op,fresh.command.data,fresh.command.object,fresh)
 const result=makeState(true);h.requests[2].resolve(result)
 assert.equal(await applied,true);assert.equal(h.accepted.length,1)
 assert.deepEqual(h.accepted[0],{reply:result,fit:false,ids:[],owner:null})
 assert.equal(h.current.value.revision,8);assert.equal(h.selection.value,initial)
 assert.equal(h.owner.value,null);assert.equal(h.args.busy.value,false)
 assert.equal(await h.api.edit(fresh.command.op,fresh.command.data,fresh.command.object,fresh),false)
 assert.equal(h.requests.length,3)
})
test('CORE19 unique native-shaped right-click route does not replace legacy Shift+S object-group or edit selection behavior',()=>{
 const snap=app.source.slice(app.source.indexOf('const snapDialog=ref('),app.source.indexOf('function placeCursorFromView'))
 assert.match(snap,/edit\('objects_to_cursor',\{objects:targets\}\)/)
 assert.match(snap,/edit\('selection_to_cursor',\{mode:selection\.mode,ids:selection\.ids\}/)
 assert.doesNotMatch(snap,/objects_to_active|runActiveSnap|preflight-objects-to-active/)
})
