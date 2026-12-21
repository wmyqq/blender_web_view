<script setup>
import {computed} from 'vue'
import Icon from './Icon.vue'
const p=defineProps({timeline:Object,shown:Number,pending:Number,previewing:Boolean,disabled:Boolean})
const emit=defineEmits(['frame','restore'])
const fileFrame=computed(()=>(p.timeline?.frame??1)+(p.timeline?.subframe??0))
const lo=computed(()=>Math.floor(Math.min(p.timeline?.first??1,fileFrame.value,p.shown??Infinity,p.pending??Infinity)))
const hi=computed(()=>Math.max(lo.value+1,Math.ceil(Math.max(p.timeline?.last??250,fileFrame.value,p.shown??-Infinity,p.pending??-Infinity))))
const pct=n=>100*(n-lo.value)/(hi.value-lo.value)
const pos=n=>pct(n)+'%'
const ticks=computed(()=>{
  const rough=(hi.value-lo.value)/10
  const power=10**Math.floor(Math.log10(rough))
  const step=Math.max(1,([1,2,5,10].find(n=>n*power>=rough)||10)*power)
  const values=[]
  for(let i=Math.ceil(lo.value/step)*step;i<=hi.value;i+=step)values.push(i)
  return values
})
function choose(field){
  if(field.validity.badInput||field.value==='')return
  if(Number.isFinite(field.valueAsNumber))emit('frame',field.valueAsNumber)
}
const fmt=n=>Number(n.toFixed(3)).toString()
</script>
<template>
  <section class="timeline" aria-label="Blender 时间轴">
    <div class="editorbar">
      <Icon name="time"/><b>时间轴</b>
      <span class="dim" v-if="timeline">场景 {{timeline.first}}–{{timeline.last}}</span>
      <span class="range-preview" v-if="timeline?.preview">预览 {{timeline.preview.join('–')}}</span>
      <div class="space"></div>
      <output aria-live="polite">{{pending==null?'画面 '+fmt(shown??fileFrame):'求值 '+fmt(pending)+' · 当前画面 '+fmt(shown??fileFrame)}}</output>
      <input type="number" step="any" min="-1048574" max="1048574" aria-label="预览帧"
        :value="pending??shown??fileFrame" :disabled="disabled" @change="choose($event.target)" @keydown.enter.prevent="choose($event.target)">
      <button :disabled="!previewing" @click="emit('restore')">回到存档帧</button>
      <slot name="actions"/>
    </div>
    <div class="timeline-body">
      <div class="ruler">
        <div v-if="timeline?.preview" class="preview-region" :style="{left:pos(timeline.preview[0]),width:(pct(timeline.preview[1])-pct(timeline.preview[0]))+'%'}"></div>
        <span v-for="n in ticks" :key="n" class="tick" :style="{left:pos(n)}">{{n}}</span>
        <span class="playhead" :style="{left:pos(shown??fileFrame)}"></span>
      </div>
      <input aria-label="拖动查看 Blender 帧" class="frame-slider" type="range" step="1" :min="lo" :max="hi"
        :value="Math.round(pending??shown??fileFrame)" :disabled="disabled" @input="choose($event.target)">
      <div class="timeline-markers" aria-label="时间轴标记">
        <button v-for="m in timeline?.markers||[]" :key="m.frame+':'+m.name" :title="m.name+' · '+m.frame"
          :style="{left:pos(m.frame)}" :disabled="disabled" @click="emit('frame',m.frame)">◆ {{m.name}}</button>
      </div>
    </div>
  </section>
</template>
