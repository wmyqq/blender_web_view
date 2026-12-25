<script setup>
import {computed} from 'vue'
import MeshMenuRows from './MeshMenuRows.vue'
import {buildMeshMenu, meshMenuAction} from './mesh-menu.mjs'

const props = defineProps({
  catalog:{type:Array,required:true},
  selectionMode:{type:String,required:true},
  mergeTargets:{type:Object,default:()=>({})},
  hideUnselected:{type:Boolean,default:false},
})
const emit = defineEmits(['run'])
const items = computed(()=>buildMeshMenu(props))
function pick(id) {
  const action = meshMenuAction(items.value,id)
  if (action) emit('run',action)
}
</script>

<template>
  <MeshMenuRows :items="items" @pick="pick" />
</template>
