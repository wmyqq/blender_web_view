<script setup>
import {computed} from 'vue'
import {AlertDialogRoot,AlertDialogPortal,AlertDialogOverlay,AlertDialogContent,
  AlertDialogTitle,AlertDialogDescription,AlertDialogCancel} from 'reka-ui'
import {validMaterialRemoveSession} from './material-slot-remove.mjs'

const props=defineProps({open:Boolean,session:{type:Object,default:null},
  disabled:Boolean,stale:Boolean,reason:{type:String,default:null}})
const emit=defineEmits(['update:open','confirm','return-focus'])
const valid=computed(()=>validMaterialRemoveSession(props.session))
const canConfirm=computed(()=>props.open&&valid.value&&!props.disabled&&!props.stale&&!props.reason)
const status=computed(()=>props.stale?'对象、存档或原生材质槽已变化。请取消后重新打开。':
  props.reason??(!canConfirm.value?'当前不能移除活动材质槽。':null))
function confirm(){if(canConfirm.value)emit('confirm',props.session)}
</script>

<template>
  <AlertDialogRoot :open="open" @update:open="emit('update:open',$event)">
    <AlertDialogPortal>
      <AlertDialogOverlay class="veil inset-veil"/>
      <AlertDialogContent class="help inset-help material-remove-dialog" @close-auto-focus="emit('return-focus',$event)">
        <AlertDialogTitle>移除未使用的活动材质槽</AlertDialogTitle>
        <AlertDialogDescription>
          只移除所列对象上的一个原生材质槽，不删除项目材质。所移除槽没有任何原始面引用，包括隐藏面。
        </AlertDialogDescription>
        <dl v-if="valid" class="material-remove-target">
          <dt>对象</dt><dd><code><bdi>{{session.object}}</bdi></code></dd>
          <dt>活动槽</dt><dd>#{{session.index}} · {{session.link==='DATA'?'网格数据（DATA）':'对象（OBJECT）'}}</dd>
          <dt>槽中材质</dt><dd><code v-if="session.materialName"><bdi>{{session.materialName}}</bdi></code><span v-else>空槽</span></dd>
          <template v-if="session.link==='OBJECT'">
            <dt>对应网格材质</dt><dd><code v-if="session.dataMaterialName"><bdi>{{session.dataMaterialName}}</bdi></code><span v-else>无</span></dd>
          </template>
          <dt>槽数量</dt><dd>{{session.slotCount}} → {{session.slotCount-1}}</dd>
        </dl>
        <p v-if="valid&&session.higherCount" class="inset-stage">
          后续 {{session.higherCount}} 个槽位前移一位。引用后续槽位的原始面会更新槽号，仍使用原来的材质。
        </p>
        <p v-else-if="valid" class="hint">没有后续槽位需要重新编号；其余面的材质绑定不变。</p>
        <p v-if="valid" class="hint">如果关联材质会失去最后一处可保存的引用，或对象覆盖无法核对，Blender 会拒绝移除。</p>
        <p v-if="status" class="inset-stage" role="status">{{status}}</p>
        <div class="dialog-actions">
          <AlertDialogCancel as-child><button type="button">取消</button></AlertDialogCancel>
          <button class="material-remove-confirm" type="button" :disabled="!canConfirm" @click="confirm">确认移除槽</button>
        </div>
      </AlertDialogContent>
    </AlertDialogPortal>
  </AlertDialogRoot>
</template>

<style scoped>
.material-remove-target{display:grid;grid-template-columns:auto minmax(0,1fr);gap:4px 9px;margin:8px 0}
.material-remove-target dd{margin:0;min-width:0;overflow-wrap:anywhere}
.material-remove-target code{white-space:break-spaces;overflow-wrap:anywhere}
.material-remove-confirm:not(:disabled){border-color:#ae745d;background:#633b34;color:#fff3ef}
.material-remove-confirm:not(:disabled):hover{background:#7c463c}
</style>
