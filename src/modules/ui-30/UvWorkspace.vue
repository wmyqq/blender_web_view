<script setup>
import {computed,nextTick,onBeforeUnmount,onMounted,ref,shallowRef,watch} from 'vue';
import {arrangeUvWorkspace,DEFAULT_UV_RATIO,resizeUvWorkspace,UV_STACK_BREAKPOINT} from './uv-workspace-layout.mjs';

const props=defineProps({open:Boolean,workspaceKey:{type:String,default:'UV Editing'},
  initialRatio:{type:Number,default:DEFAULT_UV_RATIO},canChange:{type:Function,default:()=>true}});
const emit=defineEmits(['ratio-change','focus-region']);
const host=ref(null),uvPane=ref(null),viewportPane=ref(null),divider=ref(null);
const size=shallowRef([0,0]),stored=shallowRef(new Map()),draft=ref(null);
let observer,drag=null,epoch=0;
const axis=computed(()=>size.value[0]>UV_STACK_BREAKPOINT?'x':'y');
const initial=computed(()=>Number.isFinite(props.initialRatio)&&props.initialRatio>=0&&props.initialRatio<=1?props.initialRatio:DEFAULT_UV_RATIO);
const ratioFor=(key,a)=>stored.value.get(key)?.[a]??initial.value;
const ratio=computed(()=>draft.value??ratioFor(props.workspaceKey,axis.value));
const layout=computed(()=>arrangeUvWorkspace(...size.value,ratio.value,props.open));
const movable=computed(()=>!!layout.value.separator&&layout.value.maxFirst>layout.value.minFirst&&!!props.canChange());
const px=r=>r?{left:r.x+'px',top:r.y+'px',width:r.w+'px',height:r.h+'px'}:undefined;
const seamStyle=computed(()=>{
  const seam=layout.value.separator;
  if(!seam)return undefined;
  // Single native layout pixel; a 9px overlay makes the separator accessible.
  return px(layout.value.axis==='x'?{...seam,x:seam.x-4,w:9}:{...seam,y:seam.y-4,h:9});
});
const percent=p=>Math.round(100*p/Math.max(1,layout.value.total));
function save(key,a,value){
  if(value===ratioFor(key,a))return false;
  const next=new Map(stored.value);
  next.set(key,{...next.get(key),[a]:value});stored.value=next;
  emit('ratio-change',{workspaceKey:key,axis:a,ratio:value});return true;
}
function endDrag(commit=false){
  if(!drag)return;
  const d=drag,value=draft.value;
  drag=null;draft.value=null;
  if(d.target.hasPointerCapture(d.id))d.target.releasePointerCapture(d.id);
  if(commit&&value!==null&&props.open&&props.canChange()&&props.workspaceKey===d.key&&size.value===d.size)
    save(d.key,d.layout.axis,value);
}
function start(e){
  if(e.button!==0||e.isPrimary===false||!movable.value||!props.canChange()||drag)return;
  e.preventDefault();e.currentTarget.focus({preventScroll:true});
  try{e.currentTarget.setPointerCapture(e.pointerId)}catch{return;}
  drag={id:e.pointerId,target:e.currentTarget,key:props.workspaceKey,size:size.value,layout:layout.value,
    start:layout.value.axis==='x'?e.clientX:e.clientY};
}
function move(e){
  if(!drag||e.pointerId!==drag.id)return;
  if(!props.open||!props.canChange()||props.workspaceKey!==drag.key||size.value!==drag.size){endDrag();return;}
  const position=drag.layout.axis==='x'?e.clientX:e.clientY;
  draft.value=resizeUvWorkspace(drag.layout,drag.layout.firstSize+position-drag.start);
}
function finish(e){if(drag?.id===e.pointerId){move(e);endDrag(true);}}
function cancel(e){if(drag?.id===e.pointerId)endDrag();}
function nudge(e){
  if(e.key==='Escape'&&drag){e.preventDefault();endDrag();return;}
  if(!movable.value||!props.canChange()||drag)return;
  const l=layout.value,keys=l.axis==='x'?['ArrowLeft','ArrowRight']:['ArrowUp','ArrowDown'];
  let pixels;
  if(keys.includes(e.key))pixels=l.firstSize+(e.key===keys[0]?-1:1)*(e.shiftKey?32:8);
  else if(e.key==='Home')pixels=l.minFirst;
  else if(e.key==='End')pixels=l.maxFirst;
  else return;
  e.preventDefault();save(props.workspaceKey,l.axis,resizeUvWorkspace(l,pixels));
}
function reset(){
  if(!props.canChange())return false;
  endDrag();const next=new Map(stored.value);next.delete(props.workspaceKey);stored.value=next;return true;
}
function resetDocument(){endDrag();epoch++;stored.value=new Map();}
function focusRegion(region){emit('focus-region',region);}
function returnFocusIfLost(){
  const doc=host.value?.ownerDocument,active=doc?.activeElement;
  if(!active||!(uvPane.value?.contains(active)||divider.value?.contains(active)))return;
  const turn=++epoch;
  nextTick(()=>{
    if(turn!==epoch||props.open||!viewportPane.value?.isConnected)return;
    if(doc.activeElement!==doc.body&&doc.activeElement!==doc.documentElement&&doc.activeElement!==active)return;
    const selector='[data-ui30-return-focus],canvas[tabindex]';
    (viewportPane.value.querySelector(selector)??viewportPane.value).focus({preventScroll:true});
  });
}
watch(()=>props.open,open=>{endDrag();if(!open)returnFocusIfLost();else epoch++;},{flush:'sync'});
watch(()=>props.workspaceKey,()=>endDrag(),{flush:'sync'});
watch(()=>props.canChange(),allowed=>{if(!allowed)endDrag();},{flush:'sync'});
onMounted(()=>{
  observer=new ResizeObserver(([entry])=>{
    const next=[Math.floor(entry.contentRect.width),Math.floor(entry.contentRect.height)];
    if(next[0]===size.value[0]&&next[1]===size.value[1])return;
    endDrag();size.value=next;
  });
  observer.observe(host.value);
});
onBeforeUnmount(()=>{epoch++;endDrag();observer?.disconnect();});
defineExpose({reset,resetDocument});
</script>

<template>
  <div ref="host" class="ui30-workspace" :data-uv-workspace-open="open" :data-uv-workspace-axis="layout.axis??'none'">
    <section v-if="open" ref="uvPane" class="ui30-pane" data-ui30-area="uv" data-ui-region="uv-plane" aria-label="UV 编辑区域"
      :style="px(layout.uv)" @focusin="focusRegion('uv-plane')" @keydown.stop @keyup.stop @wheel.stop>
      <slot name="uv"/>
    </section>
    <section ref="viewportPane" class="ui30-pane" data-ui30-area="viewport" data-ui-region="viewport" aria-label="3D 视口区域"
      tabindex="-1" :style="px(layout.viewport)" @focusin="focusRegion('viewport')">
      <slot name="viewport"/>
    </section>
    <div v-if="layout.separator" ref="divider" class="ui30-separator" :class="layout.axis" :style="seamStyle"
      data-ui30-area="separator" data-ui-region="uv-layout-separator" tabindex="0" role="separator" aria-label="调整 UV 与 3D 工作区比例"
      :aria-orientation="layout.axis==='x'?'vertical':'horizontal'" :aria-valuemin="percent(layout.minFirst)"
      :aria-valuemax="percent(layout.maxFirst)" :aria-valuenow="percent(layout.firstSize)" :aria-disabled="!movable"
      @focusin="focusRegion('separator')" @keydown.stop="nudge" @keyup.stop @wheel.stop @pointerdown.stop="start"
      @pointermove.stop="move" @pointerup.stop="finish" @pointercancel.stop="cancel" @lostpointercapture="cancel"/>
  </div>
</template>

<style scoped>
.ui30-workspace{position:relative;width:100%;height:100%;min-width:0;min-height:0;overflow:hidden;background:#202020}
.ui30-pane{position:absolute;min-width:0;min-height:0;overflow:hidden;outline:none;overscroll-behavior:contain}
.ui30-pane:focus-visible{outline:1px solid #79a9e6;outline-offset:-1px}
.ui30-separator{position:absolute;z-index:5;touch-action:none;outline:none}
.ui30-separator.x{cursor:col-resize}.ui30-separator.y{cursor:row-resize}
.ui30-separator[aria-disabled=true]{cursor:default}
.ui30-separator:not([aria-disabled=true]):hover,.ui30-separator:focus-visible{background:#6b91b38c}
</style>
