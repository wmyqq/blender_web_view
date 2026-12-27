<script setup>
import {computed,onBeforeUnmount,onMounted,ref,shallowRef,watch} from 'vue'
import {fitUv,panUv,projectUv,zoomUv} from './uv-view.mjs'
import {collectUvPinCorners,UV_PIN_DOT_RADIUS} from './uv-pins.mjs'
import {screenUvPinDotsOptimized} from '../uv-10/uv-pin-project.mjs'

const props=defineProps({
  maps:{type:Array,default:()=>[]},
  activeMap:{type:String,default:null},
  map:{type:String,default:null},
  geometry:{type:Object,default:null},
  selectedFaceIds:{type:Array,default:()=>[]},
  viewKey:{type:[String,Number],default:''},
  loading:Boolean,
  editableSurface:Boolean,
  closable:{type:Boolean,default:true},
  block:{type:String,default:null},
  error:{type:String,default:null},
  renderMap:{type:String,default:null},
  cloneMap:{type:String,default:null},
  resetEnabled:Boolean,
  resetReason:{type:String,default:null},
  pinEnabled:Boolean,
  pinReason:{type:String,default:null},
  renameEnabled:Boolean,
  renameReason:{type:String,default:null},
  averageEnabled:Boolean,
  averageReason:{type:String,default:null},
  packEnabled:Boolean,
  packReason:{type:String,default:null},
  activateEnabled:Boolean,
  activateReason:{type:String,default:null},
  createEnabled:Boolean,
  createReason:{type:String,default:null},
  unwrapEnabled:Boolean,
  unwrapReason:{type:String,default:null},
})
const emit=defineEmits(['map','close','unwrap','create','activate','pack','average','rename','pin','reset'])
const surface=ref(null), backdrop=ref(null), selection=ref(null)
const surfaceView=shallowRef(null)
const selectedCount=ref(0), pinnedCount=ref(0), hasView=ref(false)
const canUnwrap=computed(()=>props.unwrapEnabled&&!props.unwrapReason&&!props.block&&!props.error&&!props.loading&&
  !!props.map&&props.map===props.activeMap&&!!props.geometry&&selectedCount.value>0)
const unwrapTitle=computed(()=>canUnwrap.value?'Unwrap：确认后，展开原生活动图层中的所选面。':
  props.unwrapReason??props.block??(!props.activeMap||props.map!==props.activeMap?'只可展开原生活动 UV 图层。':
    props.error?'无法读取活动 UV 图层。':props.loading||!props.geometry?'活动 UV 图层尚未读取。':
      !selectedCount.value?'请先在 3D 视口选择要展开的面。':'当前状态不能展开 UV。'))
const BASE=1, OVERLAY=2, BOTH=BASE|OVERLAY, FILL_LIMIT=192
let width=0, height=0, dpr=1, view=null, panning=null, observer=null
let animation=0, dirty=0, customView=false
let originU=0, originV=0, basePath=null, selectedPath=null, fillPaths=[]
let selectedDots=[], baseDot=null, rows=new Map()
let pinCorners=[], pinPath=null, pinPathView=null

function appendFace(path,uv){
  path.moveTo(uv[0][0]-originU,uv[0][1]-originV)
  for(let i=1;i<uv.length;i++)path.lineTo(uv[i][0]-originU,uv[i][1]-originV)
  path.closePath()
}
const collapsed=uv=>uv.every(([u,v])=>u===uv[0][0]&&v===uv[0][1])

function buildGeometry(){
  if(!surface.value)return
  rows=new Map()
  basePath=new Path2D()
  const bounds=props.geometry?.bounds
  originU=bounds?bounds.minU/2+bounds.maxU/2:0
  originV=bounds?bounds.minV/2+bounds.maxV/2:0
  baseDot=bounds&&bounds.minU===bounds.maxU&&bounds.minV===bounds.maxV?[originU,originV]:null
  for(const row of props.geometry?.visible??[]){
    rows.set(row.id,row.uv)
    appendFace(basePath,row.uv)
  }
  pinCorners=collectUvPinCorners(props.geometry)
  pinnedCount.value=pinCorners.length
  pinPath=null;pinPathView=null
  buildSelection()
  redraw(BASE)
}
function buildSelection(){
  if(!surface.value)return
  selectedPath=new Path2D()
  fillPaths=[]
  selectedDots=[]
  const ids=new Set(props.selectedFaceIds.filter(id=>rows.has(id)))
  selectedCount.value=ids.size
  for(const id of ids){
    const uv=rows.get(id)
    appendFace(selectedPath,uv)
    if(ids.size<=FILL_LIMIT){
      const fill=new Path2D()
      appendFace(fill,uv)
      fillPaths.push(fill)
      if(collapsed(uv))selectedDots.push(uv[0])
    }
  }
  redraw(OVERLAY)
}
function redraw(layers=BOTH){
  surfaceView.value=view
  dirty|=layers
  if(animation||!surface.value)return
  animation=requestAnimationFrame(()=>{
    animation=0
    const frame=dirty
    dirty=0
    if(!view)return
    if(frame&BASE)drawBase()
    if(frame&OVERLAY)drawOverlay()
  })
}
function context(canvas){
  const ctx=canvas?.getContext('2d')
  if(!ctx)return null
  ctx.setTransform(dpr,0,0,dpr,0,0)
  ctx.clearRect(0,0,width,height)
  return ctx
}
function pathTransform(ctx){
  const [x,y]=projectUv(view,originU,originV)
  const scale=view.scale*dpr
  ctx.setTransform(scale,0,0,-scale,x*dpr,y*dpr)
}
function dot(ctx,[u,v],color,radius){
  const [x,y]=projectUv(view,u,v)
  ctx.setTransform(dpr,0,0,dpr,0,0)
  ctx.fillStyle=color
  ctx.beginPath()
  ctx.arc(x,y,radius,0,Math.PI*2)
  ctx.fill()
}
function drawBase(){
  const ctx=context(backdrop.value)
  if(!ctx)return
  ctx.fillStyle='#242529'
  ctx.fillRect(0,0,width,height)
  const [left,top]=projectUv(view,0,1),[right,bottom]=projectUv(view,1,0)
  const tileWidth=right-left,tileHeight=bottom-top
  if(tileWidth>0&&tileHeight>0&&right>=0&&left<=width&&bottom>=0&&top<=height){
    ctx.fillStyle='#292c31'
    ctx.fillRect(left,top,tileWidth,tileHeight)
    if(tileWidth>=64){
      ctx.strokeStyle='#383b43'
      ctx.beginPath()
      for(let i=1;i<8;i++){
        const x=left+tileWidth*i/8,y=top+tileHeight*i/8
        ctx.moveTo(x,top);ctx.lineTo(x,bottom)
        ctx.moveTo(left,y);ctx.lineTo(right,y)
      }
      ctx.stroke()
    }
    ctx.strokeStyle='#767d88'
    ctx.strokeRect(left,top,tileWidth,tileHeight)
  }
  if(basePath){
    pathTransform(ctx)
    ctx.lineWidth=1/view.scale
    ctx.strokeStyle='#a8aeb9'
    ctx.stroke(basePath)
  }
  if(baseDot)dot(ctx,baseDot,'#a8aeb9',2.2)
}
function drawPinMarkers(ctx){
  if(!pinCorners.length)return
  if(pinPathView!==view){
    pinPath=new Path2D()
    for(const [x,y] of screenUvPinDotsOptimized(pinCorners,view)){
      pinPath.moveTo(x+UV_PIN_DOT_RADIUS,y)
      pinPath.arc(x,y,UV_PIN_DOT_RADIUS,0,Math.PI*2)
    }
    pinPathView=view
  }
  ctx.setTransform(dpr,0,0,dpr,0,0)
  ctx.lineWidth=1.3
  ctx.strokeStyle='#211520'
  ctx.fillStyle='#ff5485'
  ctx.stroke(pinPath)
  ctx.fill(pinPath)
}
function drawOverlay(){
  const ctx=context(selection.value)
  if(!ctx)return
  if(selectedPath&&selectedCount.value){
    pathTransform(ctx)
    ctx.lineWidth=1.8/view.scale
    ctx.strokeStyle='#ffaa59'
    ctx.fillStyle='#ffaa592c'
    for(const path of fillPaths)ctx.fill(path)
    ctx.stroke(selectedPath)
    for(const point of selectedDots)dot(ctx,point,'#ffaa59',3)
  }
  drawPinMarkers(ctx)
}
function fit(){
  customView=false
  view=fitUv(props.geometry?.bounds,width,height)
  hasView.value=!!view
  redraw()
}
function measure(){
  if(!surface.value)return
  const bounds=surface.value.getBoundingClientRect()
  const density=Math.min(window.devicePixelRatio||1,2)
  if(bounds.width===width&&bounds.height===height&&density===dpr)return
  width=bounds.width
  height=bounds.height
  dpr=density
  for(const canvas of [backdrop.value,selection.value])if(canvas){
    canvas.width=Math.max(1,Math.ceil(width*dpr))
    canvas.height=Math.max(1,Math.ceil(height*dpr))
  }
  const previous=view,next=fitUv(props.geometry?.bounds,width,height)
  view=next&&previous&&customView?{...next,u:previous.u,v:previous.v,scale:next.fitScale*previous.scale/previous.fitScale}:next
  hasView.value=!!view
  redraw()
}
function zoom(factor,x,y){
  if(!view)return
  customView=true
  view=zoomUv(view,factor,x,y)
  redraw()
}
function wheel(event){
  if(!view||event.ctrlKey||event.metaKey||!event.deltaY)return
  event.preventDefault()
  const rect=surface.value.getBoundingClientRect()
  const distance=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?height:1)
  zoom(Math.exp(-Math.max(-600,Math.min(600,distance))*.002),event.clientX-rect.left,event.clientY-rect.top)
}
function pointerDown(event){
  if(event.button!==1||!view||panning)return
  event.preventDefault()
  surface.value.focus({preventScroll:true})
  surface.value.setPointerCapture(event.pointerId)
  panning={id:event.pointerId,x:event.clientX,y:event.clientY}
}
function pointerMove(event){
  if(!view||panning?.id!==event.pointerId)return
  customView=true
  view=panUv(view,event.clientX-panning.x,event.clientY-panning.y)
  panning={id:event.pointerId,x:event.clientX,y:event.clientY}
  redraw()
}
function pointerEnd(event){
  if(panning?.id!==event.pointerId)return
  panning=null
  if(surface.value?.hasPointerCapture(event.pointerId))surface.value.releasePointerCapture(event.pointerId)
}
function key(event){
  if(event.ctrlKey||event.metaKey||event.altKey||event.isComposing)return
  if(event.key==='Home')fit()
  else if(event.key==='+'||event.key==='=')zoom(1.25)
  else if(event.key==='-')zoom(1/1.25)
  else return
  event.preventDefault()
  event.stopPropagation()
}
function chooseMap(event){
  const name=event.target.value
  if(name!==props.map&&props.maps.includes(name))emit('map',name)
}
function openUnwrap(){if(canUnwrap.value)emit('unwrap')}
watch(()=>props.viewKey,fit)
watch(()=>props.geometry,()=>{buildGeometry();if(!customView)fit()})
watch(()=>props.selectedFaceIds,buildSelection)
onMounted(()=>{
  observer=new ResizeObserver(measure)
  observer.observe(surface.value)
  window.addEventListener('resize',measure)
  measure()
  buildGeometry()
})
onBeforeUnmount(()=>{
  observer?.disconnect()
  window.removeEventListener('resize',measure)
  if(animation)cancelAnimationFrame(animation)
})
</script>

<template>
  <section class="uv-viewer" data-ui-region="uv-plane" aria-label="UV 查看器">
    <header class="uv-viewer-bar">
      <strong title="UV Viewer：查看现有原生 UV 图层；新建、设置活动层与展开须单独确认">{{closable?'UV 查看器':'UV 编辑器'}}</strong>
      <select aria-label="UV 图层" title="UV Map：切换仅影响网页查看" :value="map??''"
        :disabled="!!block||!maps.length" @change="chooseMap">
        <option v-if="map===null" value="" disabled>{{maps.length?'选择图层':'无 UV 图层'}}</option>
        <option v-for="name in maps" :key="name" :value="name" :title="name">「{{name}}」{{name===activeMap?' · 编辑':''}}{{name===renderMap?' · 渲染':''}}{{name===cloneMap?' · 克隆':''}}</option>
      </select>
      <span :title="createReason??'显式创建原生 UV 图层'"><button type="button" aria-label="新建 UV 图层" :disabled="!createEnabled" @click="emit('create')">＋ 新建…</button></span>
      <span :title="activateReason??'将当前浏览图层设为 Blender 活动编辑图层'"><button type="button" aria-label="将查看层设为活动编辑 UV" :disabled="!activateEnabled" @click="emit('activate')">设为活动…</button></span>
      <button type="button" aria-label="适配 UV" title="Frame All：适配 UV 和 0–1 区域（Home）"
        :disabled="!hasView" @click="fit">适配</button>
      <button type="button" aria-label="缩小 UV" :disabled="!hasView" @click="zoom(1/1.25)">−</button>
      <button type="button" aria-label="放大 UV" :disabled="!hasView" @click="zoom(1.25)">+</button>
      <span :title="unwrapTitle">
        <button type="button" :title="unwrapTitle" :disabled="!canUnwrap" @click="openUnwrap">展开所选面…</button>
      </span>
      <span :title="resetReason??'将明确3D所选面重置为各面原生默认UV布局'"><button type="button" aria-label="重置所选面 UV" :disabled="!resetEnabled" @click="emit('reset')">重置 UV…</button></span>
      <span :title="pinReason??'固定明确3D选面的活动UV角点'"><button type="button" aria-label="固定所选面 UV" :disabled="!pinEnabled" @click="emit('pin',true)">固定…</button></span>
      <span :title="pinReason??'取消固定明确3D选面的活动UV角点'"><button type="button" aria-label="取消固定所选面 UV" :disabled="!pinEnabled" @click="emit('pin',false)">取消固定…</button></span>
      <span :title="packReason??'打包整个原生活动图层，不限选面'"><button type="button" aria-label="打包活动 UV 图层" :disabled="!packEnabled" @click="emit('pack')">打包 UV…</button></span>
      <span :title="renameReason??'重命名当前查看的原生 UV 图层'"><button type="button" aria-label="重命名查看的 UV 图层" :disabled="!renameEnabled" @click="emit('rename')">重命名 UV…</button></span>
      <span :title="averageReason??'统一活动UV岛比例，不自动打包'"><button type="button" aria-label="统一活动 UV 岛比例" :disabled="!averageEnabled" @click="emit('average')">统一岛比例…</button></span>
      <button v-if="closable" type="button" aria-label="关闭 UV 查看器" @click="emit('close')">关闭</button>
    </header>
    <div ref="surface" class="uv-viewer-surface" tabindex="0" aria-label="UV 平面。滚轮缩放，中键拖动，Home 适配。"
      @wheel="wheel" @keydown="key" @pointerdown="pointerDown" @pointermove="pointerMove" @pointerup="pointerEnd"
      @pointercancel="pointerEnd" @lostpointercapture="pointerEnd">
      <canvas ref="backdrop" aria-hidden="true"/>
      <canvas ref="selection" aria-hidden="true"/>
      <slot name="surface-overlay" :view="surfaceView"/>
      <p v-if="block" class="uv-viewer-status" role="status">{{block}}</p>
      <p v-else-if="error" class="uv-viewer-status" role="status">无法读取 UV：{{error}}</p>
      <p v-else-if="loading" class="uv-viewer-status" role="status">正在读取 UV 图层…</p>
      <p v-else-if="!maps.length" class="uv-viewer-status" role="status">当前网格没有 UV 图层。</p>
      <p v-else-if="!map" class="uv-viewer-status" role="status">请选择现有 UV 图层。</p>
      <p v-else-if="!geometry" class="uv-viewer-status" role="status">此 UV 图层尚未读取。</p>
      <p v-else-if="geometry&&!geometry.visible.length" class="uv-viewer-status" role="status">此 UV 图层没有可查看的面。</p>
      <span class="uv-viewer-axes" aria-hidden="true">U →　V ↑</span>
    </div>
    <footer class="uv-viewer-footer">{{editableSurface?"选择/预览不写入，确认后编辑":"浏览不写入"}} · {{selectedCount}} 个选面 <span v-if="pinnedCount" class="uv-pin-legend" title="原生 UV 固定角点；同位置的标记可能重合"><i aria-hidden="true"/> {{pinnedCount}} 个固定角点</span> <span v-if="activeMap!==null">· 活动：<code>{{activeMap}}</code></span><p v-if="geometry?.pinWarning" class="uv-pin-warning" role="status">{{geometry.pinWarning}}</p></footer>
  </section>
</template>

<style scoped>
.uv-viewer { display:flex; flex-direction:column; height:100%; min-height:0; min-width:0; color:#eee; background:#26272a; }
.uv-viewer-bar { display:flex; flex-wrap:wrap; gap:4px; align-items:center; padding:4px; min-width:0; border-bottom:1px solid #3c3d44; }
.uv-viewer-bar select { flex:1 1 6em; min-width:0; max-width:100%; }
.uv-viewer-surface { flex:1; min-height:0; min-width:0; position:relative; overflow:hidden; overscroll-behavior:contain; outline:none; }
.uv-viewer-surface:focus-visible { outline:1px solid #79a9e6; outline-offset:-1px; }
.uv-viewer-surface canvas { display:block; position:absolute; inset:0; width:100%; height:100%; pointer-events:none; }
.uv-viewer-status { position:absolute; inset:auto 8px 18px; margin:0; padding:6px; text-align:center; color:#eee; background:#26272aeb; pointer-events:none; }
.uv-viewer-axes { position:absolute; left:8px; top:6px; color:#bbb; font-size:11px; pointer-events:none; }
.uv-viewer-footer { padding:4px; color:#c4c7cf; font-size:11px; overflow-wrap:anywhere; border-top:1px solid #3c3d44; }
.uv-viewer-footer code { white-space:pre-wrap; }
.uv-pin-legend i { display:inline-block; width:.55em; height:.55em; border-radius:50%; background:#ff5485; }
.uv-pin-warning { margin:.25em 0 0; color:#f5bc96; }
</style>
