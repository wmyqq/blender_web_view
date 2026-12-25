<script setup>
import {computed} from 'vue'
import {DialogRoot,DialogPortal,DialogOverlay,DialogContent,DialogTitle,DialogDescription,DialogClose} from 'reka-ui'
import {deleteLoosePlan} from './delete-loose-ui.mjs'
const props=defineProps({open:Boolean,session:{type:Object,default:null},draft:{type:Object,default:null}})
const emit=defineEmits(['update:open','update:draft','confirm','return-focus'])
const plan=computed(()=>deleteLoosePlan(props.session,props.draft))
const valid=computed(()=>props.open&&!plan.value.reason)
function set(k,v){if(props.open&&props.draft)emit('update:draft',{...props.draft,[k]:v})}
function confirm(){if(valid.value)emit('confirm',{scope:props.session,draft:props.draft})}
</script>
<template>
 <DialogRoot :open="open" @update:open="emit('update:open',$event)">
  <DialogPortal><DialogOverlay class="veil inset-veil"/>
   <DialogContent class="help inset-help delete-loose-dialog" @close-auto-focus="emit('return-focus',$event)">
    <DialogTitle>删除松散元素 Delete Loose</DialogTitle>
    <DialogDescription>仅清理显式选区中的原生松散元素，保留相连的网格。默认删除孤立点和无面连接的边；确认才写入 Blender 存档。</DialogDescription>
    <form @submit.prevent="confirm">
     <template v-if="session&&draft">
      <p>对象：{{session.object}} · 选区 {{session.ids.length}} · V/E/F {{session.count.join('／')}}</p>
      <label><input type="checkbox" aria-label="删除孤立点" :checked="draft.vertices" @change="set('vertices',$event.target.checked)">孤立点 Vertices</label>
      <label><input type="checkbox" aria-label="删除松散边" :checked="draft.edges" @change="set('edges',$event.target.checked)">松散边 Edges（可能一并删除失去连接的端点）</label>
      <label><input type="checkbox" aria-label="删除孤立面" :checked="draft.faces" @change="set('faces',$event.target.checked)">孤立面 Faces（默认关闭）</label>
      <p v-if="draft.faces" role="alert" class="hint">警告：会删除所有边均为边界的所选松散面及其不再使用的边、顶点。共享顶点和外连边仍被保留；共边的面不会被当作松散面。</p>
      <p class="inset-stage" role="status" v-if="valid">预计删除 V/E/F {{[plan.removed.vertices.length,plan.removed.edges.length,plan.removed.faces.length].join('／')}}（不是实际预览）</p>
      <p v-else class="inset-stage" role="status">{{plan.reason}}</p>
     </template>
     <div class="dialog-actions"><DialogClose as-child><button type="button">取消</button></DialogClose><button type="submit" class="apply" :disabled="!valid">删除并写入</button></div>
    </form>
   </DialogContent>
  </DialogPortal>
 </DialogRoot>
</template>
<style scoped>
.delete-loose-dialog label{display:flex;align-items:center;gap:8px;margin:7px 0}
.delete-loose-dialog .hint{color:#ffbe77;white-space:normal}
</style>
