<script setup>
import {ref} from 'vue';
import WorkspaceShell from '../../../src/modules/ui-04/WorkspaceShell.vue';
import {createWorkspaceState,updateWorkspaceState} from '../../../src/modules/ui-04/workspace-state.mjs';
import SegmentedChoice from '../../../src/modules/ui-02/SegmentedChoice.vue';
import PreviewScene from '../ui-01/PreviewScene.vue';

const active=ref('Layout');
const state=ref(createWorkspaceState());
const rows=['立方体','灯光','相机'];
const categories=[{value:'object',label:'对象'},{value:'mesh',label:'网格'},{value:'modifier',label:'修改器'}];
function update(ws,type,value){state.value=updateWorkspaceState(state.value,ws,{type,value});}
function visible(ws){return rows.filter(x=>x.includes(state.value[ws].outliner.filter.trim()));}
</script>

<template>
  <WorkspaceShell v-model:workspace="active">
    <template #toolbar="{workspace}"><strong>{{workspace==='Layout'?'物体模式':'编辑模式'}}</strong></template>
    <template #viewport><div class="scene"><PreviewScene /></div></template>
    <template #outliner="{workspace}">
      <section class="pane">
        <input type="search" :aria-label="workspace+' 大纲搜索'" :value="state[workspace].outliner.filter"
          placeholder="搜索场景对象" @input="update(workspace,'outliner.filter',$event.target.value)">
        <button type="button" :aria-expanded="!state[workspace].outliner.collapsed.includes('scene')"
          @click="state=updateWorkspaceState(state,workspace,{type:'outliner.toggle',id:'scene'})">场景集合</button>
        <ul v-if="!state[workspace].outliner.collapsed.includes('scene')"><li v-for="row in visible(workspace)" :key="row">{{row}}</li></ul>
      </section>
    </template>
    <template #properties="{workspace}">
      <section class="pane">
        <SegmentedChoice :model-value="state[workspace].properties.category" :options="categories"
          :label="workspace+' 属性分类'" @update:model-value="update(workspace,'properties.category',$event)" />
        <p>{{categories.find(x=>x.value===state[workspace].properties.category)?.label}} · 样例面板</p>
      </section>
    </template>
    <template #timeline="{workspace}">
      <section v-if="state[workspace].timeline" class="time">
        <label>预览帧 <input type="range" min="1" max="250" :value="state[workspace].timeline.frame"
          @input="update(workspace,'timeline.frame',Number($event.target.value))"></label>
        <output>{{state[workspace].timeline.frame}}</output>
      </section>
    </template>
    <template #status="{workspace}">{{workspace}} · 独立样例，不修改 .blend</template>
  </WorkspaceShell>
</template>

<style scoped>
:global(html),:global(body),:global(#app){margin:0;width:100%;height:100%;background:#282829;color:#ddd;font:13px system-ui,sans-serif;color-scheme:dark}
.scene{position:relative;height:100%;min-height:8rem}.pane{display:grid;gap:5px;padding:6px}.pane input{min-width:0}
.pane ul,.pane p{margin:0;padding:4px}.pane ul{padding-left:20px}.time{padding:4px 8px;display:flex;gap:8px;align-items:center}
</style>
