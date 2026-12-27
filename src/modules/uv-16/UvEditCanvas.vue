<script setup>
import {computed,nextTick,onBeforeUnmount,onMounted,ref,shallowRef,watch,watchEffect} from 'vue'
import {projectUv} from '../uv-01/uv-view.mjs'
import {
  allUvElements,buildUvSelectionTopology,changeUvSelection,
  pickUvElement,remapUvSelectionKeys,uvSelectionCorners,uvSelectionPivot,
} from './uv-selection.mjs'
import {captureUvTransform,previewUvTransform} from './uv-transform.mjs'

const props=defineProps({
  view:{type:Object,default:null},
  geometry:{type:Object,default:null},
  baseFaces:{type:Array,default:null},
  edges:{type:Array,default:null},
  seamEdges:{type:Array,default:null},
  object:{type:String,default:null},
  revision:{type:Number,default:null},
  epoch:{type:Number,default:null},
  uvMap:{type:String,default:null},
  activeMap:{type:String,default:null},
  enabled:Boolean,
  busy:Boolean,
})
const emit=defineEmits(['command','history'])

const root=ref(null),surface=ref(null),canvas=ref(null)
const mode=ref('vertex'),selected=shallowRef([])
const gesture=shallowRef(null),preview=shallowRef(null),axis=ref(null)
const snap=ref(false),submitted=ref(false)
const message=ref('')
const options=[['vertex','点'],['edge','边'],['island','岛']]
const tools=[['G','移动'],['R','旋转'],['S','缩放']]
const snapSteps={translate:.1,rotate:Math.PI/12,scale:.1}
const kinds={G:'移动',R:'旋转',S:'缩放'}
const phase=computed(()=>gesture.value?.capture.kind??null)

const source=()=>[props.enabled,props.object,props.revision,props.epoch,props.uvMap,props.activeMap,
  props.geometry,props.baseFaces,props.edges,props.seamEdges]
const editable=computed(()=>props.enabled&&typeof props.object==='string'&&!!props.object&&
  Number.isSafeInteger(props.revision)&&props.revision>=0&&Number.isSafeInteger(props.epoch)&&props.epoch>=0&&
  !!props.uvMap&&props.uvMap===props.activeMap&&!!props.geometry?.visible?.length&&!!props.baseFaces)
const topology=computed(()=>{
  if(!editable.value)return null
  // Mark Seam is only an unwrap hint until the actual UV endpoints split.
  return buildUvSelectionTopology(props.geometry.visible,props.baseFaces)
})
const available=computed(()=>!!topology.value&&!!props.view)
const ready=computed(()=>available.value&&!props.busy&&!submitted.value)
const cornerCount=computed(()=>topology.value?uvSelectionCorners(topology.value,mode.value,selected.value).length:0)
const selectionLabel=computed(()=>options.find(([key])=>key===mode.value)?.[1])
const controlsLabel=computed(()=>{
  if(!available.value)return ''
  if(props.busy||submitted.value)return '等待原生 UV 操作完成'
  if(phase.value){
    const constraint=axis.value? ' · '+(axis.value==='X'?'U':'V'):''
    const value=preview.value?.delta??preview.value?.scale
    const amount=value?value.map(n=>n.toFixed(3)).join(', '):
      typeof preview.value?.angle==='number'?(preview.value.angle*180/Math.PI).toFixed(1)+'°':''
    const invalid=!preview.value?' · 无有效预览':''
    return kinds[phase.value]+constraint+(amount?' · '+amount:'')+invalid+' · Enter 确认 / Esc 取消'
  }
  return message.value||'已选 '+selected.value.length+' '+selectionLabel.value+' · '+cornerCount.value+' 角点'
})
const canApply=computed(()=>ready.value&&!!preview.value&&!preview.value.noop)

let lastPointer=null,lastHit=null,ownReceipt=null
let frame=0
function invalidate(note=''){
  gesture.value=null
  preview.value=null
  axis.value=null
  message.value=note
}
function resetSelection(){
  invalidate('')
  selected.value=[]
  lastPointer=null
  lastHit=null
}
const sameCommandScope=receipt=>!!receipt&&receipt.object===props.object&&receipt.epoch===props.epoch&&
  receipt.map===props.uvMap&&receipt.map===props.activeMap
const sameCorner=(a,b)=>a?.face===b?.face&&a?.corner===b?.corner
const refKey=(face,corner)=>face+':'+corner
function restoreOwnSelection(){
  const receipt=ownReceipt
  if(!receipt)return
  if(!sameCommandScope(receipt)||!Number.isSafeInteger(props.revision)||
      props.revision<receipt.revision||props.revision>receipt.revision+1){
    ownReceipt=null
    return
  }
  // The app clears the old UV reply and refetches matching data after save.
  if(props.revision!==receipt.revision+1||!ready.value||props.geometry===receipt.geometry)return
  ownReceipt=null
  if(mode.value!==receipt.mode)return
  const expected=receipt.expected
  const beforeRows=new Map(receipt.geometry.visible.map(row=>[row.id,row]))
  const afterRows=props.geometry.visible
  if(beforeRows.size!==afterRows.length||!afterRows.every(({id,uv})=>{
    const old=beforeRows.get(id)?.uv
    return old?.length===uv.length&&uv.every((point,corner)=>{
      const target=expected.get(refKey(id,corner))
      const previous=old[corner]
      return point.every((value,axis)=>Math.fround(value)===(target?target[axis]:Math.fround(previous[axis])))
    })
  }))return
  const keys=remapUvSelectionKeys(topology.value,mode.value,receipt.keys)
  const resolved=uvSelectionCorners(topology.value,mode.value,keys)
  if(resolved.length!==receipt.corners.length||!resolved.every((corner,i)=>sameCorner(corner,receipt.corners[i])))return
  selected.value=keys
  if(receipt.focus)nextTick(()=>{
    const focus=document.activeElement
    if(sameCommandScope(receipt)&&props.revision===receipt.revision+1&&
        (focus===document.body||root.value?.contains(focus)))focusSurface()
  })
}
watch(source,()=>{
  resetSelection()
  if(ownReceipt&&!sameCommandScope(ownReceipt))ownReceipt=null
},{flush:'sync'})
watch([ready,()=>props.revision,()=>props.geometry,topology],restoreOwnSelection,{flush:'post'})
watch(()=>[props.object,props.revision,props.epoch,props.uvMap],()=>{submitted.value=false},{flush:'sync'})
watch(()=>props.view,()=>{
  lastPointer=null
  lastHit=null
  if(gesture.value)invalidate('视图已变化，预览已取消')
},{flush:'sync'})
watch(()=>props.busy,(busy)=>{
  if(busy)invalidate('')
  else submitted.value=false
},{flush:'sync'})

function validSession(session=gesture.value){
  if(!session||!ready.value||props.view!==session.view||topology.value!==session.topology)return false
  return source().every((item,index)=>item===session.source[index])
}
function focusSurface(){surface.value?.focus({preventScroll:true})}
function coordinates(event){
  const rect=surface.value?.getBoundingClientRect()
  if(!rect)return null
  const x=event.clientX-rect.left,y=event.clientY-rect.top
  return Number.isFinite(x)&&Number.isFinite(y)?[x,y]:null
}
function selectMode(next){
  if(!ready.value||phase.value)return
  if(next!==mode.value){mode.value=next;selected.value=[];lastHit=null;message.value=''}
  focusSurface()
}
function selectAll(){
  if(!ready.value||phase.value)return
  selected.value=allUvElements(topology.value,mode.value)
  message.value=''
  focusSurface()
}
function start(kind,{fromToolbar=false}={}){
  if(!ready.value||gesture.value||!cornerCount.value)return
  const view=props.view
  const pivot=uvSelectionPivot(topology.value,mode.value,selected.value)
  if(!pivot)return
  const [px,py]=projectUv(view,...pivot)
  const fallback=kind==='G'?[px,py]:[px+(px<=view.width/2?24:-24),py+(py<=view.height/2?24:-24)]
  let initial=(!fromToolbar&&lastPointer)||fallback
  if(kind!=='G'&&Math.hypot(initial[0]-px,initial[1]-py)<4)initial=fallback
  const capture=captureUvTransform({kind,topology:topology.value,mode:mode.value,keys:selected.value,view,x:initial[0],y:initial[1]})
  if(!capture){message.value='所选角点超出可编辑范围';return}
  const session={capture,topology:topology.value,view,source:source(),position:initial,fromToolbar}
  gesture.value=session
  message.value=''
  if(fromToolbar)preview.value=previewUvTransform(capture,...initial)
  else update(initial)
  focusSurface()
}
function update(point){
  const session=gesture.value
  if(!validSession(session)){if(session)invalidate('UV 数据已变化，预览已取消');return}
  // For a button start, the first move over the canvas anchors the gesture.
  if(session.fromToolbar){
    const [px,py]=projectUv(session.view,...session.capture.pivot)
    const atPivot=session.capture.kind!=='G'&&Math.hypot(point[0]-px,point[1]-py)<4
    if(!atPivot){
      const recapture=captureUvTransform({kind:session.capture.kind,topology:session.topology,
        mode:mode.value,keys:selected.value,view:session.view,x:point[0],y:point[1]})
      if(recapture){session.capture=recapture;session.fromToolbar=false}
    }
    if(session.fromToolbar)return
  }
  session.position=point
  let capture=session.capture,position=point
  if(capture.kind==='S'&&axis.value){
    const index=axis.value==='X'?0:1
    if(Math.abs(capture.radial[index])*session.view.scale<.5){
      // A pointer aligned with the other axis has no denominator. Shift
      // both samples by the same CSS distance, yielding an identity start
      // while allowing pixel movement on the newly constrained axis.
      const initial=[...capture.pointer]
      position=[...point]
      initial[index]+=24
      position[index]+=24
      capture=captureUvTransform({kind:'S',topology:session.topology,mode:mode.value,keys:selected.value,
        view:session.view,x:initial[0],y:initial[1]})
    }
  }
  preview.value=previewUvTransform(capture,...position,{axis:axis.value,snap:snap.value?snapSteps:false})
}
function apply(){
  const session=gesture.value,current=preview.value
  if(!validSession(session)){if(session)invalidate('UV 数据已变化，未提交');return}
  if(!current)return
  if(current.noop){invalidate('UV 坐标没有变化');return}
  const {kind,pivot,corners}=current
  const data={uvMap:props.uvMap,corners,pivot,kind}
  if(kind==='G')data.delta=current.delta
  else if(kind==='R')data.angle=current.angle
  else if(kind==='S')data.scale=current.scale
  else return
  const payload={op:'uv_transform_selected',object:props.object,revision:props.revision,data}
  ownReceipt={object:props.object,epoch:props.epoch,map:props.uvMap,revision:props.revision,geometry:props.geometry,
    keys:[...selected.value],mode:mode.value,corners,
    expected:new Map(current.updates.map(({face,corner,uv})=>[refKey(face,corner),uv])),
    focus:!!root.value?.contains(document.activeElement)}
  submitted.value=true
  invalidate('')
  emit('command',payload,props.epoch)
}
function constrain(next){
  if(!gesture.value||phase.value==='R')return
  axis.value=axis.value===next?null:next
  if(!gesture.value.fromToolbar)update(gesture.value.position)
}
function setSnap(value){
  snap.value=value
  if(gesture.value&&!gesture.value.fromToolbar)update(gesture.value.position)
}
function pointerDown(event){
  if(event.button!==0&&event.button!==2)return
  if(!available.value)return
  event.stopPropagation()
  event.preventDefault()
  focusSurface()
  const point=coordinates(event)
  if(!point)return
  lastPointer=point
  if(event.button===2){
    if(gesture.value)invalidate('已取消 UV 变换')
    return
  }
  if(!ready.value)return
  if(gesture.value){
    update(point)
    apply()
    return
  }
  const again=!event.shiftKey&&lastHit&&Math.hypot(point[0]-lastHit.point[0],point[1]-lastHit.point[1])<=2
  const hit=pickUvElement(topology.value,mode.value,props.view,...point,7,{cycleAfter:again?lastHit.key:null})
  lastHit=hit&&!event.shiftKey?{point,key:hit}:null
  selected.value=changeUvSelection(topology.value,mode.value,selected.value,hit,{toggle:event.shiftKey})
  message.value=''
}
function pointerMove(event){
  if(event.buttons&4)return
  const point=coordinates(event)
  if(!point)return
  lastPointer=point
  if(gesture.value)update(point)
}
function focusOut(event){
  if(gesture.value&&(!event.relatedTarget||!root.value?.contains(event.relatedTarget)))
    invalidate('焦点已离开 UV 视口，预览已取消')
}
function documentFocus(event){
  if(ownReceipt&&event.target!==document.body&&!root.value?.contains(event.target))ownReceipt.focus=false
}
function key(event){
  if(!available.value||event.isComposing)return
  if(event.altKey){
    if(event.target!==surface.value||event.key.toUpperCase()!=='A'||event.ctrlKey||event.metaKey)return
    event.preventDefault();event.stopPropagation()
    if(ready.value&&!gesture.value){selected.value=[];lastHit=null;message.value=''}
    return
  }
  const press=event.key.toUpperCase()
  if(event.ctrlKey||event.metaKey){
    if(press!=='Z')return
    event.preventDefault()
    event.stopPropagation()
    if(event.repeat)return
    if(gesture.value){invalidate('已取消 UV 变换');focusSurface()}
    else if(ready.value)emit('history',event.shiftKey?'redo':'undo')
    return
  }
  const onSurface=event.target===surface.value
  const modal=!!gesture.value
  if(!(onSurface&&['A','G','R','S'].includes(press))&&
      !(modal&&(press==='ESCAPE'||onSurface&&['ENTER','X','Y'].includes(press))))return
  event.preventDefault()
  event.stopPropagation()
  if(event.repeat||!ready.value)return
  if(press==='ESCAPE'){invalidate('已取消 UV 变换');focusSurface()}
  else if(press==='ENTER')apply()
  else if(press==='X'||press==='Y')constrain(press)
  else if(press==='A')selectAll()
  else start(press)
}
function noContext(event){if(available.value){event.preventDefault();event.stopPropagation()}}
function paint(currentView,currentTopology,currentKeys,currentMode,currentPreview,element){
  const density=Math.min(window.devicePixelRatio||1,2)
  const width=Math.max(1,Math.ceil(currentView.width*density)),height=Math.max(1,Math.ceil(currentView.height*density))
  if(element.width!==width)element.width=width
  if(element.height!==height)element.height=height
  const ctx=element.getContext('2d')
  if(!ctx)return
  ctx.setTransform(density,0,0,density,0,0)
  ctx.clearRect(0,0,currentView.width,currentView.height)
  const project=uv=>projectUv(currentView,...uv)
  const updates=new Map((currentPreview?.updates??[]).map(row=>[refKey(row.face,row.corner),row.uv]))
  const renderPoint=point=>updates.get(refKey(point.corners[0].face,point.corners[0].corner))??point.uv
  const polygons=(points,closed)=>{
    if(!points.length)return
    ctx.moveTo(...project(points[0]))
    for(let i=1;i<points.length;i++)ctx.lineTo(...project(points[i]))
    if(closed)ctx.closePath()
  }
  const dot=(uv,radius)=>{
    const [x,y]=project(uv)
    ctx.moveTo(x+radius,y)
    ctx.arc(x,y,radius,0,Math.PI*2)
  }
  const color=currentPreview&&!currentPreview.noop?'#75d8ff':'#ffae63'
  const keys=new Set(currentKeys)
  if(updates.size&&!currentPreview.noop){
    ctx.beginPath()
    for(const row of props.geometry.visible){
      if(row.uv.some((_,corner)=>updates.has(refKey(row.id,corner))))polygons(row.uv.map((uv,corner)=>updates.get(refKey(row.id,corner))??uv),true)
    }
    ctx.strokeStyle='#75d8ffc4'
    ctx.lineWidth=1.25
    ctx.stroke()
  }
  if(currentMode==='vertex'){
    ctx.beginPath()
    for(const point of currentTopology.points)if(!keys.has(point.key))dot(point.uv,2)
    ctx.fillStyle='#b7becb'
    ctx.fill()
    ctx.beginPath()
    for(const point of currentTopology.points)if(keys.has(point.key))dot(renderPoint(point),4)
    ctx.strokeStyle='#262529';ctx.lineWidth=1.35;ctx.stroke()
    ctx.fillStyle=color
    ctx.fill()
  }else if(currentMode==='edge'){
    const points=new Map(currentTopology.points.map(item=>[item.key,item]))
    ctx.beginPath()
    for(const edge of currentTopology.edges)if(keys.has(edge.key))polygons(edge.pointKeys.map(key=>renderPoint(points.get(key))),false)
    ctx.strokeStyle=color
    ctx.lineWidth=2.5
    ctx.stroke()
  }else{
    const islands=currentTopology.islands.filter(island=>keys.has(island.key))
    ctx.strokeStyle=color
    ctx.fillStyle=currentPreview&&!currentPreview.noop?'#75d8ff2b':'#ffae6325'
    ctx.lineWidth=1.7
    for(const island of islands)for(const {id,uv} of island.polygons){
      ctx.beginPath()
      polygons(uv.map((point,corner)=>updates.get(refKey(id,corner))??point),true)
      ctx.fill();ctx.stroke()
    }
  }
  if(currentPreview){
    const [x,y]=project(currentPreview.pivot)
    ctx.beginPath();ctx.moveTo(x-6,y);ctx.lineTo(x+6,y);ctx.moveTo(x,y-6);ctx.lineTo(x,y+6)
    ctx.lineWidth=1.3;ctx.strokeStyle='#eaf8ff';ctx.stroke()
  }
}
watchEffect(()=>{
  const currentView=props.view,currentTopology=topology.value,currentKeys=selected.value,
    currentMode=mode.value,currentPreview=preview.value,element=canvas.value
  if(frame)cancelAnimationFrame(frame)
  frame=0
  if(currentView&&currentTopology&&element)
    frame=requestAnimationFrame(()=>{frame=0;paint(currentView,currentTopology,currentKeys,currentMode,currentPreview,element)})
},{flush:'post'})
onMounted(()=>{
  document.addEventListener('focusin',documentFocus)
  document.addEventListener('pointerdown',documentFocus,true)
})
onBeforeUnmount(()=>{
  if(frame)cancelAnimationFrame(frame)
  document.removeEventListener('focusin',documentFocus)
  document.removeEventListener('pointerdown',documentFocus,true)
})
</script>

<template>
  <div v-if="available" ref="root" class="uv-edit" data-uv-editor @keydown="key" @focusout="focusOut">
    <div ref="surface" class="uv-edit-surface" tabindex="0"
      aria-label="UV 编辑平面：左键选择，Shift 多选，A 全选，G 移动，R 旋转，S 缩放，X 或 Y 锁轴，左键或 Enter 确认，Esc 取消"
      :data-selection-mode="mode" :data-selected="selected.length" :data-preview="phase??''"
      @pointerdown="pointerDown" @pointermove="pointerMove" @pointercancel="invalidate('已取消 UV 变换')" @contextmenu="noContext">
      <canvas ref="canvas" aria-hidden="true"/>
    </div>
    <div class="uv-edit-tools" role="group" aria-label="UV 选择和变换工具">
      <div class="uv-edit-group" role="group" aria-label="UV 选择模式">
        <button v-for="[key,label] in options" :key="key" type="button" :aria-label="'UV '+label+'选择'"
          :aria-pressed="mode===key" :disabled="!ready||!!phase" @click="selectMode(key)">{{label}}</button>
        <button type="button" aria-label="全选 UV" title="全选 (A)；取消全选 (Alt+A)" :disabled="!ready||!!phase" @click="selectAll">A</button>
      </div>
      <div class="uv-edit-group" role="group" aria-label="UV 变换方式">
        <button v-for="[key,label] in tools" :key="key" type="button" :aria-label="'UV '+label"
          :aria-pressed="phase===key" :title="label+' ('+key+')'" :disabled="!ready||!cornerCount||!!phase"
          @click="start(key,{fromToolbar:true})">{{key}}</button>
        <button type="button" aria-label="步进吸附" :aria-pressed="snap"
          title="步进吸附：移动 0.1 UV、旋转 15°、缩放 0.1"
          :disabled="!ready" @click="setSnap(!snap);focusSurface()">吸附</button>
      </div>
      <div v-if="phase" class="uv-edit-group" role="group" aria-label="当前 UV 变换">
        <button v-if="phase!=='R'" type="button" aria-label="锁定 U 轴" :aria-pressed="axis==='X'"
          title="沿 U 轴 (X)" @click="constrain('X');focusSurface()">U</button>
        <button v-if="phase!=='R'" type="button" aria-label="锁定 V 轴" :aria-pressed="axis==='Y'"
          title="沿 V 轴 (Y)" @click="constrain('Y');focusSurface()">V</button>
        <button type="button" class="uv-edit-apply" :disabled="!canApply" @click="apply();focusSurface()">确认</button>
        <button type="button" @click="invalidate('已取消 UV 变换');focusSurface()">取消</button>
      </div>
    </div>
    <p class="uv-edit-status" role="status" aria-live="off">{{controlsLabel}}</p>
  </div>
</template>

<style scoped>
.uv-edit { position:absolute; inset:0; pointer-events:none; }
.uv-edit-surface { position:absolute; inset:0; outline:none; pointer-events:auto; cursor:crosshair; }
.uv-edit-surface:focus-visible { outline:1px solid #79a9e6; outline-offset:-1px; }
.uv-edit-surface canvas { display:block; width:100%; height:100%; pointer-events:none; }
.uv-edit-tools { position:absolute; right:4px; top:4px; left:58px; display:flex; align-items:flex-start;
  justify-content:flex-end; flex-wrap:wrap; gap:3px; font-size:11px; }
.uv-edit-group { display:flex; gap:1px; background:#202126e8; border:1px solid #44464c; border-radius:4px;
  padding:2px; max-width:100%; flex-wrap:wrap; pointer-events:auto; }
.uv-edit-tools button { min-width:20px; min-height:21px; padding:0 3px; color:#e9ebf0; font-size:11px;
  background:#38393e; border:1px solid #51535b; border-radius:2px; cursor:pointer; white-space:nowrap; }
.uv-edit-tools button[aria-pressed="true"],.uv-edit-tools .uv-edit-apply:not(:disabled) { background:#31516c; border-color:#5b93bf; }
.uv-edit-tools button:disabled { opacity:.5; cursor:default; }
.uv-edit-status { position:absolute; inset:auto 4px 4px; margin:0; padding:2px 4px; max-width:max-content;
  font-size:11px; overflow-wrap:anywhere; color:#e7eaf2; background:#242529e8; border-radius:3px; }
</style>
