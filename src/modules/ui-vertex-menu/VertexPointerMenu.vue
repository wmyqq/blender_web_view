<script setup>
import {computed,nextTick,onBeforeUnmount,ref,shallowRef} from 'vue'
import {vertexRows,stepVertexRow} from './vertex-menu.mjs'
import {visibleViewport,fitPopup} from '../ui-05/add-menu.mjs'
const emit=defineEmits(['choose','cancel'])
const session=shallowRef(null),panel=ref(null),layer=ref(null),active=ref(null),bounds=shallowRef(null),position=shallowRef(null)
let observer=null,generation=0
const preferredWidth=420
const rows=computed(()=>session.value?vertexRows:[])
const maskStyle=computed(()=>bounds.value?Object.fromEntries(['left','top','width','height'].map(k=>[k,bounds.value[k]+'px'])):{})
const popupStyle=computed(()=>position.value?{left:position.value.x+'px',top:position.value.y+'px',width:position.value.width+'px',
 maxHeight:position.value.maxHeight+'px'}:{visibility:'hidden',width:bounds.value?Math.min(preferredWidth,bounds.value.width-8)+'px':preferredWidth+'px'})
function enabled(kind){return !!session.value?.allowed.includes(kind)}
function close({restoreFocus=true,commit=false}={}){
 const old=session.value
 if(!old)return false
 session.value=null;generation++;observer?.disconnect();observer=null
 window.removeEventListener('blur',interrupt);window.removeEventListener('resize',interrupt);window.removeEventListener('scroll',externalScroll,true)
 document.removeEventListener('focusin',outside,true);document.removeEventListener('pointerdown',outside,true)
 if(restoreFocus&&old.viewport.isConnected)old.viewport.focus({preventScroll:true})
 if(!commit)emit('cancel',old.request)
 return true
}
function interrupt(){close({restoreFocus:false})}
function externalScroll(event){if(!panel.value?.contains(event.target))interrupt()}
function outside(event){if(session.value&&layer.value&&!layer.value.contains(event.target))interrupt()}
function focusActive(){
 const row=panel.value?.querySelector('[data-vertex-pointer-kind="'+active.value+'"]')
 if(!row){panel.value?.focus({preventScroll:true});return}
 row.focus({preventScroll:true})
 row?.scrollIntoView?.({block:'nearest',inline:'nearest'})
}
function openAt({viewport,clientX,clientY,request,allowed,mode}={}){
 if(session.value||!viewport?.isConnected||typeof viewport.focus!=='function'||!request||!Array.isArray(allowed))return false
 const rect=visibleViewport(viewport.getBoundingClientRect(),window.innerWidth,window.innerHeight)
 const contextualRows=mode==='v'?vertexRows:[]
 const permitted=contextualRows.filter(r=>r.route&&allowed.includes(r.kind)).map(r=>r.kind)
 if(!rect||!contextualRows.length)return false
 bounds.value=rect;position.value=null
 const current={viewport,request,mode,allowed:permitted}
 session.value=current;active.value=permitted[0]??null;const ticket=++generation
 window.addEventListener('blur',interrupt);window.addEventListener('resize',interrupt);window.addEventListener('scroll',externalScroll,true)
 document.addEventListener('focusin',outside,true);document.addEventListener('pointerdown',outside,true)
 if(typeof ResizeObserver!=='undefined'){observer=new ResizeObserver(()=>{const now=visibleViewport(viewport.getBoundingClientRect(),window.innerWidth,window.innerHeight);if(!now||['left','top','width','height'].some(k=>now[k]!==rect[k]))interrupt()});observer.observe(viewport)}
 void nextTick(()=>{
  if(session.value!==current||ticket!==generation||!panel.value)return
  // The hidden initial render is already measured at the clamped width:
  // wrapped bilingual rows may be much taller in a narrow 3D viewport.
  position.value=fitPopup({x:clientX,y:clientY},{width:preferredWidth,height:panel.value.offsetHeight},rect)
  void nextTick(()=>{if(session.value===current&&ticket===generation)focusActive()})
 })
 return true
}
function choose(kind){
 if(!enabled(kind))return false
 const request=session.value.request
 close({commit:true});emit('choose',kind,request);return true
}
function keys(event){
 event.stopPropagation()
 if(!session.value||event.isComposing||event.keyCode===229)return
 if(event.key==='Escape'||event.key==='Tab'){event.preventDefault();close();return}
 if(event.ctrlKey||event.metaKey||event.altKey||event.shiftKey)return
 if(['ArrowDown','ArrowUp','Home','End'].includes(event.key)){
  event.preventDefault()
  active.value=stepVertexRow(['Home','End'].includes(event.key)?null:active.value,session.value.allowed,['ArrowUp','End'].includes(event.key)?-1:1)
  focusActive();return
 }
 if(event.key==='Enter'||event.key===' '){event.preventDefault();if(!event.repeat)choose(active.value);return}
}
onBeforeUnmount(()=>close({restoreFocus:false}))
defineExpose({openAt,close})
</script>
<template>
 <Teleport to="body">
  <div v-if="session" ref="layer" class="vertex-pointer-layer" @keydown.capture="keys">
   <div class="vertex-pointer-mask" :style="maskStyle" aria-hidden="true" @pointerdown.prevent.stop @pointerup.stop @wheel.prevent.stop
     @click.prevent.stop="close()" @contextmenu.prevent.stop="close()" @auxclick.prevent.stop="close()"/>
   <div ref="panel" class="vertex-pointer-popup" :style="popupStyle" role="menu" aria-label="顶点 Vertex" tabindex="-1" data-state="open" @contextmenu.prevent.stop="close()">
    <div class="vertex-pointer-title">顶点 Vertex <kbd>Ctrl+V</kbd></div>
    <template v-for="row in rows" :key="row.kind">
     <div v-if="row.separator" role="separator" class="divider"/>
     <button type="button" role="menuitem" tabindex="-1" class="vertex-pointer-row" :class="{active:active===row.kind}"
       :data-vertex-pointer-kind="row.kind" :disabled="!enabled(row.kind)" @pointerenter="enabled(row.kind)&&(active=row.kind)" @click="choose(row.kind)"
       :title="!row.route?'尚未接入此原生操作':!enabled(row.kind)?'需要有效选区及相关网格数据':row.kind==='NEW_EDGE_FACE'?'仅两个未相连的不同点；普通 F 的有序多点建面仍保留':row.english">
       <span>{{row.label}} <small v-if="!row.route">未实现</small><small v-else-if="!enabled(row.kind)">不可用</small></span><small>{{row.english}}</small>
     </button>
    </template>
    <div class="vertex-pointer-note">复用已接入的顶点操作；倒角/滑移仍需确认，两点建边、连接路径、平滑按原有方式直接执行。</div>
   </div>
  </div>
 </Teleport>
</template>
<style scoped>
/* Native depth-sorted axes use z-index 11..89 (focused 100). Isolate
   their stacking context only while this teleported Vertex menu exists.
   Do not escalate its own layer above the shared modal veil/help (17/18). */
:global(body:has(.vertex-pointer-layer) .gizmo){isolation:isolate}
.vertex-pointer-layer{position:fixed;inset:0;z-index:16;pointer-events:none}
.vertex-pointer-mask{position:absolute;pointer-events:auto;touch-action:none}
.vertex-pointer-popup{position:fixed;width:420px;box-sizing:border-box;pointer-events:auto;overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain;scrollbar-gutter:stable;container-type:inline-size;padding:4px;background:#2e2e2e;border:1px solid #535353;border-radius:5px;
  box-shadow:0 6px 16px #0009;color:#ebebeb;font:12px/1.3 'Segoe UI','Microsoft YaHei',sans-serif}
.vertex-pointer-title{padding:4px 7px;color:#bdbdbd;display:flex;flex-wrap:wrap;gap:4px;justify-content:space-between;overflow-wrap:anywhere}
.vertex-pointer-row{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);align-items:start;gap:8px;width:100%;min-width:0;min-height:24px;padding:4px 7px;
  border:0;border-radius:3px;background:transparent;color:inherit;font:inherit;text-align:left;white-space:normal;overflow-wrap:anywhere}
.vertex-pointer-row>span,.vertex-pointer-row>small{min-width:0}
.vertex-pointer-row>small{text-align:right}
@container (max-width:280px){
 .vertex-pointer-row{grid-template-columns:minmax(0,1fr);gap:2px}
 .vertex-pointer-row>small{text-align:left}
}
.vertex-pointer-row:not(:disabled):is(.active,:hover,:focus-visible){background:#3e6392;color:white;outline:none}
.vertex-pointer-row:disabled{opacity:.48;cursor:not-allowed}
.vertex-pointer-row small,.vertex-pointer-title kbd{font:inherit;color:#bbb}
.divider{height:1px;margin:3px 2px;background:#4c4c4c}
.vertex-pointer-note{font-size:11px;color:#bdbdbd;padding:6px 7px 3px;overflow-wrap:anywhere}
</style>
