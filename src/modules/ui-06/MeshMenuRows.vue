<script setup>
import {MenubarItem, MenubarPortal, MenubarSeparator, MenubarSub,
  MenubarSubContent, MenubarSubTrigger} from 'reka-ui'
defineProps({items:{type:Array,required:true}})
const emit = defineEmits(['pick'])
</script>

<template>
  <template v-for="item in items" :key="item.id">
    <MenubarSeparator v-if="item.separator" class="sep" />
    <MenubarSub v-else-if="item.children">
      <MenubarSubTrigger :data-mesh-menu-id="item.id">
        <span>{{item.label}}</span><kbd v-if="item.shortcut">{{item.shortcut}}</kbd><span aria-hidden="true" class="mesh-arrow">›</span>
      </MenubarSubTrigger>
      <MenubarPortal>
        <MenubarSubContent class="pop ui06-mesh-content" :side-offset="2" :collision-padding="6">
          <MeshMenuRows :items="item.children" @pick="id=>emit('pick',id)" />
        </MenubarSubContent>
      </MenubarPortal>
    </MenubarSub>
    <MenubarItem v-else :data-mesh-menu-id="item.id" :disabled="!item.enabled" @select="emit('pick',item.id)">
      <span>{{item.label}}</span>
      <small v-if="item.unimplemented" class="mesh-unimplemented">未移植</small>
      <kbd v-else-if="item.shortcut">{{item.shortcut}}</kbd>
    </MenubarItem>
  </template>
</template>

<style scoped>
.mesh-arrow { margin-inline-start:auto; }
kbd + .mesh-arrow { margin-inline-start:0; }
.mesh-unimplemented { margin-inline-start:auto; white-space:nowrap; }
.ui06-mesh-content { max-height:var(--reka-menubar-content-available-height,85vh); overflow:auto; }
</style>
