<script setup>
import {computed,nextTick,onBeforeUnmount,ref,shallowRef} from 'vue'
import {objectContextRows,objectContextOriginRows,objectContextSnapRows,objectContextAllowed,objectContextOriginAllowed,objectContextSnapAllowed,stepObjectContextRow} from './object-context.mjs'
import {volumeOpenSelector,observeVolumePortals,createVolumeRmbBridge} from '../core-25-origin-to-volume/volume-portal-guard.mjs'
import {visibleViewport,fitPopup,fitMenuPair} from '../ui-05/add-menu.mjs'
const emit=defineEmits(['choose','cancel'])
const session=shallowRef(null),main=ref(null),origin=ref(null),layer=ref(null)
const active=ref(null),activeOrigin=ref(null),submenu=ref(null),compact=ref(false)
const subOpen=computed(()=>submenu.value!==null)
const subRows=computed(()=>submenu.value==='SNAP'?objectContextSnapRows:objectContextOriginRows)
const subTitle=computed(()=>submenu.value==='SNAP'?'吸附 Snap':'设置原点 Set Origin')
const bounds=shallowRef(null),position=shallowRef(null),originPosition=shallowRef(null)
let observer=null,generation=0,layoutGeneration=0,volumeObserver=null,volumeChoice=null,volumeBridge=null
const volumeBlocked=ref(false)
const primaryWidth=360,secondaryWidth=300
const rows=computed(()=>objectContextRows(session.value?.scope))
const maskStyle=computed(()=>bounds.value?Object.fromEntries(['left','top','width','height'].map(k=>[k,bounds.value[k]+'px'])):{})
// Apply the eventual clamped width before measuring height; bilingual labels
// can wrap to additional lines in short/narrow viewport panels.
const popupStyle=(p,preferred)=>p?{left:p.x+'px',top:p.y+'px',width:p.width+'px',maxHeight:p.maxHeight+'px'}:
 {visibility:'hidden',width:(bounds.value?Math.min(preferred,bounds.value.width-8):preferred)+'px'}
const mainStyle=computed(()=>popupStyle(position.value,primaryWidth)),originStyle=computed(()=>popupStyle(originPosition.value,secondaryWidth))
const enabled=kind=>!!session.value?.allowed.includes(kind)
const subAllowed=computed(()=>submenu.value==='SNAP'?session.value?.snapAllowed??[]:submenu.value==='SET_ORIGIN'?(session.value?.originAllowed??[]).filter(k=>k!=='ORIGIN_CENTER_OF_VOLUME'||!volumeBlocked.value):[])
const originEnabled=kind=>submenu.value==='SET_ORIGIN'&&subAllowed.value.includes(kind)
const snapEnabled=kind=>submenu.value==='SNAP'&&subAllowed.value.includes(kind)
const childEnabled=kind=>subAllowed.value.includes(kind)
const snapUnavailable={
 SNAP_SELECTION_GRID:'尚未接入原生视口栅格步长',
 SNAP_CURSOR_GRID:'尚未接入原生视口栅格步长'
}
function childTitle(row){
 if(!row.route)return snapUnavailable[row.kind]||'尚未接入此原生操作'
 if(row.kind==='GEOMETRY_ORIGIN')return childEnabled(row.kind)?'原生预检后明确确认：将网格几何体移至现有原点，世界几何体会移动':'需要单个合格网格、原生几何体及完整变换/游标元数据，且原生中心非退化'
 if(row.kind==='ORIGIN_GEOMETRY')return childEnabled(row.kind)?'原生预检后明确确认：移动对象原点，世界几何位置严格不变':'需要已核验的独立单位变换网格及精确原生补偿'
 if(row.kind==='ORIGIN_CENTER_OF_MASS')return childEnabled(row.kind)?'按原始三角面表面积加权，原生预检后明确确认；所有世界顶点位置严格不变':'需要已核验的独立单位变换轴对齐非退化三角面和精确补偿；不是体积质心'
 if(row.kind==='ORIGIN_CENTER_OF_VOLUME')return childEnabled(row.kind)?'原生封闭体积质心；明确确认后原点移动，世界几何保持不变':'仅支持已核验的独立闭合四面体或正方锥三角网格'
 if(row.kind==='SNAP_SELECTION_CURSOR')return childEnabled(row.kind)?'原生预检后逐对象移动到游标，允许原点重合（不保留偏移）':'需要 1–64 个合格可见独立网格与可验证的原生游标、枢轴和变换设置'
 if(row.kind==='SNAP_SELECTION_ACTIVE')return childEnabled(row.kind)?'原生预检后将各选中对象移向活动对象，活动对象与游标均保持不变':'需要 2–64 个合格可见独立网格，含真实已选活动对象与可验证的原生枢轴、游标和变换设置'
 if(row.kind==='SNAP_SELECTION_CURSOR_OFFSET')return childEnabled(row.kind)?'原生预检通过后保持选中对象间偏移并移动到游标':'需要 2–64 个合格可见独立网格、原生中值点枢轴与原生变换设置（禁用相关选项）'
 if(!childEnabled(row.kind)&&row.kind==='SNAP_CURSOR_SELECTED')return '需要已选可见网格及原生中值点枢轴'
 if(!childEnabled(row.kind)&&row.kind==='SNAP_CURSOR_ACTIVE')return '需要有效的已选活动网格'
 if(row.kind==='SNAP_CURSOR_ORIGIN')return childEnabled(row.kind)?'重置游标位置与旋转，保留原生旋转模式':'需要可验证的原生游标状态及尚未重置的完整变换'
 return row.english
}
function close({restoreFocus=true,commit=false}={}){
 const old=session.value;if(!old)return false
 session.value=null;generation++;layoutGeneration++;submenu.value=null;compact.value=false
 observer?.disconnect();observer=null
 volumeObserver?.disconnect();volumeObserver=null
 if(!commit)volumeChoice=null
 window.removeEventListener('blur',interrupt);window.removeEventListener('resize',interrupt);window.removeEventListener('scroll',externalScroll,true)
 document.removeEventListener('focusin',outside,true);document.removeEventListener('pointerdown',outside,true)
 if(restoreFocus&&old.viewport.isConnected)old.viewport.focus({preventScroll:true})
 if(!commit)emit('cancel',old.request)
 return true
}
function interrupt(){close({restoreFocus:false})}
function externalScroll(e){if(!main.value?.contains(e.target)&&!origin.value?.contains(e.target))interrupt()}
function outside(e){if(session.value&&layer.value&&!layer.value.contains(e.target))interrupt()}
function selectedRow(panel,id){return panel?.querySelector('[data-object-context-kind="'+id+'"]')}
function focusActive(){
 const panel=subOpen.value?origin.value:main.value
 const target=selectedRow(panel,subOpen.value?activeOrigin.value:active.value)
 if(!target){panel?.focus({preventScroll:true});return}
 target.focus({preventScroll:true});target.scrollIntoView?.({block:'nearest',inline:'nearest'})
}
function layoutMain(current){
 if(!main.value||session.value!==current)return
 position.value=fitPopup(current.point,{width:primaryWidth,height:main.value.offsetHeight},bounds.value)
}
function openAt({viewport,clientX,clientY,request,scope}={}){
 if(session.value||!viewport?.isConnected||typeof viewport.focus!=='function'||!request||!scope||
  ![clientX,clientY].every(Number.isFinite))return false
 const rect=visibleViewport(viewport.getBoundingClientRect(),window.innerWidth,window.innerHeight)
 const contextualRows=objectContextRows(scope)
 if(!rect||!contextualRows.length||clientX<rect.left||clientX>rect.right||clientY<rect.top||clientY>rect.bottom)return false
 const permitted=Object.freeze(objectContextAllowed(scope)),originAllowed=Object.freeze(objectContextOriginAllowed(scope)),snapAllowed=Object.freeze(objectContextSnapAllowed(scope))
 const current=Object.freeze({viewport,request,scope,allowed:permitted,originAllowed,snapAllowed,point:Object.freeze({x:clientX,y:clientY})})
 bounds.value=rect;position.value=null;originPosition.value=null;submenu.value=null;compact.value=false
 session.value=current;active.value=permitted[0]??null;activeOrigin.value=null
 volumeBlocked.value=false;volumeChoice=null
 if(originAllowed.includes('ORIGIN_CENTER_OF_VOLUME')){
  const seen=new Set();volumeObserver=observeVolumePortals(viewport.ownerDocument,()=>{
   if(session.value!==current)return null
   for(const node of [main.value,origin.value])if(node?.isConnected&&layer.value?.contains(node))seen.add(node)
   return seen
  },()=>{volumeBlocked.value=true})
  if(!volumeObserver)volumeBlocked.value=true
 }
 const ticket=++generation
 window.addEventListener('blur',interrupt);window.addEventListener('resize',interrupt);window.addEventListener('scroll',externalScroll,true)
 document.addEventListener('focusin',outside,true);document.addEventListener('pointerdown',outside,true)
 if(typeof ResizeObserver!=='undefined'){
  observer=new ResizeObserver(()=>{
   const now=visibleViewport(viewport.getBoundingClientRect(),window.innerWidth,window.innerHeight)
   if(!viewport.isConnected||!now||['left','top','width','height'].some(k=>now[k]!==rect[k]))interrupt()
  });observer.observe(viewport)
 }
 void nextTick(()=>{
  if(session.value!==current||ticket!==generation||!main.value)return
  layoutMain(current);void nextTick(()=>{if(session.value===current&&ticket===generation&&!subOpen.value)focusActive()})
 })
 return true
}
function openSubmenu(kind){
 const current=session.value
 if(!current||!['SET_ORIGIN','SNAP'].includes(kind)||!enabled(kind)||subOpen.value)return false
 active.value=kind;activeOrigin.value=(kind==='SNAP'?current.snapAllowed:current.originAllowed)[0]??null
 const anchorY=selectedRow(main.value,kind)?.getBoundingClientRect?.().top??position.value?.y??current.point.y
 const pair=main.value&&fitMenuPair(current.point,{width:primaryWidth,height:main.value.offsetHeight},{width:secondaryWidth,height:kind==='SNAP'?260:160},bounds.value)
 compact.value=!pair;submenu.value=kind;originPosition.value=null
 if(pair)position.value=pair.main
 const ticket=++layoutGeneration
 void nextTick(()=>{
  if(session.value!==current||ticket!==layoutGeneration||!subOpen.value||!origin.value)return
  const x=pair?(pair.side==='right'?pair.main.x+pair.main.width:pair.main.x-secondaryWidth):current.point.x
  const y=pair?anchorY:current.point.y
  originPosition.value=fitPopup({x,y},{width:secondaryWidth,height:origin.value.offsetHeight},bounds.value)
  void nextTick(()=>{if(session.value===current&&ticket===layoutGeneration&&subOpen.value)focusActive()})
 })
 return true
}
function closeSubmenu(){
 const current=session.value
 if(!current||!subOpen.value)return false
 const parent=submenu.value,ticket=++layoutGeneration;submenu.value=null;compact.value=false;originPosition.value=null;position.value=null;active.value=parent
 void nextTick(()=>{
  if(session.value!==current||ticket!==layoutGeneration||subOpen.value)return
  layoutMain(current);void nextTick(()=>{if(session.value===current&&ticket===layoutGeneration&&!subOpen.value)focusActive()})
 })
 return true
}
function closeOrigin(){return submenu.value==='SET_ORIGIN'&&closeSubmenu()}
function choose(kind){
 if(!enabled(kind))return false
 if(kind==='SET_ORIGIN'||kind==='SNAP')return openSubmenu(kind)
 if(subOpen.value)return false
 const request=session.value.request;close({commit:true});emit('choose',kind,request);return true
}
function chooseChild(kind){
 if(!subOpen.value||!childEnabled(kind))return false
 const request=session.value.request
 if(kind==='ORIGIN_CENTER_OF_VOLUME'){
  const doc=session.value.viewport.ownerDocument,button=selectedRow(origin.value,kind),portals=[main.value,origin.value].filter(p=>p?.isConnected&&layer.value?.contains(p)),open=[...doc.querySelectorAll(volumeOpenSelector)]
  if(submenu.value!=='SET_ORIGIN'||volumeBlocked.value||!volumeObserver?.flush()||volumeBlocked.value||!button?.isConnected||button.disabled||doc.activeElement!==button||!origin.value?.contains(button)||!open.includes(origin.value)||open.some(p=>!portals.includes(p)))return false
  const canvas=session.value.viewport
  // Start before closing: close() restores canvas focus synchronously and its
  // handlers may create and remove a foreign portal before emit reaches App.
  const bridge=createVolumeRmbBridge(doc,portals,canvas,window)
  if(!bridge){volumeBlocked.value=true;return false}
  volumeChoice=Object.freeze({request,kind,portals:Object.freeze(portals),document:doc});const choice=volumeChoice
  volumeBridge=bridge
  try{
   close({commit:true})
   if(!bridge.flush()||doc.activeElement!==canvas){volumeChoice=null;emit('cancel',request);return false}
   // App installs its overlapping bridge synchronously before consumption.
   emit('choose',kind,request,choice);return true
  }finally{bridge.disconnect();if(volumeBridge===bridge){volumeBridge=null;volumeChoice=null}}
 }
 close({commit:true});emit('choose',kind,request);return true
}
function consumeVolumeChoice(choice,request){if(choice!==volumeChoice||choice?.request!==request||!volumeBridge?.flush())return false;volumeChoice=null;return true}
function chooseOrigin(kind){return originEnabled(kind)&&chooseChild(kind)}
function chooseSnap(kind){return snapEnabled(kind)&&chooseChild(kind)}
function selectMain(kind){
 if(!enabled(kind))return
 if(subOpen.value&&kind!==submenu.value){
  closeSubmenu();active.value=kind
 }else active.value=kind
}
function keys(e){
 e.stopPropagation()
 if(!session.value||e.isComposing||e.keyCode===229)return
 if(e.key==='Escape'||e.key==='Tab'){
  e.preventDefault();if(e.key==='Escape'&&subOpen.value)closeSubmenu();else close();return
 }
 if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return
 const allowed=subOpen.value?subAllowed.value:session.value.allowed
 const current=subOpen.value?activeOrigin:active
 if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)){
  e.preventDefault();current.value=stepObjectContextRow(['Home','End'].includes(e.key)?null:current.value,allowed,['ArrowUp','End'].includes(e.key)?-1:1);focusActive();return
 }
 if(e.key==='ArrowRight'&&!subOpen.value&&['SET_ORIGIN','SNAP'].includes(active.value)){
  e.preventDefault();if(!e.repeat)openSubmenu(active.value);return
 }
 if(e.key==='ArrowLeft'&&subOpen.value){e.preventDefault();closeSubmenu();return}
 if(e.key==='Enter'||e.key===' '){e.preventDefault();if(!e.repeat)(subOpen.value?chooseChild:choose)(current.value);return}
}
function isOpen(){return !!session.value}
onBeforeUnmount(()=>close({restoreFocus:false}))
defineExpose({openAt,close,isOpen,consumeVolumeChoice})
</script>
<template>
 <Teleport to="body">
  <div v-if="session" ref="layer" class="object-context-layer" @keydown.capture="keys">
   <div class="object-context-mask" :style="maskStyle" aria-hidden="true" @pointerdown.prevent.stop @pointerup.stop @wheel.prevent.stop
     @click.prevent.stop="close()" @contextmenu.prevent.stop="close()" @auxclick.prevent.stop/>
   <div v-if="!subOpen||!compact" ref="main" :style="mainStyle" class="object-context-popup" role="menu" aria-label="物体 Object" tabindex="-1" data-state="open" @contextmenu.prevent.stop="close()">
    <div class="object-context-title">物体 Object <kbd>右键</kbd></div>
    <template v-for="row in rows" :key="row.kind">
     <div v-if="row.separator" role="separator" class="divider"/>
     <button type="button" role="menuitem" tabindex="-1" :aria-haspopup="row.submenu?'menu':undefined" :aria-expanded="row.submenu?submenu===row.kind:undefined"
      :data-object-context-kind="row.kind" class="object-context-row" :class="{active:active===row.kind}"
      :disabled="!enabled(row.kind)" @pointerenter="selectMain(row.kind)" @click="choose(row.kind)"
      :title="row.kind==='SHADE_AUTO_SMOOTH'?(enabled(row.kind)?'原生首次添加 Smooth by Angle；明确角度预检后确认':'需要官方 Blender 5.3.1、已核验 stock 与单个合格空修改器栈网格'):!row.route?'尚未接入此原生物体操作':!enabled(row.kind)?'需要有效的本地可编辑物体选区':row.english">
      <span>{{row.label}} <small v-if="!row.route">未实现</small><small v-else-if="!enabled(row.kind)">不可用</small></span>
      <small>{{row.english}} <span v-if="row.submenu">▸</span></small>
     </button>
    </template>
    <div class="object-context-note">保留当前对象选区；预览和确认使用原有安全入口。</div>
   </div>
   <div v-if="subOpen" ref="origin" :style="originStyle" class="object-context-popup object-origin-popup" role="menu" :aria-label="subTitle" tabindex="-1" data-state="open" @contextmenu.prevent.stop="close()">
    <button type="button" class="object-context-title origin-back" @click="closeSubmenu()" aria-label="返回物体菜单">◂ {{subTitle}}</button>
    <template v-for="row in subRows" :key="row.kind">
     <div v-if="row.separator" role="separator" class="divider"/>
     <button type="button" role="menuitem" tabindex="-1" :data-object-context-kind="row.kind"
       class="object-context-row" :class="{active:activeOrigin===row.kind}" :disabled="!childEnabled(row.kind)"
       @pointerenter="childEnabled(row.kind)&&(activeOrigin=row.kind)" @click="chooseChild(row.kind)" :title="childTitle(row)">
       <span>{{row.label}} <small v-if="!row.route">未实现</small><small v-else-if="!childEnabled(row.kind)">不可用</small></span><small>{{row.english}}</small>
     </button>
    </template>
   </div>
  </div>
 </Teleport>
</template>
<style scoped>
/* Native depth-sorted axis buttons are z11..89 (focused 100). Isolate
   only while this teleported menu is live; stay below modal veil/help 17/18. */
:global(body:has(.object-context-layer) .gizmo){isolation:isolate}
.object-context-layer{position:fixed;inset:0;z-index:16;pointer-events:none}
.object-context-mask{position:absolute;pointer-events:auto;touch-action:none}
.object-context-popup{position:fixed;width:360px;box-sizing:border-box;pointer-events:auto;overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain;scrollbar-gutter:stable;container-type:inline-size;padding:4px;background:#2e2e2e;border:1px solid #535353;border-radius:5px;box-shadow:0 6px 16px #0009;color:#ebebeb;font:12px/1.3 'Segoe UI','Microsoft YaHei',sans-serif}
.object-origin-popup{width:300px}
.object-context-title{padding:4px 7px;color:#bdbdbd;display:flex;flex-wrap:wrap;gap:4px;justify-content:space-between;min-width:0;white-space:normal;overflow-wrap:anywhere}
.origin-back{border:0;background:transparent;font:inherit;text-align:left;width:100%;min-width:0;white-space:normal;overflow-wrap:anywhere;cursor:pointer}
.origin-back:focus-visible{outline:1px solid #9bbfff}
.object-context-row{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);align-items:start;gap:8px;width:100%;min-width:0;min-height:24px;padding:4px 7px;border:0;border-radius:3px;background:transparent;color:inherit;font:inherit;text-align:left;white-space:normal;overflow-wrap:anywhere}
.object-context-row>span,.object-context-row>small{min-width:0;overflow-wrap:anywhere}
.object-context-row>small{text-align:right}
@container (max-width:280px){
 .object-context-row{grid-template-columns:minmax(0,1fr);gap:2px}
 .object-context-row>small{text-align:left}
}
.object-context-row:not(:disabled):is(.active,:hover,:focus-visible){background:#3e6392;color:white;outline:none}
.object-context-row:disabled{opacity:.48;cursor:not-allowed}
.object-context-row small,.object-context-title kbd{font:inherit;color:#bbb}
.divider{height:1px;margin:3px 2px;background:#4c4c4c}
.object-context-note{font-size:11px;color:#bdbdbd;padding:6px 7px 3px;overflow-wrap:anywhere}
</style>
