import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import * as row from '../../../src/modules/mat-01/material-slots-ui.mjs'
import {captureMaterialMove,materialMoveDirectionBlock} from '../../../src/modules/mat-14/material-slot-move.mjs'
import {captureMaterialLinkMode,materialLinkModeControlBlock} from '../../../src/modules/mat-15/material-slot-link-mode.mjs'
import {captureMaterialEmptyAdd,materialEmptyAddControlBlock} from '../../../src/modules/mat-16/material-slot-empty-add.mjs'
import {captureMaterialSlotActivation} from '../../../src/modules/mat-02/material-slot-activation.mjs'
import {captureMaterialSlotSelection} from '../../../src/modules/mat-08/material-slot-selection.mjs'

const base=new URL('../../../',import.meta.url)
const require=createRequire(new URL('package.json',base))
const Vue=require('vue')
const {compile}=require('@vue/compiler-dom')
const {parse,compileScript,compileTemplate,compileStyle}=require('@vue/compiler-sfc')
const original=await readFile(new URL('src/modules/mat-01/MaterialSlotsPanel.vue',base),'utf8')
const source=original
const selectionSource=await readFile(new URL('src/modules/mat-08/MaterialSlotSelectionControls.vue',base),'utf8')

const columnProps=['info','activation','pendingIndex','assignment','assignPending','selection','selectionPending',
  'createEnabled','createReason','attachEnabled','attachReason','bindAvailability','bindPending','createBindAvailability','createBindPending','removal','renameAvailability','colorEnabled','colorReason','moveControls','movePending','linkModeControls','linkModePending','emptyAddControls','emptyAddPending']
const columnEvents=['rename-material','remove-slot','slot-selection','activate','assign','create','edit-color','attach','move-slot','change-link-mode','add-empty-slot','bind-existing','create-bind']
const exposed=['showActions','canActivate','activate','table','visible','active','materialRenameAvailable',
  'requestMaterialRename','removable','requestRemove','trueEmptyData','bindable','requestBindExisting','createBindable','requestCreateBind','assignedFaceCount','canAssign','assign','blockerGroups','emit',
  'showMoves','moveDirs','moveImplication','moveBlocks','requestMove','linkModeBlock','requestLinkMode','emptyAddBlock','emptyAddDescription','requestEmptyAdd']

function sfcComponent(sfc,filename,props,emits,variables,injected){
  const {descriptor,errors}=parse(sfc,{filename})
  assert.deepEqual(errors,[])
  const script=compileScript(descriptor,{id:'material-ui07'})
  const real=compileTemplate({source:descriptor.template.content,filename,id:'material-ui07',
    compilerOptions:{bindingMetadata:script.bindings}})
  assert.deepEqual(real.errors,[])
  for(const style of descriptor.styles)assert.deepEqual(compileStyle({filename,id:'material-ui07',
    source:style.content,scoped:true}).errors,[])
  const render=new Function('Vue',compile(descriptor.template.content,{mode:'function',prefixIdentifiers:true}).code)(Vue)
  const code=descriptor.scriptSetup.content.replace(/^import.*$/gm,'')
  return Vue.defineComponent({name:filename.replace('.vue',''),props,emits,render,setup(values,ctx){
    const args={computed:Vue.computed,defineProps:()=>values,defineEmits:()=>ctx.emit,...injected}
    return {...injected,...new Function(...Object.keys(args),code+'\nreturn {'+variables.join(',')+'}')( ...Object.values(args))}
  }})
}

const panel=sfcComponent(source,'MaterialSlotsPanel.vue',columnProps,columnEvents,exposed,{...row,captureMaterialSlotActivation,captureMaterialMove,materialMoveDirectionBlock,captureMaterialLinkMode,materialLinkModeControlBlock,captureMaterialEmptyAdd,materialEmptyAddControlBlock})
const chooser=sfcComponent(selectionSource,'MaterialSlotSelectionControls.vue',['availability','activeIndex','pending'],
  ['pick'],['ready','activate'],{captureMaterialSlotSelection})

const elem=(tag,text='')=>({tag,text,children:[],props:{},parent:null})
const detach=n=>{
  if(!n.parent)return
  const group=n.parent.children, i=group.indexOf(n)
  if(i>=0)group.splice(i,1)
  n.parent=null
}
function mount(initial){
  const r=Vue.createRenderer({createElement:elem,createText:t=>elem('#text',t),
    createComment:t=>elem('#comment',t),setElementText:(n,t)=>{n.text=t;n.children=[]},
    setText:(n,t)=>{n.text=t},patchProp:(n,k,_,v)=>{n.props[k]=v},remove:detach,
    parentNode:n=>n.parent,nextSibling:n=>n.parent?.children[n.parent.children.indexOf(n)+1]??null,
    insert(n,parent,anchor=null){detach(n);n.parent=parent;const i=anchor?parent.children.indexOf(anchor):-1
      if(i<0)parent.children.push(n);else parent.children.splice(i,0,n)},
  })
  const value=Vue.reactive({...initial}),events=[]
  const root=elem('root'),listeners={}
  for(const k of columnEvents)listeners['on'+k.replace(/(^|-)([a-z])/g,(_,sep,c)=>c.toUpperCase())]=(...args)=>events.push([k,...args])
  const app=r.createApp({setup:()=>()=>Vue.h(panel,{...value,...listeners})})
  app.component('MaterialSlotSelectionControls',chooser)
  app.mount(root)
  return {root,events,value,dispose:()=>app.unmount()}
}
function nodes(root,p){return [...(p(root)?[root]:[]),...root.children.flatMap(c=>nodes(c,p))]}
const byClass=(root,c)=>nodes(root,n=>(n.props.class||'').split(/\s+/).includes(c))
const aria=(root,label)=>nodes(root,n=>n.props['aria-label']===label)
const text=n=>n.tag==='#comment'?'':n.text+n.children.map(text).join('')
const click=n=>n.props.onClick?.({currentTarget:n})
const blue={name:'  一段很长的深黑蓝色原生名字  ',useNodes:true,origin:'LOCAL',diffuseColor:[.02,.04,.06,1]}
const gold={name:'沙黄色',useNodes:true,origin:'LOCAL',diffuseColor:[.55,.28,.16,1]}
const dataBlue={index:0,link:'DATA',material:blue,dataMaterialName:blue.name}
const dataGold={index:1,link:'DATA',material:gold,dataMaterialName:gold.name}
const objectEmpty={index:2,link:'OBJECT',material:null,dataMaterialName:gold.name}
const activation={scope:{fromIndex:0,epoch:9,object:'Mat Target',revision:5,geometryMode:'object',signatures:[
  JSON.stringify([0,'DATA',blue.name,'LOCAL',blue.name]),JSON.stringify([1,'DATA',gold.name,'LOCAL',gold.name]),JSON.stringify([2,'OBJECT',null,null,gold.name]),
]},reason:null}
const info={slots:[dataBlue,dataGold,objectEmpty],activeIndex:0,block:null}
const def={info,activation,pendingIndex:null,moveControls:null,movePending:null,linkModeControls:null,linkModePending:false,emptyAddControls:null,emptyAddPending:false,assignment:null,assignPending:false,selection:null,selectionPending:null,
  createEnabled:true,createReason:null,attachEnabled:true,attachReason:null,
  bindAvailability:null,bindPending:false,createBindAvailability:null,createBindPending:false,
  removal:{scope:{index:0,link:'DATA',materialName:blue.name,dataMaterialName:blue.name},reason:null},
  renameAvailability:{scope:{index:0,fromName:blue.name},reason:null},colorEnabled:true,colorReason:null}
const button=(root,name)=>{
  const hits=aria(root,name);assert.equal(hits.length,1,name);assert.equal(hits[0].tag,'button');return hits[0]
}

test('compact panel uses exact Blender 3/5 list height, glyph rail, no fake controls, literal active name and ARIA order',()=>{
  const t=mount(def)
  const frame=byClass(t.root,'material-slot-listbox')[0],rail=byClass(t.root,'material-slot-actions')[0]
  assert.equal(frame.props['data-rows'],5)
  assert.equal(frame.children.includes(rail),true)
  assert.equal(nodes(rail,n=>n.tag==='button').length,1)
  assert.notEqual(button(t.root,'新建纯色材质并追加 DATA 槽…').parent,rail)
  const list=aria(t.root,'材质槽，按 Blender 原生索引顺序')[0]
  assert.equal(list.tag,'ol');assert.deepEqual(nodes(list,n=>n.tag==='li').map(n=>n.props['data-material-slot-index']),[0,1,2])
  assert.deepEqual(nodes(list,n=>n.props['aria-current']==='true').map(n=>n.props['data-material-slot-index']),[0])
  assert.equal(text(byClass(t.root,'material-id-name')[0]),'活动槽 #0'+blue.name)
  assert.ok(text(byClass(t.root,'material-link')[0]).includes('DATA'))
  assert.ok(text(button(t.root,'追加已有材质…')).includes('追加已有材质…'))
  assert.match(button(t.root,'追加已有材质…').props.title,/追加到新槽，不替换当前槽/u)
  assert.match(button(t.root,'新建纯色材质并追加 DATA 槽…').props.title,/不会给当前槽（包括空槽）绑定或替换/u)
  for(const name of ['新建纯色材质并追加 DATA 槽…','移除活动槽…','重命名材质…','追加已有材质…'])
    assert.equal(button(t.root,name).props['aria-haspopup'],'dialog')
  assert.doesNotMatch(text(t.root),/材质球|移除全部|向上|向下|用户计数|粘贴|更改链接/u)
  t.dispose()
  const empty=mount({...def,info:{slots:[],activeIndex:null,block:null},activation:null,removal:{scope:null,reason:'无活动槽'}})
  assert.equal(byClass(empty.root,'material-slot-listbox')[0].props['data-rows'],3)
  assert.equal(button(empty.root,'移除活动槽…').props.disabled,true)
  assert.equal(button(empty.root,'新建纯色材质并追加 DATA 槽…').props.disabled,false)
  assert.equal(button(empty.root,'追加已有材质…').props.disabled,false)
  assert.ok(text(empty.root).includes('当前网格没有材质槽。'))
  empty.dispose()
})

test('real compact entries emit existing guarded intent; native-active and dialog targets do not update optimistically',async()=>{
  const t=mount(def)
  for(const label of ['新建纯色材质并追加 DATA 槽…','追加已有材质…','移除活动槽…','重命名材质…'])click(button(t.root,label))
  assert.deepEqual(t.events.map(([name])=>name),['create','attach','remove-slot','rename-material'])
  assert.equal(t.events[2][1].scope.index,0)
  assert.equal(t.events[3][1].scope.fromName,blue.name)
  assert.equal(t.events[2][1].trigger,button(t.root,'移除活动槽…'))
  assert.equal(t.events[3][1].trigger,button(t.root,'重命名材质…'))
  click(button(t.root,'设置活动材质槽 #1：沙黄色'))
  assert.equal(t.events.at(-1)[0],'activate')
  assert.equal(t.events.at(-1)[1].index,1)
  assert.ok(text(byClass(t.root,'material-id-name')[0]).includes(blue.name))
  t.value.pendingIndex=1;await Vue.nextTick()
  assert.ok(text(t.root).includes('正在设置活动材质槽 #1'))
  assert.equal(aria(t.root,'设置活动材质槽 #1：沙黄色').length,0)
  t.value.info={...info,activeIndex:2};t.value.pendingIndex=null;await Vue.nextTick()
  assert.ok(text(byClass(t.root,'material-id-name')[0]).includes('空槽'))
  assert.ok(text(byClass(t.root,'material-link')[0]).includes('OBJECT'))
  assert.ok(text(byClass(t.root,'material-datablock-details')[0]).includes(gold.name))
  assert.equal(aria(t.root,'重命名材质…').length,0)
  const minus=button(t.root,'移除活动槽…')
  assert.equal(minus.props.disabled,true)
  click(minus);assert.equal(t.events.length,5)
  t.dispose()
})

test('Assign, Select, Deselect remain grouped real controls and retain exact native slot/access guards',async()=>{
  const assignment={scope:{index:0,materialName:blue.name,ids:[9]},reason:null}
  const selection={scope:{index:0},reason:null}
  const t=mount({...def,assignment,selection})
  const row=byClass(t.root,'material-edit-actionbar')[0]
  for(const label of ['分配给所选面','选择活动材质槽 #0 的可见面','取消选择活动材质槽 #0 的可见面'])
    click(button(row,label))
  assert.deepEqual(t.events.map(([name])=>name),['assign','slot-selection','slot-selection'])
  assert.deepEqual(t.events[0][1].ids,[9])
  assert.equal(t.events[1][1].action,'SELECT')
  assert.equal(t.events[2][1].action,'DESELECT')
  t.value.selectionPending={index:0,action:'SELECT'};t.value.assignPending=true;await Vue.nextTick()
  for(const n of nodes(row,n=>n.tag==='button')){assert.equal(n.props.disabled,true);click(n)}
  assert.equal(t.events.length,3)
  assert.ok(text(t.root).includes('正在分配面材质'))
  assert.ok(text(t.root).includes('正在读取槽 #0 的原始面'))
  t.dispose()
})

test('restrictions remain readable without fake operations; narrow-layout CSS contains explicit shrink/wrap/focus guards',()=>{
  const t=mount({...def,createEnabled:false,createReason:'共享网格不能写入',attachEnabled:false,attachReason:'共享网格不能写入',
    removal:{scope:null,reason:'隐藏面引用了此槽'},renameAvailability:{scope:null,reason:'本地材质被共享'},colorEnabled:false,colorReason:'仅支持独占纯色'})
  for(const label of ['新建纯色材质并追加 DATA 槽…','追加已有材质…','移除活动槽…','重命名材质…']){
    const n=button(t.root,label);assert.equal(n.props.disabled,true);click(n)
  }
  assert.equal(t.events.length,0)
  const fold=byClass(t.root,'material-operation-blockers')[0]
  assert.ok(text(fold).includes('不可用操作（4）'))
  assert.ok(text(fold).includes('新建纯色材质、追加已有材质共享网格不能写入'))
  assert.ok(text(fold).includes('隐藏面引用了此槽'))
  assert.ok(text(fold).includes('本地材质被共享'))
  const viewport=byClass(t.root,'material-viewport')[0]
  assert.ok(text(viewport).startsWith('视口显示颜色'))
  assert.ok(text(viewport).includes('不是着色器、贴图或材质渲染预览'))
  assert.ok(text(viewport).includes('仅支持独占纯色'))
  assert.match(source,/grid-template-columns:minmax\(0,1fr\) 25px/u)
  assert.match(source,/flex-wrap:wrap/u)
  assert.match(source,/text-overflow:ellipsis/u)
  assert.match(source,/button:focus-visible/u)
  assert.doesNotMatch(source,/template_preview|material_slot_move|material_slot_remove_unused|material\.paste/u)
  t.dispose()
})


test('MAT18 and MAT17 remain distinct real mounted actions only on a true empty active DATA row',async()=>{
  const empty={index:1,link:'DATA',material:null,dataMaterialName:null}
  const createScope={index:1,revision:5,object:'Mat Target'}
  const bindScope={index:1,revision:5,object:'Mat Target'}
  const blank={slots:[dataBlue,empty,objectEmpty],activeIndex:1,block:null}
  const t=mount({...def,info:blank,
    createBindAvailability:{scope:createScope,reason:null},bindAvailability:{scope:bindScope,reason:null}})
  const create=button(t.root,'新建纯色材质并填入活动空槽…')
  const bind=button(t.root,'绑定已有材质到活动空槽…')
  assert.equal(create.props.disabled,false);assert.equal(bind.props.disabled,false)
  click(bind);click(create)
  assert.deepEqual(t.events.map(([name,value])=>[name,value.scope]),[['bind-existing',bindScope],['create-bind',createScope]])
  assert.equal(t.events[0][1].trigger,bind);assert.equal(t.events[1][1].trigger,create)
  assert.deepEqual(t.value.info,blank)
  t.value.createBindPending=true;await Vue.nextTick()
  assert.equal(create.props.disabled,true)
  click(create);assert.equal(t.events.length,2)
  assert.ok(text(t.root).includes('正在新建材质并填入此槽'))
  t.value.createBindPending=false;t.value.info={...blank,activeIndex:2};await Vue.nextTick()
  assert.equal(aria(t.root,'新建纯色材质并填入活动空槽…').length,0)
  assert.equal(aria(t.root,'绑定已有材质到活动空槽…').length,0)
  t.dispose()
})
