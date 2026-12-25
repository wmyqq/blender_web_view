import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {ref,shallowRef,computed,watch,effectScope,nextTick} from 'vue';
import {parseVueApp,appDeclarations,appRange,runAppExtraction} from '../core-12/app-extraction.mjs';
import {captureMeshMenuIntent,canDispatchMeshMenuIntent} from '../../../src/modules/ui-06/mesh-menu-intent.mjs';
import {captureMergeScope,mergeAllowed} from '../../../src/modules/ui-merge-menu/merge-menu.mjs';

const app=parseVueApp(await readFile(new URL('../../../src/App.vue',import.meta.url),'utf8'));
const named=appDeclarations(app,['modelingMenu','returnViewportFocus','pendingMeshMenu','closingMeshMenu','restoreViewportFocusOnClose']).nodes;
const body=appRange(app,app.source.indexOf('// UI-06: map the same live catalogue'),app.source.indexOf('const viewportMenus=computed(')).nodes;
const nodes=app.body.filter(n=>named.includes(n)||body.includes(n));
const extraction={app,nodes,code:nodes.map(n=>app.source.slice(n.start,n.end)).join('\n')};

function fixture(t){
 const calls=[], flags={pointer:false,modal:false,grab:false,focus:true,onFocus:null};
 const doc={activeElement:null};
 const canvas={isConnected:true,ownerDocument:doc,focus(){
   calls.push('focus');
   if(flags.focus)doc.activeElement=canvas;
   flags.onFocus?.();
 }};
 const mesh=shallowRef({name:'Cube',vertices:[[0,0,0],[1,0,0],[2,0,0]],edges:[[0,1],[1,2]],
   faces:[],hidden:{v:[2],e:[],f:[]}});
 const input={ref,computed,watch,nextTick,onUnmounted:()=>{},captureMeshMenuIntent,canDispatchMeshMenuIntent,
  display:ref('edit'),mode:ref('v'),workspace:ref('model'),localTarget:ref(null),paneKey:ref('model'),maxViewport:ref(false),
  host:shallowRef({querySelector:()=>canvas}),mesh,objectSelection:shallowRef({active:'Cube',selected:['Cube']}),name:ref('Cube'),
  vertexGroupDocumentEpoch:ref(1),state:ref({revision:1}),camera:ref('iso'),projection:ref('persp'),shading:ref('SOLID'),
  xray:ref(false),tool:ref('select'),sel:ref([0,1]),meshPickHistory:ref([0,1]),menubarValue:ref(''),
  objectContextRequest:ref(null),wirePreviewOwner:ref(null),collapseMenuAvailable:ref(false),knifeCanStart:ref(false),
  canHideMesh:ref(true),mergeAllowed,openCollapse:()=>calls.push('collapse'),startKnife:()=>calls.push('knife'),
  openWeld:(...args)=>calls.push(['weld',...args]),openDeletePreview:(...args)=>calls.push(['delete',...args]),
  meshVisibility:(...args)=>calls.push(['visibility',...args]),pointerMenuConflict:()=>flags.pointer,
  modePieModalPresent:()=>flags.modal,vp:{hasGrab:()=>flags.grab},
 };
 input.weldScope=computed(()=>captureMergeScope({enabled:input.mode.value==='v',mesh:mesh.value,object:input.name.value,revision:input.state.value.revision,
   epoch:input.vertexGroupDocumentEpoch.value,workspace:input.workspace.value,localTarget:input.localTarget.value,objectSelection:input.objectSelection.value,
   ids:input.sel.value,manual:input.meshPickHistory.value}));
 input.mergePointerAllowed=scope=>mergeAllowed(scope,{collapse:input.collapseMenuAvailable.value});
 input.opCatalog=shallowRef([{id:'weld',enabled:true,run:()=>calls.push('distance')},{id:'extrude',enabled:true,run:()=>calls.push('region')},
   {id:'delete',enabled:true,run:()=>calls.push('generic delete')},{id:'hide-mesh',enabled:true,run:()=>calls.push('hide')}]);
 const reactiveScope=effectScope();t.after(()=>reactiveScope.stop());
 const actual=reactiveScope.run(()=>runAppExtraction(extraction,input,['modelingMenu','meshMenuInputs','runMeshMenu','restoreViewportFocusOnClose']));
 async function select(action,layout='mesh'){actual.modelingMenu.value=layout;actual.runMeshMenu(action);await nextTick();await nextTick()}
 return {input,actual,flags,calls,canvas,doc,select};
}

test('actual App integration wide/compact closes before focus; existing handlers receive explicit zero/typed arguments only once',async t=>{
 const f=fixture(t);
 f.flags.onFocus=()=>assert.equal(f.actual.modelingMenu.value,'');
 await f.select({id:'merge-target',kind:'FIRST'});
 assert.deepEqual(f.calls,['focus',['weld',true,'FIRST']]);
 f.calls.length=0;await f.select({id:'weld'},'compact');assert.deepEqual(f.calls,['focus','distance']);
 f.calls.length=0;await f.select({id:'delete',kind:'vertices'});assert.deepEqual(f.calls,['focus',['delete','vertices']]);
 f.calls.length=0;f.input.collapseMenuAvailable.value=true;await f.select({id:'collapse'});assert.deepEqual(f.calls,['focus','collapse']);
});

test('actual App integration revalidates after synchronous focus callback; mode/selection/capability/focus or competing owner cannot dispatch',async t=>{
 for(const change of [
   f=>f.input.sel.value=[0],f=>f.input.mode.value='e',f=>f.input.state.value={revision:2},
   f=>f.input.opCatalog.value=[{id:'weld',enabled:false}],f=>f.flags.pointer=true,f=>f.flags.modal=true,
   f=>f.doc.activeElement=null,f=>f.input.paneKey.value='other',
 ]){
  const f=fixture(t);
  f.flags.onFocus=()=>change(f);
  await f.select({id:'weld'});
  assert.deepEqual(f.calls,['focus']);
 }
 const f=fixture(t);f.actual.modelingMenu.value='mesh';f.actual.runMeshMenu({id:'weld'});
 f.input.workspace.value='other';await nextTick();assert.deepEqual(f.calls,[]);
});

test('actual App projection does not advertise hide-unselected if only hidden or unknown elements remain',async t=>{
 const f=fixture(t);
 assert.equal(f.actual.meshMenuInputs.value.hideUnselected,false);
 f.input.mesh.value={...f.input.mesh.value,hidden:{v:[],e:[],f:[]}};
 assert.equal(f.actual.meshMenuInputs.value.hideUnselected,true);
 await f.select({id:'hide-unselected-mesh'});assert.deepEqual(f.calls,['focus',['visibility','ISOLATE']]);
 f.input.mesh.value={...f.input.mesh.value,hidden:{e:[],f:[]}};
 assert.equal(f.actual.meshMenuInputs.value.hideUnselected,false);
});

test('accepted Mesh action owns even a late close-auto-focus, without stealing a future unrelated close',async t=>{
 const f=fixture(t);
 await f.select({id:'weld'});
 let prevented=0;
 f.actual.restoreViewportFocusOnClose({preventDefault(){prevented++}});
 assert.equal(prevented,1);
 assert.deepEqual(f.calls,['focus','distance']);
 f.actual.modelingMenu.value='mesh';
 f.actual.modelingMenu.value='';
 f.actual.restoreViewportFocusOnClose({preventDefault(){prevented++}});
 assert.equal(prevented,1);
});
