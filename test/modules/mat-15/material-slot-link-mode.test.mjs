import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import * as panelHelpers from '../../../src/modules/mat-01/material-slots-ui.mjs'
import * as link from '../../../src/modules/mat-15/material-slot-link-mode.mjs'
import * as emptyAdd from '../../../src/modules/mat-16/material-slot-empty-add.mjs'

const {readMaterialSlots}=panelHelpers
const {materialLinkModeEligibility,captureMaterialLinkMode,materialLinkModeCommand,materialLinkModeAfterName,
  materialLinkModeConfirmationCurrent,matchesMaterialLinkModeReceipt}=link
const color={name:'  底材，按原名  ',origin:'LOCAL',useNodes:true,diffuseColor:[.03,.05,.08,1]}
const row=(index,link,material,dataMaterialName)=>({index,link,material,dataMaterialName})
const infos={
  DATA:{block:null,activeIndex:0,slots:[row(0,'DATA',color,color.name),row(1,'DATA',null,null)]},
  OBJECT:{block:null,activeIndex:0,slots:[row(0,'OBJECT',null,color.name),row(1,'DATA',null,null)]},
}
const base={info:infos.DATA,object:'待确认对象',epoch:4,revision:10,workspace:'model',display:'object',enabled:true,
  faceCount:6,linkBlock:null}
const stage=(state=base,next='OBJECT')=>captureMaterialLinkMode(materialLinkModeEligibility(state),readMaterialSlots(state.info),next,false)
const answer=(fromLink='DATA',toLink='OBJECT')=>({
  revision:11,mesh:{name:base.object,count:[8,12,6],materialSlotLinkModeBlock:null,materialSlotInfo:infos[toLink]},
  materialSlotLinkMode:{index:0,fromLink,link:toLink},
})

test('MAT15 early and submit contracts preserve exact roles, effective/backing name, and fixed enum in both directions',()=>{
  for(const [before,after,effective] of [['DATA','OBJECT',null],['OBJECT','DATA',color.name]]){
    const source={...base,info:infos[before]},i=stage(source,after)
    assert.ok(Object.isFrozen(i)&&Object.isFrozen(i.scope))
    assert.equal(i.scope.dataMaterialName,color.name)
    assert.equal(materialLinkModeAfterName(i),effective)
    assert.deepEqual(materialLinkModeCommand(i,source),{op:'material_slot_link_mode',object:base.object,revision:10,
      data:{index:0,fromLink:before,link:after}})
    assert.equal(matchesMaterialLinkModeReceipt(answer(before,after),i),true)
  }
  const empty={...base,info:{block:null,activeIndex:0,slots:[row(0,'DATA',null,null)]}}
  assert.ok(stage(empty))
  for(const invalid of ['DATA','object',' OBJECT','constructor','',false,null,3])assert.equal(stage(base,invalid),null)
})
test('MAT15 refuses stale, malformed, wrong mode, overrides (including a different slot), and native rejection',()=>{
  const i=stage()
  for(const delta of [{object:'另一个'},{revision:11},{epoch:5},{workspace:'layout'},{display:'edit'},{enabled:false},
    {faceCount:30001},{faceCount:7},{linkBlock:undefined},{linkBlock:false},{linkBlock:'共享网格'},{linkBlock:'潜伏指针'},
    {info:infos.OBJECT},{info:{...infos.DATA,activeIndex:1}},
    {info:{...infos.DATA,slots:[infos.DATA.slots[0],row(1,'OBJECT',color,null)]}},
    {info:{...infos.DATA,slots:[row(0,'DATA',null,null),infos.DATA.slots[1]]}},
    {info:{...infos.DATA,block:'只读预览'}}]){
    assert.equal(materialLinkModeCommand(i,{...base,...delta}),null,JSON.stringify(delta))
  }
  assert.equal(materialLinkModeCommand(i,base,true),null)
  assert.equal(materialLinkModeConfirmationCurrent(i,{scope:{...i.scope,fromLink:'OBJECT'}}),false)
})
test('MAT15 receipt cannot change backing, active index, other roles, face count or exact effective name',()=>{
  const i=stage(),good=answer()
  const m=good.mesh,info=m.materialSlotInfo
  for(const patch of [{mesh:{...m,count:[8,12,7]}},{mesh:{...m,materialSlotInfo:{...info,activeIndex:1}}},
    {mesh:{...m,materialSlotInfo:{...info,slots:[row(0,'OBJECT',null,null),info.slots[1]]}}},
    {mesh:{...m,materialSlotInfo:{...info,slots:[row(0,'OBJECT',color,color.name),info.slots[1]]}}},
    {mesh:{...m,materialSlotInfo:{...info,slots:[info.slots[0],row(1,'OBJECT',null,null)]}}},
    {mesh:{...m,materialSlotInfo:infos.DATA}},{revision:10},{materialSlotLinkMode:null},
    {materialSlotLinkMode:{index:1,fromLink:'DATA',link:'OBJECT'}}]){
    assert.equal(matchesMaterialLinkModeReceipt({...good,...patch},i),false)
  }
})

const root=new URL('../../../',import.meta.url)
const require=createRequire(new URL('package.json',root))
const Vue=require('vue')
const {parse,babelParse,compileScript,compileTemplate,compileStyle}=require('@vue/compiler-sfc')
const {compile}=require('@vue/compiler-dom')
const read=async path=>readFile(new URL(path,root),'utf8')
const appSource=await read('src/App.vue'),panelSource=await read('src/modules/mat-01/MaterialSlotsPanel.vue')
const dialogSource=await read('src/modules/mat-15/MaterialSlotLinkModeDialog.vue')
const {captureMaterialSlotActivation}=await import('../../../src/modules/mat-02/material-slot-activation.mjs')
const moves=await import('../../../src/modules/mat-14/material-slot-move.mjs')

function mountAppLogic(){
  const {descriptor,errors}=parse(appSource);assert.deepEqual(errors,[])
  const app=descriptor.scriptSetup.content
  const nodes=babelParse(app,{sourceType:'module'}).program.body
  const exposed=['materialLinkModeOpen','materialLinkModeSession','materialLinkModeStale','materialLinkModePending',
    'materialLinkModeLiveState','materialLinkModeEligible','materialLinkModeControls','openMaterialLinkMode',
    'returnMaterialLinkModeFocus','confirmMaterialLinkMode']
  const refs=['materialLinkModeOpen','materialLinkModeStale','materialLinkModeTrigger']
  const wanted=[...refs,...exposed.slice(4)]
  const declarations=nodes.filter(node=>
    wanted.includes(node.id?.name)||node.declarations?.some(d=>wanted.includes(d.id?.name))||
    (node.expression?.callee?.name==='watch'&&node.expression.arguments[0]?.name==='materialLinkModeEligible'))
  assert.equal(declarations.length,10)
  const code=declarations.map(n=>app.slice(n.start,n.end)).join('\n')
  const {ref,shallowRef,computed,watch}=Vue
  const archive=ref({revision:10,mesh:{name:base.object,count:[8,12,6],materialSlotInfo:infos.DATA,materialSlotLinkModeBlock:null}})
  const calls=[],otherModal=ref(false),canvasFocus=[]
  const a={...link,ref,shallowRef,computed,watch,state:archive,mesh:computed(()=>archive.value.mesh),name:ref(base.object),
    objectPicked:ref(true),vertexGroupDocumentEpoch:ref(4),display:ref('object'),workspace:ref('model'),propTab:ref('material'),
    writable:ref(true),modelLocked:ref(false),localTarget:ref(null),numericTransform:ref(null),insetActive:ref(false),extrudeActive:ref(false),
    slideVertexActive:ref(false),duplicatePlacement:ref(null),duplicateElementsActive:ref(false),regionPending:ref(false),
    meshContextOpen:ref(false),opSearchOpen:ref(false),pendingFrame:ref(null),vp:null,materialPending:ref(null),
    materialMovePending:ref(null),tool:ref('select'),err:ref(''),status:ref(''),
    globalThis:{document:{querySelector(){return otherModal.value?{}:null}}},
    host:ref({querySelector(){return {focus:x=>canvasFocus.push(x)}}}),
    edit(op,data,object){return new Promise(resolve=>calls.push({op,data,object,finish(received){
      if(received)archive.value=received
      resolve(!!received)
    }}))}
  }
  return {...new Function(...Object.keys(a),code+'\nreturn {'+exposed.join(',')+'}')(...Object.values(a)),
    ...a,calls,canvasFocus,otherModal}
}
test('MAT15 actual App requires affirmative confirmation, detects workspace ABA and rejects a canceled dialog’s token',async()=>{
  const a=mountAppLogic(),intent=stage(),focused=[]
  const trigger={isConnected:true,disabled:false,focus:x=>focused.push(x)}
  const gesture={intent,trigger}
  a.otherModal.value=true;a.openMaterialLinkMode(gesture);assert.equal(a.materialLinkModeOpen.value,false)
  a.otherModal.value=false;a.openMaterialLinkMode(gesture)
  const first=a.materialLinkModeSession.value
  assert.equal(a.materialLinkModeOpen.value,true);assert.equal(a.calls.length,0)
  a.workspace.value='layout';a.workspace.value='model'
  assert.equal(a.materialLinkModeStale.value,true)
  await a.confirmMaterialLinkMode(first);assert.equal(a.calls.length,0)
  a.materialLinkModeOpen.value=false
  a.returnMaterialLinkModeFocus({preventDefault(){}})
  assert.deepEqual(focused,[{preventScroll:true}])
  a.openMaterialLinkMode(gesture);const second=a.materialLinkModeSession.value
  assert.notEqual(first,second)
  assert.equal(a.materialLinkModeStale.value,false)
  await a.confirmMaterialLinkMode(first);assert.equal(a.calls.length,0)
  const pending=a.confirmMaterialLinkMode(second)
  assert.equal(a.state.value.mesh.materialSlotInfo.slots[0].link,'DATA')
  assert.equal(a.materialLinkModePending.value,true)
  await a.confirmMaterialLinkMode(second)
  assert.equal(a.calls.length,1);assert.deepEqual(a.calls[0].data,{index:0,fromLink:'DATA',link:'OBJECT'})
  a.calls[0].finish(answer());await pending
  assert.equal(a.materialLinkModePending.value,false)
  assert.equal(a.state.value.mesh.materialSlotInfo.slots[0].link,'OBJECT')
  assert.equal(a.err.value,'')
  delete a.state.value.mesh.materialSlotLinkModeBlock
  assert.equal(a.materialLinkModeControls.value,null)
})

function component(sfc,filename,props,emits,variables,injected){
  const {descriptor,errors}=parse(sfc,{filename});assert.deepEqual(errors,[])
  const script=compileScript(descriptor,{id:'mat15'})
  assert.deepEqual(compileTemplate({source:descriptor.template.content,filename,id:'mat15',compilerOptions:{bindingMetadata:script.bindings}}).errors,[])
  for(const style of descriptor.styles)assert.deepEqual(compileStyle({filename,id:'mat15',source:style.content,scoped:true}).errors,[])
  const render=new Function('Vue',compile(descriptor.template.content,{mode:'function',prefixIdentifiers:true}).code)(Vue)
  const code=descriptor.scriptSetup.content.replace(/^import[\s\S]*?from\s+['"][^'"]+['"][\t ]*$/gm,'')
  return Vue.defineComponent({props,emits,render,setup(values,ctx){
    const args={computed:Vue.computed,defineProps:()=>values,defineEmits:()=>ctx.emit,...injected}
    return {...injected,...new Function(...Object.keys(args),code+'\nreturn {'+variables.join(',')+'}')(...Object.values(args))}
  }})
}
const panel=component(panelSource,'MaterialSlotsPanel.vue',
  ['info','activation','pendingIndex','assignment','assignPending','selection','selectionPending','createEnabled','createReason',
    'attachEnabled','attachReason','removal','renameAvailability','colorEnabled','colorReason','moveControls','movePending','linkModeControls','linkModePending','emptyAddControls','emptyAddPending'],
  ['change-link-mode'],['showActions','canActivate','activate','table','visible','active','materialRenameAvailable',
    'requestMaterialRename','removable','requestRemove','assignedFaceCount','canAssign','assign','blockerGroups','emit',
    'showMoves','moveDirs','moveImplication','moveBlocks','requestMove','linkModeBlock','requestLinkMode','emptyAddBlock','emptyAddDescription','requestEmptyAdd'],
  {...panelHelpers,...moves,...link,...emptyAdd,captureMaterialSlotActivation})
const dialog=component(dialogSource,'MaterialSlotLinkModeDialog.vue',['open','session','disabled','stale','reason'],
  ['confirm','return-focus','update:open'],['valid','s','afterName','canConfirm','status','confirm','emit'],{...panelHelpers,...link})
const elem=(tag,text='')=>({tag,text,children:[],props:{},parent:null})
function detach(n){
  if(!n.parent)return
  const list=n.parent.children;list.splice(list.indexOf(n),1);n.parent=null
}
const walk=(n,p)=>[...(p(n)?[n]:[]),...n.children.flatMap(child=>walk(child,p))]
const plain=n=>n.tag==='#comment'?'':n.text+n.children.map(plain).join('')
const aria=(n,label)=>walk(n,el=>el.props['aria-label']===label)
function mount(C,props,event){
  const renderer=Vue.createRenderer({createElement:elem,createText:t=>elem('#text',t),createComment:t=>elem('#comment',t),
    setElementText(n,t){n.text=t;n.children=[]},setText(n,t){n.text=t},patchProp(n,k,_,v){n.props[k]=v},
    remove:detach,parentNode:n=>n.parent,nextSibling:n=>n.parent?.children[n.parent.children.indexOf(n)+1]??null,
    insert(n,parent,anchor){detach(n);const i=anchor?parent.children.indexOf(anchor):-1;n.parent=parent
      if(i<0)parent.children.push(n);else parent.children.splice(i,0,n)},
  })
  const out=elem('root'),reactive=Vue.reactive({...props}),events=[]
  const app=renderer.createApp({setup:()=>()=>Vue.h(C,{...reactive,[event]:a=>events.push(a)})})
  // Real SFC/logic using simple slot outlets as local test doubles only for
  // Reka Portal/FocusScope; browser-level focus and Escape need Chrome.
  for(const n of ['Root','Portal','Overlay','Content','Title','Description','Cancel'])
    app.component('AlertDialog'+n,Vue.defineComponent({props:['open'],setup(args,{slots}){
      return ()=>Vue.h('mock-'+n.toLowerCase(),n==='Root'&&!args.open?null:slots.default?.())
    }}))
  app.component('MaterialSlotSelectionControls',Vue.defineComponent({render(){return null}}))
  app.mount(out)
  return {root:out,props:reactive,events,unmount:()=>app.unmount()}
}
test('MAT15 actual Vue select resets role while it emits only a confirmation intent, gives native readonly reason and no fake selector',async()=>{
  const t=mount(panel,{info:infos.DATA,activation:null,pendingIndex:null,assignment:null,selection:null,moveControls:null,
    movePending:null,linkModeControls:materialLinkModeEligibility(base),linkModePending:false,emptyAddControls:null,emptyAddPending:false},'onChangeLinkMode')
  const [select]=aria(t.root,'活动材质槽链接方式');assert.equal(select.tag,'select')
  assert.equal(select.props.value,'DATA')
  assert.deepEqual(walk(select,n=>n.tag==='option').map(n=>n.props.value),['DATA','OBJECT'])
  const fakeTarget={value:'OBJECT'}
  select.props.onChange({currentTarget:fakeTarget})
  assert.equal(fakeTarget.value,'DATA')
  assert.equal(t.events[0].trigger,fakeTarget);assert.equal(t.events[0].intent.link,'OBJECT')
  assert.equal(select.props.value,'DATA')
  t.props.linkModeControls={scope:null,reason:'对象含潜伏材质指针'};await Vue.nextTick()
  assert.equal(select.props.disabled,true);assert.match(plain(t.root),/对象含潜伏材质指针/u)
  select.props.onChange({currentTarget:{value:'OBJECT'}});assert.equal(t.events.length,1)
  t.props.linkModeControls=null;await Vue.nextTick()
  assert.equal(aria(t.root,'活动材质槽链接方式').length,0)
  assert.match(plain(t.root),/只读/u)
  t.unmount()
})
test('MAT15 actual Vue confirmation displays exact effective/backing names, fallback caveat and cancel path; stale confirmation is inert',async()=>{
  const first=stage(),t=mount(dialog,{open:true,session:first,disabled:false,stale:false,reason:null},'onConfirm')
  const find=label=>walk(t.root,n=>n.tag==='button'&&plain(n)===label)[0]
  assert.ok(find('取消'))
  const confirm=find('更改链接并写入');assert.equal(confirm.props.disabled,false)
  assert.match(plain(t.root),/有效槽材质\s*底材，按原名\s*→ 空槽/u)
  assert.match(plain(t.root),/底层网格材质\s*底材，按原名\s*（不改变）/u)
  assert.match(plain(t.root),/实心材质色仍可能按底层网格材质取色/u)
  t.props.stale=true;await Vue.nextTick();assert.equal(confirm.props.disabled,true);confirm.props.onClick()
  assert.equal(t.events.length,0);assert.match(plain(t.root),/重新选择链接方式/u)
  t.props.stale=false;t.props.session=stage({...base,info:infos.OBJECT},'DATA');await Vue.nextTick()
  assert.match(plain(t.root),/有效槽材质空槽 →\s*底材，按原名/u)
  confirm.props.onClick();assert.equal(t.events[0].link,'DATA')
  t.unmount()
})
