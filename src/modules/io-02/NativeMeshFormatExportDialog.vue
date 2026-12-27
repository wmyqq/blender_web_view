<script setup>
import {computed} from 'vue'
import {DialogRoot,DialogPortal,DialogOverlay,DialogContent,DialogTitle,DialogDescription,DialogClose} from 'reka-ui'
import {meshFormatExportFilename,meshFormatExportDraftAllowed,meshFormatSelectedAllowed,
 meshFormatAxes,meshFormatScaleLimits,meshFormatDraftProblem} from './mesh-format-export-ui.mjs'
const props=defineProps({state:{type:Object,required:true}})
const emit=defineEmits(['update:open','update:draft','confirm','return-focus'])

const editing=computed(()=>props.state.phase==='editing'||props.state.phase==='error')
const filename=computed(()=>meshFormatExportFilename(props.state.draft?.format,props.state.scope?.revision))
const canSelected=computed(()=>meshFormatSelectedAllowed(props.state.scope))
const canExport=computed(()=>editing.value&&meshFormatExportDraftAllowed(props.state.scope,props.state.draft))
const scaleLimits=computed(()=>meshFormatScaleLimits[props.state.draft?.format]??meshFormatScaleLimits.OBJ)
const problem=computed(()=>meshFormatDraftProblem(props.state.draft))
function change(key,value){if(editing.value&&props.state.draft)emit('update:draft',{...props.state.draft,[key]:value})}
function submit(){if(canExport.value)emit('confirm')}
</script>

<template>
 <DialogRoot :open="state.open" @update:open="emit('update:open',$event)">
  <DialogPortal>
   <DialogOverlay class="veil"/>
   <DialogContent class="help named-blend mesh-format-export-dialog" @close-auto-focus="emit('return-focus',$event)">
    <DialogTitle>导出 OBJ / FBX</DialogTitle>
    <DialogDescription>使用 Blender 原生导出器生成下载副本，不保存或修改当前 .blend。</DialogDescription>
    <form v-if="state.scope&&state.draft" @submit.prevent="submit" novalidate>
     <fieldset :disabled="!editing" class="mesh-format-export-fields">
      <label>格式 · Format
       <select aria-label="导出格式" :value="state.draft.format" @change="change('format',$event.target.value)">
        <option value="OBJ">Wavefront OBJ (.obj + 资源 ZIP)</option>
        <option value="FBX">FBX Binary (.fbx)</option>
       </select>
      </label>
      <label>包含 · Include
       <select aria-label="导出范围" :aria-describedby="state.draft.scope==='SCENE'?'native-mesh-export-scope-note':undefined" :value="state.draft.scope" @change="change('scope',$event.target.value)">
        <option value="SCENE">整个活动场景</option>
        <option value="SELECTED" :disabled="!canSelected">仅选中物体（{{state.scope.objects.length}}）</option>
       </select>
      </label>
      <p v-if="state.draft.scope==='SCENE'" id="native-mesh-export-scope-note" class="mesh-format-export-note" data-native-scope-note aria-live="polite">
       {{state.draft.format==='FBX'?'FBX 的整个活动场景可能包含隐藏物体。':'OBJ 的整个活动场景跳过隐藏物体。'}}
       若要排除隐藏备用物体，请使用明确的“仅选中物体”。
      </p>
      <label>比例 · Scale
       <input type="number" :min="scaleLimits[0]" :max="scaleLimits[1]" step="any" aria-label="导出比例"
        :value="state.draft.globalScale" @input="change('globalScale',$event.target.value)">
      </label>
      <label>前向轴 · Forward
       <select aria-label="前向轴" :value="state.draft.axisForward" @change="change('axisForward',$event.target.value)">
        <option v-for="axis in meshFormatAxes" :key="axis" :value="axis">{{axis}}</option>
       </select>
      </label>
      <label>向上轴 · Up
       <select aria-label="向上轴" :value="state.draft.axisUp" @change="change('axisUp',$event.target.value)">
        <option v-for="axis in meshFormatAxes" :key="axis" :value="axis">{{axis}}</option>
       </select>
      </label>
      <label class="mesh-format-export-check">
       <input type="checkbox" aria-label="应用修改器" :checked="state.draft.applyModifiers" @change="change('applyModifiers',$event.target.checked)">
       <span>应用修改器 · Apply Modifiers</span>
      </label>
      <label class="mesh-format-export-check">
       <input type="checkbox" aria-label="导出材质" :checked="state.draft.exportMaterials" @change="change('exportMaterials',$event.target.checked)">
       <span>导出材质 · Export Materials</span>
      </label>
     </fieldset>
     <p v-if="state.scope.objects.length&&!canSelected" class="mesh-format-export-note">当前选区超出可导出的名称数量或长度限制；仍可导出整个活动场景。</p>
     <p v-if="state.draft.scope==='SELECTED'" class="mesh-format-export-selection">
      {{state.scope.objects.slice(0,3).join('、')}}<span v-if="state.scope.objects.length>3"> 等 {{state.scope.objects.length}} 个物体</span>
     </p>
     <p v-if="state.draft.format==='OBJ'" class="mesh-format-export-note">下载 ZIP；解压后保留 .obj、.mtl 及关联纹理文件（如有）。</p>
     <p v-else-if="state.draft.exportMaterials" class="mesh-format-export-note">FBX 将嵌入可导出的纹理资源。</p>
     <p v-if="state.draft.format==='OBJ'&&state.draft.scope==='SCENE'" class="mesh-format-export-note">OBJ 按 Blender 原生规则跳过隐藏对象。</p>
     <p v-if="state.draft.exportMaterials" class="mesh-format-export-note">混合材质空槽可能显示为无纹理的中性占位材质。</p>
     <p role="status" aria-live="polite" class="mesh-format-export-status">
      {{state.error||(state.phase==='exporting'?'Blender 正在导出副本…':problem||filename+' · 不写入工程')}}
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
.mesh-format-export-dialog{box-sizing:border-box;max-width:calc(100vw - 24px);max-height:calc(100dvh - 24px);overflow:auto}
.mesh-format-export-fields{display:grid;gap:10px;min-inline-size:0;border:0;padding:0;margin:0}
.mesh-format-export-fields label{display:grid;align-items:center;grid-template-columns:minmax(92px,.9fr) minmax(0,1.6fr);gap:8px}
.mesh-format-export-fields select,.mesh-format-export-fields input[type=number]{box-sizing:border-box;min-width:0;width:100%}
.mesh-format-export-fields .mesh-format-export-check{display:flex;align-items:center;justify-content:flex-start}
.mesh-format-export-check input{width:auto;flex:none}
.mesh-format-export-status,.mesh-format-export-selection,.mesh-format-export-note{overflow-wrap:anywhere}
@media(max-width:380px){.mesh-format-export-fields label:not(.mesh-format-export-check){grid-template-columns:1fr;gap:3px}}
</style>
