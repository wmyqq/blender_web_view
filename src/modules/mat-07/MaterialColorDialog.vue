<script setup>
import {computed,ref,useId,watch} from 'vue'
import {DialogRoot,DialogPortal,DialogOverlay,DialogContent,DialogTitle,DialogDescription,DialogClose} from 'reka-ui'
import {materialColorEditValue,materialColorInitialHex} from './material-slot-color.mjs'
import {materialCreateLinearRgb} from '../mat-06/material-slot-create.mjs'

const props=defineProps({
  open:Boolean, session:{type:Object,default:null}, hex:{type:String,default:''},
  disabled:Boolean, stale:Boolean, reason:{type:String,default:null},
})
const emit=defineEmits(['update:open','update:hex','confirm'])
const colorInput=ref(null),cancelButton=ref(null),composing=ref(false)
const hintId=useId()
const hasSession=computed(()=>typeof props.session?.object==='string'&&!!props.session.object&&
  typeof props.session.materialName==='string'&&Number.isSafeInteger(props.session.index)&&props.session.index>=0&&
  !!props.session.initialHex&&materialColorInitialHex(props.session.fromColor)===props.session.initialHex)
const fieldsDisabled=computed(()=>props.disabled||props.stale||!!props.reason||!hasSession.value)
const mayChange=()=>props.open&&!fieldsDisabled.value
const hexDraft=computed({get:()=>props.hex,set:value=>{if(mayChange())emit('update:hex',value)}})
const validation=computed(()=>materialColorEditValue(props.hex,props.session))
const colorError=computed(()=>!composing.value&&hasSession.value?validation.value.error:null)
const pickerValue=computed(()=>materialCreateLinearRgb(props.hex)?props.hex:props.session?.initialHex??'#808080')
const canConfirm=computed(()=>mayChange()&&!composing.value&&!!validation.value.color)
const status=computed(()=>props.stale?'对象、存档、活动槽或原始颜色已变化。请重新打开修改命令。':
  props.reason??(fieldsDisabled.value?'当前对象不能修改纯色。':null))
watch(()=>props.open,open=>{if(!open)composing.value=false})
function chooseColor(event){
  const value=event.target?.value
  if(mayChange()&&materialCreateLinearRgb(value))emit('update:hex',value)
}
function focusColor(event){
  const field=fieldsDisabled.value?cancelButton.value:colorInput.value
  if(!field)return
  event.preventDefault()
  field.focus({preventScroll:true})
  if(field===colorInput.value)field.select()
}
function keepIme(event){
  if(composing.value||event.isComposing||event.keyCode===229)event.preventDefault()
}
function confirm(){if(canConfirm.value)emit('confirm')}
</script>

<template>
  <DialogRoot :open="open" @update:open="emit('update:open',$event)">
    <DialogPortal>
      <DialogOverlay class="veil inset-veil"/>
      <DialogContent class="help inset-help material-color-dialog" @open-auto-focus="focusColor" @escape-key-down="keepIme">
        <DialogTitle>修改纯色</DialogTitle>
        <DialogDescription>
          同时修改此材质的视口显示色和 Principled 基础色。所有已经使用此槽的面会采用新色；不改变面材质分配、槽位或名称，也不复制共享材质。
        </DialogDescription>
        <dl v-if="hasSession" class="material-color-target">
          <dt>对象</dt><dd><code><bdi>{{session.object}}</bdi></code></dd>
          <dt>材质</dt><dd>槽 #{{session.index}} · <code><bdi>{{session.materialName}}</bdi></code></dd>
          <dt>当前显示色</dt>
          <dd><span class="orig-color" :style="{'--original-color':session.initialHex}" aria-hidden="true"/><code>{{session.initialHex}}</code></dd>
          <dt>原始线性 RGB</dt><dd><code>{{session.fromColor.join(', ')}}</code></dd>
        </dl>
        <div class="material-color-field">
          <label>新色 <input type="color" aria-label="选择新的 sRGB 材质颜色" :value="pickerValue" :disabled="fieldsDisabled" @input="chooseColor" @change="chooseColor"></label>
          <label>
            sRGB
            <input ref="colorInput" v-model="hexDraft" type="text" placeholder="#RRGGBB" autocomplete="off" spellcheck="false"
              aria-label="输入新的 sRGB 十六进制颜色" :disabled="fieldsDisabled" :aria-invalid="colorError?'true':undefined"
              :aria-describedby="hintId" @compositionstart="composing=true" @compositionend="composing=false">
          </label>
        </div>
        <p :id="hintId" class="hint">
          {{colorError??(validation.unchanged?'未改变颜色。当前色号是 sRGB 显示近似，未修改不会舍入写回。':'新色会从 sRGB 换算为线性 RGB；仍为不透明材质。')}}
        </p>
        <p v-if="status" class="inset-stage" role="status">{{status}}</p>
        <div class="dialog-actions">
          <DialogClose as-child><button ref="cancelButton" type="button">取消</button></DialogClose>
          <button class="apply" type="button" :disabled="!canConfirm" @click="confirm">修改并写入</button>
        </div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>

<style scoped>
.material-color-target { display:grid; grid-template-columns:auto minmax(0,1fr); gap:4px 8px; margin:8px 0; }
.material-color-target dd { min-width:0; margin:0; }
.material-color-target code { white-space:break-spaces; overflow-wrap:anywhere; }
.orig-color { display:inline-block; width:1em; height:1em; vertical-align:-.15em; margin-right:.4em; border:1px solid #8c8c8c; background:var(--original-color); }
.material-color-field,.material-color-field label { display:flex; align-items:center; gap:6px; flex-wrap:wrap; }
.material-color-field input[type=text] { min-width:0; max-width:100%; flex:1 1 8em; }
.material-color-field input[type=color] { width:2.2em; min-width:2.2em; height:1.7em; padding:1px; }
</style>
