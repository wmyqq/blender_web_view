<script setup>
import {computed,ref,useId,watch} from 'vue'
import {DialogRoot,DialogPortal,DialogOverlay,DialogContent,DialogTitle,DialogDescription,DialogClose} from 'reka-ui'
import {uvRenameName,UV_RENAME_MAX_NAME_BYTES} from './uv-rename.mjs'

const props=defineProps({
  open:Boolean,
  session:{type:Object,default:null},
  newName:{type:String,default:''},
  disabled:Boolean,
  stale:Boolean,
  reason:{type:String,default:null},
})
const emit=defineEmits(['update:open','update:newName','confirm'])
const descriptionId=useId(),errorId=useId()
const nameInput=ref(null),cancelButton=ref(null),composing=ref(false)
const hasSession=computed(()=>typeof props.session?.uvMap==='string'&&Array.isArray(props.session?.maps)&&
  props.session.maps.includes(props.session.uvMap))
const fieldsDisabled=computed(()=>props.disabled||props.stale||!!props.reason||!hasSession.value)
const draftName=computed({get:()=>props.newName,set:value=>{
  if(props.open&&!fieldsDisabled.value)emit('update:newName',value)
}})
const currentRoles=computed(()=>hasSession.value?[['active','活动编辑'],['render','渲染'],['clone','克隆']]
  .filter(([key])=>props.session.uvMap===props.session[key]).map(([,label])=>label):[])
const validation=computed(()=>uvRenameName(props.newName,props.session?.uvMap,props.session?.maps))
const nameError=computed(()=>!composing.value&&props.newName!==props.session?.uvMap?validation.value.error:null)
const status=computed(()=>props.stale?'存档、网格或查看的 UV 图层已变化，请重新打开此命令。':props.reason??
  (fieldsDisabled.value?'当前状态不能重命名 UV 图层。':null))
const canConfirm=computed(()=>props.open&&!fieldsDisabled.value&&!composing.value&&!validation.value.error)
watch(()=>props.open,open=>{if(!open)composing.value=false})
function focusName(event){
  const field=fieldsDisabled.value?cancelButton.value:nameInput.value
  if(!field)return
  event.preventDefault()
  field.focus({preventScroll:true})
  if(field===nameInput.value)field.select()
}
function confirm(){if(canConfirm.value)emit('confirm')}
</script>

<template>
  <DialogRoot :open="open" @update:open="emit('update:open',$event)">
    <DialogPortal>
      <DialogOverlay class="veil inset-veil" />
      <DialogContent class="help inset-help uv-rename-dialog" @open-auto-focus="focusName">
        <DialogTitle>重命名 UV 图层</DialogTitle>
        <DialogDescription>只修改此图层的名称，不创建、激活或删除图层。UV 坐标、固定与选择标记不变；活动编辑、渲染及克隆身份仍属于各自原有的图层。</DialogDescription>
        <dl v-if="session" class="uv-rename-target">
          <dt>网格</dt><dd><code>{{session.object}}</code></dd>
          <dt>原有图层</dt><dd><code>{{session.uvMap}}</code><template v-if="currentRoles.length"> · {{currentRoles.join(' · ')}}</template></dd>
        </dl>
        <label class="uv-rename-field">
          新名称
          <input ref="nameInput" v-model="draftName" type="text" autocomplete="off" spellcheck="false"
            aria-label="UV 图层新名称" :disabled="fieldsDisabled" :aria-invalid="nameError?'true':undefined"
            :aria-describedby="nameError?descriptionId+' '+errorId:descriptionId"
            @compositionstart="composing=true" @compositionend="composing=false">
        </label>
        <p :id="descriptionId" class="hint">{{validation.bytes}} / {{UV_RENAME_MAX_NAME_BYTES}} UTF-8 字节。新名称按原文保存，不自动增添后缀。</p>
        <p v-if="nameError" :id="errorId" class="inset-stage" role="status">{{nameError}}</p>
        <p class="hint">不会自动更新材质节点、几何节点、修改器或其它外部内容对旧名的引用。</p>
        <p class="hint">当前版本不支持对有已绑定材质、修改器、动画或已知外部对象引用的网格重命名 UV。</p>
        <p v-if="status" class="inset-stage" role="status">{{status}}</p>
        <div class="dialog-actions">
          <DialogClose as-child><button ref="cancelButton" type="button">取消</button></DialogClose>
          <button class="apply" type="button" :disabled="!canConfirm" @click="confirm">重命名并写入</button>
        </div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>

<style scoped>
.uv-rename-target { display:grid; grid-template-columns:auto minmax(0,1fr); gap:4px 8px; margin:8px 0; }
.uv-rename-target dd { min-width:0; margin:0; }
.uv-rename-target code { white-space:pre-wrap; overflow-wrap:anywhere; }
.uv-rename-field { display:flex; align-items:center; flex-wrap:wrap; gap:6px; }
.uv-rename-field input { min-width:0; max-width:100%; flex:1 1 8em; }
</style>
