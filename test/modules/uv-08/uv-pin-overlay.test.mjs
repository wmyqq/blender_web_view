import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createRequire} from 'node:module'
import test from 'node:test'
import * as pins from '../../../src/modules/uv-01/uv-pins.mjs'
import {screenUvPinDotsOptimized} from '../../../src/modules/uv-10/uv-pin-project.mjs'
import * as reader from '../../../src/modules/uv-01/uv-view.mjs'

const root=new URL('../../../',import.meta.url)
const src=new URL('src/modules/uv-01/',root)
const require=createRequire(new URL('package.json',root))
const {parse,compileScript,compileTemplate,compileStyle}=require('@vue/compiler-sfc')
const candidate=fs.readFileSync(new URL('UvViewer.vue',src),'utf8')
const descriptor=parse(candidate,{filename:'UvViewer.vue'}).descriptor
const faces=[[3,2,1],[1,3,4]]
const a={id:0,uv:[[0,0],[.6,0],[.6,.6]]}
const b={id:1,uv:[[.6,.6],[.6,0],[1,1]]}
const pinnedA={...a,pinned:[false,false,true]}
const pinnedB={...b,pinned:[true,false,true]}

test('old exact shape unchanged; flags follow native face order and overlapping loops retain true count',()=>{
  const legacy={faces:[a,b]}
  assert.deepEqual(reader.readUvGeometry(legacy,faces,[]),{visible:[a,b],bounds:{minU:0,minV:0,maxU:1,maxV:1}})
  const geometry=reader.readUvGeometry({faces:[pinnedB,pinnedA]},faces,[])
  assert.deepEqual(geometry.visible,[pinnedB,pinnedA])
  assert.deepEqual(pins.collectUvPinCorners(geometry),[[.6,.6],[1,1],[.6,.6]])
  const absoluteZero=reader.readUvGeometry({faces:[{...a,pinned:[false,false,false]},b]},faces,[])
  assert.deepEqual(pins.collectUvPinCorners(absoluteZero),[])
  assert.deepEqual(reader.readUvGeometry({faces:[pinnedA]},faces,[1]).visible,[pinnedA])
  assert.deepEqual(reader.readUvGeometry({faces:[pinnedB]},null,null,2).visible,[pinnedB])
})

test('optional flags present only as exact-length bool arrays; malformed optional flag payload is rejected',()=>{
  const hole=[true,,true]
  for(const pinned of [true,{},[1,0,1],[true,'false',false],[true,false],null,undefined,hole,[true,false,false,false]])
    assert.equal(reader.readUvGeometry({faces:[{...a,pinned},b]},faces,[]),null)
  assert.equal(reader.readUvGeometry({faces:[pinnedA,pinnedB]},faces,[1]),null)
})

test('optional warning survives with readable geometric boundaries; invalid and contradictory warnings rejected',()=>{
  const pinWarning='当前图层的固定点数据无法读取。'
  const readable=reader.readUvGeometry({faces:[a,b],pinWarning},faces,[])
  assert.deepEqual(readable,{visible:[a,b],bounds:{minU:0,minV:0,maxU:1,maxV:1},pinWarning})
  assert.deepEqual(pins.collectUvPinCorners(readable),[])
  for(const value of [null,false,3,'','   ',[],undefined])
    assert.equal(reader.readUvGeometry({faces:[a,b],pinWarning:value},faces,[]),null)
  assert.equal(reader.readUvGeometry({faces:[pinnedA,b],pinWarning},faces,[]),null)
})

test('screen dots retain actual anchor, coalesce one 4px cell and exact overlaps, cull offscreen, then differ under zoom',()=>{
  const view={width:80,height:80,u:0,v:0,scale:10,fitScale:10}
  const corners=[[0,0],[0,0],[.05,.05],[1,0],[30,30],[3.99,0],[4.3,0]]
  assert.deepEqual(pins.screenUvPinDots(corners,view,reader.projectUv),
    [[40,40],[40.5,39.5],[50,40],[79.9,40],[83,40]])
  const zoom=reader.zoomUv(view,2)
  assert.deepEqual(pins.screenUvPinDots(corners,zoom,reader.projectUv),[[40,40],[41,39],[60,40]])
})

test('actual proposed SFC compiles and Canvas code shows pins with no selection, reuses cache, merges markers, then clears old map/undo',()=>{
  const script=compileScript(descriptor,{id:'uv-08-pin-overlay'})
  const template=compileTemplate({id:'uv-08-pin-overlay',filename:'UvViewer.vue',source:descriptor.template.content,
    compilerOptions:{bindingMetadata:script.bindings}})
  const styles=compileStyle({id:'uv-08-pin-overlay',filename:'UvViewer.vue',source:descriptor.styles[0].content,scoped:true})
  assert.deepEqual(template.errors,[])
  assert.deepEqual(styles.errors,[])
  assert(template.code.includes('geometry?.pinWarning')&&template.code.includes('pinnedCount'))

  class FakePath{
    constructor(){this.arcs=[]}
    moveTo(){}
    lineTo(){}
    closePath(){}
    arc(...args){this.arcs.push(args)}
  }
  const props={selectedFaceIds:[],geometry:reader.readUvGeometry({faces:[pinnedA,pinnedB]},faces,[])}
  const ctx={
    fills:[],
    setTransform(){},clearRect(){this.fills=[]},
    fill(path){if(path)this.fills.push({color:this.fillStyle,path})},
    stroke(){},
  }
  const noOp=()=>{}
  const run=new Function('givenProps','ctx','Path2D','api',
    'const {defineProps,defineEmits,computed,ref,shallowRef,watch,onMounted,onBeforeUnmount,requestAnimationFrame,fitUv,panUv,projectUv,zoomUv,collectUvPinCorners,screenUvPinDotsOptimized,UV_PIN_DOT_RADIUS}=api;\n'+
    descriptor.scriptSetup.content.replace(/^import.*$/gm,'')+
    "\nwidth=300;height=230;dpr=2;surface.value={};selection.value={getContext:()=>ctx};\n"+
    "return {setGeometry(){buildGeometry();fit();drawOverlay()},setSelection(){buildSelection();drawOverlay()},zoom(){zoom(2);drawOverlay()},count:()=>pinnedCount.value}",
  )
  const mounted=run(props,ctx,FakePath,{...reader,...pins,screenUvPinDotsOptimized,defineProps:()=>props,defineEmits:()=>noOp,
    ref:value=>({value}),shallowRef:value=>({value}),computed:fn=>({get value(){return fn()}}),watch:noOp,onMounted:noOp,onBeforeUnmount:noOp,requestAnimationFrame:()=>1})
  const marker=()=>ctx.fills.find(({color})=>color==='#ff5485')?.path
  mounted.setGeometry()
  assert.equal(mounted.count(),3)
  const first=marker()
  assert(first)
  assert.equal(first.arcs.length,2)
  props.selectedFaceIds=[0]
  mounted.setSelection()
  assert.deepEqual(ctx.fills.map(({color})=>color),['#ffaa592c','#ff5485'])
  assert.equal(marker(),first)
  mounted.zoom()
  assert.notEqual(marker(),first)
  props.geometry=null
  mounted.setGeometry()
  assert.equal(mounted.count(),0);assert.equal(marker(),undefined)
  props.geometry=reader.readUvGeometry({faces:[a,b]},faces,[])
  mounted.setGeometry()
  assert.equal(mounted.count(),0);assert.equal(marker(),undefined)
  props.geometry=reader.readUvGeometry({faces:[pinnedA,b]},faces,[])
  mounted.setGeometry()
  assert.equal(mounted.count(),1)
  assert.equal(marker().arcs.length,1)
})
