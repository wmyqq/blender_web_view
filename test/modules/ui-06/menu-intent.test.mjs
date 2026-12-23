import assert from 'node:assert/strict';
import test from 'node:test';
import {captureMeshMenuIntent,canDispatchMeshMenuIntent} from '../../../src/modules/ui-06/mesh-menu-intent.mjs';

const scope = (extra={}) => ({display:'edit',epoch:4,revision:7,object:'Cube',mode:'v',
  ids:[4,1],history:[4,1],...extra});
const inputs = (selectionMode='v', extra={}) => ({selectionMode,catalog:[
  {id:'extrude',enabled:true},{id:'weld',enabled:true},{id:'reveal-mesh',enabled:true},
],mergeTargets:{FIRST:true,LAST:true,CENTER:true,CURSOR:true},...extra});
const first = {id:'merge-target',kind:'FIRST'};

test('capture owns copies of selection and direct-click order across menu close',()=>{
  const live=scope(), action={...first};
  const intent=captureMeshMenuIntent(live,inputs(),action);
  assert.ok(intent);
  assert.equal(canDispatchMeshMenuIntent(intent,scope(),inputs()),true);
  live.ids.reverse(); live.history.reverse(); action.kind='LAST';
  assert.deepEqual(intent.scope.ids,[4,1]);
  assert.deepEqual(intent.scope.history,[4,1]);
  assert.deepEqual(intent.action,first);
  assert.equal(canDispatchMeshMenuIntent(intent,live,inputs()),false);
});

test('same enabled command cannot cross document, revision, object, mode or selection',()=>{
  const base=scope({mode:'e'}), liveInputs=inputs('e');
  const intent=captureMeshMenuIntent(base,liveInputs,{id:'extrude'});
  assert.ok(intent);
  assert.equal(canDispatchMeshMenuIntent(intent,base,liveInputs),true);
  for(const patch of [{epoch:5},{revision:8},{object:'Other'},{display:'object'},{mode:'f'},
    {ids:[4,2],history:[4,2]},{ids:[1,4],history:[1,4]},{history:[1,4]},{history:[]}]){
    const now={...base,...patch};
    assert.equal(canDispatchMeshMenuIntent(intent,now,inputs(now.mode)),false,JSON.stringify(patch));
  }
});

test('live permission, selection domain and invalid snapshots fail closed',()=>{
  const intent=captureMeshMenuIntent(scope(),inputs(),first);
  for(const now of [inputs('e'), inputs('v',{mergeTargets:{FIRST:false}}),
                    inputs('v',{catalog:[{id:'weld',enabled:false}]})]){
    assert.equal(canDispatchMeshMenuIntent(intent,scope(),now),false);
  }
  for(const patch of [{epoch:-1},{revision:NaN},{object:''},{mode:'object'},{display:'object'},
    {ids:[4,4]},{ids:[-1,4]},{ids:[4,,1]},{history:[0]},{history:[4,,1]},{history:null}]){
    assert.equal(captureMeshMenuIntent(scope(patch),inputs(),first),null,JSON.stringify(patch));
  }
  assert.equal(captureMeshMenuIntent(scope(),inputs(),{id:'unknown'}),null);
  assert.equal(canDispatchMeshMenuIntent(null,scope(),inputs()),false);
  assert.equal(canDispatchMeshMenuIntent({scope:{...scope(),ids:undefined},action:first},scope(),inputs()),false);
  const empty=scope({ids:[],history:[]});
  assert.ok(captureMeshMenuIntent(empty,inputs(),{id:'reveal-mesh'}));
});

test('Knife starts only in the unchanged live edit context after close',()=>{
  const live=inputs('e',{catalog:[{id:'knife',enabled:true}]});
  const now=scope({mode:'e',ids:[],history:[]});
  const intent=captureMeshMenuIntent(now,live,{id:'knife'});
  assert.ok(intent);
  assert.equal(canDispatchMeshMenuIntent(intent,now,live),true);
  assert.equal(canDispatchMeshMenuIntent(intent,{...now,revision:8},live),false);
  assert.equal(canDispatchMeshMenuIntent(intent,now,inputs('e',{catalog:[{id:'knife',enabled:false}]})),false);
  assert.equal(canDispatchMeshMenuIntent(intent,{...now,mode:'f'},inputs('f',{catalog:live.catalog})),false);
});

test('individual extrusion modal cannot cross a changed live selection or permission',()=>{
  const action={id:'individual-extrude'};
  const live=inputs('f',{catalog:[{id:action.id,enabled:true}]});
  const state=scope({mode:'f',ids:[0,1],history:[]});
  const intent=captureMeshMenuIntent(state,live,action);
  assert.ok(intent);
  assert.equal(canDispatchMeshMenuIntent(intent,state,live),true);
  for(const patch of [{ids:[0]},{ids:[0,2]},{object:'Other'},{revision:8},{epoch:5},{mode:'e'}])
    assert.equal(canDispatchMeshMenuIntent(intent,{...state,...patch},{...live,selectionMode:patch.mode??'f'}),false);
  assert.equal(canDispatchMeshMenuIntent(intent,state,{...live,catalog:[{id:action.id,enabled:false}]}),false);
});
