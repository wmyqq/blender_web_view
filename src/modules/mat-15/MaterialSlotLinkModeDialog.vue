<script setup>
import {computed} from 'vue'
import {AlertDialogRoot,AlertDialogPortal,AlertDialogOverlay,AlertDialogContent,
  AlertDialogTitle,AlertDialogDescription,AlertDialogCancel} from 'reka-ui'
import {materialLinkLabel} from '../mat-01/material-slots-ui.mjs'
import {materialLinkModeAfterName,validMaterialLinkModeIntent} from './material-slot-link-mode.mjs'

const props=defineProps({open:Boolean,session:{type:Object,default:null},
  disabled:Boolean,stale:Boolean,reason:{type:String,default:null}})
const emit=defineEmits(['update:open','confirm','return-focus'])
const valid=computed(()=>validMaterialLinkModeIntent(props.session))
const s=computed(()=>valid.value?props.session.scope:null)
const afterName=computed(()=>materialLinkModeAfterName(props.session))
const canConfirm=computed(()=>props.open&&valid.value&&!props.disabled&&!props.stale&&!props.reason)
const status=computed(()=>props.stale?'对象、存档或原生材质槽已变化。请取消后重新选择链接方式。':
  props.reason??(!canConfirm.value?'当前不能更改材质槽链接。':null))
function confirm(){if(canConfirm.value)emit('confirm',props.session)}
</script>

<template>
  <AlertDialogRoot :open="open" @update:open="emit('update:open',$event)">
    <AlertDialogPortal>
      <AlertDialogOverlay class="veil inset-veil"/>
      <AlertDialogContent class="help inset-help material-link-mode-dialog" @close-auto-focus="emit('return-focus',$event)">
        <AlertDialogTitle>确认更改材质槽链接方式</AlertDialogTitle>
        <AlertDialogDescription>
          只改变指定活动槽的 DATA／OBJECT 链接方式。不创建、复制、删除或替换材质，不改面槽号。
        </AlertDialogDescription>
        <dl v-if="s" class="material-link-target">
          <dt>对象</dt><dd><code><bdi>{{s.object}}</bdi></code></dd>
          <dt>活动槽</dt><dd>#{{s.index}}</dd>
          <dt>链接方式</dt><dd>{{materialLinkLabel(s.fromLink)}} → {{materialLinkLabel(session.link)}}</dd>
          <dt>有效槽材质</dt><dd><code v-if="s.materialName"><bdi>{{s.materialName}}</bdi></code><span v-else>空槽</span>
            → <code v-if="afterName"><bdi>{{afterName}}</bdi></code><span v-else>空槽</span></dd>
          <dt>底层网格材质</dt><dd><code v-if="s.dataMaterialName"><bdi>{{s.dataMaterialName}}</bdi></code><span v-else>无</span>（不改变）</dd>
        </dl>
        <p v-if="s&&s.materialName!==afterName" class="inset-stage">
          渲染、导出和其他按槽读取材质的工具可能识别到不同的有效材质。
          Blender 4.3.2 的实心材质色仍可能按底层网格材质取色，画面没变不代表链接没变。
        </p>
        <p v-else-if="s" class="hint">当前两个链接方式都没有有效槽材质；仍会保存原生链接标志。</p>
        <p v-if="status" class="inset-stage" role="status">{{status}}</p>
        <div class="dialog-actions">
          <AlertDialogCancel as-child><button type="button">取消</button></AlertDialogCancel>
          <button class="apply" type="button" :disabled="!canConfirm" @click="confirm">更改链接并写入</button>
        </div>
      </AlertDialogContent>
    </AlertDialogPortal>
  </AlertDialogRoot>
</template>

<style scoped>
.material-link-target{display:grid;grid-template-columns:auto minmax(0,1fr);gap:4px 9px;margin:8px 0}
.material-link-target dd{margin:0;min-width:0;overflow-wrap:anywhere}
.material-link-target code{white-space:break-spaces;overflow-wrap:anywhere}
</style>
