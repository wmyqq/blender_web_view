<script setup>
import {computed} from 'vue'
import {DialogRoot,DialogPortal,DialogOverlay,DialogContent,DialogTitle,DialogDescription,DialogClose} from 'reka-ui'
import {REFERENCE_IMAGE_ACCEPT,REFERENCE_IMAGE_MAX_BYTES} from './reference-image-file.mjs'
import {REFERENCE_IMAGE_LIMITS,referenceImageOptions} from './reference-image-ui.mjs'

const props=defineProps({state:{type:Object,required:true},canApply:Boolean})
const emit=defineEmits(['close','configure','choose','clear-image','confirm','return-focus'])
const adding=computed(()=>props.state.scope?.action==='add')
const committing=computed(()=>props.state.phase==='committing')
const locked=computed(()=>committing.value||props.state.phase==='uncertain')
const options=computed(()=>referenceImageOptions(props.state.draft,props.state.scope?.action))
const previewOpacity=computed(()=>options.value?.opacity??1)
const maxMiB=REFERENCE_IMAGE_MAX_BYTES/1024/1024
function change(key,value){
 if(!locked.value&&props.state.draft)emit('configure',{...props.state.draft,[key]:value})
}
function selectFile(event){
 const file=event.target.files?.[0]
 // Allow choosing the same file again after clearing an invalid choice.
 event.target.value=''
 if(file&&!locked.value)emit('choose',file)
}
function onOpenChange(value){if(!value&&!committing.value)emit('close')}
function confirm(){if(props.canApply&&!locked.value&&options.value)emit('confirm',props.state)}
</script>

<template>
 <DialogRoot :open="state.open" @update:open="onOpenChange">
  <DialogPortal><DialogOverlay class="veil inset-veil"/>
   <DialogContent class="help inset-help reference-image-dialog"
     @close-auto-focus="emit('return-focus',$event)"
     @escape-key-down="committing&&$event.preventDefault()"
     @pointer-down-outside="committing&&$event.preventDefault()">
    <DialogTitle>{{adding?'添加参考图像 · Add Image Empty':'参考图像属性 · Image Empty'}}</DialogTitle>
    <DialogDescription v-if="adding">选择本机照片或蓝图。预览不会上传；应用时创建 Blender 原生图像空物体，并把原图打包到 .blend。</DialogDescription>
    <DialogDescription v-else>调整这个原生图像空物体的显示尺寸与透明度，不替换图像或改变对象变换。</DialogDescription>
    <fieldset v-if="state.draft" class="reference-fields" :disabled="locked">
     <template v-if="adding">
      <label class="reference-field"><span>类型 · Type</span>
       <select aria-label="图像类型" :value="state.draft.kind" @change="change('kind',$event.target.value)">
        <option value="REFERENCE">参考 · Reference</option>
        <option value="BACKGROUND">背景 · Background</option>
       </select>
      </label>
      <label class="reference-file"><span>图片 · PNG / JPEG，最大 {{maxMiB}} MiB</span>
       <input type="file" aria-label="选择本地参考图片" :accept="REFERENCE_IMAGE_ACCEPT" @change="selectFile">
      </label>
      <template v-if="state.descriptor">
       <div class="reference-preview">
        <img :src="state.descriptor.url" :style="{opacity:previewOpacity}" alt="所选本地参考图预览">
       </div>
       <div class="reference-file-detail" aria-live="polite">
        <span>{{state.descriptor.name}} · {{state.descriptor.width}} × {{state.descriptor.height}} px</span>
        <button type="button" @click="emit('clear-image')">移除图片</button>
       </div>
      </template>
      <p class="reference-pack">打包到 .blend：始终启用。源文件不会被修改。</p>
     </template>
     <p v-else class="reference-file-detail">{{state.scope.reference.name}} · {{state.scope.reference.imageName}}</p>
     <label class="reference-field"><span>显示尺寸 · Size</span>
      <input type="number" aria-label="参考图显示尺寸" :value="state.draft.displaySize"
       :min="REFERENCE_IMAGE_LIMITS.displaySize[0]" :max="REFERENCE_IMAGE_LIMITS.displaySize[1]" step="any" required
       @input="change('displaySize',$event.target.value)">
     </label>
     <label class="reference-field"><span>不透明度 · Opacity</span>
      <input type="number" aria-label="参考图不透明度" :value="state.draft.opacity" min="0" max="1" step="any" required
       @input="change('opacity',$event.target.value)">
     </label>
    </fieldset>
    <p class="inset-stage" role="status" aria-live="polite">
     {{!options&&state.draft?'请输入合法尺寸和 0–1 的不透明度。':state.message || (adding?'尚未提交。':'确认后保存参数；未提交前不会改变文件。')}}
    </p>
    <div class="dialog-actions">
     <DialogClose as-child><button type="button" :disabled="committing">{{state.phase==='uncertain'?'关闭':'取消'}}</button></DialogClose>
     <button class="apply" type="button" :disabled="!canApply||locked||!options" @click="confirm">{{adding?'添加并打包':'应用属性'}}</button>
    </div>
   </DialogContent>
  </DialogPortal>
 </DialogRoot>
</template>

<style scoped>
.help.inset-help.reference-image-dialog{width:min(390px,calc(100vw - 24px));max-height:calc(100dvh - 44px);overflow:auto;overscroll-behavior:contain}
.reference-fields{border:0;margin:0;padding:0;min-width:0}
.reference-field{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:8px 0}
.reference-field input,.reference-field select{width:9em;min-width:0}
.reference-file{display:grid;gap:5px;margin:8px 0}
.reference-file input{width:100%;min-width:0;font-size:inherit}
.reference-preview{display:grid;place-items:center;min-height:80px;max-height:min(170px,35dvh);overflow:hidden;background-color:#303030;background-image:conic-gradient(#3b3b3b 25%,#303030 0 50%,#3b3b3b 0 75%,#303030 0);background-size:16px 16px}
.reference-preview img{display:block;max-height:min(170px,35dvh);width:100%;height:auto;object-fit:contain;image-orientation:none}
.reference-file-detail{display:flex;justify-content:space-between;align-items:center;gap:6px;margin:6px 0;overflow-wrap:anywhere}
.reference-file-detail button{flex:none}
.reference-pack{opacity:.82;margin:6px 0}
.dialog-actions{flex-wrap:wrap}
</style>
