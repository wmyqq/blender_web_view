import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {readMaterialSlots} from '../../../src/modules/mat-01/material-slots-ui.mjs'
import * as move from '../../../src/modules/mat-14/material-slot-move.mjs'
import * as link from '../../../src/modules/mat-15/material-slot-link-mode.mjs'
import * as emptyAdd from '../../../src/modules/mat-16/material-slot-empty-add.mjs'

const {materialMoveEligibility,captureMaterialMove,materialMoveDirectionBlock,materialMoveCommand,matchesMaterialMoveReceipt}=move
const blue={name:'深黑蓝',origin:'LOCAL',useNodes:true,diffuseColor:[.02,.04,.06,1]}
const orange={name:'蜂蜜黄',origin:'LOCAL',useNodes:true,diffuseColor:[.58,.36,.12,1]}
const data=(i,m)=>({index:i,link:'DATA',material:m,dataMaterialName:m?.name??null})
const override=(i,m,fallback)=>({index:i,link:'OBJECT',material:m,dataMaterialName:fallback?.name??null})
const info={block:null,activeIndex:1,slots:[data(0,blue),override(1,null,orange),data(2,blue)]}
const base={info,object:'有重名槽的对象',display:'object',epoch:6,revision:10,workspace:'model',
  faceCount:5,enabled:true,moveBlock:null}
const staged=(p,direction)=>captureMaterialMove(materialMoveEligibility(p),readMaterialSlots(p.info),direction,null)
const result=(direction,patch={})=>{
  const from=1,to=direction==='UP'?0:2,slots=info.slots.slice()
  ;[slots[from],slots[to]]=[slots[to],slots[from]]
  return {revision:11,mesh:{name:base.object,count:[10,12,5],
    materialSlotInfo:{block:null,activeIndex:to,slots:slots.map((s,i)=>({...s,index:i}))}},
    materialSlotMove:{index:from,fromCount:slots.length,direction,activeIndex:to,remappedFaces:4},...patch}
}

test('MAT14 carries only exact native active/revision/count/direction; handles duplicate ID and empty OBJECT independently',()=>{
  for(const direction of ['UP','DOWN']){
    const i=staged(base,direction)
    assert.ok(Object.isFrozen(i)&&Object.isFrozen(i.scope))
    assert.deepEqual(materialMoveCommand(i,base),{op:'material_slot_move',object:base.object,revision:10,
      data:{index:1,fromCount:3,direction}})
    assert.equal(matchesMaterialMoveReceipt(result(direction),i),true)
  }
})
test('MAT14 browser fails closed with old/malformed or hidden/shared/preview-like blocked inputs; directional edge guards are independent',()=>{
  const top={...base,info:{...info,activeIndex:0}}
  assert.match(materialMoveDirectionBlock(materialMoveEligibility(top),readMaterialSlots(top.info),'UP',null),/顶部/u)
  assert.equal(staged(top,'UP'),null);assert.ok(staged(top,'DOWN'))
  const bottom={...base,info:{...info,activeIndex:2}}
  assert.match(materialMoveDirectionBlock(materialMoveEligibility(bottom),readMaterialSlots(bottom.info),'DOWN',null),/底部/u)
  assert.equal(staged(bottom,'DOWN'),null);assert.ok(staged(bottom,'UP'))
  const i=staged(base,'UP')
  for(const patch of [{enabled:false},{display:'edit'},{moveBlock:'有隐藏面'},{moveBlock:undefined},{moveBlock:false},
    {moveBlock:'共享网格'},{revision:11},{epoch:7},{workspace:'layout'},{faceCount:6},{faceCount:30001},{object:'另一个'},
    {info:{...info,activeIndex:0}},{info:{...info,slots:info.slots.slice(0,2)}},
    {info:{...info,slots:info.slots.map((slot,j)=>j===1?override(j,orange,orange):slot)}},
    {info:{...info,slots:[data(0,blue)]}},{info:{...info,block:'评估预览'}}]){
    assert.equal(materialMoveCommand(i,{...base,...patch}),null)
  }
  assert.equal(materialMoveCommand({...i,direction:'toString'},base),null)
  assert.equal(captureMaterialMove(materialMoveEligibility(base),readMaterialSlots(info),'UP',{}),null)
  assert.equal(captureMaterialMove(materialMoveEligibility(base),readMaterialSlots(top.info),'DOWN',null),null)
})
test('MAT14 receipt requires native adjacent swap, active index, counts and bounded remap—not display-name appearance',()=>{
  const i=staged(base,'UP'),r=result('UP')
  for(const p of [{revision:10},{mesh:{...r.mesh,name:'另一个'}},{mesh:{...r.mesh,count:[10,12,6]}},
    {mesh:{...r.mesh,materialSlotInfo:{...r.mesh.materialSlotInfo,activeIndex:1}}},
    {mesh:{...r.mesh,materialSlotInfo:{...r.mesh.materialSlotInfo,slots:info.slots}}},
    {mesh:{...r.mesh,materialSlotInfo:{...r.mesh.materialSlotInfo,slots:[override(0,orange,orange),...r.mesh.materialSlotInfo.slots.slice(1)]}}},
    {materialSlotMove:null},{materialSlotMove:{...r.materialSlotMove,fromCount:0}},
    {materialSlotMove:{...r.materialSlotMove,direction:'DOWN'}},{materialSlotMove:{...r.materialSlotMove,remappedFaces:6}}]){
    assert.equal(matchesMaterialMoveReceipt({...r,...p},i),false)
  }
})

const appRoot=new URL('../../../',import.meta.url),require=createRequire(new URL('package.json',appRoot))
const Vue=require('vue')
const {parse,babelParse,compileScript,compileTemplate,compileStyle}=require('@vue/compiler-sfc')
const {compile}=require('@vue/compiler-dom')
const panelSource=await readFile(new URL('src/modules/mat-01/MaterialSlotsPanel.vue',appRoot),'utf8')
const appSource=await readFile(new URL('src/App.vue',appRoot),'utf8')
const panelHelpers=await import('../../../src/modules/mat-01/material-slots-ui.mjs')
const {captureMaterialSlotActivation}=await import('../../../src/modules/mat-02/material-slot-activation.mjs')

function actualApp(){
  const {descriptor,errors}=parse(appSource);assert.deepEqual(errors,[])
  const s=descriptor.scriptSetup.content
  const appBody=babelParse(s,{sourceType:'module'}).program.body
  const names=['materialMovePending','materialMoveLiveState','materialMoveControls','moveMaterialSlot']
  const code=names.map(name=>{
    const node=appBody.find(n=>n.id?.name===name||n.declarations?.[0]?.id?.name===name)
    assert.ok(node,name);return s.slice(node.start,node.end)
  }).join('\n')
  const {ref,shallowRef,computed}=Vue
  const state=ref({revision:10,mesh:{materialSlotInfo:info,materialSlotMoveBlock:null,name:base.object,count:[10,12,5]}})
  const mesh=computed(()=>state.value.mesh),objectPicked=ref(true),name=ref(base.object),vertexGroupDocumentEpoch=ref(6),
    propsTab=ref('material'),workspace=ref('model'),display=ref('object'),modal=ref(false),calls=[]
  const args={ref,shallowRef,computed,...move,state,mesh,objectPicked,name,vertexGroupDocumentEpoch,
    display,workspace,propTab:propsTab,online:ref(true),writable:ref(true),modelLocked:ref(false),
    localTarget:ref(null),numericTransform:ref(null),insetActive:ref(false),extrudeActive:ref(false),
    slideVertexActive:ref(false),duplicatePlacement:ref(null),duplicateElementsActive:ref(false),
    regionPending:ref(false),meshContextOpen:ref(false),opSearchOpen:ref(false),pendingFrame:ref(null),
    vp:null,materialPending:ref(null),tool:ref('select'),err:ref(''),status:ref(''),
    globalThis:{document:{querySelector(){return modal.value?{}:null}}},edit(op,data,object){
      return new Promise(resolve=>calls.push({op,data,object,finish(next){
        if(next)state.value=next
        resolve(!!next)
      }}))
    }}
  const expose=new Function(...Object.keys(args),code+'\nreturn {'+names.join(',')+'}')(...Object.values(args))
  return {...expose,...args,calls,modal}
}

test('MAT14 actual App pins revision/active, refuses open dialogs and duplicate requests, then accepts only archive readback',async()=>{
  const a=actualApp(),i=staged(base,'UP')
  a.modal.value=true;await a.moveMaterialSlot(i);assert.equal(a.calls.length,0);a.modal.value=false
  a.state.value.revision=11;await a.moveMaterialSlot(i);assert.equal(a.calls.length,0);a.state.value.revision=10
  a.pendingFrame.value=0;await a.moveMaterialSlot(i);assert.equal(a.calls.length,0);a.pendingFrame.value=null
  delete a.state.value.mesh.materialSlotMoveBlock;assert.equal(a.materialMoveControls.value,null)
  await a.moveMaterialSlot(i);assert.equal(a.calls.length,0)
  a.state.value.mesh.materialSlotMoveBlock=null;assert.ok(a.materialMoveControls.value.scope)
  const p=a.moveMaterialSlot(i)
  assert.equal(a.state.value.mesh.materialSlotInfo.activeIndex,1)
  assert.deepEqual(a.materialMovePending.value,{index:1,direction:'UP'})
  await a.moveMaterialSlot(i)
  assert.equal(a.calls.length,1);assert.deepEqual(a.calls[0].data,{index:1,fromCount:3,direction:'UP'})
  a.calls[0].finish(result('UP'));await p
  assert.equal(a.state.value.mesh.materialSlotInfo.activeIndex,0)
  assert.equal(a.materialMovePending.value,null)
  assert.equal(a.err.value,'')
  const bad=actualApp(),q=bad.moveMaterialSlot(i)
  bad.calls[0].finish(result('UP',{materialSlotMove:null}));await q
  assert.match(bad.err.value,/不要重复提交/u)
  assert.equal(bad.materialMovePending.value,null)
})

function compilePanel(){
  const filename='MaterialSlotsPanel.vue',id='mat14-ui'
  const {descriptor,errors}=parse(panelSource,{filename});assert.deepEqual(errors,[])
  const script=compileScript(descriptor,{id})
  assert.deepEqual(compileTemplate({source:descriptor.template.content,filename,id,
    compilerOptions:{bindingMetadata:script.bindings}}).errors,[])
  for(const style of descriptor.styles)assert.deepEqual(compileStyle({filename,id,
    source:style.content,scoped:true}).errors,[])
  const render=new Function('Vue',compile(descriptor.template.content,{mode:'function',prefixIdentifiers:true}).code)(Vue)
  const code=descriptor.scriptSetup.content.replace(/^import.*$/gm,'')
  const exposed=['showActions','canActivate','activate','table','visible','active','materialRenameAvailable',
    'requestMaterialRename','removable','requestRemove','assignedFaceCount','canAssign','assign','blockerGroups','emit',
    'showMoves','moveDirs','moveImplication','moveBlocks','requestMove','linkModeBlock','requestLinkMode','emptyAddBlock','emptyAddDescription','requestEmptyAdd']
  return Vue.defineComponent({props:['info','activation','pendingIndex','assignment','assignPending','selection','selectionPending',
    'createEnabled','createReason','attachEnabled','attachReason','removal','renameAvailability','colorEnabled','colorReason',
    'moveControls','movePending','linkModeControls','linkModePending','emptyAddControls','emptyAddPending'],emits:['move-slot'],render,setup(values,ctx){
    const bindings={...panelHelpers,...move,...link,...emptyAdd,captureMaterialSlotActivation,computed:Vue.computed,defineProps:()=>values,defineEmits:()=>ctx.emit}
    return {...bindings,...new Function(...Object.keys(bindings),code+'\nreturn {'+exposed.join(',')+'}')(...Object.values(bindings))}
  }})
}
const elem=(tag,text='')=>({tag,text,children:[],props:{},parent:null})
function detach(n){
  if(!n.parent)return
  const list=n.parent.children;list.splice(list.indexOf(n),1);n.parent=null
}
const walk=(n,p)=>[...(p(n)?[n]:[]),...n.children.flatMap(child=>walk(child,p))]
const plain=n=>n.tag==='#comment'?'':n.text+n.children.map(plain).join('')
const aria=(n,label)=>walk(n,el=>el.props['aria-label']===label)
function mountPanel(){
  const renderer=Vue.createRenderer({createElement:elem,createText:t=>elem('#text',t),createComment:t=>elem('#comment',t),
    setElementText(n,t){n.text=t;n.children=[]},setText(n,t){n.text=t},patchProp(n,k,_,v){n.props[k]=v},
    remove:detach,parentNode:n=>n.parent,nextSibling:n=>n.parent?.children[n.parent.children.indexOf(n)+1]??null,
    insert(n,parent,anchor){detach(n);const i=anchor?parent.children.indexOf(anchor):-1;n.parent=parent
      if(i<0)parent.children.push(n);else parent.children.splice(i,0,n)},
  })
  const root=elem('root'),props=Vue.reactive({info,activation:null,pendingIndex:null,
    removal:{reason:'未使用条件不满足'},moveControls:materialMoveEligibility(base),movePending:null,linkModeControls:null,linkModePending:false,emptyAddControls:null,emptyAddPending:false})
  const actions=[],panel=compilePanel()
  const app=renderer.createApp({setup:()=>()=>Vue.h(panel,{...props,onMoveSlot:i=>actions.push(i)})})
  app.component('MaterialSlotSelectionControls',Vue.defineComponent({render(){return null}}))
  app.mount(root)
  return {root,props,actions,unmount:()=>app.unmount()}
}
test('MAT14 real Vue: arrows appear in native rail only for known multi-slot contract; preserve button nodes during busy and at boundaries',async()=>{
  const ui=mountPanel(),{root,props,actions}=ui
  const [up]=aria(root,'上移活动材质槽'),[down]=aria(root,'下移活动材质槽')
  assert.ok(up&&down)
  assert.equal(up.parent,aria(root,'材质槽操作')[0]);assert.equal(up.parent,down.parent)
  assert.match(up.props['aria-description'],/材质绑定不变/u)
  assert.equal(up.props['aria-haspopup'],undefined)
  up.props.onClick();assert.equal(actions.length,1);assert.equal(actions[0].direction,'UP')
  assert.equal(walk(root,n=>n.props['aria-current']==='true')[0].props['data-material-slot-index'],1)
  props.movePending={index:1,direction:'UP'};await Vue.nextTick()
  assert.equal(aria(root,'上移活动材质槽')[0],up)
  for(const button of [up,down]){assert.equal(button.props['aria-disabled'],'true');button.props.onClick()}
  assert.equal(actions.length,1);assert.match(plain(root),/等待 Blender 读回/u)
  const after={...base,revision:11,info:result('UP').mesh.materialSlotInfo}
  props.info=after.info;props.moveControls=materialMoveEligibility(after);props.movePending=null;await Vue.nextTick()
  assert.equal(aria(root,'上移活动材质槽')[0],up)
  assert.equal(up.props['aria-disabled'],'true');assert.match(up.props.title,/顶部/u)
  assert.equal(down.props['aria-disabled'],undefined);down.props.onClick()
  assert.equal(actions[1].scope.revision,11)
  assert.equal(walk(root,n=>n.props['aria-current']==='true')[0].props['data-material-slot-index'],0)
  props.moveControls=materialMoveEligibility({...after,moveBlock:'共享网格不可重排'})
  await Vue.nextTick();assert.match(plain(root),/共享网格不可重排/u)
  down.props.onClick();assert.equal(actions.length,2)
  props.moveControls=null;await Vue.nextTick();assert.equal(aria(root,'上移活动材质槽').length,0)
  props.moveControls=materialMoveEligibility(base);props.info={...info,activeIndex:0,slots:[info.slots[0]]}
  await Vue.nextTick();assert.equal(aria(root,'上移活动材质槽').length,0)
  assert.equal(aria(root,'移除活动槽…').length,1);assert.equal(aria(root,'新建纯色材质并追加 DATA 槽…').length,1)
  ui.unmount()
})
