<script setup>
import {computed} from 'vue'
import EditorTypeIcon from './modules/ui-editor-type/EditorTypeIcon.vue'
const p=defineProps({timeline:Object,shown:Number,pending:Number,previewing:Boolean,disabled:Boolean})
const emit=defineEmits(['frame','restore'])
const fileFrame=computed(()=>(p.timeline?.frame??1)+(p.timeline?.subframe??0))
const lo=computed(()=>Math.floor(Math.min(p.timeline?.first??1,p.timeline?.preview?.[0]??Infinity,fileFrame.value,p.shown??Infinity,p.pending??Infinity)))
const hi=computed(()=>Math.max(lo.value+1,Math.ceil(Math.max(p.timeline?.last??250,p.timeline?.preview?.[1]??-Infinity,fileFrame.value,p.shown??-Infinity,p.pending??-Infinity))))
const pct=n=>100*(n-lo.value)/(hi.value-lo.value)
const pos=n=>pct(n)+'%'
const majorStep=computed(()=>{
  const rough=(hi.value-lo.value)/10
  const power=10**Math.floor(Math.log10(rough))
  return Math.max(1,([1,2,5,10].find(n=>n*power>=rough)||10)*power)
})
const ticks=computed(()=>{
  const values=[]
  for(let i=Math.ceil(lo.value/majorStep.value)*majorStep.value;i<=hi.value;i+=majorStep.value)values.push(i)
  return values
})
const minorTicks=computed(()=>{
  const step=Math.max(1,Math.floor(majorStep.value/5))
  if(step>=majorStep.value)return []
  const values=[]
  for(let i=Math.ceil(lo.value/step)*step;i<=hi.value;i+=step)if(i%majorStep.value!==0)values.push(i)
  return values
})
const visibleFrame=computed(()=>p.shown??fileFrame.value)
const atEdge=n=>pct(n)<4?'left':pct(n)>96?'right':'middle'
const visibleMarkers=computed(()=>(p.timeline?.markers||[]).filter(m=>m.frame>=lo.value&&m.frame<=hi.value))
function choose(field){
  if(p.disabled||field.validity.badInput||field.value==='')return
  const n=field.valueAsNumber
  if(Number.isFinite(n)&&Math.abs(n)<=1048574)emit('frame',n)
}
const fmt=n=>Number(n.toFixed(3)).toString()
</script>
<template>
  <section class="timeline" aria-label="Blender 时间轴">
    <div class="editorbar">
      <EditorTypeIcon kind="timeline"/><b>时间轴</b>
      <div class="frame-range" v-if="timeline" title="Blender 场景帧范围（只读）" aria-label="场景帧范围">
        <span><small>起始</small>{{timeline.first}}</span>
        <span><small>结束</small>{{timeline.last}}</span>
      </div>
      <span class="range-preview" v-if="timeline?.preview">预览 {{timeline.preview.join('–')}}</span>
      <div class="space"></div>
      <output aria-live="polite">{{pending==null?'画面 '+fmt(visibleFrame):'求值 '+fmt(pending)+' · 当前画面 '+fmt(visibleFrame)}}</output>
      <input type="number" step="any" min="-1048574" max="1048574" aria-label="预览帧"
        :value="pending??shown??fileFrame" :disabled="disabled" @change="choose($event.target)" @keydown.enter.prevent="choose($event.target)">
      <button class="restore-frame" :disabled="!previewing" @click="emit('restore')">回到存档帧</button>
      <slot name="actions"/>
    </div>
    <div class="timeline-body">
      <div class="timeline-track">
        <span v-if="timeline" class="scene-range" :style="{left:pos(timeline.first),width:(pct(timeline.last)-pct(timeline.first))+'%'}"></span>
        <span v-if="timeline?.preview" class="preview-region" :style="{left:pos(timeline.preview[0]),width:(pct(timeline.preview[1])-pct(timeline.preview[0]))+'%'}"></span>
        <span v-for="n in minorTicks" :key="'minor'+n" class="grid-line minor" :style="{left:pos(n)}" aria-hidden="true"></span>
        <span v-for="n in ticks" :key="'major'+n" class="grid-line major" :style="{left:pos(n)}" aria-hidden="true"></span>
        <div class="ruler" aria-label="帧刻度">
          <!-- Native range input keeps mouse dragging and keyboard scrubbing.
               The actual displayed frame is the server-confirmed blue playhead. -->
          <input aria-label="拖动查看 Blender 帧" class="frame-slider" type="range" step="1" :min="lo" :max="hi"
            :value="Math.round(pending??shown??fileFrame)" :disabled="disabled" @input="choose($event.target)">
          <span v-for="n in minorTicks" :key="n" class="minor-tick" :style="{left:pos(n)}" aria-hidden="true"></span>
          <button v-for="n in ticks" :key="n" type="button" class="tick" :class="atEdge(n)"
            :style="{left:pos(n)}" :aria-label="'预览第 '+n+' 帧'" :disabled="disabled" @click="emit('frame',n)">{{n}}</button>
        </div>
        <div class="timeline-markers" aria-label="时间轴标记">
          <button v-for="m in visibleMarkers" :key="m.frame+':'+m.name" :title="m.name+' · '+m.frame"
            :class="atEdge(m.frame)" :style="{left:pos(m.frame)}" :disabled="disabled" @click="emit('frame',m.frame)">◆ {{m.name}}</button>
        </div>
        <span class="playhead" :style="{left:pos(visibleFrame)}" aria-hidden="true">
          <span class="frame-head" :class="atEdge(visibleFrame)">{{fmt(visibleFrame)}}</span>
        </span>
        <span v-if="pending!=null&&pending!==visibleFrame" class="pending-head" :style="{left:pos(pending)}" aria-hidden="true"></span>
      </div>
    </div>
  </section>
</template>

<style scoped>
/* Blender 4.3.2 factory theme, Dope Sheet/Timeline: scrub #1d1d1d,
   current frame #4772b3, grid #161616, preview range #a14d0066.
   This is a read-only frame preview and restore UI, not a keyframe editor. */
.timeline .editorbar {
  gap: 4px;
  background: #303030;
  overflow-x: auto;
  overflow-y: hidden;
  scrollbar-width: thin;
}
.timeline .editorbar > * { flex-shrink: 0; }
.timeline .editorbar > .space { flex: 1 1 0; }
.frame-range { display: flex; align-items: center; gap: 2px; margin-left: 5px; white-space: nowrap; }
.frame-range span {
  display: inline-flex; align-items: center; gap: 6px;
  background: #252525; padding: 2px 5px; border: 1px solid #3d3d3d; border-radius: 3px;
  font-variant-numeric: tabular-nums;
}
.frame-range small { color: #b5b5b5; font-size: 10px; }
.timeline .range-preview { color: #e7b484; white-space: nowrap; font-size: 10px; }
.timeline output { color: #c7d9ee; font-variant-numeric: tabular-nums; }
.timeline .editorbar input { width: 64px; text-align: right; background: #545454; border-color: #3d3d3d; }
.timeline .timeline-body {
  padding: 0 9px;
  background: #202020;
  min-height: 0;
  flex: 1;
}
.timeline-track { position: relative; height: 100%; background: #242424; overflow: hidden; }
.scene-range, .preview-region, .grid-line {
  position: absolute; top: 0; bottom: 0; pointer-events: none;
}
.scene-range { background: #303030; }
.timeline .preview-region { background: #a14d0066; }
.grid-line { width: 1px; background: #161616; }
.grid-line.minor { opacity: .55; }
.timeline .ruler {
  height: 25px; background: #1d1d1dc0; border-bottom: 1px solid #161616;
  z-index: 1; overflow: visible;
}
.timeline .frame-slider {
  position: absolute; inset: 0; width: 100%; height: 100%;
  appearance: none; border: 0; opacity: 0;
  cursor: ew-resize; margin: 0; padding: 0;
  z-index: 1;
}
.timeline .frame-slider::-webkit-slider-thumb { appearance: none; width: 2px; height: 25px; }
.timeline .frame-slider::-moz-range-thumb { appearance: none; width: 2px; height: 25px; border: 0; }
.timeline .ruler:has(.frame-slider:focus-visible) { outline: 2px solid #73a8df; outline-offset: -2px; }
.minor-tick { position: absolute; bottom: 0; height: 4px; width: 1px; background: #626262; pointer-events: none; }
.timeline .tick {
  position: absolute; top: 0; bottom: 0; height: 24px; min-width: 21px;
  display: flex; align-items: flex-start; justify-content: center;
  transform: translateX(-50%); margin: 0; padding: 2px 2px 0;
  border: 0; background: transparent; color: #b0b0b0; border-radius: 2px;
  font: 10px/1.4 ui-monospace,monospace; z-index: 2;
}
.timeline .tick::after { content: ''; position: absolute; bottom: 0; left: 50%; height: 6px; width: 1px; background: #888; }
.timeline .tick.left { transform: none; }
.timeline .tick.right { transform: translateX(-100%); }
.timeline .tick.left::after { left: 0; }
.timeline .tick.right::after { left: auto; right: 0; }
.timeline .tick:hover:not(:disabled) { color: #fff; background: #4b4b4b88; }
.timeline .tick:focus-visible { outline-offset: -1px; }
.timeline .timeline-markers { height: calc(100% - 25px); min-height: 0; position: relative; overflow: hidden; }
.timeline .timeline-markers button {
  top: 2px; z-index: 1; background: #292929e6; color: #dedede;
  border: 1px solid #505050; padding: 0 4px;
  min-height: 15px; font-size: 10px; font-family: inherit; line-height: 13px; border-radius: 2px;
}
.timeline .timeline-markers button:hover:not(:disabled) { background: #454545; }
.timeline .timeline-markers button.right { transform: translateX(-100%); }
.timeline .playhead {
  position: absolute; top: 0; bottom: 0; border: 0; width: 1px;
  background: #4772b3; box-shadow: 0 0 0 0.5px #4772b3;
  pointer-events: none; z-index: 3;
}
.frame-head {
  position: absolute; top: 0; transform: translateX(-50%); padding: 2px 5px;
  min-width: 22px; text-align: center; background: #4772b3; color: #fff;
  border-radius: 2px; font-size: 11px; font-variant-numeric: tabular-nums; white-space: nowrap;
}
.frame-head.left { transform: none; }
.frame-head.right { transform: translateX(-100%); }
.pending-head {
  position: absolute; top: 0; bottom: 0; border-left: 1px dashed #b8d5f8;
  pointer-events: none; z-index: 2;
}
</style>
