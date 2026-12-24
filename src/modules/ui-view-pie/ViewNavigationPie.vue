<script setup>
import {computed,nextTick,onBeforeUnmount,ref,shallowRef} from 'vue'
import {viewSlots,viewPieActions,viewPieArrow,viewPieNumber,viewPieLayout} from './view-pie.mjs'
import {modeSlots,modePieActions,modePieKey} from '../ui-mode-pie/mode-pie.mjs'
const emit=defineEmits(['choose','cancel'])
const session=shallowRef(null),panel=ref(null)
const modeVariant=computed(()=>session.value?.variant==='mode')
const rows=computed(()=>modeVariant.value?modeSlots:viewSlots)
const style=computed(()=>session.value?Object.fromEntries(['left','top','width','height'].map(k=>[k,session.value.box[k]+'px'])):{})
function enabled(id){return !!session.value&&session.value.allowed.includes(id)}
function close({restoreFocus=true,commit=false}={}){
 const old=session.value
 if(!old)return false
 session.value=null
 window.removeEventListener('blur',interrupt)
 window.removeEventListener('resize',interrupt)
 document.removeEventListener('focusin',outsideFocus,true)
 if(restoreFocus&&old.viewport.isConnected)old.viewport.focus({preventScroll:true})
 if(!commit)emit('cancel',old.request)
 return true
}
function interrupt(){close({restoreFocus:false})}
function outsideFocus(e){if(session.value&&panel.value&&!panel.value.contains(e.target))interrupt()}
function openAt({viewport,clientX,clientY,request,allowed,variant='view',current=null}={}){
 if(session.value||!viewport?.isConnected||typeof viewport.focus!=='function'||
    !Array.isArray(allowed)||!request||!['view','mode'].includes(variant))return false
 const box=viewPieLayout(viewport.getBoundingClientRect(),{x:clientX,y:clientY},window.innerWidth,window.innerHeight)
 if(!box)return false
 const commands=variant==='mode'?modePieActions:viewPieActions
 const captured={viewport,request,box,variant,current:variant==='mode'&&modePieActions.includes(current)?current:null,
   allowed:commands.filter(id=>allowed.includes(id))}
 session.value=captured
 window.addEventListener('blur',interrupt);window.addEventListener('resize',interrupt)
 document.addEventListener('focusin',outsideFocus,true)
 void nextTick(()=>{if(session.value===captured)panel.value?.focus({preventScroll:true})})
 return true
}
function choose(id){
 if(!enabled(id))return false
 const request=session.value.request
 close({commit:true})
 emit('choose',id,request)
 return true
}
function keys(e){
 e.stopPropagation()
 if(!session.value||e.isComposing||e.keyCode===229)return
 if(e.key==='Escape'){e.preventDefault();close();return}
 if(modeVariant.value&&e.code==='Tab'&&e.ctrlKey&&!e.altKey&&!e.shiftKey&&!e.metaKey){
  e.preventDefault();return
 }
 if(e.ctrlKey||e.altKey||e.metaKey)return
 if(e.key==='Tab'){
  e.preventDefault()
  const buttons=[...(panel.value?.querySelectorAll('button:not(:disabled)')??[])]
  if(!buttons.length)return
  const old=buttons.indexOf(document.activeElement)
  const next=(old<0?(e.shiftKey?buttons.length-1:0):(old+(e.shiftKey?-1:1)+buttons.length)%buttons.length)
  buttons[next]?.focus({preventScroll:true})
  return
 }
 if(e.shiftKey)return
 const id=modeVariant.value?modePieKey(e.code,e.key):(viewPieNumber(e.code,e.key)??viewPieArrow(e.key))
 if(id){e.preventDefault();if(!e.repeat)choose(id)}
}
onBeforeUnmount(()=>close({restoreFocus:false}))
defineExpose({openAt,close})
</script>

<template>
 <Teleport to="body">
  <div v-if="session" class="vp-pie-layer" data-view-pie @keydown.capture="keys">
   <div class="vp-pie-mask" aria-hidden="true"
    @pointerdown.prevent.stop @pointerup.stop @wheel.prevent.stop
    @click.prevent.stop="close()" @contextmenu.prevent.stop="close()" @auxclick.prevent.stop="close()"/>
   <div ref="panel" :class="['vp-pie-panel',session.box.pie?'vp-pie-radial':'vp-pie-list']" :style="style"
     role="dialog" aria-modal="true" :aria-label="modeVariant?'模式切换':'视图导航'" tabindex="-1" @contextmenu.prevent.stop="close()">
    <div class="vp-pie-head">
     <strong>{{modeVariant?'模式 · Ctrl+Tab':'视图 · `'}}</strong>
     <small v-if="modeVariant">仅支持物体 / 编辑</small>
     <button v-else type="button" data-view-id="iso" :disabled="!enabled('iso')" title="Blender Link 的现有45°视角预设，非原生八方向菜单项" @click="choose('iso')">45° 用户视角</button>
     <button type="button" data-view-cancel @click="close()">取消</button>
    </div>
    <button v-for="slot in rows" :key="slot.id" type="button" :class="'vp-pie-'+slot.direction"
      :data-view-id="modeVariant?undefined:slot.id" :data-mode-id="modeVariant?slot.id:undefined"
      :title="modeVariant?(slot.supported?'切换网格编辑模式（仅网页）':'网页尚未实现'+(slot.id==='particle-edit'?'；Blender 仅部分网格有此项':'')):('视口快捷键：'+slot.viewportShortcut)"
      :aria-pressed="modeVariant&&slot.supported?session.current===slot.id:undefined"
      :disabled="!enabled(slot.id)" @click="choose(slot.id)">
      {{slot.label}} <kbd>{{slot.shortcut}}</kbd><small v-if="modeVariant&&!slot.supported" class="vp-mode-unavailable">未实现</small>
    </button>
   </div>
  </div>
 </Teleport>
</template>
<style scoped>
.vp-pie-layer{position:fixed;inset:0;z-index:30;pointer-events:none}
.vp-pie-mask{position:absolute;inset:0;background:#1115;pointer-events:auto;touch-action:none}
.vp-pie-panel{position:fixed;box-sizing:border-box;pointer-events:auto;outline:none;color:#ececec;font:12px/1.3 'Segoe UI','Microsoft YaHei',sans-serif}
.vp-pie-panel button{min-width:0;padding:5px 7px;border:1px solid #717171;border-radius:4px;background:#303030;box-shadow:0 3px 10px #0007;color:#ececec;font:inherit}
.vp-pie-panel button:not(:disabled):is(:hover,:focus-visible){background:#385777;border-color:#7daeee;outline:1px solid #7daeee}
.vp-pie-panel button[aria-pressed="true"]{background:#35485e;border-color:#7daeee}
.vp-mode-unavailable{display:block;color:#bcbcbc;font-size:10px}
.vp-pie-panel button:disabled{color:#aaa;opacity:.75;background:#292929;cursor:not-allowed}
.vp-pie-panel kbd{color:#bcbcbc;font-size:10px;line-height:1.2;font-family:inherit;white-space:nowrap}
.vp-pie-head{display:flex;align-items:center;flex-direction:column;gap:4px;background:#2a2a2a;padding:6px;border:1px solid #666;border-radius:5px;box-shadow:0 3px 10px #0007}
.vp-pie-radial{display:grid;grid-template:repeat(3,1fr)/repeat(3,1fr);gap:8px;align-items:center;justify-items:center}
.vp-pie-radial>button{width:94%;max-width:152px}
.vp-pie-radial .vp-pie-head{grid-area:2/2}.vp-pie-w{grid-area:2/1}.vp-pie-e{grid-area:2/3}
.vp-pie-n{grid-area:1/2}.vp-pie-s{grid-area:3/2}.vp-pie-nw{grid-area:1/1}.vp-pie-ne{grid-area:1/3}
.vp-pie-sw{grid-area:3/1}.vp-pie-se{grid-area:3/3}
.vp-pie-list{display:flex;flex-direction:column;gap:4px;overflow:auto;padding:5px;background:#282828;border:1px solid #656565;border-radius:5px}
.vp-pie-list>button{flex:none;text-align:left}.vp-pie-list .vp-pie-head{flex:none}
</style>
