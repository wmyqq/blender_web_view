<script setup>
import {computed,nextTick,onBeforeUnmount,ref,shallowRef} from 'vue'
import {uvPointerRows,uvMenuLeafIds,uvMenuRowEnabled,uvMenuStep,fitUvSubmenu} from './uv-pointer-menu.mjs'
import {visibleViewport,fitPopup,fitMenuPair} from '../ui-05/add-menu.mjs'
const emit=defineEmits(['choose','cancel'])
const session=shallowRef(null),panel=ref(null),layer=ref(null),active=ref(null),subActive=ref(null),sub=ref(false),level=ref(0),subPanel=ref(null),pair=shallowRef(null),pairCandidate=shallowRef(null),bounds=shallowRef(null),position=shallowRef(null),subNaturalHeight=ref(null)
let observer=null,generation=0
const rows=computed(()=>session.value?uvPointerRows:[])
const subRows=uvPointerRows[0].children
const fallback=computed(()=>sub.value&&!pair.value)
const maskStyle=computed(()=>bounds.value?Object.fromEntries(['left','top','width','height'].map(k=>[k,bounds.value[k]+'px'])):{})
const popupStyle=computed(()=>position.value?{left:(pair.value?.main.x??position.value.x)+'px',top:position.value.y+'px',width:position.value.width+'px',
 maxHeight:position.value.maxHeight+'px'}:{visibility:'hidden'})
const subStyle=computed(()=>{
 const fit=fitUvSubmenu(pair.value?.main??position.value,pair.value?.side,bounds.value,subNaturalHeight.value)
 return fit?{left:fit.x+'px',top:fit.y+'px',width:fit.width+'px',maxHeight:fit.maxHeight+'px'}:{visibility:'hidden'}
})
function enabled(row){return !!session.value&&uvMenuRowEnabled(row,session.value.allowed)}
const allowedIds=uvMenuLeafIds()
function close({restoreFocus=true,commit=false}={}){
 const old=session.value
 if(!old)return false
 session.value=null;sub.value=false;subNaturalHeight.value=null;level.value=0;pair.value=null;pairCandidate.value=null;generation++;observer?.disconnect();observer=null
 window.removeEventListener('blur',interrupt);window.removeEventListener('resize',interrupt);window.removeEventListener('scroll',externalScroll,true)
 document.removeEventListener('focusin',outside,true);document.removeEventListener('pointerdown',outside,true)
 if(restoreFocus&&old.viewport.isConnected)old.viewport.focus({preventScroll:true})
 if(!commit)emit('cancel',old.request)
 return true
}
function interrupt(){close({restoreFocus:false})}
function externalScroll(event){if(!panel.value?.contains(event.target)&&!subPanel.value?.contains(event.target))interrupt()}
function outside(event){if(session.value&&layer.value&&!layer.value.contains(event.target))interrupt()}
function focusActive(){
 const target=level.value===1?subPanel.value:panel.value
 const id=level.value===1?subActive.value:active.value
 const row=target?.querySelector('[data-uv-pointer-kind="'+id+'"]')
 if(!row){target?.focus({preventScroll:true});return}
 row.focus({preventScroll:true});row.scrollIntoView?.({block:'nearest',inline:'nearest'})
}
function openSub(focus=false){
 if(!session.value||!enabled(uvPointerRows[0]))return false
 const current=session.value
 if(!sub.value){
  pair.value=pairCandidate.value;subNaturalHeight.value=null
  sub.value=true;subActive.value=uvMenuStep(subRows,current.allowed,null,1)
  // scrollHeight measures all rows even if the first render is constrained.
  // Include border thickness to fit the actual border box, not only its text.
  void nextTick(()=>{
   if(session.value!==current||!sub.value||!subPanel.value)return
   const el=subPanel.value
   subNaturalHeight.value=el.scrollHeight+el.offsetHeight-el.clientHeight
  })
 }
 if(focus||!pair.value){level.value=1;void nextTick(()=>nextTick(()=>{if(session.value===current&&sub.value)focusActive()}))}
 return true
}
function closeSub(focus=false){
 if(!sub.value)return
 sub.value=false;subNaturalHeight.value=null;pair.value=null;level.value=0
 if(focus)void nextTick(()=>{if(session.value)focusActive()})
}
function hover(row,which){
 if(!enabled(row))return
 if(which===1){subActive.value=row.id;level.value=1;focusActive();return}
 active.value=row.id;level.value=0
 if(row.children){if(pairCandidate.value)openSub()}else closeSub()
}
function openAt({viewport,clientX,clientY,request,allowed,display}={}){
 if(session.value||!viewport?.isConnected||typeof viewport.focus!=='function'||!request||!Array.isArray(allowed))return false
 const rect=visibleViewport(viewport.getBoundingClientRect(),window.innerWidth,window.innerHeight)
 const contextualRows=display==='edit'?uvPointerRows:[]
 const permitted=allowedIds.filter(id=>allowed.includes(id))
 if(!rect||!contextualRows.length)return false
 bounds.value=rect;position.value=null
 const current={viewport,request,allowed:permitted}
 session.value=current;active.value=uvMenuStep(uvPointerRows,permitted,null,1);sub.value=false;subNaturalHeight.value=null;level.value=0;pair.value=null;const ticket=++generation
 window.addEventListener('blur',interrupt);window.addEventListener('resize',interrupt);window.addEventListener('scroll',externalScroll,true)
 document.addEventListener('focusin',outside,true);document.addEventListener('pointerdown',outside,true)
 if(typeof ResizeObserver!=='undefined'){observer=new ResizeObserver(()=>{const now=visibleViewport(viewport.getBoundingClientRect(),window.innerWidth,window.innerHeight);if(!now||['left','top','width','height'].some(k=>now[k]!==rect[k]))interrupt()});observer.observe(viewport)}
 void nextTick(()=>{
  if(session.value!==current||ticket!==generation||!panel.value)return
  const size={width:300,height:panel.value.offsetHeight}
  pairCandidate.value=fitMenuPair({x:clientX,y:clientY},size,{width:300},rect)
  position.value=pairCandidate.value?.main??fitPopup({x:clientX,y:clientY},size,rect)
  void nextTick(()=>{if(session.value===current&&ticket===generation)focusActive()})
 })
 return true
}
function choose(row){
 if(!enabled(row))return false
 if(row.children)return openSub(true)
 const request=session.value.request
 close({commit:true});emit('choose',row.id,request);return true
}
function keys(event){
 event.stopPropagation()
 if(!session.value||event.isComposing||event.keyCode===229)return
 if(event.key==='Escape'||event.key==='Tab'){event.preventDefault();close();return}
 if(event.ctrlKey||event.metaKey||event.altKey||event.shiftKey)return
 if(event.key==='ArrowRight'&&level.value===0&&active.value==='uv-unwrap-menu'){event.preventDefault();openSub(true);return}
 if(event.key==='ArrowLeft'&&level.value===1){event.preventDefault();closeSub(true);return}
 const selected=level.value===1?subActive:active
 const currentRows=level.value===1?subRows:uvPointerRows
 if(['ArrowDown','ArrowUp','Home','End'].includes(event.key)){
  event.preventDefault()
  selected.value=uvMenuStep(currentRows,session.value.allowed,['Home','End'].includes(event.key)?null:selected.value,['ArrowUp','End'].includes(event.key)?-1:1)
  if(level.value===0&&selected.value!=='uv-unwrap-menu')closeSub()
  focusActive();return
 }
 if(event.key==='Enter'||event.key===' '){event.preventDefault();if(!event.repeat){const row=currentRows.find(r=>r.id===selected.value);if(row)choose(row)}}
}
onBeforeUnmount(()=>close({restoreFocus:false}))
defineExpose({openAt,close})
</script>
<template>
 <Teleport to="body">
  <div v-if="session" ref="layer" class="uv-pointer-layer" @keydown.capture="keys">
   <div class="uv-pointer-mask" :style="maskStyle" aria-hidden="true" @pointerdown.prevent.stop @pointerup.stop @wheel.prevent.stop
     @click.prevent.stop="close()" @contextmenu.prevent.stop="close()" @auxclick.prevent.stop="close()"/>
   <div v-show="!fallback" ref="panel" class="uv-pointer-popup" :style="popupStyle" role="menu" aria-label="UV 映射" tabindex="-1" v-bind:data-state="fallback?'closed':'open'" @contextmenu.prevent.stop="close()">
    <div class="uv-pointer-title">UV 映射 <kbd>U</kbd></div>
    <template v-for="row in rows" :key="row.id">
     <div v-if="row.separator" role="separator" class="divider"/>
     <button v-else type="button" role="menuitem" tabindex="-1" class="uv-pointer-row" :class="{active:active===row.id}"
       :data-uv-pointer-kind="row.id" :disabled="!enabled(row)" :aria-haspopup="row.children?'menu':undefined" :aria-expanded="row.children?sub:undefined"
       @pointerenter="hover(row,0)" @click="choose(row)">
       <span>{{row.label}}</span><small v-if="row.children">›</small>
     </button>
    </template>
   </div>
   <div v-if="sub" ref="subPanel" class="uv-pointer-popup uv-pointer-sub" :style="subStyle" role="menu" aria-label="UV 展开" tabindex="-1" data-state="open">
    <button v-if="fallback" class="uv-pointer-row" @click="closeSub(true)">‹ 返回 UV 映射</button>
    <template v-for="row in subRows" :key="row.id">
     <div v-if="row.separator" role="separator" class="divider"/>
     <button v-else type="button" role="menuitem" tabindex="-1" class="uv-pointer-row" :class="{active:subActive===row.id}"
       :data-uv-pointer-kind="row.id" :disabled="!enabled(row)" @pointerenter="hover(row,1)" @click="choose(row)">{{row.label}}</button>
    </template>
   </div>
  </div>
 </Teleport>
</template>
<style scoped>
.uv-pointer-layer{position:fixed;inset:0;z-index:31;pointer-events:none}
.uv-pointer-mask{position:absolute;pointer-events:auto;touch-action:none}
.uv-pointer-popup{position:fixed;width:300px;box-sizing:border-box;pointer-events:auto;overflow:auto;padding:4px;background:#2e2e2e;border:1px solid #535353;border-radius:5px;
  box-shadow:0 6px 16px #0009;color:#ebebeb;font:12px/1.3 'Segoe UI','Microsoft YaHei',sans-serif}
.uv-pointer-title{padding:4px 7px;color:#bdbdbd;display:flex;justify-content:space-between}
.uv-pointer-row{display:flex;gap:8px;justify-content:space-between;width:100%;min-height:24px;padding:4px 7px;
  border:0;border-radius:3px;background:transparent;color:inherit;font:inherit;text-align:left}
.uv-pointer-row:not(:disabled):is(.active,:hover,:focus-visible){background:#3e6392;color:white;outline:none}
.uv-pointer-row:disabled{opacity:.48;cursor:not-allowed}
.uv-pointer-row small,.uv-pointer-title kbd{font:inherit;color:#bbb}
.divider{height:1px;margin:3px 2px;background:#4c4c4c}
.uv-pointer-note{font-size:11px;color:#bdbdbd;padding:6px 7px 3px}
</style>
