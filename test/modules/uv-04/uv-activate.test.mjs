import test from 'node:test'
import assert from 'node:assert/strict'
import {sameUvActivateScope,uvActivateCommand,uvActivateEligibility,uvActivateTarget,UV_ACTIVATE_MAX_MAPS,shouldFollowUvWrite} from '../../../src/modules/uv-04/uv-activate.mjs'

const active=' 主图🌿 ',viewed=' 备选图♯ ',other=' 渲染图+Beta'
const state={enabled:true,epoch:4,revision:11,object:'原始网格',maps:[active,viewed,other],active,viewerOpen:true,viewedMap:viewed}

test('viewer entry freezes the displayed target but uses the actual native active layer as fromMap',()=>{
  const {scope}=uvActivateEligibility(state,'VIEWER')
  assert.equal(scope.target,viewed)
  assert.ok(Object.isFrozen(scope)&&Object.isFrozen(scope.maps))
  assert.deepEqual(uvActivateCommand({scope,target:viewed},state),{op:'uv_activate',object:state.object,
    data:{uvMap:viewed,fromMap:active}})
  assert.equal(uvActivateCommand({scope,target:other},state),null)
  assert.match(uvActivateEligibility({...state,viewedMap:active},'VIEWER').reason,/已是.*活动/)
})

test('F3 and data panel can choose an existing target without opening a viewer',()=>{
  const closed={...state,viewerOpen:false}
  const scope=uvActivateEligibility(closed,'CHOOSE').scope
  assert.equal(scope.target,null)
  assert.equal(scope.viewedMap,null)
  assert.equal(uvActivateEligibility(closed,'VIEWER').scope,null)
  assert.equal(uvActivateCommand({scope,target:null},closed),null)
  assert.deepEqual(uvActivateCommand({scope,target:other},closed).data,{uvMap:other,fromMap:active})
  assert.equal(sameUvActivateScope(scope,uvActivateEligibility({...closed,viewedMap:other},'CHOOSE').scope),true)
})

test('native map names are exact Unicode strings and current active is a no-op',()=>{
  const scope=uvActivateEligibility(state).scope
  for(const target of ['',null,undefined,active,viewed.trim(),other.toUpperCase(),[' 备选图♯ '],'不存在']){
    assert.equal(uvActivateCommand({scope,target},state),null)
  }
  assert.match(uvActivateTarget(scope,active).reason,/已经是/)
  for(const patch of [{maps:[]},{maps:[active],viewedMap:active},{maps:[active,active,other]},
    {maps:[active,'bad\0']},{maps:[active,'bad\udbff']},{maps:[active,'中'.repeat(22)]},{active:null}]){
    assert.equal(uvActivateEligibility({...state,...patch}).scope,null)
  }
})

test('document, map list, active/viewed map, preview and write-lock changes invalidate the confirmation',()=>{
  for(const entry of ['VIEWER','CHOOSE']){
    const scope=uvActivateEligibility(state,entry).scope
    const draft={scope,target:viewed}
    for(const patch of [{epoch:5},{revision:12},{object:'另一对象'},{maps:[viewed,active,other]},
      {active:other},{viewedMap:other},{viewerOpen:false},{viewedMap:null},{enabled:false},{activateBlock:'网格只读'}]){
      assert.equal(uvActivateCommand(draft,{...state,...patch}),null)
    }
    assert.equal(uvActivateCommand({...draft,invalidated:true},state),null) // A → B → A; app retains sticky flag.
  }
})

test('the UV-01 import boundary is accepted at 64 maps and rejected for a list of 65',()=>{
  const maps=[active,viewed,...Array.from({length:62},(_,i)=>'原生层'+i)]
  assert.equal(maps.length,UV_ACTIVATE_MAX_MAPS)
  const atCap={...state,maps}
  const scope=uvActivateEligibility(atCap,'CHOOSE').scope
  assert.equal(uvActivateCommand({scope,target:maps.at(-1)},atCap).data.uvMap,maps.at(-1))
  const above={...atCap,maps:[...maps,'超限']}
  assert.equal(uvActivateEligibility(above,'VIEWER').scope,null)
  assert.match(uvActivateEligibility(above,'CHOOSE').reason,/超过 64/)
  assert.equal(uvActivateCommand({scope,target:viewed},above),null)
})


test('a pending metadata write never overrides a newer manual UV view including ABA',()=>{
  const b={intent:7,epoch:1,object:'Mesh',viewerOpen:true,viewedMap:'B',revision:3,active:'A',maps:['A','B','C']}
  const a={...b,revision:4,active:'C'}
  assert.equal(shouldFollowUvWrite(b,a,'C'),true)
  assert.equal(shouldFollowUvWrite(b,{...a,intent:9},'C'),false)
  assert.equal(shouldFollowUvWrite(b,{...a,viewedMap:'A'},'C'),false)
  assert.equal(shouldFollowUvWrite(b,{...a,epoch:2},'C'),false)
  assert.equal(shouldFollowUvWrite(b,{...a,viewerOpen:false},'C'),false)
  assert.equal(shouldFollowUvWrite(b,{...a,revision:5},'C'),false)
  assert.equal(shouldFollowUvWrite(b,{...a,active:'A'},'C'),false)
  assert.equal(shouldFollowUvWrite({...b,viewedMap:null,maps:[],active:null},{...a,viewedMap:'C',maps:['C']},'C'),true)
})
