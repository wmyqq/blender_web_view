<script setup>
import {computed,onMounted,onBeforeUnmount,ref,shallowRef} from 'vue';
import {arrange,joinPair,minimum,resizeSplit,treeFromPanels} from './workspace-layout.mjs';

const props=defineProps({workspaceKey:{type:String,required:true},baseline:{type:Object,required:true},
  showTimeline:Boolean,maxViewport:Boolean,canChange:{type:Function,required:true}});
const ids=['viewport','timeline','outliner','properties'];
const labels={'':'调整右栏宽度','0':'调整底栏区域高度','1':'调整大纲区域高度'};
const host=ref(null),size=ref([0,0]),overrides=shallowRef(new Map());
let observer,drag=null;
onMounted(()=>{
  observer=new ResizeObserver(([e])=>{const {width,height}=e.contentRect;size.value=[Math.floor(width),Math.floor(height)];});
  observer.observe(host.value);
});
onBeforeUnmount(()=>observer?.disconnect());
const root=computed(()=>overrides.value.get(props.workspaceKey)??treeFromPanels(props.baseline,props.showTimeline));
const placement=computed(()=>{
  const [w,h]=size.value,[mw,mh]=minimum(root.value);
  // The viewport slot remains mounted even while the host or other areas are unavailable.
  if(props.maxViewport||w<mw||h<mh)return {areas:[{id:'viewport',x:0,y:0,w,h}],seams:[]};
  return arrange(root.value,w,h);
});
const areas=computed(()=>Object.fromEntries(placement.value.areas.map(a=>[a.id,a])));
const px=r=>r?{left:r.x+'px',top:r.y+'px',width:r.w+'px',height:r.h+'px'}:undefined;
const handle=r=>px(r.axis==='x'?{...r,x:r.x-3,w:7}:{...r,y:r.y-3,h:7});
function save(tree){overrides.value=new Map(overrides.value).set(props.workspaceKey,tree);}
function setPosition(seam,p){if(props.canChange())save(resizeSplit(root.value,seam,p));}
function start(e,seam){
  if(e.button!==0)return;
  e.preventDefault();
  if(!props.canChange())return;
  e.currentTarget.focus({preventScroll:true});
  e.currentTarget.setPointerCapture(e.pointerId);
  drag={seam,id:e.pointerId,key:props.workspaceKey,size:size.value,p:seam.axis==='x'?e.clientX:e.clientY};
}
function move(e){
  if(!drag||drag.id!==e.pointerId||drag.key!==props.workspaceKey||drag.size!==size.value)return;
  setPosition(drag.seam,drag.seam.firstSize+(drag.seam.axis==='x'?e.clientX:e.clientY)-drag.p);
}
function nudge(e,seam){
  const keys=seam.axis==='x'?['ArrowLeft','ArrowRight']:['ArrowUp','ArrowDown'];
  if(!keys.includes(e.key))return;
  e.preventDefault();e.stopPropagation();
  setPosition(seam,seam.firstSize+(e.key===keys[0]?-1:1)*(e.shiftKey?32:8));
}
function reset(){
  if(!props.canChange())return false;
  const next=new Map(overrides.value);next.delete(props.workspaceKey);overrides.value=next;return true;
}
function mergeTimeline(){
  if(!props.canChange()||props.maxViewport||!areas.value.timeline)return false;
  save(joinPair(root.value,'0','viewport'));return true;
}
function resetDocument(){drag=null;overrides.value=new Map();}
defineExpose({reset,resetDocument,mergeTimeline});
</script>
<template>
  <main ref="host" class="area-dock areas">
    <section v-for="id in ids" :key="id" v-show="!!areas[id]" class="area-cell" :data-dock-area="id" :style="px(areas[id])">
      <slot :name="id"/>
    </section>
    <div v-for="s in placement.seams" :key="s.path" role="separator" tabindex="0" class="area-seam" :class="s.axis"
      :style="handle(s)" :aria-label="labels[s.path]" :aria-valuenow="Math.round(100*s.firstSize/s.total)"
      :aria-orientation="s.axis==='x'?'vertical':'horizontal'" @pointerdown="start($event,s)"
      @pointermove="move" @lostpointercapture="drag=null" @keydown="nudge($event,s)"></div>
  </main>
</template>
<style scoped>
.area-dock{position:relative;min-width:0;min-height:0;overflow:hidden;background:#171719}
.area-cell{position:absolute;overflow:hidden;min-width:0;min-height:0}
.area-seam{position:absolute;z-index:5;touch-action:none}
.area-seam.x{cursor:col-resize}
.area-seam.y{cursor:row-resize}
.area-seam:hover,.area-seam:focus-visible{background:#6b91b38c}
</style>
