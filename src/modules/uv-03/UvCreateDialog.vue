<script setup>
import {computed,ref,useId} from 'vue'
import {DialogRoot,DialogPortal,DialogOverlay,DialogContent,DialogTitle,DialogDescription,DialogClose} from 'reka-ui'
import {uvCreateMethod,uvCreateName,UV_CREATE_MAX_MAPS,UV_CREATE_MAX_NAME_BYTES,UV_CREATE_METHODS} from './uv-create.mjs'

const props=defineProps({
  open:Boolean,
  session:{type:Object,default:null},
  name:{type:String,default:''},
  method:{type:String,default:'EMPTY'},
  disabled:Boolean,
  stale:Boolean,
  reason:{type:String,default:null},
})
const emit=defineEmits(['update:open','update:name','update:method','confirm'])
const labelField=ref(null),cancelButton=ref(null)
const descriptionId=useId(),errorId=useId()
const hasSession=computed(()=>!!props.session?.object&&Array.isArray(props.session?.maps)&&props.session.maps.length<UV_CREATE_MAX_MAPS)
const fieldsDisabled=computed(()=>props.disabled||props.stale||!!props.reason||!hasSession.value)
const nameDraft=computed({get:()=>props.name,set:name=>{if(!fieldsDisabled.value)emit('update:name',name)}})
const copy=computed(()=>uvCreateMethod('COPY_ACTIVE',props.session))
const init=computed(()=>uvCreateMethod(props.method,props.session))
const nameState=computed(()=>uvCreateName(props.name,props.session?.maps))
const nameError=computed(()=>props.name?nameState.value.error:null)
const canConfirm=computed(()=>props.open&&!fieldsDisabled.value&&!nameState.value.error&&init.value.valid)
const status=computed(()=>props.stale?'项目、网格或 UV 图层已变化，请重新打开此命令。':props.reason??
  (!hasSession.value||props.disabled?'当前状态不能新建 UV 图层。':(!init.value.valid?init.value.reason:null)))
function changeMethod(event){
  const value=event.target.value
  if(props.open&&!fieldsDisabled.value&&uvCreateMethod(value,props.session).valid)emit('update:method',value)
}
function openFocus(event){
  const target=fieldsDisabled.value?cancelButton.value:labelField.value
  if(!target)return
  event.preventDefault()
  target.focus({preventScroll:true})
}
function confirm(){if(canConfirm.value)emit('confirm')}
</script>

<template>
  <DialogRoot :open="open" @update:open="emit('update:open',$event)">
    <DialogPortal>
      <DialogOverlay class="veil inset-veil" />
      <DialogContent class="help inset-help uv-create-dialog" @open-auto-focus="openFocus">
        <DialogTitle>新建 UV 图层</DialogTitle>
        <DialogDescription>新图层会成为原生活动编辑图层。已有渲染 UV 图层和克隆源保持不变。</DialogDescription>
        <p v-if="session" class="hint uv-create-target">网格：<code>{{session.object}}</code> · {{session.maps?.length??0}}/{{UV_CREATE_MAX_MAPS}} 层</p>
        <label class="uv-create-name">
          图层名称
          <input ref="labelField" v-model="nameDraft" type="text" aria-label="UV 图层名称" placeholder="例如 UVMap"
            autocomplete="off" spellcheck="false" :disabled="fieldsDisabled" :aria-invalid="nameError?'true':undefined"
            :aria-describedby="nameError?descriptionId+' '+errorId:descriptionId">
        </label>
        <p :id="descriptionId" class="hint">{{nameState.bytes}} / {{UV_CREATE_MAX_NAME_BYTES}} UTF-8 字节。名称按原文保存，不会自动重命名。</p>
        <p v-if="nameError" :id="errorId" class="inset-stage" role="status">{{nameError}}</p>
        <label class="uv-create-method">
          初始化方式
          <select aria-label="UV 初始化方式" :value="method" :disabled="fieldsDisabled" @change="changeMethod">
            <option v-for="item in UV_CREATE_METHODS" :key="item.value" :value="item.value"
              :disabled="item.value==='COPY_ACTIVE'&&!copy.valid" :title="item.value==='COPY_ACTIVE'&&!copy.valid?copy.reason:undefined">
              {{item.label}}
            </option>
          </select>
        </label>
        <p v-if="method==='COPY_ACTIVE' && copy.valid" class="hint uv-create-target">
          复制原生活动图层 <code>{{copy.sourceMap}}</code> 的角点坐标，不复制固定点或 UV 选区标记。原图层不变。
        </p>
        <p v-else-if="method==='EMPTY'" class="hint">
          新图层的 UV 角点都位于 (0, 0)，不会自动展开。<template v-if="!copy.valid">{{copy.reason}}</template>
        </p>
        <p v-if="status" class="inset-stage" role="status">{{status}}</p>
        <div class="dialog-actions">
          <DialogClose as-child><button ref="cancelButton" type="button">取消</button></DialogClose>
          <button class="apply" type="button" :disabled="!canConfirm" @click="confirm">新建并设为活动图层</button>
        </div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>

<style scoped>
.uv-create-target code { white-space:pre-wrap; overflow-wrap:anywhere; }
.uv-create-name,.uv-create-method { display:flex; align-items:center; flex-wrap:wrap; gap:6px; }
.uv-create-name input,.uv-create-method select { min-width:0; max-width:100%; flex:1 1 8em; }
</style>
