<script setup>
import {computed,ref,useId,watch} from 'vue'
import {DialogRoot,DialogPortal,DialogOverlay,DialogContent,DialogTitle,DialogDescription,DialogClose} from 'reka-ui'
import {DEFAULT_MATERIAL_CREATE_HEX,MATERIAL_CREATE_NAME_BYTES,materialCreateLinearRgb,materialCreateName} from '../mat-06/material-slot-create.mjs'

const props=defineProps({
  open:Boolean,session:{type:Object,default:null},
  name:{type:String,default:''},hex:{type:String,default:DEFAULT_MATERIAL_CREATE_HEX},
  disabled:Boolean,stale:Boolean,reason:{type:String,default:null},
})
const emit=defineEmits(['update:open','update:name','update:hex','confirm','return-focus'])
const nameInput=ref(null),cancelButton=ref(null),nameComposing=ref(false),colorComposing=ref(false)
const nameHintId=useId(),nameErrorId=useId(),colorHintId=useId()
const hasSession=computed(()=>typeof props.session?.object==='string'&&!!props.session.object&&
  Number.isSafeInteger(props.session.slotCount)&&Number.isSafeInteger(props.session.index)&&props.session.index>=0&&
  props.session.index<props.session.slotCount&&Number.isSafeInteger(props.session.faceCount)&&
  props.session.faceCount>=0&&Array.isArray(props.session.knownNames))
const fieldsDisabled=computed(()=>props.disabled||props.stale||!!props.reason||!hasSession.value)
const mayChange=()=>props.open&&!fieldsDisabled.value
const nameDraft=computed({get:()=>props.name,set:value=>{if(mayChange())emit('update:name',value)}})
const hexDraft=computed({get:()=>props.hex,set:value=>{if(mayChange())emit('update:hex',value)}})
const nameValidation=computed(()=>materialCreateName(props.name,props.session?.knownNames))
const linearRgb=computed(()=>materialCreateLinearRgb(props.hex))
const nameError=computed(()=>!nameComposing.value&&typeof props.name==='string'&&props.name.length?nameValidation.value.error:null)
const colorError=computed(()=>!colorComposing.value&&!linearRgb.value)
const canConfirm=computed(()=>mayChange()&&!nameComposing.value&&!colorComposing.value&&!nameValidation.value.error&&!!linearRgb.value)
const status=computed(()=>props.stale?'对象、存档或原生材质槽已变化，请重新打开新建并填入此槽的命令。':props.reason??
  (fieldsDisabled.value?'当前对象不能新建材质并填入活动空槽。':null))
const hasOriginalFaces=computed(()=>hasSession.value&&props.session.faceCount>0)
const pickerValue=computed(()=>linearRgb.value?props.hex:DEFAULT_MATERIAL_CREATE_HEX)
watch(()=>props.open,open=>{if(!open){nameComposing.value=false;colorComposing.value=false}})
function chooseColor(event){
  const value=event.target?.value
  if(mayChange()&&materialCreateLinearRgb(value))emit('update:hex',value)
}
function focusName(event){
  const field=fieldsDisabled.value?cancelButton.value:nameInput.value
  if(!field)return
  event.preventDefault()
  field.focus({preventScroll:true})
}
function keepIme(event){
  if(nameComposing.value||colorComposing.value||event.isComposing||event.keyCode===229)event.preventDefault()
}
function confirm(){if(canConfirm.value)emit('confirm',props.session)}
</script>

<template>
  <DialogRoot :open="open" @update:open="emit('update:open',$event)">
    <DialogPortal>
      <DialogOverlay class="veil inset-veil"/>
      <DialogContent class="help inset-help material-create-dialog" @open-auto-focus="focusName" @close-auto-focus="emit('return-focus',$event)" @escape-key-down="keepIme">
        <DialogTitle>新建纯色材质并填入此槽</DialogTitle>
        <DialogDescription>新建原生 Blender 纯色材质并绑定到这个活动空网格数据（DATA）槽。不追加槽，不替换现有材质，也不改变活动槽。</DialogDescription>
        <dl v-if="hasSession" class="material-create-target">
          <dt>对象</dt><dd><code><bdi>{{session.object}}</bdi></code></dd>
          <dt>活动空槽</dt><dd>#{{session.index}} · DATA</dd>
        </dl>
        <p v-if="hasOriginalFaces" class="inset-stage material-create-first">
          按材质显示或渲染时，已经使用此槽的面会立即显示新色；所有面的材质槽索引保持不变。
        </p>
        <label class="material-create-name">
          材质名
          <input ref="nameInput" v-model="nameDraft" type="text" autocomplete="off" spellcheck="false"
            :disabled="fieldsDisabled" :aria-invalid="nameError?'true':undefined"
            :aria-describedby="nameError?nameHintId+' '+nameErrorId:nameHintId"
            @compositionstart="nameComposing=true" @compositionend="nameComposing=false">
        </label>
        <p :id="nameHintId" class="hint">{{nameValidation.bytes}} / {{MATERIAL_CREATE_NAME_BYTES}} UTF-8 字节。名称原样保存；首尾不能有空白，同名拒绝，不自动添加后缀。</p>
        <p v-if="nameError" :id="nameErrorId" class="inset-stage" role="status">{{nameError}}</p>
        <div class="material-create-color">
          <label>颜色 <input type="color" aria-label="选择 sRGB 材质颜色" :value="pickerValue" :disabled="fieldsDisabled" @input="chooseColor" @change="chooseColor"></label>
          <label>
            sRGB
            <input v-model="hexDraft" type="text" placeholder="#808080" autocomplete="off" spellcheck="false"
              aria-label="输入 sRGB 十六进制颜色" :disabled="fieldsDisabled" :aria-invalid="colorError?'true':undefined"
              :aria-describedby="colorHintId" @compositionstart="colorComposing=true" @compositionend="colorComposing=false">
          </label>
        </div>
        <p :id="colorHintId" class="hint">
          {{colorError?'请输入 #RRGGBB 格式的十六进制颜色。':'选择的 sRGB 颜色会转为线性值，同时用于视口显示色和 Principled 基础色。新材质不透明。'}}
        </p>
        <p v-if="status" class="inset-stage" role="status">{{status}}</p>
        <div class="dialog-actions">
          <DialogClose as-child><button ref="cancelButton" type="button">取消</button></DialogClose>
          <button class="apply" type="button" :disabled="!canConfirm" @click="confirm">新建并填入此槽</button>
        </div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>

<style scoped>
.material-create-target { display:grid; grid-template-columns:auto minmax(0,1fr); gap:4px 8px; margin:8px 0; }
.material-create-target dd { min-width:0; margin:0; }
.material-create-target code { white-space:break-spaces; overflow-wrap:anywhere; }
.material-create-name,.material-create-color,.material-create-color label { display:flex; align-items:center; gap:6px; flex-wrap:wrap; }
.material-create-name input,.material-create-color input[type=text] { min-width:0; max-width:100%; flex:1 1 8em; }
.material-create-color input[type=color] { width:2.2em; min-width:2.2em; height:1.7em; padding:1px; }
.material-create-first { color:#ffd0a2; }
</style>
