import test from 'node:test'
import assert from 'node:assert/strict'
import {sameUvRenameScope,shouldFollowUvRename,uvRenameCommand,uvRenameEligibility,uvRenameName} from '../../../src/modules/uv-07/uv-rename.mjs'

const active=' 编辑 UV ',viewed=' 正在查看 UV🌿 ',other='其它 UV+Beta'
const newName='你好 +/# 新图层'
const state={enabled:true,renameBlock:null,epoch:8,revision:13,object:'原始网格',intent:4,maps:[active,viewed,other],
  active,render:viewed,clone:other,viewerOpen:true,viewedMap:viewed}

test('viewer uses an exact original name, F3 closed targets native active rather than remembered view',()=>{
  const scope=uvRenameEligibility(state).scope
  assert.ok(Object.isFrozen(scope)&&Object.isFrozen(scope.maps))
  assert.equal(scope.uvMap,viewed)
  assert.deepEqual(uvRenameCommand({scope,newName},state),{op:'uv_rename',object:state.object,data:{uvMap:viewed,newName}})
  const closed={...state,viewerOpen:false}, s=uvRenameEligibility(closed).scope
  assert.equal(s.uvMap,active)
  assert.equal(s.viewedMap,viewed)
  assert.equal(uvRenameCommand({scope:s,newName},closed).data.uvMap,active)
  assert.equal(uvRenameEligibility({...state,viewedMap:viewed.trim()}).scope,null)
  for(const old of ['.pn.原层','.vs.原层','.es.原层']){
    const imported={...state,maps:[active,old,other],viewedMap:old,render:old}
    assert.match(uvRenameEligibility(imported).reason,/原图层.*保留前缀/)
    assert.equal(uvRenameEligibility({...imported,viewerOpen:false}).scope.uvMap,active)
  }
})

test('new names align with UV-03: raw bytes, exact duplicates, no silent trim, legal symbols and Unicode',()=>{
  for(const name of ['x+/#','中间 空格','🧩'.repeat(15)+'abc','中'.repeat(21),'e\u0301','New']){
    assert.equal(uvRenameName(name,viewed,['é','new']).error,null,name)
  }
  assert.equal(uvRenameName('中'.repeat(21),viewed,[]).bytes,63)
  for(const name of ['', '　 ', ' 合法','合法 ', '\u0000', 'a\u0080b','a\td','\udbff','中'.repeat(22),
    '.pn.源','.vs.源','.es.源',other,viewed])assert.ok(uvRenameName(name,viewed,state.maps).error,JSON.stringify(name))
})

test('sticky viewer intent and captured roles/revision prevent retargeting',()=>{
  const scope=uvRenameEligibility(state).scope
  for(const patch of [{epoch:9},{revision:14},{object:'新对象'},{viewerOpen:false},{viewedMap:other},{intent:6},
    {active:other},{render:active},{clone:null},{maps:[viewed,active,other]},{renameBlock:'复杂节点引用'}]){
    assert.equal(uvRenameCommand({scope,newName},{...state,...patch}),null)
  }
  assert.equal(sameUvRenameScope(scope,uvRenameEligibility(state).scope),true)
  assert.equal(uvRenameCommand({scope,newName,invalidated:true},state),null)
})

test('post-rename passive active fallback can follow the renamed viewed index, not override later choices',()=>{
  const scope=uvRenameEligibility(state).scope
  const after={...state,revision:14,maps:[active,newName,other],render:newName,viewedMap:active}
  assert.equal(shouldFollowUvRename(scope,after,viewed,newName),true)
  assert.equal(shouldFollowUvRename(scope,{...after,viewedMap:viewed},viewed,newName),true)
  assert.equal(shouldFollowUvRename(scope,{...after,viewedMap:newName},viewed,newName),true)
  for(const patch of [{intent:6},{viewedMap:other},{viewerOpen:false},{render:active},{clone:active},
    {active:newName},{revision:15},{epoch:9},{object:'新对象'},{maps:[active,other,newName]}]){
    assert.equal(shouldFollowUvRename(scope,{...after,...patch},viewed,newName),false,JSON.stringify(patch))
  }
})

test('when F3 renames active, all of that identity’s roles follow, while unrelated remembered view stays',()=>{
  const both={...state,active:active,render:active,clone:active,viewerOpen:false,viewedMap:active}
  const same=uvRenameEligibility(both).scope
  const after={...both,revision:14,maps:[newName,viewed,other],active:newName,render:newName,clone:newName,viewedMap:newName}
  assert.equal(shouldFollowUvRename(same,after,active,newName),true)
  const unrelated=uvRenameEligibility({...both,viewedMap:other}).scope
  assert.equal(shouldFollowUvRename(unrelated,{...after,viewedMap:other},active,newName),false)
})

test('existing nine and sixty-four layers can rename without using the unrelated creation cap',()=>{
  for(const total of [9,64]){
    const maps=[...state.maps,...Array.from({length:total-state.maps.length},(_,i)=>'既有图层'+i)]
    const incoming={...state,maps}
    const scope=uvRenameEligibility(incoming).scope
    assert.equal(uvRenameCommand({scope,newName},incoming).data.newName,newName)
  }
  const maps=[...state.maps,...Array.from({length:65-state.maps.length},(_,i)=>'既有图层'+i)]
  assert.equal(uvRenameEligibility({...state,maps}).scope,null)
  for(const reason of ['已绑定材质','存在修改器','存在动画','存在外部对象引用']){
    assert.deepEqual(uvRenameEligibility({...state,renameBlock:reason}),{scope:null,reason})
  }
})
