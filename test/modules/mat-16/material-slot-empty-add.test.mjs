import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import * as panelHelpers from '../../../src/modules/mat-01/material-slots-ui.mjs'
import * as logic from '../../../src/modules/mat-16/material-slot-empty-add.mjs'
import * as moves from '../../../src/modules/mat-14/material-slot-move.mjs'
import * as links from '../../../src/modules/mat-15/material-slot-link-mode.mjs'
import {captureMaterialSlotActivation} from '../../../src/modules/mat-02/material-slot-activation.mjs'

const {readMaterialSlots}=panelHelpers
const {materialEmptyAddEligibility,captureMaterialEmptyAdd,materialEmptyAddCommand,matchesMaterialEmptyAddReceipt}=logic
const noSlots={block:null,activeIndex:null,slots:[]}
const material={name:'原底材',useNodes:true,origin:'LOCAL',diffuseColor:[.2,.3,.4,1]}
const row=(index,link='DATA',value=null,backing=value?.name??null)=>({index,link,material:value,dataMaterialName:backing})
const hasSlots={block:null,activeIndex:1,slots:[row(0,'DATA',material),row(1,'OBJECT',null,material.name)]}
const base={info:noSlots,object:'待新增空槽',display:'object',epoch:6,revision:10,workspace:'model',
  faceCount:6,enabled:true,emptyAddBlock:null}
const stage=(s=base)=>captureMaterialEmptyAdd(materialEmptyAddEligibility(s),readMaterialSlots(s.info),false)
function reply(s=base,link='OBJECT'){
  const index=s.info.slots.length
  return {revision:s.revision+1,mesh:{name:s.object,count:[8,12,s.faceCount],materialSlotEmptyAddBlock:null,
    materialSlotInfo:{block:null,activeIndex:index,slots:[...s.info.slots,row(index,link)]}},
    materialSlotEmptyAdd:{index,count:index+1,link}}
}
test('MAT16 zero native slots with or without faces: first role excluded from request, both real preferences accepted at readback',()=>{
  for(const faceCount of [0,6]){
    const s={...base,faceCount},captured=stage(s)
    assert.ok(Object.isFrozen(captured))
    assert.equal(captured.fromLink,null)
    assert.deepEqual(materialEmptyAddCommand(captured,s),{op:'material_slot_add_empty',object:s.object,
      revision:10,data:{fromCount:0,fromIndex:null}})
    for(const link of ['DATA','OBJECT'])assert.equal(matchesMaterialEmptyAddReceipt(reply(s,link),captured),true)
  }
})
test('MAT16 captures exact current object, native active, revision, count, role and existing full table; caps at 128',()=>{
  const s={...base,info:hasSlots},i=stage(s)
  assert.equal(i.fromLink,'OBJECT')
  assert.deepEqual(materialEmptyAddCommand(i,s),{op:'material_slot_add_empty',object:s.object,revision:10,
    data:{fromCount:2,fromIndex:1}})
  const atLimit={block:null,activeIndex:1,slots:Array.from({length:128},(_,j)=>row(j))}
  const beforeLimit={...atLimit,slots:atLimit.slots.slice(0,127)}
  assert.ok(stage({...s,info:beforeLimit}))
  for(const patch of [{info:atLimit},{info:noSlots},{info:{...hasSlots,activeIndex:null}},{info:{...hasSlots,activeIndex:0}},
    {info:{...hasSlots,slots:[row(0,'DATA',null),hasSlots.slots[1]]}},{object:'改名'},{epoch:7},{revision:11},
    {workspace:'layout'},{faceCount:7},{faceCount:30001},{display:'edit'},{enabled:false},
    {emptyAddBlock:undefined},{emptyAddBlock:false},{emptyAddBlock:'共享网格'},{emptyAddBlock:'隐藏原始面'},
    {info:{...hasSlots,block:'只读预览'}}]){
    assert.equal(materialEmptyAddCommand(i,{...s,...patch}),null,JSON.stringify(patch))
  }
  assert.ok(matchesMaterialEmptyAddReceipt(reply(s,'OBJECT'),i))
  assert.equal(matchesMaterialEmptyAddReceipt(reply(s,'DATA'),i),false)
})
test('MAT16 raw readback must preserve the full native prefix and append one active empty tail, not just an empty-looking row',()=>{
  const s={...base,info:hasSlots},i=stage(s),r=reply(s),mesh=r.mesh,info=mesh.materialSlotInfo
  for(const patch of [{revision:10},{mesh:{...mesh,count:[8,12,7]}},{mesh:{...mesh,name:'另一个对象'}},
    {mesh:{...mesh,materialSlotInfo:{...info,activeIndex:1}}},
    {mesh:{...mesh,materialSlotInfo:{...info,slots:[row(0,'DATA',null),...info.slots.slice(1)]}}},
    {mesh:{...mesh,materialSlotInfo:{...info,slots:[...info.slots.slice(0,2),row(2,'OBJECT',null,material.name)]}}},
    {mesh:{...mesh,materialSlotInfo:{...info,slots:[...info.slots.slice(0,2),row(2,'OBJECT',material,null)]}}},
    {materialSlotEmptyAdd:{index:1,count:3,link:'OBJECT'}},{materialSlotEmptyAdd:{index:2,count:2,link:'OBJECT'}},
    {materialSlotEmptyAdd:{index:2,count:3,link:'DATA'}},{materialSlotEmptyAdd:null}]){
    assert.equal(matchesMaterialEmptyAddReceipt({...r,...patch},i),false)
  }
})

const root=new URL('../../../',import.meta.url),require=createRequire(new URL('package.json',root))
const Vue=require('vue')
const {parse,babelParse,compileScript,compileTemplate,compileStyle}=require('@vue/compiler-sfc')
const {compile}=require('@vue/compiler-dom')
const panelSource=await readFile(new URL('src/modules/mat-01/MaterialSlotsPanel.vue',root),'utf8')
const appSource=await readFile(new URL('src/App.vue',root),'utf8')
function appFixture(){
  const {descriptor,errors}=parse(appSource);assert.deepEqual(errors,[])
  const source=descriptor.scriptSetup.content,body=babelParse(source,{sourceType:'module'}).program.body
  const names=['materialEmptyAddPending','materialEmptyAddLiveState','materialEmptyAddControls','addEmptyMaterialSlot']
  const code=names.map(name=>{
    const n=body.find(n=>n.id?.name===name||n.declarations?.some(d=>d.id?.name===name))
    assert.ok(n,name);return source.slice(n.start,n.end)
  }).join('\n')
  const {ref,computed}=Vue,calls=[]
  const state=ref({revision:10,mesh:{name:base.object,count:[8,12,6],materialSlotInfo:noSlots,materialSlotEmptyAddBlock:null}})
  const modal=ref(false),args={...logic,ref,computed,state,mesh:computed(()=>state.value.mesh),
    name:ref(base.object),objectPicked:ref(true),vertexGroupDocumentEpoch:ref(6),workspace:ref('model'),
    display:ref('object'),propTab:ref('material'),writable:ref(true),modelLocked:ref(false),localTarget:ref(null),
    numericTransform:ref(null),insetActive:ref(false),extrudeActive:ref(false),slideVertexActive:ref(false),
    duplicatePlacement:ref(null),duplicateElementsActive:ref(false),regionPending:ref(false),meshContextOpen:ref(false),
    opSearchOpen:ref(false),pendingFrame:ref(null),vp:null,materialPending:ref(null),materialMovePending:ref(null),
    materialLinkModePending:ref(false),tool:ref('select'),err:ref(''),status:ref(''),
    globalThis:{document:{querySelector(){return modal.value?{}:null}}},
    edit(op,data,object){return new Promise(resolve=>calls.push({op,data,object,finish(r){
      if(r)state.value=r
      resolve(!!r)
    }}))}
  }
  return {...new Function(...Object.keys(args),code+'\nreturn {'+names.join(',')+'}')(...Object.values(args)),...args,calls,modal}
}
test('MAT16 actual App has no optimistic row or retries; exact session, pending and archive receipt gate status',async()=>{
  const app=appFixture(),captured=stage()
  app.modal.value=true;await app.addEmptyMaterialSlot(captured);assert.equal(app.calls.length,0);app.modal.value=false
  app.pendingFrame.value=0;await app.addEmptyMaterialSlot(captured);assert.equal(app.calls.length,0);app.pendingFrame.value=null
  app.state.value.revision=11;await app.addEmptyMaterialSlot(captured);assert.equal(app.calls.length,0);app.state.value.revision=10
  const p=app.addEmptyMaterialSlot(captured)
  assert.equal(app.materialEmptyAddPending.value,true)
  assert.deepEqual(app.state.value.mesh.materialSlotInfo.slots,[])
  await app.addEmptyMaterialSlot(captured);assert.equal(app.calls.length,1)
  assert.deepEqual(app.calls[0].data,{fromCount:0,fromIndex:null})
  app.calls[0].finish(reply(base,'OBJECT'));await p
  assert.equal(app.materialEmptyAddPending.value,false)
  assert.equal(app.state.value.mesh.materialSlotInfo.slots[0].link,'OBJECT')
  assert.match(app.status.value,/#0 · OBJECT；未创建材质/u)
  await app.addEmptyMaterialSlot(captured);assert.equal(app.calls.length,1)
  const bad=appFixture(),q=bad.addEmptyMaterialSlot(captured)
  bad.calls[0].finish({...reply(),materialSlotEmptyAdd:null});await q
  assert.match(bad.err.value,/不要重复提交/u)
  assert.equal(bad.materialEmptyAddPending.value,false)
  delete app.state.value.mesh.materialSlotEmptyAddBlock
  assert.equal(app.materialEmptyAddControls.value,null)
})
const filename='MaterialSlotsPanel.vue',id='mat16-ui'
const {descriptor,errors}=parse(panelSource,{filename});assert.deepEqual(errors,[])
const script=compileScript(descriptor,{id})
assert.deepEqual(compileTemplate({source:descriptor.template.content,filename,id,
  compilerOptions:{bindingMetadata:script.bindings}}).errors,[])
for(const style of descriptor.styles)assert.deepEqual(compileStyle({filename,id,source:style.content,scoped:true}).errors,[])
const render=new Function('Vue',compile(descriptor.template.content,{mode:'function',prefixIdentifiers:true}).code)(Vue)
const code=descriptor.scriptSetup.content.replace(/^import.*$/gm,'')
const exposed=['showActions','canActivate','activate','table','visible','active','materialRenameAvailable',
  'requestMaterialRename','removable','requestRemove','assignedFaceCount','canAssign','assign','blockerGroups','emit',
  'showMoves','moveDirs','moveImplication','moveBlocks','requestMove','linkModeBlock','requestLinkMode',
  'emptyAddBlock','emptyAddDescription','requestEmptyAdd']
const panel=Vue.defineComponent({props:['info','activation','pendingIndex','assignment','assignPending','selection','selectionPending',
  'createEnabled','createReason','attachEnabled','attachReason','removal','renameAvailability','colorEnabled','colorReason',
  'moveControls','movePending','linkModeControls','linkModePending','emptyAddControls','emptyAddPending'],
  emits:['add-empty-slot','create','attach'],render,setup(values,ctx){
    const args={...panelHelpers,...moves,...links,...logic,captureMaterialSlotActivation,computed:Vue.computed,
      defineProps:()=>values,defineEmits:()=>ctx.emit}
    return {...args,...new Function(...Object.keys(args),code+'\nreturn {'+exposed.join(',')+'}')(...Object.values(args))}
  }})
const elem=(tag,text='')=>({tag,text,children:[],props:{},parent:null})
function detach(n){
  if(!n.parent)return
  const list=n.parent.children;list.splice(list.indexOf(n),1);n.parent=null
}
const walk=(n,p)=>[...(p(n)?[n]:[]),...n.children.flatMap(child=>walk(child,p))]
const plain=n=>n.tag==='#comment'?'':n.text+n.children.map(plain).join('')
const aria=(n,label)=>walk(n,el=>el.props['aria-label']===label)
function mount(state=base){
  const renderer=Vue.createRenderer({createElement:elem,createText:t=>elem('#text',t),createComment:t=>elem('#comment',t),
    setElementText(n,t){n.text=t;n.children=[]},setText(n,t){n.text=t},patchProp(n,k,_,v){n.props[k]=v},
    remove:detach,parentNode:n=>n.parent,nextSibling:n=>n.parent?.children[n.parent.children.indexOf(n)+1]??null,
    insert(n,parent,anchor){detach(n);const i=anchor?parent.children.indexOf(anchor):-1;n.parent=parent
      if(i<0)parent.children.push(n);else parent.children.splice(i,0,n)},
  })
  const out=elem('root'),props=Vue.reactive({info:state.info,activation:null,pendingIndex:null,assignment:null,
    selection:null,removal:{scope:null,reason:'移除受保护'},moveControls:state.info.slots.length>1?{scope:null,reason:'排序受保护'}:null,
    movePending:null,linkModeControls:{scope:null,reason:'链接受保护'},linkModePending:false,createEnabled:true,
    attachEnabled:true,emptyAddControls:materialEmptyAddEligibility(state),emptyAddPending:false}),events=[]
  const app=renderer.createApp({setup:()=>()=>Vue.h(panel,{...props,onAddEmptySlot:i=>events.push(['empty',i]),
    onCreate:()=>events.push(['create']),onAttach:()=>events.push(['attach'])})})
  app.component('MaterialSlotSelectionControls',Vue.defineComponent({render(){return null}}))
  app.mount(out)
  return {root:out,props,events,unmount:()=>app.unmount()}
}
test('MAT16 actual Vue: real ＋ adds empty tail; previous create and reuse are distinctly labeled outside the rail',()=>{
  const {root,props,events,unmount}=mount({...base,info:hasSlots})
  const [rail]=aria(root,'材质槽操作'),[add]=aria(root,'添加空材质槽')
  const [create]=walk(root,n=>n.tag==='button'&&plain(n)==='新建纯色材质并追加 DATA 槽…')
  const [reuse]=aria(root,'追加已有材质…')
  assert.ok(add&&create&&reuse)
  assert.equal(add.parent,rail);assert.notEqual(create.parent,rail);assert.notEqual(reuse.parent,rail)
  assert.match(add.props['aria-description'],/不创建材质/u)
  assert.match(create.props.title,/不会给当前槽（包括空槽）绑定或替换/u)
  assert.equal(create.props['aria-haspopup'],'dialog');assert.equal(add.props['aria-haspopup'],undefined)
  for(const label of ['移除活动槽…','上移活动材质槽','下移活动材质槽','活动材质槽链接方式'])
    assert.equal(aria(root,label).length,1)
  add.props.onClick();create.props.onClick();reuse.props.onClick()
  assert.deepEqual(events.map(e=>e[0]),['empty','create','attach'])
  assert.equal(events[0][1].slotCount,2)
  assert.equal(props.info.slots.length,2)
  unmount()
})
test('MAT16 actual Vue: busy and blocked reasons keep the rail node inert, then reflect only native active tail',async()=>{
  const {root,props,events,unmount}=mount()
  const [add]=aria(root,'添加空材质槽');assert.ok(add)
  add.props.onClick();assert.equal(events.length,1)
  assert.match(plain(root),/当前网格没有材质槽/u)
  props.emptyAddPending=true;await Vue.nextTick()
  assert.equal(aria(root,'添加空材质槽')[0],add);assert.equal(add.props['aria-disabled'],'true')
  assert.match(plain(root),/等待 Blender 读回/u)
  add.props.onClick();assert.equal(events.length,1)
  const after=reply(base,'OBJECT')
  props.info=after.mesh.materialSlotInfo
  props.emptyAddPending=false
  props.emptyAddControls=materialEmptyAddEligibility({...base,revision:11,info:props.info})
  await Vue.nextTick()
  assert.equal(aria(root,'添加空材质槽')[0],add);assert.equal(add.props['aria-disabled'],undefined)
  assert.equal(walk(root,n=>n.props['aria-current']==='true')[0].props['data-material-slot-index'],0)
  assert.equal(aria(root,'活动材质槽链接方式')[0].props.value,'OBJECT')
  props.emptyAddControls={scope:null,reason:'共享网格不可写入'}
  await Vue.nextTick();assert.equal(add.props['aria-disabled'],'true');assert.match(plain(root),/共享网格不可写入/u)
  add.props.onClick();assert.equal(events.length,1)
  props.emptyAddControls=null;await Vue.nextTick();assert.equal(aria(root,'添加空材质槽').length,0)
  assert.ok(walk(root,n=>plain(n)==='新建纯色材质并追加 DATA 槽…').length)
  unmount()
})
