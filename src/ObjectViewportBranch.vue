<script setup>
import {MenubarItem,MenubarSeparator,MenubarSub,MenubarSubTrigger,MenubarSubContent,MenubarPortal} from 'reka-ui'
defineProps({items:{type:Array,required:true}})
defineEmits(['run','submenu'])
</script>
<template>
  <template v-for="item in items" :key="item.id">
    <MenubarSeparator v-if="item.separator" class="sep"/>
    <MenubarSub v-else-if="item.children" @update:open="$emit('submenu',item.id,$event)">
      <MenubarSubTrigger>{{item.label}} <kbd>›</kbd></MenubarSubTrigger>
      <MenubarPortal><MenubarSubContent :class="['pop',item.contentClass]" :side-offset="3" :collision-padding="6" :aria-label="item.ariaLabel">
        <ObjectViewportBranch :items="item.children" @run="$emit('run',$event)" @submenu="(id,open)=>$emit('submenu',id,open)"/>
      </MenubarSubContent></MenubarPortal>
    </MenubarSub>
    <MenubarItem v-else :disabled="!item.enabled" @select="$emit('run',item.id)" :title="item.title">
      {{item.label}} <kbd v-if="item.shortcut">{{item.shortcut}}</kbd><kbd v-else-if="item.unimplemented">未实现</kbd>
    </MenubarItem>
  </template>
</template>
