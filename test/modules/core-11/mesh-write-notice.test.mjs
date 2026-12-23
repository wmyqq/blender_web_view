import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {meshWriteNotice,showLegacySharedMeshHint} from '../../../src/modules/core-11/mesh-write-notice.mjs'
const base=new URL('../../../',import.meta.url)
const req=createRequire(new URL('package.json',base))
const {ref,computed}=req('vue')
const {parse,compileScript,compileTemplate,compileStyle}=req('@vue/compiler-sfc')
const object='绑定 人体'
const baseMesh={name:object,editable:false,meshWriteBlock:'网格数据是库覆写（Library Override）。',meshUsers:1}
const state=(change={})=>({mesh:baseMesh,objectPicked:true,pickedName:object,readOnlyObject:null,display:'object',...change})
const notice=(change={})=>meshWriteNotice(state(change))
test('preserves exact native readonly reason, no guessed ownership or stale object/multi/non-mesh warnings',()=>{
  assert.equal(notice().reason,baseMesh.meshWriteBlock)
  for(const change of [{objectPicked:false},{readOnlyObject:{kind:'LIGHT'}},{pickedName:'另一对象'},{mesh:null},{mesh:{...baseMesh,editable:true}}])
    assert.equal(notice(change),null)
  const unknown=notice({mesh:{...baseMesh,meshWriteBlock:undefined,meshUsers:1}})
  assert.match(unknown.reason,/未提供具体原因/)
  for(const reason of [null,{},'', ' ', 'x'.repeat(513)])
    assert.match(notice({mesh:{...baseMesh,meshWriteBlock:reason,meshUsers:99}}).reason,/未提供具体原因/)
  assert.equal(notice({busy:true}).reason,baseMesh.meshWriteBlock)
  for(const native of ['对象为库链接。','网格数据为库链接。','存在形态键。','Mesh 使用者数不为1。','Mesh有虚拟用户。']){
    assert.equal(notice({mesh:{...baseMesh,meshWriteBlock:native}}).reason,native)
  }
})
test('preserves independent shared transform and existing unlock availability; count not used to infer library cause',()=>{
  const shared={...baseMesh,meshWriteBlock:'多个对象共享此网格数据。',meshUsers:3,sharedObjectTransform:true}
  assert.match(notice({mesh:shared,canMakeSingleUser:true,canWriteObjectTransform:true}).help,/物体变换仍可用。可在/)
  assert.match(notice({mesh:shared,display:'edit'}).help,/先切换到物体模式/)
  assert.match(notice({mesh:shared,canMakeSingleUser:false}).help,/资格/)
  assert.equal(notice({mesh:{...shared,sharedObjectTransform:false}}).help,null)
  const combined='多个对象共享此网格数据；超过几何编辑上限。'
  const limit=notice({mesh:{...shared,meshWriteBlock:combined,tooLarge:true},canMakeSingleUser:true})
  assert.equal(limit.reason,combined);assert.equal(limit.help,null)
  // Accurate native data-user reasons supersede the legacy object-count guess.
  for(const meshWriteBlock of ['Mesh 数据有4个使用者。','网格数据为库链接；有多个数据使用者。',combined])
    assert.equal(showLegacySharedMeshHint({...shared,meshUsers:4,meshWriteBlock}),false)
  for(const meshWriteBlock of [undefined,null,'',' ',{},'x'.repeat(513)])
    assert.equal(showLegacySharedMeshHint({...shared,meshUsers:4,meshWriteBlock}),true)
  assert.equal(showLegacySharedMeshHint({...shared,meshUsers:1,meshWriteBlock:undefined}),false)
  assert.equal(showLegacySharedMeshHint(null),false)
  const oldLimit=notice({mesh:{...shared,meshWriteBlock:undefined,tooLarge:true},canMakeSingleUser:true})
  assert.match(oldLimit.help,/编辑上限/);assert.doesNotMatch(oldLimit.help,/解除共享/)
})
test('preview/camera property message outranks archive and skips duplicate viewport label; busy editable does not become locked',()=>{
  assert.equal(notice({previewing:true}).viewport,false)
  assert.match(notice({previewing:true}).reason,/帧预览/)
  assert.match(notice({inCamera:true}).help,/Num0/)
  assert.equal(notice({mesh:{...baseMesh,editable:true,meshWriteBlock:null},busy:true}),null)
  assert.equal(notice({mesh:{...baseMesh,editable:true,meshWriteBlock:null},online:false}),null)
  assert.match(notice({mesh:{...baseMesh,editable:true,tooLarge:true,meshWriteBlock:null}}).reason,/编辑上限/)
})
test('actual App and Vue notice compile; reactivity replaces reason on selection/snapshot change; previous gates untouched',()=>{
  const output=readFileSync(new URL('src/App.vue',base),'utf8')
  const source=readFileSync(new URL('src/modules/core-11/MeshWriteNotice.vue',base),'utf8')
  function block(start,end){
    const i=output.indexOf(start),j=output.indexOf(end,i+start.length)
    assert(i>=0&&j>i,'missing actual App capability '+start)
    return output.slice(i,j)
  }
  const writableCode=block('const writable=','const edgeSelectReady=')
  const unlockCode=block('const canMakeSingleUser=','const meshReadonlyNotice=')
  assert.doesNotMatch(writableCode+unlockCode,/meshWriteBlock|meshReadonlyNotice|meshWriteNotice/)
  const inputs={computed,mesh:ref({...baseMesh,editable:true,meshWriteBlock:null}),online:ref(true),busy:ref(false),
    inCamera:ref(false),previewing:ref(false),objectPicked:ref(true),display:ref('object'),modelLocked:ref(false),
    localTarget:ref(null),numericTransform:ref(null)}
  const gates=new Function(...Object.keys(inputs),writableCode+unlockCode+
    '\nreturn {writable,canWriteObjectTransform,canMakeSingleUser}')( ...Object.values(inputs))
  assert(gates.writable.value);assert(gates.canWriteObjectTransform.value);assert(!gates.canMakeSingleUser.value)
  inputs.busy.value=true
  assert(!gates.writable.value);assert(!gates.canWriteObjectTransform.value);assert(!gates.canMakeSingleUser.value)
  inputs.busy.value=false
  inputs.mesh.value={...baseMesh,editable:false,meshWriteBlock:undefined,sharedObjectTransform:false}
  assert(!gates.writable.value);assert(!gates.canWriteObjectTransform.value)
  inputs.mesh.value={...baseMesh,editable:false,meshWriteBlock:null,meshUsers:3,sharedObjectTransform:true}
  assert(!gates.writable.value);assert(gates.canWriteObjectTransform.value);assert(gates.canMakeSingleUser.value)
  inputs.display.value='edit';assert(!gates.canWriteObjectTransform.value);assert(!gates.canMakeSingleUser.value)
  inputs.display.value='object';inputs.busy.value=true
  assert(!gates.canWriteObjectTransform.value);assert(!gates.canMakeSingleUser.value)
  inputs.busy.value=false;inputs.mesh.value={...inputs.mesh.value,tooLarge:true}
  assert(!gates.canWriteObjectTransform.value);assert(!gates.canMakeSingleUser.value)
  for(const [file,text] of [['App.vue',output],['MeshWriteNotice.vue',source]]){
    const {descriptor,errors}=parse(text,{filename:file});assert.deepEqual(errors,[])
    const script=compileScript(descriptor,{id:'core11'})
    assert.deepEqual(compileTemplate({source:descriptor.template.content,filename:file,id:'core11',compilerOptions:{bindingMetadata:script.bindings}}).errors,[])
    for(const style of descriptor.styles)assert.deepEqual(compileStyle({source:style.content,filename:file,id:'core11',scoped:style.scoped}).errors,[])
  }
  const actual=output.match(/const meshReadonlyNotice=computed\(\(\)=>meshWriteNotice\(\{[^]*?\}\)\)/)?.[0]
  assert(actual)
  const refs={computed,meshWriteNotice,mesh:ref(baseMesh),objectPicked:ref(true),pickedName:ref(object),readOnlyObject:ref(null),
    previewing:ref(false),inCamera:ref(false),display:ref('object'),canMakeSingleUser:ref(false),canWriteObjectTransform:ref(false)}
  const current=new Function(...Object.keys(refs),actual+'\nreturn meshReadonlyNotice')( ...Object.values(refs))
  assert.equal(current.value.reason,baseMesh.meshWriteBlock)
  refs.pickedName.value='另一对象';assert.equal(current.value,null)
  refs.mesh.value={...baseMesh,name:'另一对象',meshWriteBlock:'新对象存在形态键。'}
  assert.equal(current.value.reason,'新对象存在形态键。')
  refs.previewing.value=true;assert.equal(current.value.viewport,false)
  refs.previewing.value=false;refs.mesh.value={...refs.mesh.value,editable:true,meshWriteBlock:null}
  assert.equal(current.value,null)
  assert.match(output,/<MeshWriteNotice :notice="meshReadonlyNotice" variant="viewport"\/>/)
  assert.match(output,/<MeshWriteNotice :notice="meshReadonlyNotice"\/>\s*<ReadOnlyObject/)
  assert.match(output,/<p v-if="showLegacySharedMeshHint\(mesh\)" class="hint">\{\{mesh.meshUsers\}\} 个对象共享网格/)
  assert.match(output,/<button v-if="mesh\?\.meshUsers>1" :disabled="!canMakeSingleUser" class="wide" @click="openSingleUserMesh">解除网格共享…<\/button>/)
})
