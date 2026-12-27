<script setup>
import {computed,ref,watch} from 'vue'
import {referenceState,referenceContentUrl} from './reference-image-ui.mjs'
const props=defineProps({object:{type:Object,required:true},canEdit:Boolean,revision:Number,loadImage:Function})
const emit=defineEmits(['edit'])
const r=computed(()=>referenceState(props.object))
const compact=n=>Number(n.toPrecision(7)).toString()
const preview=ref(null)
watch(()=>[r.value?.name,r.value?.imageName,r.value?.packed,r.value?.format,props.revision,props.loadImage],async(_next,_before,onCleanup)=>{
 preview.value=null
 const current=r.value,revision=props.revision
 if(!current?.packed||!props.loadImage||!Number.isSafeInteger(revision)||revision<0)return
 const abort=new AbortController()
 onCleanup(()=>abort.abort())
 try{
  const reply=await props.loadImage(current,revision,abort.signal)
  if(!abort.signal.aborted)preview.value=referenceContentUrl(reply,current,revision)
 }catch{/* metadata stays visible if packed content is unavailable */}
},{immediate:true})
</script>
<template>
 <section v-if="r" class="content inspect-readonly reference-image-properties" aria-label="参考图像属性">
  <h3>图像空物体 <span>Image Empty</span></h3>
  <div v-if="preview" class="reference-inspector-preview"><img :src="preview" :style="{opacity:r.opacity}" alt="原生打包参考图预览" @error="preview=null"></div>
  <dl>
   <dt>图像</dt><dd>{{r.imageName}}</dd>
   <dt>尺寸</dt><dd>{{r.dimensions?.every(Boolean)?r.dimensions.join(' × ')+' px':'未知'}}</dd>
   <dt>类型</dt><dd>{{r.kind==='BACKGROUND'?'背景':r.kind==='REFERENCE'?'参考':'图像'}}</dd>
   <dt>显示尺寸</dt><dd>{{compact(r.displaySize)}}</dd>
   <dt>不透明度</dt><dd>{{compact(r.opacity)}}</dd>
   <dt>打包到 .blend</dt><dd>{{r.packed?'已打包':'未打包'}}</dd>
  </dl>
  <button type="button" :disabled="!canEdit||!r.editable" @click="emit('edit')">调整参考图属性…</button>
 </section>
</template>
<style scoped>
.reference-image-properties dd{overflow-wrap:anywhere}
.reference-inspector-preview{display:grid;place-items:center;min-height:48px;max-height:130px;overflow:hidden;background:#343434}
.reference-inspector-preview img{display:block;max-height:130px;max-width:100%;object-fit:contain;image-orientation:none}
</style>
