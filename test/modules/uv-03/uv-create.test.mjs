import assert from 'node:assert/strict'
import test from 'node:test'
import {sameUvCreateScope,uvCreateCommand,uvCreateEligibility,uvCreateMethod,uvCreateName,UV_CREATE_MAX_MAPS,preserveUvPickHistory} from '../../../src/modules/uv-03/uv-create.mjs'

const active=' 活动🌿 UV '
const state={enabled:true,epoch:4,revision:11,object:'原始网格',maps:[active,'备用'],active,viewerOpen:true,viewedMap:'备用'}

test('UV layer names preserve legal exact Unicode and ASCII symbols without silent cleanup',()=>{
  for(const name of ['中 文 UV','e\u0301','é','A+/#:(_).-','🙂','中'.repeat(21),'🧩'.repeat(15)+'abc']){
    assert.equal(uvCreateName(name).error,null,name)
  }
  assert.equal(uvCreateName('中'.repeat(21)).bytes,63)
  for(const name of ['',null,123,'  ','先导 ',' 先导','先导　','x\0y','x\ny','x\r','x\u0080y','x\udbff',
    '中'.repeat(22),'🧩'.repeat(16)])assert.ok(uvCreateName(name).error,JSON.stringify(name))
})

test('duplicate names compare exactly and do not normalize or accept automatic suffixes',()=>{
  for(const name of ['Map','é'])assert.ok(uvCreateName(name,['Map','é']).error)
  assert.equal(uvCreateName('map',['Map']).error,null)
  assert.equal(uvCreateName('e\u0301',['é']).error,null)
  const scope=uvCreateEligibility(state).scope
  assert.equal(uvCreateCommand({scope,name:'备用',method:'EMPTY'},state),null)
  assert.equal(uvCreateCommand({scope,name:' 新建 ',method:'EMPTY'},state),null)
})

test('Blender private UV mark prefixes cannot be used for new maps or a copied active source',()=>{
  for(const prefix of ['.pn.','.vs.','.es.']){
    assert.match(uvCreateName(prefix).error,/前缀.*Blender/)
    const reserved=prefix+'历史 UV'
    assert.match(uvCreateName(reserved).error,/前缀.*Blender/)
    assert.equal(uvCreateName('前置'+reserved).error,null)
    const importing={...state,maps:[reserved],active:reserved}
    const scope=uvCreateEligibility(importing).scope
    assert.match(uvCreateMethod('COPY_ACTIVE',scope).reason,/保留前缀.*复制源/)
    assert.equal(uvCreateCommand({scope,name:'复制',method:'COPY_ACTIVE'},importing),null)
    assert.equal(uvCreateCommand({scope,name:reserved,method:'EMPTY'},importing),null)
  }
})

test('first layer must use EMPTY; a named copy reads the native active layer, not the UV viewer',()=>{
  const blank={...state,maps:[],active:null}
  const first=uvCreateEligibility(blank).scope
  assert.equal(uvCreateMethod('COPY_ACTIVE',first).valid,false)
  assert.equal(uvCreateCommand({scope:first,name:'首层',method:'COPY_ACTIVE'},blank),null)
  assert.deepEqual(uvCreateCommand({scope:first,name:'首层',method:'EMPTY'},blank),
    {op:'uv_create',object:blank.object,data:{name:'首层',method:'EMPTY',sourceMap:null}})
  const scope=uvCreateEligibility(state).scope
  assert.deepEqual(uvCreateCommand({scope,name:'新建🌿',method:'COPY_ACTIVE'},state),
    {op:'uv_create',object:state.object,data:{name:'新建🌿',method:'COPY_ACTIVE',sourceMap:active}})
  assert.equal(uvCreateCommand({scope,name:'新建',method:'copy_active'},state),null)
  assert.equal(uvCreateCommand({scope,name:'新建'},state),null)
})

test('8 existing layers or unsupported/malformed UV metadata block new map creation',()=>{
  const maps=Array.from({length:UV_CREATE_MAX_MAPS},(_,i)=>'Map'+i)
  assert.equal(UV_CREATE_MAX_MAPS,8)
  assert.match(uvCreateEligibility({...state,maps,active:maps[0]}).reason,/最多 8 个/)
  assert.ok(uvCreateEligibility({...state,maps:maps.slice(1),active:maps[1]}).scope)
  for(const option of [{enabled:false},{createBlock:'只读'},{maps:null},{maps:[active,active]},{active:'missing'},
    {maps:[active,'invalid\0']},{revision:NaN}])assert.equal(uvCreateEligibility({...state,...option}).scope,null)
})

test('an open dialog rejects mismatched and sticky-invalidated scopes without being tied to the viewer map',()=>{
  const scope=uvCreateEligibility(state).scope
  assert.ok(Object.isFrozen(scope)&&Object.isFrozen(scope.maps))
  const draft={scope,name:'新图层',method:'COPY_ACTIVE'}
  for(const patch of [{epoch:5},{revision:12},{object:'同名异对象'},{active:'备用'},{maps:[active]},{maps:['备用',active]},
    {maps:[...state.maps,'新增']},{enabled:false}])assert.equal(uvCreateCommand(draft,{...state,...patch}),null)
  const viewerChanged={...state,viewedMap:active,viewerOpen:false}
  assert.equal(sameUvCreateScope(scope,uvCreateEligibility(viewerChanged).scope),true)
  assert.equal(uvCreateCommand(draft,viewerChanged).data.sourceMap,active)
  assert.equal(uvCreateCommand({...draft,invalidated:true},state),null)
})


test('metadata-only UV writes preserve actual direct-click history, never synthesize bulk or stale picks',()=>{
  const before={epoch:2,revision:8,object:'Mesh',display:'edit',mode:'f',ids:[2,0],history:[2,0]}
  const after={...before,revision:9,history:[]}
  const mesh={faces:[[0,1,2],[2,3,4],[4,5,6]],hidden:{f:[]}}
  assert.deepEqual(preserveUvPickHistory(before,after,mesh),[2,0])
  assert.deepEqual(preserveUvPickHistory({...before,history:[0]},after,mesh),[0])
  assert.deepEqual(preserveUvPickHistory({...before,history:[]},after,mesh),[])
  for(const bad of [{object:'Other'},{epoch:3},{revision:10},{mode:'v'},{display:'object'},{ids:[0,2]}])
    assert.deepEqual(preserveUvPickHistory(before,{...after,...bad},mesh),[])
  assert.deepEqual(preserveUvPickHistory(before,after,{...mesh,hidden:{f:[2]}}),[])
  assert.deepEqual(preserveUvPickHistory({...before,history:[2,2]},after,mesh),[])
})
