<script setup>
import {computed,ref,useId,watch} from 'vue'
import {DialogRoot,DialogPortal,DialogOverlay,DialogContent,DialogTitle,DialogDescription,DialogClose} from 'reka-ui'
import {MATERIAL_NAME_LIMIT_BYTES,validMaterialRenameSession,validateMaterialRenameName} from './material-slot-rename.mjs'

const props=defineProps({open:Boolean,session:{type:Object,default:null},newName:{type:String,default:''},
  disabled:Boolean,stale:Boolean,reason:{type:String,default:null}})
const emit=defineEmits(['update:open','update:newName','confirm','return-focus'])
const input=ref(null),cancelButton=ref(null),composing=ref(false)
const hintId=useId()
const valid=computed(()=>validMaterialRenameSession(props.session))
const eligible=computed(()=>props.open&&valid.value&&!props.disabled&&!props.stale&&!props.reason)
const parsed=computed(()=>validateMaterialRenameName(props.newName,props.session))
const feedback=computed(()=>composing.value?null:parsed.value.error??(parsed.value.unchanged?'名称未改变。':null))
const canConfirm=computed(()=>eligible.value&&!composing.value&&parsed.value.name!==null)
const status=computed(()=>props.stale?'对象、存档或原生材质槽已变化。请取消后重新打开。':
  props.reason??(!eligible.value?'当前不能重命名材质。':null))
watch(()=>props.open,open=>{if(!open)composing.value=false})
function inputChanged(event){
  const value=event.target?.value
  if(eligible.value&&typeof value==='string')emit('update:newName',value)
}
function focusInput(event){
  const target=eligible.value?input.value:cancelButton.value
  if(!target)return
  event.preventDefault()
  target.focus({preventScroll:true})
  if(target===input.value)target.select()
}
function keepIme(event){
  if(composing.value||event.isComposing||event.keyCode===229)event.preventDefault()
}
function confirm(){if(canConfirm.value)emit('confirm',{scope:props.session,newName:parsed.value.name})}
</script>

<template>
  <DialogRoot :open="open" @update:open="emit('update:open',$event)">
    <DialogPortal>
      <DialogOverlay class="veil inset-veil"/>
      <DialogContent class="help inset-help material-rename-dialog" @open-auto-focus="focusInput"
        @close-auto-focus="emit('return-focus',$event)" @escape-key-down="keepIme">
        <DialogTitle>重命名活动材质</DialogTitle>
        <DialogDescription>
          仅重命名当前工程中由此网格独占的本地标准材质。不改变颜色、节点、槽位或面的材质分配。
        </DialogDescription>
        <dl v-if="valid" class="material-rename-target">
          <dt>对象</dt><dd><code><bdi>{{session.object}}</bdi></code></dd>
          <dt>活动槽</dt><dd>#{{session.index}} · 网格数据（DATA）</dd>
          <dt>原生旧名</dt><dd><code><bdi>{{session.fromName}}</bdi></code></dd>
        </dl>
        <p class="inset-stage material-rename-dependencies">
          不会迁移其他项目的按名引用。其他 .blend 若以旧名称链接这里的材质，或脚本按旧名称查找，可能失效。
        </p>
        <label class="material-rename-input">
          新名称
          <textarea ref="input" rows="1" spellcheck="false" autocomplete="off" aria-label="新的材质名称"
            :aria-describedby="hintId" :aria-invalid="feedback&&parsed.error?'true':undefined"
            :value="newName" :disabled="!eligible" @input="inputChanged"
            @compositionstart="composing=true" @compositionend="composing=false;inputChanged($event)"/>
        </label>
        <p :id="hintId" class="hint">
          {{parsed.bytes===null?'超过容量':parsed.bytes+' / '+MATERIAL_NAME_LIMIT_BYTES+' UTF-8 字节'}}。
          {{feedback??'按原样保存，后端检查整个项目名称是否已被占用，不自动添加后缀。'}}
        </p>
        <p v-if="status" class="inset-stage" role="status">{{status}}</p>
        <div class="dialog-actions">
          <DialogClose as-child><button type="button" ref="cancelButton">取消</button></DialogClose>
          <button class="apply" type="button" :disabled="!canConfirm" @click="confirm">重命名并写入</button>
        </div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>

<style scoped>
.material-rename-target{display:grid;grid-template-columns:auto minmax(0,1fr);gap:4px 9px;margin:8px 0}
.material-rename-target dd{margin:0;min-width:0;overflow-wrap:anywhere}
.material-rename-target code{white-space:break-spaces;overflow-wrap:anywhere}
.material-rename-input{display:grid;grid-template-columns:auto minmax(0,1fr);align-items:baseline;gap:6px}
.material-rename-input textarea{box-sizing:border-box;min-width:0;width:100%;resize:vertical;background:#202020;color:#eee;border:1px solid #626262;border-radius:3px;padding:4px}
.material-rename-input textarea[aria-invalid=true]{border-color:#c67c6e}
</style>
