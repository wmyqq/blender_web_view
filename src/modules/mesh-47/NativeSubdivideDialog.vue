<script setup>
import {computed} from 'vue'
import {DialogRoot,DialogPortal,DialogOverlay,DialogContent,DialogTitle,DialogDescription,DialogClose} from 'reka-ui'
import {SUBDIVIDE_CORNERS,SUBDIVIDE_LIMITS,subdivideOptions} from './subdivide-ui.mjs'

const props=defineProps({open:Boolean,scope:Object,draft:Object,state:Object,canPreview:Boolean,canApply:Boolean})
const emit=defineEmits(['update:open','update:draft','preview','discard','confirm','return-focus'])
const phase=computed(()=>props.state?.phase??'idle')
const scopeLabel={v:'顶点',e:'边',f:'面'}
const numericFields=[
 ['cuts','切数 · Number of Cuts','1'],
 ['smoothness','平滑度 · Smoothness','any'],
 ['fractal','分形 · Fractal','any'],
 ['fractalAlongNormal','沿法线 · Along Normal','any'],
 ['seed','随机种子 · Random Seed','1']
]
const valid=computed(()=>!!subdivideOptions(props.draft))
function change(key,value){
 if(props.open&&props.draft&&phase.value==='idle')emit('update:draft',{...props.draft,[key]:value})
}
</script>

<template>
 <DialogRoot :open="open" @update:open="emit('update:open',$event)">
  <DialogPortal><DialogOverlay class="veil inset-veil"/>
   <DialogContent class="help inset-help subdivide-mesh-dialog" @close-auto-focus="emit('return-focus',$event)">
    <DialogTitle>细分 · Subdivide</DialogTitle>
    <DialogDescription>Blender 原生细分当前选区，可能连带切分相邻面。预览不写入存档。</DialogDescription>
    <template v-if="scope&&draft">
     <p>对象：{{scope.object}} · 选中 {{scope.ids.length}} {{scopeLabel[scope.mode]}}</p>
     <fieldset class="subdivide-fields" :disabled="phase!=='idle'">
      <label v-for="[key,label,step] in numericFields" :key="key">
       <span>{{label}}</span>
       <input :aria-label="label" type="number" :step="step"
        :min="SUBDIVIDE_LIMITS[key][0]" :max="SUBDIVIDE_LIMITS[key][1]"
        :value="draft[key]" @input="change(key,$event.target.value)">
      </label>
      <label>
       <span>四边角类型 · Quad Corner Type</span>
       <select aria-label="四边角类型 · Quad Corner Type" :value="draft.quadcorner" @change="change('quadcorner',$event.target.value)">
        <option v-for="[id,label] in SUBDIVIDE_CORNERS" :key="id" :value="id">{{label}}</option>
       </select>
      </label>
      <label>
       <span>创建多边面 · Create N-Gons</span>
       <input type="checkbox" :checked="draft.ngon" @change="change('ngon',$event.target.checked)">
      </label>
     </fieldset>
     <p v-if="draft.ngon&&draft.quadcorner!=='STRAIGHT_CUT'" class="subdivide-warning">Blender 对非直切角类型不会生成多边面。</p>
     <p class="inset-stage" role="status">{{state?.stage || (valid ? '设置参数后计算预览；未写入存档。' : '请检查参数范围；切数和随机种子必须为整数。')}}</p>
     <template v-if="state?.preview">
      <p>原生预览：点／边／面 {{state.preview.before.join('／')}} → {{state.preview.after.join('／')}}</p>
      <p>青色标记为原生结果中的已选顶点与边；确认才写入。</p>
     </template>
    </template>
    <div class="dialog-actions">
     <DialogClose as-child><button type="button" :disabled="phase==='committing'">取消</button></DialogClose>
     <button v-if="phase==='ready'||phase==='error'" type="button" @click="emit('discard')">调整参数</button>
     <button v-else type="button" :disabled="!canPreview||!valid||phase!=='idle'" @click="emit('preview')">计算预览</button>
     <button class="apply" type="button" :disabled="!canApply||phase!=='ready'" @click="emit('confirm',state)">应用细分</button>
    </div>
   </DialogContent>
  </DialogPortal>
 </DialogRoot>
</template>
<style scoped>
.help.inset-help.subdivide-mesh-dialog{width:min(360px,calc(100vw - 24px));max-height:calc(100dvh - 44px);overflow:auto;overscroll-behavior:contain}
.subdivide-fields{border:0;margin:0;padding:0;min-width:0}
.subdivide-fields label{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:7px 0}
.subdivide-fields input[type=number],.subdivide-fields select{width:9.5em;min-width:0}
.subdivide-warning{color:#e6b36e}
.dialog-actions{flex-wrap:wrap}
</style>
