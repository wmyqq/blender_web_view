<script setup>
import {MenubarRoot,MenubarMenu,MenubarTrigger,MenubarPortal,MenubarContent,MenubarSub,MenubarSubTrigger,MenubarSubContent} from 'reka-ui'
import ObjectViewportBranch from './ObjectViewportBranch.vue'
defineProps({modelValue:{type:String,required:true},groups:{type:Array,required:true}})
defineEmits(['update:modelValue','run','submenu','close-auto-focus'])
</script>
<template>
  <MenubarRoot class="bar-menu object-viewport-menubar" aria-label="3D 视口物体菜单" :model-value="modelValue" @update:model-value="$emit('update:modelValue',$event)">
    <MenubarMenu v-for="group in groups" :key="group.id" :value="group.id">
      <MenubarTrigger class="object-viewport-trigger">{{group.label}}</MenubarTrigger>
      <MenubarPortal><MenubarContent :class="['pop',group.contentClass]" :side-offset="2" :collision-padding="6" @close-auto-focus="$emit('close-auto-focus',$event)">
        <ObjectViewportBranch :items="group.items" @run="$emit('run',$event)" @submenu="(id,open)=>$emit('submenu',id,open)"/>
      </MenubarContent></MenubarPortal>
    </MenubarMenu>
    <MenubarMenu value="ov-compact">
      <MenubarTrigger class="object-viewport-compact-trigger">视口菜单</MenubarTrigger>
      <MenubarPortal><MenubarContent class="pop object-viewport-compact" :side-offset="2" :collision-padding="6" @close-auto-focus="$emit('close-auto-focus',$event)">
        <MenubarSub v-for="group in groups" :key="group.id">
          <MenubarSubTrigger>{{group.label}} <kbd>›</kbd></MenubarSubTrigger>
          <MenubarPortal><MenubarSubContent :class="['pop',group.contentClass]" :side-offset="3" :collision-padding="6">
            <ObjectViewportBranch :items="group.items" @run="$emit('run',$event)" @submenu="(id,open)=>$emit('submenu',id,open)"/>
          </MenubarSubContent></MenubarPortal>
        </MenubarSub>
      </MenubarContent></MenubarPortal>
    </MenubarMenu>
  </MenubarRoot>
</template>
