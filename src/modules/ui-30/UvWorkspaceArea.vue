<script setup>
import {computed,onMounted,onBeforeUnmount,ref,watch} from 'vue'
import {uvWorkspaceSplit} from './uv-workspace.mjs'

const props=defineProps({
 dedicated:Boolean,showUv:Boolean,baseline:{type:Number,default:50},
 documentKey:{type:[String,Number],required:true},canResize:{type:Function,required:true},
})
const host=ref(null),width=ref(0),override=ref(null)
const split=computed(()=>uvWorkspaceSplit(width.value,override.value??props.baseline))
const active=computed(()=>props.dedicated&&props.showUv)
const leftStyle=computed(()=>active.value&&width.value>1?{'--uv-workspace-left':split.value.left+'px'}:{})
let observer=null,drag=null
onMounted(()=>{
 observer=new ResizeObserver(()=>{width.value=host.value?.clientWidth??0})
 observer.observe(host.value);width.value=host.value.clientWidth
})
onBeforeUnmount(()=>observer?.disconnect())
watch(()=>props.documentKey,()=>{override.value=null;drag=null})
watch(active,value=>{if(!value)drag=null})
function adjust(px){
 if(!active.value||!props.canResize()||width.value<=1)return false
 override.value=uvWorkspaceSplit(width.value,100*px/(width.value-1)).percent
 return true
}
function start(e){
 if(e.button!==0||!active.value||!props.canResize())return
 e.preventDefault();e.stopPropagation()
 e.currentTarget.focus({preventScroll:true});e.currentTarget.setPointerCapture(e.pointerId)
 drag={id:e.pointerId,x:e.clientX,left:split.value.left,width:width.value,key:props.documentKey}
}
function move(e){
 if(!drag||drag.id!==e.pointerId||drag.width!==width.value||drag.key!==props.documentKey)return
 adjust(drag.left+e.clientX-drag.x)
}
function nudge(e){
 if(!['ArrowLeft','ArrowRight','Home'].includes(e.key))return
 e.preventDefault();e.stopPropagation()
 if(e.key==='Home'){reset();return}
 adjust(split.value.left+(e.key==='ArrowLeft'?-1:1)*(e.shiftKey?32:8))
}
function reset(){
 if(!props.canResize())return false
 override.value=null;drag=null;return true
}
defineExpose({reset})
</script>
<template>
 <div ref="host" class="uv-slot uv-workspace-area" :class="{'is-dedicated':dedicated}" :style="leftStyle">
  <div class="uv-split" :class="{'is-uv-open':showUv}">
   <slot/>
  </div>
  <div v-if="active&&width>1" class="uv-workspace-separator" role="separator" tabindex="0"
   aria-label="调整 UV 与 3D 区域宽度" aria-orientation="vertical" :aria-valuenow="Math.round(split.percent)"
   @pointerdown="start" @pointermove="move" @lostpointercapture="drag=null" @keydown="nudge"/>
 </div>
</template>
<style scoped>
.uv-workspace-area{position:relative}
.uv-workspace-area.is-dedicated>.uv-split.is-uv-open{
 grid-template-columns:minmax(0,var(--uv-workspace-left,50%)) minmax(0,1fr);grid-template-rows:minmax(0,1fr)
}
.uv-workspace-separator{position:absolute;top:0;bottom:0;left:var(--uv-workspace-left,50%);
 width:7px;transform:translateX(-3px);z-index:5;cursor:col-resize;touch-action:none;outline:none}
.uv-workspace-separator:is(:hover,:focus-visible){background:#6b91b38c}
</style>
