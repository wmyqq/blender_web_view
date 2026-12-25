<script setup>
import {computed,nextTick,onBeforeUnmount,ref,shallowRef} from 'vue'
import {faceRows,stepFaceRow} from './face-menu.mjs'
import {visibleViewport,fitPopup} from '../ui-05/add-menu.mjs'
const emit=defineEmits(['choose','cancel'])
const props=defineProps({beforeBeautify:{type:Function,default:null}})
const session=shallowRef(null),panel=ref(null),layer=ref(null),active=ref(null),bounds=shallowRef(null),position=shallowRef(null)
let observer=null,generation=0
const rows=computed(()=>session.value?faceRows:[])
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
 const row=panel.value?.querySelector('[data-face-pointer-kind="'+active.value+'"]')
 if(!row){panel.value?.focus({preventScroll:true});return}
 row.focus({preventScroll:true})
 row?.scrollIntoView?.({block:'nearest',inline:'nearest'})
}
function openAt({viewport,clientX,clientY,request,allowed,mode,beautify=false}={}){
 if(session.value||!viewport?.isConnected||typeof viewport.focus!=='function'||!request||!Array.isArray(allowed))return false
 const rect=visibleViewport(viewport.getBoundingClientRect(),window.innerWidth,window.innerHeight)
 const contextualRows=mode==='f'?faceRows:[]
 const permitted=contextualRows.filter(r=>(r.route||r.kind==='BEAUTIFY_FILL'&&beautify===true&&typeof props.beforeBeautify==='function')&&allowed.includes(r.kind)).map(r=>r.kind)
 if(!rect||!contextualRows.length)return false
 bounds.value=rect;position.value=null
 const current={viewport,request,mode,allowed:permitted,beautify:beautify===true}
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
function route(row){return row.route||row.kind==='BEAUTIFY_FILL'&&session.value?.beautify===true&&enabled(row.kind)}
function choose(kind,event=null){
 if(!enabled(kind))return false
 const request=session.value.request
 if(kind==='BEAUTIFY_FILL'){
  const row=panel.value?.querySelector('[role="menuitem"][data-face-pointer-kind="BEAUTIFY_FILL"]')
  // Start exact bridge inside this component, before close restores canvas focus.
  if(!session.value.beautify||props.beforeBeautify?.({kind:'face',portal:panel.value,row,event},request)!==true)return false
 }
 close({commit:true});emit('choose',kind,request);return true
}
function keys(event){
 event.stopPropagation()
 if(!session.value||event.isComposing||event.keyCode===229)return
 if(event.key==='Escape'||event.key==='Tab'){event.preventDefault();close();return}
 if(event.ctrlKey||event.metaKey||event.altKey||event.shiftKey)return
 if(['ArrowDown','ArrowUp','Home','End'].includes(event.key)){
  event.preventDefault()
  active.value=stepFaceRow(['Home','End'].includes(event.key)?null:active.value,session.value.allowed,['ArrowUp','End'].includes(event.key)?-1:1)
  focusActive();return
 }
 if(event.key==='Enter'||event.key===' '){
  if(active.value==='BEAUTIFY_FILL'){if(!event.repeat)choose(active.value,event);event.preventDefault();return}
  event.preventDefault();if(!event.repeat)choose(active.value);return
 }
}
onBeforeUnmount(()=>close({restoreFocus:false}))
defineExpose({openAt,close})
</script>
<template>
 <Teleport to="body">
  <div v-if="session" ref="layer" class="face-pointer-layer" @keydown.capture="keys">
   <div class="face-pointer-mask" :style="maskStyle" aria-hidden="true" @pointerdown.prevent.stop @pointerup.stop @wheel.prevent.stop
     @click.prevent.stop="close()" @contextmenu.prevent.stop="close()" @auxclick.prevent.stop="close()"/>
   <div ref="panel" class="face-pointer-popup" :style="popupStyle" role="menu" aria-label="面 Face" tabindex="-1" data-state="open" @contextmenu.prevent.stop="close()">
    <div class="face-pointer-title">面 Face <kbd>Ctrl+F</kbd></div>
    <template v-for="row in rows" :key="row.kind">
     <div v-if="row.separator" role="separator" class="divider"/>
     <button type="button" role="menuitem" tabindex="-1" class="face-pointer-row" :class="{active:active===row.kind}"
       :data-face-pointer-kind="row.kind" :disabled="!enabled(row.kind)" @pointerenter="enabled(row.kind)&&(active=row.kind)" @click="choose(row.kind,$event)"
       :title="!route(row)?'尚未接入此原生操作':!enabled(row.kind)?'需要有效选区及相关网格数据':row.english">
       <span>{{row.label}} <small v-if="!route(row)">未实现</small><small v-else-if="!enabled(row.kind)">不可用</small></span><small>{{row.english}}</small>
     </button>
    </template>
    <div class="face-pointer-note">复用已接入的面操作；预览与参数仍需确认，中心细分和着色按原有方式直接执行。</div>
   </div>
  </div>
 </Teleport>
</template>
<style scoped>
.face-pointer-layer{position:fixed;inset:0;z-index:31;pointer-events:none}
.face-pointer-mask{position:absolute;pointer-events:auto;touch-action:none}
.face-pointer-popup{position:fixed;width:300px;box-sizing:border-box;pointer-events:auto;overflow:auto;padding:4px;background:#2e2e2e;border:1px solid #535353;border-radius:5px;
  box-shadow:0 6px 16px #0009;color:#ebebeb;font:12px/1.3 'Segoe UI','Microsoft YaHei',sans-serif}
.face-pointer-title{padding:4px 7px;color:#bdbdbd;display:flex;justify-content:space-between}
.face-pointer-row{display:flex;gap:8px;justify-content:space-between;width:100%;min-height:24px;padding:4px 7px;
  border:0;border-radius:3px;background:transparent;color:inherit;font:inherit;text-align:left}
.face-pointer-row:not(:disabled):is(.active,:hover,:focus-visible){background:#3e6392;color:white;outline:none}
.face-pointer-row:disabled{opacity:.48;cursor:not-allowed}
.face-pointer-row small,.face-pointer-title kbd{font:inherit;color:#bbb}
.divider{height:1px;margin:3px 2px;background:#4c4c4c}
.face-pointer-note{font-size:11px;color:#bdbdbd;padding:6px 7px 3px}
</style>
