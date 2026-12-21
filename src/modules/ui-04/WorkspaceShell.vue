<script setup>
import {computed, reactive, watch} from 'vue';
import AreaDock from '../ui-01/AreaDock.vue';
const props=defineProps({
  workspace:{type:String,default:'Layout',validator:value=>value==='Layout'||value==='Modeling'},
});
const emit=defineEmits(['update:workspace']);
const panes=[{id:'Layout',label:'布局'},{id:'Modeling',label:'建模'}];
const selected=computed(()=>props.workspace==='Modeling'?'Modeling':'Layout');
const layout={left:1122/1363*100,outliner:160/882*100,timeline:64/882*100};
const baseline={Layout:layout,Modeling:{...layout,timeline:null}};
const visited=reactive(new Set());
// Keep slots mounted after the first visit, but hide inactive controls.
watch(selected, workspace=>visited.add(workspace), {immediate:true});
const canChange=Object.fromEntries(panes.map(({id})=>[id,()=>selected.value===id]));
function choose(id){if(id!==selected.value)emit('update:workspace',id);}
</script>

<template>
  <div class="workspace-shell" :data-workspace="selected">
    <header class="shell-header">
      <strong class="shell-brand">Blender Link</strong>
      <nav class="shell-navigation" aria-label="工作区">
        <button v-for="pane in panes" :key="pane.id" type="button"
          :aria-pressed="selected===pane.id" @click="choose(pane.id)">{{pane.label}}</button>
      </nav>
      <template v-for="pane in panes" :key="pane.id">
        <div v-if="visited.has(pane.id)" v-show="selected===pane.id" class="shell-toolbar">
          <slot name="toolbar" :workspace="pane.id" :active="selected===pane.id" />
        </div>
      </template>
    </header>
    <template v-for="pane in panes" :key="pane.id">
      <AreaDock v-if="visited.has(pane.id)" :inert="selected!==pane.id"
        :aria-hidden="selected!==pane.id || undefined"
        :aria-label="pane.label+'区域'" :data-workspace-dock="pane.id" class="shell-dock"
        :workspace-key="pane.id" :baseline="baseline[pane.id]" :show-timeline="pane.id==='Layout'"
        :can-change="canChange[pane.id]">
        <template #viewport><slot name="viewport" :workspace="pane.id" :active="selected===pane.id" /></template>
        <template #timeline><slot v-if="pane.id==='Layout'" name="timeline" :workspace="pane.id" :active="selected===pane.id" /></template>
        <template #outliner><slot name="outliner" :workspace="pane.id" :active="selected===pane.id" /></template>
        <template #properties><slot name="properties" :workspace="pane.id" :active="selected===pane.id" /></template>
      </AreaDock>
    </template>
    <footer class="shell-footer" aria-label="工作区状态栏">
      <template v-for="pane in panes" :key="pane.id">
        <div v-if="visited.has(pane.id)" v-show="selected===pane.id" class="shell-status">
          <slot name="status" :workspace="pane.id" :active="selected===pane.id" />
        </div>
      </template>
    </footer>
  </div>
</template>

<style scoped>
.workspace-shell{display:grid;grid-template:30px minmax(0,1fr) 24px/minmax(0,1fr);block-size:100%;min-width:0;min-height:0;background:#222326;color:#e4e5e6}
.shell-header,.shell-footer{display:flex;align-items:center;gap:10px;padding-inline:9px;min-width:0;background:#242527}
.shell-header{grid-row:1;border-bottom:1px solid #171719}
.shell-footer{grid-row:3;border-top:1px solid #171719;color:#babcbe;font-size:11px}
.shell-brand{flex:none;color:#ffb568;font-size:13px}
.shell-navigation{display:flex;gap:2px}
.shell-navigation button{min-height:24px;padding:0 10px;border:1px solid transparent;border-radius:3px;background:transparent;color:inherit;font:inherit;cursor:pointer}
.shell-navigation button[aria-pressed=true]{background:#45484c;border-color:#55585b}
.shell-navigation button:focus-visible{outline:2px solid #86b7f1;outline-offset:-2px}
.shell-toolbar,.shell-status{flex:1;min-width:0}
.shell-dock{grid-column:1;grid-row:2}
/* Keep retained docks measured; display:none sends a zero-size resize,
   briefly removing their slots on return. inert excludes hidden controls. */
.shell-dock[aria-hidden=true]{visibility:hidden;pointer-events:none}
</style>
