<script setup>
import {computed,nextTick,onBeforeUnmount,ref,shallowRef} from 'vue'
import {similarRowsFor,stepSimilarRow} from './similar-menu.mjs'
import {visibleViewport,fitPopup} from '../ui-05/add-menu.mjs'
const emit=defineEmits(['choose','cancel'])
const session=shallowRef(null),panel=ref(null),layer=ref(null),active=ref(null),bounds=shallowRef(null),position=shallowRef(null)
let observer=null,generation=0
const rows=computed(()=>similarRowsFor(session.value?.mode))
const maskStyle=computed(()=>bounds.value?Object.fromEntries(['left','top','width','height'].map(k=>[k,bounds.value[k]+'px'])):{})
const popupStyle=computed(()=>position.value?{left:position.value.x+'px',top:position.value.y+'px',width:position.value.width+'px',
 maxHeight:position.value.maxHeight+'px'}:{visibility:'hidden'})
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
 const row=panel.value?.querySelector('[data-similar-pointer-kind="'+active.value+'"]')
 if(!row){panel.value?.focus({preventScroll:true});return}
 row.focus({preventScroll:true})
 row?.scrollIntoView?.({block:'nearest',inline:'nearest'})
}
function openAt({viewport,clientX,clientY,request,allowed,mode}={}){
 if(session.value||!viewport?.isConnected||typeof viewport.focus!=='function'||!request||!Array.isArray(allowed))return false
 const rect=visibleViewport(viewport.getBoundingClientRect(),window.innerWidth,window.innerHeight)
 const contextualRows=similarRowsFor(mode)
 const permitted=contextualRows.filter(r=>r.route&&(r.kind!=='FACE_REGIONS'||mode==='f')&&allowed.includes(r.kind)).map(r=>r.kind)
 if(!rect||!contextualRows.length)return false
 bounds.value=rect;position.value=null
 const current={viewport,request,mode,allowed:permitted}
 session.value=current;active.value=permitted[0]??null;const ticket=++generation
 window.addEventListener('blur',interrupt);window.addEventListener('resize',interrupt);window.addEventListener('scroll',externalScroll,true)
 document.addEventListener('focusin',outside,true);document.addEventListener('pointerdown',outside,true)
 if(typeof ResizeObserver!=='undefined'){observer=new ResizeObserver(()=>{const now=visibleViewport(viewport.getBoundingClientRect(),window.innerWidth,window.innerHeight);if(!now||['left','top','width','height'].some(k=>now[k]!==rect[k]))interrupt()});observer.observe(viewport)}
 void nextTick(()=>{
  if(session.value!==current||ticket!==generation||!panel.value)return
  position.value=fitPopup({x:clientX,y:clientY},{width:300,height:panel.value.offsetHeight},rect)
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
  active.value=stepSimilarRow(['Home','End'].includes(event.key)?null:active.value,session.value.allowed,['ArrowUp','End'].includes(event.key)?-1:1)
  focusActive();return
 }
 if(event.key==='Enter'||event.key===' '){event.preventDefault();if(!event.repeat)choose(active.value);return}
}
onBeforeUnmount(()=>close({restoreFocus:false}))
defineExpose({openAt,close})
</script>
<template>
 <Teleport to="body">
  <div v-if="session" ref="layer" class="similar-pointer-layer" @keydown.capture="keys">
   <div class="similar-pointer-mask" :style="maskStyle" aria-hidden="true" @pointerdown.prevent.stop @pointerup.stop @wheel.prevent.stop
     @click.prevent.stop="close()" @contextmenu.prevent.stop="close()" @auxclick.prevent.stop="close()"/>
   <div ref="panel" class="similar-pointer-popup" :style="popupStyle" role="menu" aria-label="选择相似 Select Similar" tabindex="-1" data-state="open" @contextmenu.prevent.stop="close()">
    <div class="similar-pointer-title">选择相似 Select Similar <kbd>Shift+G</kbd></div>
    <template v-for="row in rows" :key="row.kind">
     <div v-if="row.kind==='FACE_REGIONS'" role="separator" class="divider"/>
     <button type="button" role="menuitem" tabindex="-1" class="similar-pointer-row" :class="{active:active===row.kind}"
       :data-similar-pointer-kind="row.kind" :disabled="!enabled(row.kind)" @pointerenter="enabled(row.kind)&&(active=row.kind)" @click="choose(row.kind)"
       :title="!row.route?'尚未接入此原生操作':!enabled(row.kind)?row.kind==='FACE_REGIONS'?'仅限面模式，需要至少两个可见面':['EDGE_FREESTYLE','FACE_FREESTYLE'].includes(row.kind)?'需要支持Freestyle的Blender构建与有效选区':'需要有效选区及相关网格数据':row.kind==='FACE_FREESTYLE'?'原始Freestyle面标记（独立于边标记与面的平滑状态）':row.kind==='EDGE_FREESTYLE'?'原始Freestyle边标记（不是锐边或接缝）':row.kind==='VERT_GROUPS'?'原始正权重顶点组并集（不含零权重成员，不限于活动组）':row.kind==='EDGE_SHARP'?'原始锐边标记（不是面平直/平滑或夹角阈值）':row.kind==='EDGE_SEAM'?'原生接缝标记状态（不是UV岛）':row.kind==='FACE_SMOOTH'?'原始面平直/平滑标记（独立于锐边和显示法线）':row.kind==='FACE_MATERIAL'?'Blender 原生网格 DATA 槽材质身份（不是颜色或 OBJECT 覆盖）':row.english">
       <span>{{row.label}} <small v-if="!row.route">未实现</small><small v-else-if="!enabled(row.kind)">不可用</small></span><small>{{row.english}}</small>
     </button>
    </template>
    <div class="similar-pointer-note">仅扩展当前选择，不写入存档。</div>
   </div>
  </div>
 </Teleport>
</template>
<style scoped>
.similar-pointer-layer{position:fixed;inset:0;z-index:31;pointer-events:none}
.similar-pointer-mask{position:absolute;pointer-events:auto;touch-action:none}
.similar-pointer-popup{position:fixed;width:300px;box-sizing:border-box;pointer-events:auto;overflow:auto;padding:4px;background:#2e2e2e;border:1px solid #535353;border-radius:5px;
  box-shadow:0 6px 16px #0009;color:#ebebeb;font:12px/1.3 'Segoe UI','Microsoft YaHei',sans-serif}
.similar-pointer-title{padding:4px 7px;color:#bdbdbd;display:flex;justify-content:space-between}
.similar-pointer-row{display:flex;gap:8px;justify-content:space-between;width:100%;min-height:24px;padding:4px 7px;
  border:0;border-radius:3px;background:transparent;color:inherit;font:inherit;text-align:left}
.similar-pointer-row:not(:disabled):is(.active,:hover,:focus-visible){background:#3e6392;color:white;outline:none}
.similar-pointer-row:disabled{opacity:.48;cursor:not-allowed}
.similar-pointer-row small,.similar-pointer-title kbd{font:inherit;color:#bbb}
.divider{height:1px;margin:3px 2px;background:#4c4c4c}
.similar-pointer-note{font-size:11px;color:#bdbdbd;padding:6px 7px 3px}
</style>
