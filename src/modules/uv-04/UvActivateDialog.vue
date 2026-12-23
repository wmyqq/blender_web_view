<script setup>
import {computed,ref} from 'vue'
import {DialogRoot,DialogPortal,DialogOverlay,DialogContent,DialogTitle,DialogDescription,DialogClose} from 'reka-ui'
import {uvActivateTarget} from './uv-activate.mjs'

const props=defineProps({
  open:Boolean,
  session:{type:Object,default:null},
  target:{type:String,default:null},
  disabled:Boolean,
  stale:Boolean,
  reason:{type:String,default:null},
})
const emit=defineEmits(['update:open','update:target','confirm'])
const cancelButton=ref(null)
const viewerEntry=computed(()=>props.session?.entry==='VIEWER')
const targetState=computed(()=>uvActivateTarget(props.session,props.target))
const fieldsDisabled=computed(()=>props.disabled||props.stale||!!props.reason||!props.session)
const canConfirm=computed(()=>props.open&&!fieldsDisabled.value&&targetState.value.valid)
const status=computed(()=>props.stale?'当前网格、存档或查看的 UV 图层已变化，请重新打开此命令。':props.reason??
  (props.disabled||!props.session?'当前状态不能设置 UV 活动图层。':targetState.value.reason))
function changeTarget(event){
  if(!props.open||fieldsDisabled.value||viewerEntry.value)return
  const name=event.target.value
  if(uvActivateTarget(props.session,name).valid)emit('update:target',name)
}
function openFocus(event){
  if(!cancelButton.value)return
  event.preventDefault()
  cancelButton.value.focus({preventScroll:true})
}
function confirm(){if(canConfirm.value)emit('confirm')}
</script>

<template>
  <DialogRoot :open="open" @update:open="emit('update:open',$event)">
    <DialogPortal>
      <DialogOverlay class="veil inset-veil" />
      <DialogContent class="help inset-help uv-activate-dialog" @open-auto-focus="openFocus">
        <DialogTitle>设置活动编辑 UV 图层</DialogTitle>
        <DialogDescription>只切换 Blender 的活动编辑图层。不会改变 UV 坐标、渲染 UV 图层或克隆源。</DialogDescription>
        <dl v-if="session" class="uv-activate-roles">
          <dt>网格</dt><dd><code>{{session.object}}</code></dd>
          <dt>当前活动编辑图层</dt><dd><code>{{session.fromMap}}</code></dd>
          <template v-if="viewerEntry">
            <dt>设为活动</dt><dd><code>{{session.target}}</code></dd>
          </template>
        </dl>
        <label v-if="session&&!viewerEntry" class="uv-activate-target">
          设为活动
          <select aria-label="目标活动编辑 UV 图层" :value="target??''" :disabled="fieldsDisabled" @change="changeTarget">
            <option value="" disabled>选择现有 UV 图层</option>
            <option v-for="name in session.maps" :key="name" :value="name" :title="name" :disabled="name===session.fromMap">
              「{{name}}」{{name===session.fromMap?' · 当前活动':''}}
            </option>
          </select>
        </label>
        <p class="hint">切换查看器里的浏览图层不会写入存档。确认成功后，如果仍在同一网格的查看上下文，查看器会转到新的活动编辑图层。</p>
        <p v-if="status" class="inset-stage" role="status">{{status}}</p>
        <div class="dialog-actions">
          <DialogClose as-child><button ref="cancelButton" type="button">取消</button></DialogClose>
          <button class="apply" type="button" :disabled="!canConfirm" @click="confirm">设为活动并写入</button>
        </div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>

<style scoped>
.uv-activate-roles { display:grid; grid-template-columns:auto minmax(0,1fr); gap:4px 8px; }
.uv-activate-roles dd { min-width:0; margin:0; }
.uv-activate-roles code { white-space:pre-wrap; overflow-wrap:anywhere; }
.uv-activate-target { display:flex; align-items:center; flex-wrap:wrap; gap:6px; }
.uv-activate-target select { min-width:0; max-width:100%; flex:1 1 8em; }
</style>
