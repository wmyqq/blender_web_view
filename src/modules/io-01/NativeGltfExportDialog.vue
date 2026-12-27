<script setup>
import {computed} from 'vue'
import {DialogRoot,DialogPortal,DialogOverlay,DialogContent,DialogTitle,DialogDescription,DialogClose} from 'reka-ui'
import {gltfExportFilename,gltfExportDraftAllowed} from './gltf-export-ui.mjs'
const props=defineProps({state:{type:Object,required:true}})
const emit=defineEmits(['update:open','update:draft','confirm','return-focus'])

const editing=computed(()=>props.state.phase==='editing'||props.state.phase==='error')
const filename=computed(()=>gltfExportFilename(props.state.draft?.format,props.state.scope?.revision))
const canSelected=computed(()=>gltfExportDraftAllowed(props.state.scope,{...props.state.draft,scope:'SELECTED'}))
const canExport=computed(()=>editing.value&&gltfExportDraftAllowed(props.state.scope,props.state.draft))
function change(key,value){if(editing.value&&props.state.draft)emit('update:draft',{...props.state.draft,[key]:value})}
function submit(){if(canExport.value)emit('confirm')}
</script>

<template>
 <DialogRoot :open="state.open" @update:open="emit('update:open',$event)">
  <DialogPortal>
   <DialogOverlay class="veil"/>
   <DialogContent class="help named-blend gltf-export-dialog" @close-auto-focus="emit('return-focus',$event)">
    <DialogTitle>导出 glTF 2.0</DialogTitle>
    <DialogDescription>使用 Blender 原生导出器生成下载副本，不保存或修改当前 .blend。</DialogDescription>
    <form v-if="state.scope&&state.draft" @submit.prevent="submit">
     <fieldset :disabled="!editing" class="gltf-export-fields">
      <label>格式 · Format
       <select aria-label="导出格式" :value="state.draft.format" @change="change('format',$event.target.value)">
        <option value="GLB">glTF Binary (.glb)</option>
        <option value="GLTF">glTF Separate (.gltf + 资源 ZIP)</option>
       </select>
      </label>
      <label>包含 · Include
       <select aria-label="导出范围" :value="state.draft.scope" @change="change('scope',$event.target.value)">
        <option value="SCENE">整个活动场景</option>
        <option value="SELECTED" :disabled="!canSelected">仅选中物体（{{state.scope.objects.length}}）</option>
       </select>
      </label>
      <label class="gltf-export-modifiers">
       <input type="checkbox" aria-label="应用修改器" :checked="state.draft.applyModifiers" @change="change('applyModifiers',$event.target.checked)">
       <span>应用修改器 · Apply Modifiers</span>
      </label>
     </fieldset>
     <p v-if="state.scope.objects.length&&!canSelected" class="gltf-export-note">当前选区超出可导出的名称数量或长度限制；仍可导出整个活动场景。</p>
     <p v-if="state.draft.scope==='SELECTED'" class="gltf-export-selection">
      {{state.scope.objects.slice(0,3).join('、')}}<span v-if="state.scope.objects.length>3"> 等 {{state.scope.objects.length}} 个物体</span>
     </p>
     <p v-if="state.draft.format==='GLTF'" class="gltf-export-note">下载 ZIP；解压后保留 .gltf 及同目录资源文件。</p>
     <p role="status" aria-live="polite" class="gltf-export-status">
      {{state.error||(state.phase==='exporting'?'Blender 正在导出副本…':filename+' · 不写入工程')}}
     </p>
     <div class="dialog-actions">
      <DialogClose as-child><button type="button">取消</button></DialogClose>
      <button type="submit" :disabled="!canExport" class="apply">导出</button>
     </div>
    </form>
   </DialogContent>
  </DialogPortal>
 </DialogRoot>
</template>

<style scoped>
.gltf-export-dialog{box-sizing:border-box;max-width:calc(100vw - 24px);max-height:calc(100dvh - 24px);overflow:auto}
.gltf-export-fields{display:grid;gap:10px;min-inline-size:0;border:0;padding:0;margin:0}
.gltf-export-fields label{display:grid;align-items:center;grid-template-columns:minmax(92px,.9fr) minmax(0,1.6fr);gap:8px}
.gltf-export-fields select{box-sizing:border-box;min-width:0;width:100%}
.gltf-export-fields .gltf-export-modifiers{display:flex;align-items:center;justify-content:flex-start}
.gltf-export-modifiers input{width:auto;flex:none}
.gltf-export-status,.gltf-export-selection,.gltf-export-note{overflow-wrap:anywhere}
@media(max-width:380px){.gltf-export-fields label:not(.gltf-export-modifiers){grid-template-columns:1fr;gap:3px}}
</style>
