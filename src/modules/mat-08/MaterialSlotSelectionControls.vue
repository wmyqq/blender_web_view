<script setup>
import {computed} from 'vue'
import {captureMaterialSlotSelection} from './material-slot-selection.mjs'

const props=defineProps({availability:{type:Object,default:null},
  activeIndex:{type:Number,required:true},pending:{type:Object,default:null}})
const emit=defineEmits(['pick'])
const ready=computed(()=>!props.pending&&props.availability?.scope?.index===props.activeIndex)
function activate(action){
  if(!ready.value)return
  const intent=captureMaterialSlotSelection(props.availability.scope,action)
  if(intent)emit('pick',intent)
}
</script>

<template>
  <div class="material-slot-selection" aria-label="按原生活动材质槽选面">
    <div class="material-slot-selection-buttons">
      <button type="button" :disabled="!ready"
        :aria-label="'选择活动材质槽 #'+activeIndex+' 的可见面'" @click="activate('SELECT')">选择</button>
      <button type="button" :disabled="!ready"
        :aria-label="'取消选择活动材质槽 #'+activeIndex+' 的可见面'" @click="activate('DESELECT')">取消选择</button>
    </div>
    <p v-if="pending" class="hint" role="status">正在读取槽 #{{pending.index}} 的原始面…</p>
    <p v-else-if="availability?.reason" class="hint">{{availability.reason}}</p>
    <p v-else-if="ready" class="hint">只增减槽 #{{activeIndex}} 的可见原始面，不改材质或存档。</p>
  </div>
</template>

<style scoped>
.material-slot-selection{min-width:0;margin:4px 0;overflow-wrap:anywhere}
.material-slot-selection-buttons{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px}
.material-slot-selection-buttons button{min-width:0;padding-inline:3px;white-space:normal}
</style>
