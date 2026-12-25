<script setup>
import {MenubarContent, MenubarMenu, MenubarPortal, MenubarTrigger} from 'reka-ui'
import MeshMenuBranch from './MeshMenuBranch.vue'
const props = defineProps({
  catalog:{type:Array,required:true},
  selectionMode:{type:String,required:true},
  mergeTargets:{type:Object,default:()=>({})},
  hideUnselected:{type:Boolean,default:false},
})
const emit = defineEmits(['run','close-auto-focus'])
</script>

<template>
  <MenubarMenu value="mesh">
    <MenubarTrigger class="modeling-trigger">网格</MenubarTrigger>
    <MenubarPortal>
      <MenubarContent class="pop ui06-mesh-root" :side-offset="2" :collision-padding="6"
        @close-auto-focus="event=>emit('close-auto-focus',event)">
        <MeshMenuBranch v-bind="props" @run="action=>emit('run',action)" />
      </MenubarContent>
    </MenubarPortal>
  </MenubarMenu>
</template>

<style scoped>
.ui06-mesh-root { max-height:var(--reka-menubar-content-available-height,85vh); overflow:auto; }
</style>
