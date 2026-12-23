<script setup>
import {computed,ref,useId,watch} from 'vue'
import {stackMovePayload,stackMoveRequest,stackReorderReason,stackSelection} from './modifier-stack.mjs'

const props=defineProps({
  options:{type:Array,required:true},
  objectName:{type:String,default:''},
  revision:{type:Number,default:0},
  disabled:Boolean,
  block:{type:String,default:null},
})
const emit=defineEmits(['move'])
const groupName=useId()
const selectedName=ref('')
const selected=computed(()=>stackSelection(props.options,selectedName.value))
const reorderBlock=computed(()=>stackReorderReason(props.options,props.block))
const reorderNoticeId=groupName+'-sort-notice'
const reorderNotice=computed(()=>{
  if(props.options.length===1)return '排序：仅有一个修改器，无其他项可调换。'
  if(reorderBlock.value)return '此处排序不可用：'+reorderBlock.value
  if(props.disabled)return '此处排序当前不可用。'
  return ''
})
const hasLegacyPair=computed(()=>props.options.some(m=>['MIRROR','BOOLEAN'].includes(m.kind)))
const state=computed(()=>({
  options:props.options,objectName:props.objectName,revision:props.revision,
  selected:selected.value,disabled:props.disabled,block:props.block,
}))
const context=computed(()=>JSON.stringify([props.objectName,props.revision,selected.value]))

watch(()=>props.objectName,()=>{selectedName.value=''}, {flush:'sync'})
watch(()=>props.options,options=>{selectedName.value=stackSelection(options,selectedName.value)})
function move(request){
  const payload=stackMovePayload(state.value,request)
  if(payload){
    // The implicit first-row selection is a real selection when moving it.
    // Remember its name before the parent publishes the reordered props.
    selectedName.value=payload.modifier
    emit('move',payload)
  }
}
function moveAction(direction){
  const request=stackMoveRequest(state.value,direction)
  return {enabled:!!request,listeners:{click:()=>move(request)}}
}
const up=computed(()=>moveAction('UP'))
const down=computed(()=>moveAction('DOWN'))
const kindLabel={ARRAY:'阵列',SUBSURF:'细分曲面',BEVEL:'倒角',BOOLEAN:'布尔',MIRROR:'镜像',SOLIDIFY:'实体化'}
</script>

<template>
  <fieldset class="modifier-stack">
    <h4>修改器堆栈</h4>
    <p v-if="!options.length" class="hint">当前没有修改器。</p>
    <template v-else>
      <ol class="modifier-stack-list" aria-label="修改器顺序">
        <li v-for="(item,index) in options" :key="item.name">
          <label class="modifier-stack-row" :class="{selected:item.name===selected}">
            <input type="radio" :name="groupName" :aria-label="item.name" :checked="item.name===selected"
              :value="item.name" :disabled="disabled" @change="selectedName=item.name">
            <span class="modifier-stack-number" aria-hidden="true">{{index+1}}.</span>
            <span class="modifier-stack-entry">
              <span class="modifier-stack-name">{{item.name}}</span>
              <small class="modifier-stack-kind" :title="item.kind">
                {{kindLabel[item.kind]??item.kind}}<template v-if="item.showViewport===false"> · 视口已停用</template>
              </small>
            </span>
          </label>
        </li>
      </ol>
      <p v-if="reorderNotice" :id="reorderNoticeId" class="hint" role="status">
        {{reorderNotice}}<template v-if="options.length>1&&reorderBlock">
          此说明仅针对本列表的上移／下移；<template v-if="hasLegacyPair">镜像与布尔的专用操作、</template>各修改器参数请按下方对应控件的状态操作。
        </template>
      </p>
      <div :key="context" class="modifier-stack-actions">
        <button type="button" aria-label="上移修改器" title="Move Up：在 Blender 堆栈中上移所选修改器。"
          :disabled="!up.enabled" :aria-describedby="reorderNotice?reorderNoticeId:undefined" v-on="up.listeners">↑ 上移</button>
        <button type="button" aria-label="下移修改器" title="Move Down：在 Blender 堆栈中下移所选修改器。"
          :disabled="!down.enabled" :aria-describedby="reorderNotice?reorderNoticeId:undefined" v-on="down.listeners">↓ 下移</button>
      </div>
    </template>
  </fieldset>
</template>

<style scoped>
.modifier-stack { min-width: 0; }
.modifier-stack-list { display: flex; flex-direction: column; gap: 3px; list-style: none; padding: 0; margin: 4px 0; }
.modifier-stack-row {
  display: flex; min-width: 0; align-items: flex-start; gap: 4px; padding: 3px;
  border: 1px solid transparent; border-radius: 3px;
}
.modifier-stack-row.selected { border-color: currentColor; }
.modifier-stack-row input { flex: 0 0 auto; margin: .17em 0 0; }
.modifier-stack-number { flex: 0 0 auto; }
.modifier-stack-entry { display: block; flex: 1; min-width: 0; overflow-wrap: anywhere; }
.modifier-stack-name, .modifier-stack-kind { display: block; }
.modifier-stack-kind { opacity: .72; }
.modifier-stack-actions { display: flex; flex-wrap: wrap; gap: 4px; }
.modifier-stack-actions button { flex: 1 1 auto; }
</style>
