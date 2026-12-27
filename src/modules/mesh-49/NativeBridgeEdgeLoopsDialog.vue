<script setup>
import {computed} from 'vue'
import {DialogRoot,DialogPortal,DialogOverlay,DialogContent,DialogTitle,DialogDescription,DialogClose} from 'reka-ui'
import {BRIDGE_LOOP_TYPES,BRIDGE_INTERPOLATIONS,BRIDGE_PROFILE_SHAPES,BRIDGE_LIMITS,bridgeEdgeLoopsOptions} from './bridge-edge-loops-ui.mjs'

const props=defineProps({open:Boolean,scope:Object,draft:Object,state:Object,canPreview:Boolean,canApply:Boolean})
const emit=defineEmits(['update:open','update:draft','preview','discard','confirm','return-focus'])
const phase=computed(()=>props.state?.phase??'idle')
const scopeLabel={v:'顶点',e:'边',f:'面'}
const fields=[
 {key:'type',label:'连接环 · Connect Loops',options:BRIDGE_LOOP_TYPES},
 {key:'useMerge',label:'合并 · Merge',checkbox:true},
 {key:'mergeFactor',label:'合并系数 · Merge Factor',step:'any'},
 {key:'twistOffset',label:'扭转偏移 · Twist Offset',step:'1'},
 {key:'numberCuts',label:'切数 · Number of Cuts',step:'1'},
 {key:'interpolation',label:'插值 · Interpolation',options:BRIDGE_INTERPOLATIONS},
 {key:'smoothness',label:'平滑度 · Smoothness',step:'any'},
 {key:'profileShapeFactor',label:'轮廓系数 · Profile Factor',step:'any'},
 {key:'profileShape',label:'轮廓形状 · Profile Shape',options:BRIDGE_PROFILE_SHAPES}
]
const valid=computed(()=>!!bridgeEdgeLoopsOptions(props.draft))
function change(key,value){
 if(props.open&&props.draft&&phase.value==='idle')emit('update:draft',{...props.draft,[key]:value})
}
</script>

<template>
 <DialogRoot :open="open" @update:open="emit('update:open',$event)">
  <DialogPortal><DialogOverlay class="veil inset-veil"/>
   <DialogContent class="help inset-help bridge-edge-loops-dialog" @close-auto-focus="emit('return-focus',$event)">
    <DialogTitle>桥接循环边 · Bridge Edge Loops</DialogTitle>
    <DialogDescription>由 Blender 原生工具计算选区的桥接。点、边、面模式均可使用；预览不写入存档。</DialogDescription>
    <template v-if="scope&&draft">
     <p>对象：{{scope.object}} · 选中 {{scope.ids.length}} {{scopeLabel[scope.mode]}}</p>
     <fieldset class="bridge-edge-loops-fields" :disabled="phase!=='idle'">
      <label v-for="{key,label,options,checkbox,step} in fields" :key="key">
       <span>{{label}}</span>
       <select v-if="options" :aria-label="label" :value="draft[key]" @change="change(key,$event.target.value)">
        <option v-for="[id,caption] in options" :key="id" :value="id">{{caption}}</option>
       </select>
       <input v-else-if="checkbox" :aria-label="label" type="checkbox" :checked="draft[key]" @change="change(key,$event.target.checked)">
       <input v-else :aria-label="label" type="number" :min="BRIDGE_LIMITS[key][0]" :max="BRIDGE_LIMITS[key][1]"
        :step="step" :value="draft[key]" @input="change(key,$event.target.value)">
      </label>
     </fieldset>
     <p class="inset-stage" role="status">{{state?.stage || (valid ? '设置参数后计算预览；确认才写入存档。' : '请检查参数范围；扭转偏移和切数必须为整数。')}}</p>
     <template v-if="state?.preview">
      <p>原生预览：点／边／面 {{state.preview.before.join('／')}} → {{state.preview.after.join('／')}}</p>
      <p>青色标记为原生结果中的已选顶点与边。</p>
     </template>
    </template>
    <div class="dialog-actions">
     <DialogClose as-child><button type="button" :disabled="phase==='committing'">取消</button></DialogClose>
     <button v-if="phase==='ready'||phase==='error'" type="button" @click="emit('discard')">调整参数</button>
     <button v-else type="button" :disabled="!canPreview||!valid||phase!=='idle'" @click="emit('preview')">计算预览</button>
     <button class="apply" type="button" :disabled="!canApply||phase!=='ready'" @click="emit('confirm',state)">应用桥接</button>
    </div>
   </DialogContent>
  </DialogPortal>
 </DialogRoot>
</template>
<style scoped>
.help.inset-help.bridge-edge-loops-dialog{width:min(400px,calc(100vw - 24px));max-height:calc(100dvh - 44px);overflow:auto;overscroll-behavior:contain}
.bridge-edge-loops-fields{border:0;margin:0;padding:0;min-width:0}
.bridge-edge-loops-fields label{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);align-items:center;gap:8px;margin:7px 0}
.bridge-edge-loops-fields input[type=number],.bridge-edge-loops-fields select{box-sizing:border-box;width:100%;min-width:0}
.bridge-edge-loops-fields input[type=checkbox]{justify-self:end}
.dialog-actions{flex-wrap:wrap}
</style>
