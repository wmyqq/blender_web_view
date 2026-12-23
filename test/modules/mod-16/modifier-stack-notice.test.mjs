import assert from 'node:assert/strict'
import test from 'node:test'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import * as logic from '../../../src/modules/mod-16/modifier-stack.mjs'
const require=createRequire(new URL('../../../package.json',import.meta.url))
const Vue=require('vue')
const {parse,compileScript,babelParse}=require('@vue/compiler-sfc')
const descriptor=parse(await readFile(new URL('../../../src/modules/mod-16/ModifierStackPanel.vue',import.meta.url),'utf8')).descriptor
const content=compileScript(descriptor,{id:'mod16-notice',inlineTemplate:true}).content
const args={},chunks=[]
// Execute the actual SFC compiler output. No stubs for template/setup or Vue.
for(const n of babelParse(content,{sourceType:'module'}).program.body){
  if(n.type==='ImportDeclaration'){
    const source=n.source.value==='vue'?Vue:n.source.value==='./modifier-stack.mjs'?logic:null
    assert.ok(source,n.source.value)
    for(const spec of n.specifiers){
      assert.equal(spec.type,'ImportSpecifier')
      args[spec.local.name]=source[spec.imported.name]
    }
  }else if(n.type==='ExportDefaultDeclaration')chunks.push('return '+content.slice(n.declaration.start,n.declaration.end))
  else chunks.push(content.slice(n.start,n.end))
}
const Component=new Function(...Object.keys(args),chunks.join('\n'))(...Object.values(args))
const elem=(tag,text='')=>({tag,text,props:{},children:[],parent:null})
const detach=n=>{if(n.parent){n.parent.children.splice(n.parent.children.indexOf(n),1);n.parent=null}}
const walk=(n,p)=>[...(p(n)?[n]:[]),...n.children.flatMap(c=>walk(c,p))]
const text=n=>n.tag==='#comment'?'':n.text+n.children.map(text).join('')
const row=(kind,name=kind,showViewport=true)=>({kind,name,showViewport})
const PAIR_ONLY='此操作仅支持恰好一个阵列与一个细分曲面，且两者均在视口启用'
const array=row('ARRAY','Original Array'),subdiv=row('SUBSURF','Native Subdivision')
function mount(patch={}){
  const props=Vue.reactive({options:[array,subdiv],objectName:'Model',revision:2,disabled:false,block:null,...patch})
  const root=elem('root'),moves=[],renderer=Vue.createRenderer({
    createElement:elem,createText:t=>elem('#text',t),createComment:t=>elem('#comment',t),
    setElementText(n,t){n.text=t;n.children=[]},setText(n,t){n.text=t},patchProp(n,k,_,v){n.props[k]=v},remove:detach,
    parentNode:n=>n.parent,nextSibling:n=>n.parent?.children[n.parent.children.indexOf(n)+1]??null,
    insert(n,p,a){detach(n);n.parent=p;const i=a?p.children.indexOf(a):-1;if(i<0)p.children.push(n);else p.children.splice(i,0,n)}
  })
  const app=renderer.createApp({setup:()=>()=>Vue.h(Component,{...props,onMove:x=>moves.push(x)})})
  app.mount(root)
  return {root,props,moves,dispose:()=>app.unmount(),
    notice:()=>walk(root,n=>n.props.role==='status')[0],
    radios:()=>walk(root,n=>n.tag==='input'),
    up:()=>walk(root,n=>n.tag==='button'&&n.props['aria-label']==='上移修改器')[0],
    down:()=>walk(root,n=>n.tag==='button'&&n.props['aria-label']==='下移修改器')[0]}
}
test('Actual Vue single Bevel/Mirror/Boolean shows no reorder target, not a misleading read-only or pair requirement',async()=>{
  const a=mount({options:[row('BEVEL')],block:PAIR_ONLY})
  try{
    for(const kind of ['BEVEL','MIRROR','BOOLEAN','ARRAY','SUBSURF']){
      a.props.options=[row(kind)];await Vue.nextTick()
      assert.match(text(a.notice()),/仅有一个修改器，无其他项可调换/)
      assert.doesNotMatch(text(a.notice()),/只读|阵列与一个细分曲面/)
      assert.equal(a.up().props.disabled,true)
      assert.equal(a.down().props.disabled,true)
      assert.equal(a.up().props['aria-describedby'],a.notice().props.id)
      assert.equal(a.down().props['aria-describedby'],a.notice().props.id)
      assert.equal(a.radios()[0].props.disabled,false)
      a.down().props.onClick()
    }
    assert.equal(a.moves.length,0)
  }finally{a.dispose()}
})
test('Actual Vue multi stack exact native reorder reason remains scoped; specialized Mirror and Boolean guidance is conditional',async()=>{
  const a=mount({options:[row('MIRROR'),array],block:PAIR_ONLY})
  try{
    assert.match(text(a.notice()),/此处排序不可用/)
    assert.ok(text(a.notice()).includes(PAIR_ONLY))
    assert.match(text(a.notice()),/仅针对本列表的上移／下移/)
    assert.match(text(a.notice()),/镜像与布尔的专用操作/)
    assert.match(text(a.notice()),/各修改器参数请按下方对应控件的状态操作/)
    assert.doesNotMatch(text(a.notice()),/只读/)
    assert.equal(a.up().props.disabled,true);assert.equal(a.down().props.disabled,true)
    a.props.options=[row('BEVEL'),row('SOLIDIFY')]
    await Vue.nextTick()
    assert.ok(text(a.notice()).includes(PAIR_ONLY))
    assert.doesNotMatch(text(a.notice()),/镜像与布尔/)
    a.props.options=[array,subdiv];a.props.block='预览超出预算'
    await Vue.nextTick()
    assert.match(text(a.notice()),/此处排序不可用：预览超出预算/)
    a.props.block=null;a.props.disabled=true;await Vue.nextTick()
    assert.equal(text(a.notice()).trim(),'此处排序当前不可用。')
    assert.equal(a.up().props.disabled,true);assert.equal(a.down().props.disabled,true)
    a.props.options=[];await Vue.nextTick()
    assert.equal(a.notice(),undefined)
    assert.match(text(a.root),/当前没有修改器/)
    assert.equal(a.up(),undefined)
  }finally{a.dispose()}
})
test('Actual Vue valid native pair retains move payload, selection, boundaries and stale blocked request rejection',async()=>{
  const a=mount()
  try{
    assert.equal(a.notice(),undefined)
    assert.equal(a.up().props.disabled,true);assert.equal(a.down().props.disabled,false)
    assert.equal(a.down().props['aria-describedby'],undefined)
    const stale=a.down().props.onClick
    a.props.revision=3;a.props.block='预览超出预算';await Vue.nextTick()
    stale();assert.equal(a.moves.length,0)
    a.props.block=null;await Vue.nextTick()
    a.down().props.onClick()
    assert.deepEqual(a.moves,[{modifier:array.name,order:[array.name,subdiv.name],direction:'DOWN'}])
    a.props.options=[subdiv,array];a.props.revision=4;await Vue.nextTick()
    assert.equal(a.radios()[1].props.checked,true)
    assert.equal(a.up().props.disabled,false);assert.equal(a.down().props.disabled,true)
    a.up().props.onClick()
    assert.deepEqual(a.moves[1],{modifier:array.name,order:[subdiv.name,array.name],direction:'UP'})
  }finally{a.dispose()}
})
