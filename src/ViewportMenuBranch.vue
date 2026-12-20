<script setup>
import {MenubarItem,MenubarSeparator,MenubarSub,MenubarSubTrigger,MenubarSubContent,MenubarPortal} from 'reka-ui'
defineProps({items:{type:Array,required:true}})
defineEmits(['run'])
</script>

<template>
  <template v-for="item in items" :key="item.id">
    <MenubarSeparator v-if="item.separator" class="menu-divider"/>
    <MenubarSub v-else-if="item.children">
      <MenubarSubTrigger>{{item.label}} ›</MenubarSubTrigger>
      <MenubarPortal><MenubarSubContent class="pop" :side-offset="3">
        <ViewportMenuBranch :items="item.children" @run="$emit('run',$event)"/>
      </MenubarSubContent></MenubarPortal>
    </MenubarSub>
    <MenubarItem v-else :disabled="!item.enabled" @select="$emit('run',item.id)">
      {{item.label}} <kbd v-if="item.shortcut">{{item.shortcut}}</kbd><small v-else-if="item.unimplemented">未移植</small>
    </MenubarItem>
  </template>
</template>
