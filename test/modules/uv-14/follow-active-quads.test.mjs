import assert from 'node:assert/strict'
import test from 'node:test'
import {
  DEFAULT_FOLLOW_ACTIVE_QUADS,FOLLOW_ACTIVE_QUADS_MODES,followActiveQuadsSettings,
  followActiveQuadsEligibility,sameFollowActiveQuadsScope,followActiveQuadsCommand,
} from '../../../src/modules/uv-14/follow-active-quads.mjs'
import {pickMeshElement} from '../../../src/mesh-selection-domains.mjs'

const faces=[[0,1,2,3],[1,4,5,2],[5,6,7],[8,9,10,11],[12,13,14,15],[16,17,18,19,20]]
const base={
  display:'edit',mode:'f',enabled:true,epoch:1,revision:5,object:'Mesh',
  followActiveQuadsBlock:null,followActiveQuadsLimit:30000,
  uvInfo:{active:'UVMap',maps:['UVMap','Other'],block:null},
  faces,hidden:{f:[4]},ids:[3,1,2,0,5],activeFace:1,viewerOpen:false,
}
const eligible=(overrides={})=>followActiveQuadsEligibility({...base,...overrides})
const valid=scope=>({scope,settings:DEFAULT_FOLLOW_ACTIVE_QUADS})

test('Blender 4.3.2 Edge Length Mode RNA, default and exact values',()=>{
  assert.deepEqual(FOLLOW_ACTIVE_QUADS_MODES.map(([value])=>value),['EVEN','LENGTH','LENGTH_AVERAGE'])
  assert.deepEqual(DEFAULT_FOLLOW_ACTIVE_QUADS,{edgeLengthMode:'LENGTH_AVERAGE'})
  assert.ok(Object.isFrozen(DEFAULT_FOLLOW_ACTIVE_QUADS))
  assert.deepEqual(followActiveQuadsSettings({edgeLengthMode:'LENGTH',ignored:true}),{edgeLengthMode:'LENGTH'})
  for(const edgeLengthMode of [null,undefined,'Even','AVERAGE','',5]){
    assert.equal(followActiveQuadsSettings({edgeLengthMode}),null)
  }
})

test('requires current explicit selected active quad, and never invents one from bulk IDS',()=>{
  for(const activeFace of [null,undefined,4,6,-1,1.5,'1']){
    const result=eligible({activeFace})
    assert.equal(result.scope,null)
    assert.match(result.reason,/请点选/)
  }
  for(const activeFace of [2,5]){
    assert.match(eligible({activeFace}).reason,/活动面必须是四边面/)
  }
  assert.match(eligible({activeFace:1,ids:[0,2,3,5]}).reason,/请点选/)
  assert.match(eligible({activeFace:1,faces:[faces[0],[0,1,2,2],...faces.slice(2)]}).reason,/四边面/)
  const select={selected:[0,1,2,3,5],history:[]}
  assert.equal(eligible({ids:select.selected,activeFace:select.history.at(-1)??null}).scope,null)
  const mesh={faces,hidden:base.hidden}
  const off=pickMeshElement(mesh,'f',select.selected,select.history,0,true)
  const on=pickMeshElement(mesh,'f',off.selected,off.history,0,true)
  assert.ok(eligible({ids:on.selected,activeFace:on.history.at(-1)}).scope)
  assert.equal(on.history.at(-1),0)
})

test('lets Blender handle mixed, disconnected, and valid active-only selections',()=>{
  const {scope,reason}=eligible()
  assert.equal(reason,null)
  assert.deepEqual(scope.ids,[0,1,2,3,5])
  assert.equal(scope.loopCount,20)
  assert.equal(scope.quadCount,3)
  assert.equal(scope.activeFace,1)
  assert.ok(Object.isFrozen(scope)&&Object.isFrozen(scope.ids))
  assert.deepEqual(eligible({ids:[1]}).scope.ids,[1])
  assert.equal(eligible({ids:[1,3]}).reason,null)
})

test('declines wrong domain, stale preflight, malformed, duplicate or hidden selection',()=>{
  for(const overrides of [{display:'object'},{mode:'e'},{enabled:false},{object:''},{revision:-1},
    {followActiveQuadsBlock:undefined},{followActiveQuadsBlock:'对象只读'},
    {followActiveQuadsLimit:0},{ids:[]},{ids:[0,1,1]},{ids:[0,1,4]},{ids:[1,8]},
    {hidden:{f:9}},{hidden:{f:[20]}},{ids:[0,1],followActiveQuadsLimit:1},
    {ids:[5,1],followActiveQuadsLimit:2},{faces:false},
    {uvInfo:{active:'UVMap',maps:['Other'],block:null}},
    {uvInfo:{active:'UVMap',maps:['UVMap'],block:'只读'}},
    {uvInfo:{active:'字'.repeat(22),maps:['字'.repeat(22)],block:null}},
    {viewerOpen:true,viewedMap:'Other'}]){
    const result=eligible(overrides)
    assert.equal(result.scope,null,JSON.stringify(overrides))
    assert.ok(result.reason)
  }
  assert.equal(eligible({viewerOpen:true,viewedMap:'UVMap'}).scope.viewerOpen,true)
})

test('sends only the native command fields, sorted selected IDs, and the real active face',()=>{
  const captured=eligible().scope
  for(const [edgeLengthMode] of FOLLOW_ACTIVE_QUADS_MODES){
    assert.deepEqual(followActiveQuadsCommand({scope:captured,settings:{edgeLengthMode}},base),{
      op:'uv_follow_active_quads', object:'Mesh', revision:5,
      data:{mode:'f',ids:[0,1,2,3,5],uvMap:'UVMap',activeFace:1,edgeLengthMode},
    })
  }
  assert.ok(sameFollowActiveQuadsScope(captured,eligible({ids:[0,5,3,2,1]}).scope))
  assert.ok(followActiveQuadsCommand(valid(captured),{...base,ids:[0,5,3,2,1]}))
  assert.equal(followActiveQuadsCommand({scope:captured,settings:{edgeLengthMode:'INVALID'}},base),null)
})

test('selection, active-face-only, revision, map, document, viewer and invalidation are fenced',()=>{
  const captured=eligible().scope
  for(const overrides of [{ids:[1,3]},{activeFace:0},{activeFace:null},{revision:6},{epoch:2},{object:'Another'},
    {viewerOpen:true,viewedMap:'UVMap'},{uvInfo:{...base.uvInfo,active:'Other'}},{enabled:false}]){
    assert.equal(followActiveQuadsCommand(valid(captured),{...base,...overrides}),null,JSON.stringify(overrides))
  }
  assert.equal(followActiveQuadsCommand({...valid(captured),invalidated:true},base),null)
})
