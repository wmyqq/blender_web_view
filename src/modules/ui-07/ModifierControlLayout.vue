<script setup>
import {computed,useId} from 'vue'
import {partitionModifierPanels} from './modifier-control-layout.mjs'
const props=defineProps({stack:{type:Array,default:()=>[]},expanded:Boolean})
const emit=defineEmits(['update:expanded'])
const groups=computed(()=>partitionModifierPanels(props.stack))
const disclosureId=useId()+'-modifier-more'
</script>
<template>
 <div class="modifier-control-layout">
  <section v-if="groups.existing.length" class="modifier-present" aria-label="已有修改器设置">
   <template v-for="kind in groups.existing" :key="kind">
    <slot :name="kind"/>
   </template>
  </section>
  <template v-if="groups.more.length">
   <button type="button" class="wide modifier-more-toggle" :aria-expanded="expanded" :aria-controls="disclosureId"
     title="展开保留的旧添加入口及专用设置，不会写入项目。" @click="emit('update:expanded',!expanded)">
    <span aria-hidden="true">{{expanded?'▾':'▸'}}</span> {{groups.more.includes('BOOLEAN')?'更多添加／布尔设置':'更多添加／专用设置'}}（{{groups.more.length}}）
   </button>
   <section :hidden="!expanded" :id="disclosureId" class="modifier-more" aria-label="更多添加与专用设置">
    <template v-if="expanded">
    <p class="hint">优先使用上方「添加修改器」菜单。这里保留原有添加入口及专用设置。<template v-if="groups.more.includes('BOOLEAN')">布尔需先选另一个切割体。</template></p>
    <template v-for="kind in groups.more" :key="kind">
     <slot :name="kind"/>
    </template>
    </template>
   </section>
  </template>
 </div>
</template>
<style scoped>
.modifier-control-layout{min-width:0}
.modifier-present,.modifier-more{min-width:0}
.modifier-more-toggle{display:block;text-align:left;white-space:normal;margin:8px 0 4px;padding:5px}
.modifier-more{padding-left:5px;border-left:1px solid #505050}
.modifier-more[hidden]{display:none}
.modifier-more .hint{overflow-wrap:anywhere}
</style>
