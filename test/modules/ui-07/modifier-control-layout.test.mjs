import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import * as layout from '../../../src/modules/ui-07/modifier-control-layout.mjs'
import * as addLogic from '../../../src/modules/ui-07/modifier-add-menu.mjs'
const require=createRequire(new URL('../../../package.json',import.meta.url))
const Vue=require('vue'),{parse,babelParse,compileScript}=require('@vue/compiler-sfc'),{compile}=require('@vue/compiler-dom')
const root=new URL('../../../',import.meta.url)
const source=await readFile(new URL('src/App.vue',root),'utf8'),js=parse(source).descriptor.scriptSetup.content
const row=(kind,name=kind,extra={})=>({kind,name,showViewport:true,showRender:true,...extra})
const array=name=>row('ARRAY',name,{array:{fitType:'FIXED_COUNT',count:2,useRelativeOffset:true,relativeOffset:[1,0,0],useConstantOffset:false,constantOffset:[0,0,0]}})
const bevel=row('BEVEL','Native Bevel',{bevel:{width:.1,segments:1,clampOverlap:true,affect:'EDGES',offsetType:'OFFSET',limitMethod:'ANGLE',angleLimit:30,
 edgeWeight:'bevel_weight_edge',vertexWeight:'bevel_weight_vert',vertexGroup:'',profileType:'SUPERELLIPSE',profile:.5,hardenNormals:false,markSeam:false,markSharp:false}})
const mirror=row('MIRROR','Web X Mirror',{mirror:{axes:[true,false,false],bisect:[false,false,false],flip:[false,false,false],clipping:true,merge:true,mergeDistance:.001,bisectDistance:.001}})
const boolean=row('BOOLEAN','Web Boolean',{operand:'Cutter',solver:'EXACT',operation:'DIFFERENCE'})
test('Partition follows first native stack occurrence; duplicates and unknown types never generate synthetic editing panels',()=>{
 const empty=layout.partitionModifierPanels([])
 assert.equal(empty.existing.length,0);assert.equal(empty.more.length,11);assert.equal(empty.more[0],'BOOLEAN')
 const stack=[row('CLOTH'),bevel,array('A'),row('BEVEL','Sibling'),boolean,mirror]
 const result=layout.partitionModifierPanels(stack)
 assert.deepEqual(result.existing,['BEVEL','ARRAY','BOOLEAN','MIRROR'])
 assert.equal(result.existing.length+result.more.length,11)
 assert.equal(new Set([...result.existing,...result.more]).size,11)
 assert.equal(layout.missingModifierPanel(stack,'BOOLEAN'),false)
 assert.equal(layout.missingModifierPanel(stack,'SUBSURF'),true)
 assert.equal(layout.missingModifierPanel(stack,'CLOTH'),false)
 assert.equal(layout.partitionModifierPanels(result.existing.concat(result.more).map(k=>row(k))).more.length,0)
 assert.match(addLogic.modifierReason({kind:'BOOLEAN',op:null},null),/更多添加／布尔设置/)
})
const mockWindow={innerWidth:900,innerHeight:700,addEventListener(){},removeEventListener(){}}
const mockDoc={activeElement:null,addEventListener(){},removeEventListener(){},querySelector(){return null}}
const numberField=Vue.defineComponent({props:['label','modelValue','disabled'],emits:['update:modelValue'],setup(p,{expose}){
 expose({draftValid:true})
 return ()=>Vue.h('input',{'aria-label':p.label,type:'number',disabled:p.disabled,value:p.modelValue})
}})
const modules={}
async function loadComponent(path){
 if(modules[path])return modules[path]
 const url=new URL(path,root)
 const {descriptor,errors}=parse(await readFile(url,'utf8'));assert.deepEqual(errors,[])
 const content=compileScript(descriptor,{id:path,inlineTemplate:true}).content
 const args={window:mockWindow,document:mockDoc},chunks=[]
 for(const n of babelParse(content,{sourceType:'module'}).program.body){
  if(n.type==='ImportDeclaration'){
   const key=n.source.value
   let lib=null
   if(key==='vue')lib=Vue
   else if(key.endsWith('/NumberField.vue'))lib={default:numberField}
   else if(key.endsWith('.mjs'))lib=await import(new URL(key,url))
   assert.ok(lib,'unknown SFC dependency '+key)
   for(const spec of n.specifiers)args[spec.local.name]=spec.type==='ImportDefaultSpecifier'?lib.default:lib[spec.imported.name]
  }else if(n.type==='ExportDefaultDeclaration')chunks.push('return '+content.slice(n.declaration.start,n.declaration.end))
  else chunks.push(content.slice(n.start,n.end))
 }
 return modules[path]=new Function(...Object.keys(args),chunks.join('\n'))(...Object.values(args))
}
const panelFiles={ModifierControlLayout:'ui-07/ModifierControlLayout.vue',ModifierAddMenu:'ui-07/ModifierAddMenu.vue',ModifierStackPanel:'mod-16/ModifierStackPanel.vue',
 PlanarDecimatePanel:'mod-12/PlanarDecimatePanel.vue',EdgeSplitPanel:'mod-11/EdgeSplitPanel.vue',WeldPanel:'mod-10/WeldPanel.vue',
 TriangulatePanel:'mod-08/TriangulatePanel.vue',SubdivisionPanel:'mod-07/SubdivisionPanel.vue',ArrayPanel:'mod-06/ArrayPanel.vue',BevelPanel:'mod-05/BevelPanel.vue'}
const components={}
for(const [name,file] of Object.entries(panelFiles))components[name]=await loadComponent('src/modules/'+file)
const blockStart=source.indexOf('<TabsContent value="mods" class="content">'),blockEnd=source.indexOf('</TabsContent>',blockStart)
assert.ok(blockStart>=0&&blockEnd>blockStart)
const tab=source.slice(source.indexOf('>',blockStart)+1,blockEnd)
const render=new Function('Vue',compile('<div class="content">'+tab+'</div>',{mode:'function',prefixIdentifiers:true}).code)(Vue)
const program=babelParse(js,{sourceType:'module'}).program.body
function appModel(t){
 const ref=Vue.ref,calls=[],state=ref({revision:4,mesh:{name:'Cube',modifierInfo:[],count:[8,12,6],modifierStackOrderBlock:'仅支持特定排序'}})
 const args={...addLogic,...layout,ref,computed:Vue.computed,watch:Vue.watch,shallowRef:Vue.shallowRef,
  name:ref('Cube'),vertexGroupDocumentEpoch:ref(1),state,mesh:Vue.computed(()=>state.value.mesh),
  canSolidify:ref(true),writable:ref(true),modelLocked:ref(false),display:ref('object'),propTab:ref('mods'),mirror:ref(true),
  vp:{hasGrab:()=>false},tool:ref('select'),insetActive:ref(false),extrudeActive:ref(false),
  slideVertexActive:ref(false),duplicateElementsActive:ref(false),duplicatePlacement:ref(null),regionPending:ref(false),
  meshContextOpen:ref(false),opSearchOpen:ref(false),globalThis:{document:mockDoc},
  setDisplay(v){args.display.value=v},edit:(op,data)=>calls.push({op,data}),addSolidify:()=>calls.push({op:'solidify',data:{method:'add'}}),
  moveModifierStack:p=>calls.push({op:'move',data:p}),canSwapStackPair:ref(false),openStackPair:()=>calls.push({preview:'stack-pair'}),
  solidifyDraft:ref(null),selectedSolidify:ref(null),solidifyId:ref(''),validSolidifyDraft:ref(true),solidifyPatch:ref({}),
  solidifyThickness:ref(null),solidifyOffset:ref(null),solidifyContext:ref('x'),saveSolidify:()=>calls.push({op:'solidify-update'}),
  mirrorDetails:ref(false),mirrorId:ref(''),mirrorDraft:ref({...mirror.mirror}),mirrorTogglable:ref(null),
  canChangeMirrorVisibility:ref(false),changeMirrorVisibility:k=>calls.push({op:'mirror-visibility',k}),
  readMirror:id=>calls.push({readMirror:id}),commitMirror:()=>calls.push({op:'mirror-configure'}),
  mirrorMergeField:ref(null),mirrorBisectField:ref(null),mirrorDistanceContext:ref('x'),mirrorDistanceDragMax:()=>1,
  mirrorDraftValid:ref(true),canMoveSelectedMirror:ref(false),currentMirrorIndex:ref(0),mirrorStack:ref([]),
  moveSelectedMirror:k=>calls.push({op:'mirror-move',k}),canBakeMirror:ref(false),openBakeMirror:()=>calls.push({preview:'mirror-bake'}),
  operand:ref(''),boolOp:ref('DIFFERENCE'),operands:ref([{name:'Cutter'}]),showCutter:ref(true),
  boolInspectState:ref(''),boolInspect:ref(null),boundsLabels:{},checks:[],boolPreviewDialog:ref(false),boolPreviewDraft:ref(null),
  savedCutter:ref(null),canOpenSavedCutter:ref(false),openSavedCutter:()=>calls.push({op:'cutter-open'}),
  canChangeBooleanVisibility:ref(false),changeBooleanVisibility:k=>calls.push({op:'boolean-visibility',k}),
  boolApplied:ref(false),boolCounts:ref(null),canBakeBoolean:ref(false),openBakeBoolean:()=>calls.push({preview:'boolean-bake'})
 }
 const names=['modifierAddLiveState','modifierAddState','acceptModifierAdd','modifierMoreOpen','revealModifierControls',
  'bevelModifiers','arrayModifiers','planarDecimateModifiers','edgeSplitModifiers','weldModifiers','triangulateModifiers',
  'subdivisionModifiers','solidifyOptions','mirrorOptions','webBool','boolReadOnlyOkay','openBoolPreview','boolean',
  'writeBevel','writeArray','writePlanarDecimate','writeEdgeSplit','writeWeldModifier','writeTriangulate','writeSubdivision']
 const selected=program.filter(n=>names.includes(n.id?.name)||n.declarations?.some(d=>names.includes(d.id?.name))||
  n.expression?.callee?.name==='watch'&&js.slice(n.start,n.end).includes('modifierMoreOpen.value=false'))
 const effect=Vue.effectScope();t.after(()=>effect.stop())
 const model=effect.run(()=>new Function(...Object.keys(args),selected.map(n=>js.slice(n.start,n.end)).join('\n')+'\nreturn {'+names.join(',')+'}')(...Object.values(args)))
 const ctx={...args,...model}
 // A real native snapshot would be accepted by the App after the request.
 function publish(stack,extra={}){state.value={revision:state.value.revision+1,mesh:{...state.value.mesh,modifierInfo:stack,...extra}}}
 return {ctx,calls,publish}
}
function elem(tag,text=''){
 const listeners=new Map(),n={tag,tagName:tag.toUpperCase(),text,props:{},children:[],parent:null,style:{},checked:false,selected:false,
  addEventListener(k,f){const rows=listeners.get(k)||[];rows.push(f);listeners.set(k,rows)},
  removeEventListener(k,f){listeners.set(k,(listeners.get(k)||[]).filter(x=>x!==f))},
  focus(){mockDoc.activeElement=this},scrollIntoView(){},getBoundingClientRect(){return {left:750,right:840,top:100,bottom:125}},
  contains(other){return other===this||this.children.some(c=>c.contains(other))},
  dispatch(k,extra={}){const e={target:this,currentTarget:this,preventDefault(){},stopPropagation(){},...extra};for(const f of listeners.get(k)||[])f(e);this.props['on'+k[0].toUpperCase()+k.slice(1)]?.(e)}
 }
 Object.defineProperties(n,{value:{get(){return this.props.value??(tag==='option'?txt(this):'')},set(v){this.props.value=v}},
  options:{get(){return walk(this,c=>c.tag==='option')}},
  selectedIndex:{get(){return this.options.findIndex(c=>c.selected)},set(i){this.options.forEach((o,j)=>{o.selected=j===i})}},
  multiple:{get(){return this.props.multiple===true}}})
 return n
}
const detach=n=>{if(n.parent){n.parent.children.splice(n.parent.children.indexOf(n),1);n.parent=null}}
const walk=(n,p)=>[...(p(n)?[n]:[]),...n.children.flatMap(c=>walk(c,p))]
const txt=n=>n.tag==='#comment'?'':n.text+n.children.map(txt).join('')
function mount(t){
 const {ctx,calls,publish}=appModel(t)
 const main=elem('root'),body=elem('body'),renderer=Vue.createRenderer({createElement:elem,createText:s=>elem('#text',s),createComment:s=>elem('#comment',s),
  setElementText(n,s){n.text=s;n.children=[]},setText(n,s){n.text=s},patchProp(n,k,_,v){n.props[k]=v;if(k==='type')n.type=v},
  remove:detach,parentNode:n=>n.parent,nextSibling:n=>n.parent?.children[n.parent.children.indexOf(n)+1]??null,querySelector:()=>body,
  insert(n,p,a){detach(n);n.parent=p;const i=a?p.children.indexOf(a):-1;if(i<0)p.children.push(n);else p.children.splice(i,0,n)}})
 const app=renderer.createApp({setup:()=>ctx,render})
 for(const [n,c] of Object.entries(components))app.component(n,c)
 app.component('MirrorNumberField',numberField);app.component('Icon',Vue.defineComponent({render(){return Vue.h('span')}}))
 app.mount(main);t.after(()=>app.unmount())
 const find=(p,node=main)=>walk(node,p)[0]
 const button=(label,node=main)=>find(n=>n.tag==='button'&&txt(n).trim().includes(label),node)
 const toggle=()=>find(n=>n.props.class?.includes?.('modifier-more-toggle'))
 const more=()=>find(n=>n.props['aria-label']==='更多添加与专用设置')
 const present=()=>find(n=>n.props['aria-label']==='已有修改器设置')
 const select=label=>find(n=>n.tag==='select'&&n.props['aria-label']===label)
 return {ctx,calls,publish,main,body,button,toggle,more,present,select,find}
}
test('Real Vue actual App modifier tab starts compact; Add menu writes existing native op once; editor appears only with actual snapshot',async(t)=>{
 const a=mount(t)
 assert.ok(a.button('添加修改器…'))
 assert.match(txt(a.main),/当前没有修改器/)
 assert.match(txt(a.toggle()),/更多添加／布尔设置（11）/)
 assert.equal(a.toggle().props['aria-expanded'],false);assert.equal(a.more().props.hidden,true)
 assert.equal(a.toggle().props['aria-controls'],a.more().props.id)
 assert.equal(a.button('添加阵列修改器'),undefined);assert.equal(a.button('添加倒角修改器'),undefined)
 await a.button('添加修改器…').props.onClick();await Vue.nextTick()
 const bool=a.button('Boolean',a.body);assert.equal(bool.props['aria-disabled'],'true')
 bool.props.onClick();assert.equal(a.calls.length,0)
 a.button('Bevel',a.body).props.onClick();await Vue.nextTick()
 assert.deepEqual(a.calls,[{op:'bevel_modifier',data:{method:'add'}}])
 assert.equal(a.present(),undefined)
 a.publish([bevel]);await Vue.nextTick()
 assert.match(txt(a.present()),/倒角 Bevel/);assert.equal(a.select('倒角修改器').props.value,'Native Bevel')
 assert.match(txt(a.toggle()),/（10）/);assert.equal(a.toggle().props['aria-expanded'],false)
 assert.equal(a.button('添加阵列修改器'),undefined)
})
test('Existing Array panels follow native order and preserve native selection when expanding other controls; preview reason and disabled fieldsets remain',async(t)=>{
 const a=mount(t),a1=array('Array one'),a2=array('Array two')
 a.publish([a1,bevel,a2,row('CLOTH','Cloth native')],{arrayPreviewBlock:'原生预览超限'});await Vue.nextTick()
 assert.deepEqual(walk(a.present(),n=>n.tag==='h4').map(txt),['阵列 Array','倒角 Bevel'])
 assert.match(txt(a.main),/Cloth native/);assert.doesNotMatch(txt(a.present()),/Cloth native/)
 assert.match(txt(a.present()),/原生预览超限，视口显示原始网格/)
 const choice=a.select('阵列修改器');choice.props.onChange({target:{value:'Array two'}});await Vue.nextTick()
 assert.equal(choice.props.value,'Array two')
 a.toggle().props.onClick();await Vue.nextTick()
 assert.equal(a.toggle().props['aria-expanded'],true);assert.equal(a.more().props.hidden,false)
 assert.match(txt(a.more()),/布尔 EXACT/);assert.doesNotMatch(txt(a.more()),/添加阵列修改器/)
 assert.equal(a.select('阵列修改器'),choice);assert.equal(choice.props.value,'Array two')
 a.toggle().props.onClick();await Vue.nextTick();assert.equal(a.select('阵列修改器'),choice)
 const liveLabel=walk(a.present(),n=>n.tag==='label'&&txt(n)==='阵列视口启用')[0]
 const live=walk(liveLabel,n=>n.tag==='input')[0]
 live.checked=false;live.dispatch('change');await Vue.nextTick()
 assert.equal(a.button('写入阵列参数').props.disabled,false)
 a.button('写入阵列参数').props.onClick()
 assert.deepEqual(a.calls,[{op:'array_modifier',data:{method:'update',modifier:'Array two',settings:{showViewport:false}}}])
 a.ctx.canSolidify.value=false;a.ctx.writable.value=false;await Vue.nextTick()
 assert.ok(walk(a.present(),n=>n.tag==='fieldset').every(n=>n.props.disabled===true))
 assert.equal(a.button('写入阵列参数').props.disabled,true)
 assert.equal(a.button('写入倒角参数').props.disabled,true)
 await a.button('添加修改器…').props.onClick();await Vue.nextTick()
 assert.equal(a.button('Array',a.body).props['aria-disabled'],'true')
 a.button('Array',a.body).props.onClick()
 assert.equal(a.calls.length,1)
})
test('Expanded actual legacy controls preserve Boolean cutter selection, preview without write, configuration and visibility of saved native pair',async(t)=>{
 const a=mount(t);a.toggle().props.onClick();await Vue.nextTick()
 assert.equal(a.button('只读布尔预览').props.disabled,true);assert.equal(a.button('保存布尔修改器').props.disabled,true)
 const picker=a.select('布尔操作对象');picker.selectedIndex=1;picker.dispatch('change');await Vue.nextTick()
 assert.equal(a.ctx.operand.value,'Cutter');assert.equal(a.button('只读布尔预览').props.disabled,false)
 a.button('只读布尔预览').props.onClick();assert.equal(a.ctx.boolPreviewDialog.value,true)
 assert.equal(a.ctx.boolPreviewDraft.value.operand,'Cutter');assert.equal(a.calls.length,0)
 a.ctx.boolPreviewDialog.value=false
 a.button('保存布尔修改器').props.onClick()
 assert.deepEqual(a.calls,[{op:'boolean',data:{method:'configure',operand:'Cutter',operation:'DIFFERENCE'}}])
 assert.equal(a.present(),undefined) // no optimistic native card
 a.publish([mirror,boolean]);a.ctx.canSwapStackPair.value=true;await Vue.nextTick()
 assert.deepEqual(walk(a.present(),n=>n.tag==='h4').map(txt),['镜像','布尔 EXACT'])
 assert.equal(a.select('布尔操作对象').selectedIndex,1)
 assert.equal(a.toggle().props['aria-expanded'],true);assert.doesNotMatch(txt(a.more()),/保存布尔修改器/)
 a.toggle().props.onClick();await Vue.nextTick()
 assert.ok(a.button('预览调换镜像与布尔顺序…'));a.button('预览调换镜像与布尔顺序…').props.onClick()
 assert.deepEqual(a.calls.at(-1),{preview:'stack-pair'})
 assert.ok(a.button('镜像参数'));assert.ok(a.button('只读布尔预览'))
})
test('Actual F3 navigational callback reopens absent Mirror/Boolean settings; document or object switch collapses only disclosure',async(t)=>{
 const a=mount(t)
 const f3Mirror=js.match(/add\('mirror','镜像参数'[^]*?\n\s*(\(\)=>\{[^\n]+\})\)/)?.[1]
 const f3Bool=js.match(/add\('bool','只读布尔预览'[^]*?\n\s*(\(\)=>\{[^\n]+\})\)/)?.[1]
 assert.ok(f3Mirror);assert.ok(f3Bool)
 const args=a.ctx,run=op=>new Function(...Object.keys(args),'return '+op)(...Object.values(args))()
 run(f3Mirror);await Vue.nextTick();assert.equal(a.ctx.mirrorDetails.value,true);assert.equal(a.toggle().props['aria-expanded'],true)
 assert.ok(a.button('提交镜像参数'))
 a.ctx.name.value='Other';await Vue.nextTick();assert.equal(a.toggle().props['aria-expanded'],false)
 a.ctx.operand.value='Cutter';run(f3Bool);await Vue.nextTick()
 assert.equal(a.toggle().props['aria-expanded'],true);assert.equal(a.ctx.boolPreviewDialog.value,true)
 a.ctx.vertexGroupDocumentEpoch.value++;await Vue.nextTick();assert.equal(a.toggle().props['aria-expanded'],false)
 assert.equal(a.calls.length,0)
})

test('All eleven modifier controls remain accessible, imported non-planar Decimate/other Boolean remain listed but not falsely editable',async(t)=>{
 const a=mount(t);a.toggle().props.onClick();await Vue.nextTick()
 for(const label of ['保存布尔修改器','X 镜像','添加阵列修改器','添加倒角修改器','添加平面简化修改器','添加拆边修改器',
  '添加螺旋修改器','添加实体化','添加细分曲面修改器','添加三角化修改器','添加焊接修改器'])assert.ok(a.button(label,a.more()),label)
 a.button('添加焊接修改器',a.more()).props.onClick()
 assert.deepEqual(a.calls,[{op:'weld_modifier',data:{method:'add'}}])
 a.publish([row('DECIMATE','Imported collapse'),row('BOOLEAN','Imported bool',{solver:'FAST',operation:'UNION'})]);await Vue.nextTick()
 assert.match(txt(a.present()),/已有其他模式的简化修改器/)
 assert.match(txt(a.present()),/其他原生布尔仍保留/)
 assert.equal(a.button('添加平面简化修改器',a.present()).props.disabled,true)
 assert.equal(a.select('平面简化修改器'),undefined)
 assert.equal(a.button('应用至网格…',a.present()),undefined)
 assert.deepEqual(walk(a.present(),n=>n.tag==='h4').map(txt),['平面简化 Planar Decimate','布尔 EXACT'])
 assert.equal(a.calls.length,1)
})
