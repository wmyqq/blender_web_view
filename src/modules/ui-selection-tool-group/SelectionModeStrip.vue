<script setup>
import {computed} from 'vue'
const props=defineProps({tool:String,modelValue:String,disabled:Boolean,combine:Boolean})
const emit=defineEmits(['update:modelValue'])
const options=computed(()=>[
  {id:'SET',name:'替换 (Set)',detail:'每笔以命中元素替换选区'},
  {id:'ADD',name:'扩展 (Extend)',detail:'每笔加选；Ctrl 临时减选'},
  {id:'SUB',name:'减去 (Subtract)',detail:'每笔减选；Shift 临时加选'},
  ...(props.tool==='circle'?[]:[
    {id:'XOR',name:'差集 (Difference)',detail:props.combine?'切换命中元素的选中状态':'仅普通物体／穿透点和面已接入',unsupported:!props.combine},
    {id:'AND',name:'交集 (Intersect)',detail:props.combine?'保留命中且已选中的可参与元素；Shift+Ctrl 临时交集':'仅普通物体／穿透点和面已接入',unsupported:!props.combine},
  ]),
])
</script>
<template>
  <div class="selection-mode-strip" role="group" aria-label="持续选择模式" title="仅影响当前选择工具笔划；Shift 临时加选，Ctrl 临时减选">
    <button v-for="option in options" :key="option.id" type="button"
      :aria-label="option.name" :title="option.name+'：'+option.detail"
      :aria-pressed="modelValue===option.id" :disabled="disabled||option.unsupported"
      @click="emit('update:modelValue',option.id)">
      <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round">
        <rect v-if="option.id==='SET'" x="4" y="4" width="12" height="12" fill="currentColor" fill-opacity=".55"/>
        <template v-else-if="option.id==='ADD'||option.id==='SUB'">
          <rect x="2.5" y="6.5" width="10" height="10" :fill="option.id==='ADD'?'currentColor':'none'" fill-opacity=".24"/>
          <rect x="7.5" y="2.5" width="10" height="10" fill="currentColor" fill-opacity=".18"/>
          <path d="M9.5 7.5h6M12.5 4.5v6" v-if="option.id==='ADD'"/>
          <path d="M9.5 7.5h6" v-else/>
        </template>
        <template v-else>
          <rect x="2.5" y="6.5" width="10" height="10"/><rect x="7.5" y="2.5" width="10" height="10"/>
          <path v-if="option.id==='XOR'" d="M2.5 6.5h5v6h5v4h-10zM7.5 2.5h10v10h-5v-6h-5z" fill="currentColor" fill-opacity=".5"/>
          <rect v-else x="7.5" y="6.5" width="5" height="6" fill="currentColor" fill-opacity=".65"/>
        </template>
      </svg>
    </button>
  </div>
</template>
<style scoped>
.selection-mode-strip{display:inline-flex;align-items:center;flex:0 0 auto;gap:1px}
.selection-mode-strip button{display:grid;place-items:center;width:23px;min-width:23px;padding:2px}
.selection-mode-strip svg{width:17px;height:17px;display:block}
</style>
