<script setup>
import {computed,onBeforeUnmount,ref,watch} from 'vue'
import {DropdownMenuRoot,DropdownMenuTrigger,DropdownMenuPortal,DropdownMenuContent,DropdownMenuItem} from 'reka-ui'
import Icon from '../../Icon.vue'
import {TRANSFORM_TOOL_ROWS,resolveTransformTool} from './transform-tool-group.mjs'

const props=defineProps({active:{type:String,default:null},enabled:{type:Object,required:true},label:{type:String,default:'变换工具组'}})
const emit=defineEmits(['run'])
const lastUsed=ref('move'),open=ref(false),selectedFromMenu=ref(false)
let holdTimer=null,openedByHold=false
watch(()=>props.active,id=>{if(TRANSFORM_TOOL_ROWS.some(row=>row.id===id))lastUsed.value=id},{immediate:true})
const current=computed(()=>resolveTransformTool(props.active??lastUsed.value,props.enabled))
function clearHold(){if(holdTimer!==null){clearTimeout(holdTimer);holdTimer=null}}
function beginHold(event){clearHold();openedByHold=false;if(event.button===0)holdTimer=setTimeout(()=>{holdTimer=null;openedByHold=true;open.value=true},450)}
function currentClick(event){clearHold();if(openedByHold){openedByHold=false;event.preventDefault();event.stopPropagation();return}if(props.enabled[current.value.id]!==false)emit('run',current.value.id)}
function choose(id){if(props.enabled[id]===false)return;selectedFromMenu.value=true;emit('run',id)}
function closeAutoFocus(event){if(selectedFromMenu.value){selectedFromMenu.value=false;event.preventDefault()}}
onBeforeUnmount(clearHold)
</script>

<template>
  <div class="transform-tool-group" role="group" :aria-label="label">
    <button type="button" class="transform-main" :aria-pressed="!!active" :aria-label="current.label"
      :title="current.detail+'；长按或点击右下角切换变换工具'" :disabled="enabled[current.id]===false"
      @pointerdown="beginHold" @pointerup="clearHold" @pointercancel="clearHold" @pointerleave="clearHold"
      @click="currentClick" @keydown.down.prevent.stop="open=true" @contextmenu.prevent.stop="open=true">
      <Icon :name="current.icon"/>
    </button>
    <DropdownMenuRoot v-model:open="open" :modal="false">
      <DropdownMenuTrigger as-child>
        <button type="button" class="transform-flyout-trigger" :aria-label="label+'菜单'" title="切换变换工具"><span aria-hidden="true"></span></button>
      </DropdownMenuTrigger>
      <DropdownMenuPortal>
        <DropdownMenuContent class="pop transform-tool-flyout" side="right" align="start" :side-offset="5" :collision-padding="8"
          :aria-label="label+'菜单'" @close-auto-focus="closeAutoFocus">
          <DropdownMenuItem v-for="row in TRANSFORM_TOOL_ROWS" :key="row.id" :disabled="enabled[row.id]===false"
            :aria-label="row.label" :data-current="active===row.id?'yes':undefined" :title="row.detail" @select="choose(row.id)">
            <Icon :name="row.icon" :size="18"/><span>{{row.label}}</span><span v-if="active===row.id" class="transform-current" aria-hidden="true">✓</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenuPortal>
    </DropdownMenuRoot>
  </div>
</template>

<style scoped>
.transform-tool-group{position:relative;display:flex;align-items:center;justify-content:center;flex:none}
.transform-tool-group .transform-flyout-trigger{position:absolute;bottom:0;right:0;width:12px;height:12px;min-width:12px;min-height:12px;margin:0;padding:0;display:grid;place-items:center;background:transparent;border:0;border-radius:0 0 3px 0}
.transform-tool-group .transform-flyout-trigger span{width:0;height:0;border-left:5px solid transparent;border-bottom:5px solid currentColor}
.transform-tool-group .transform-flyout-trigger:hover{background:#666}
.transform-tool-group .transform-flyout-trigger:focus-visible{outline:2px solid #ffd39e;outline-offset:1px;z-index:1}
.transform-tool-flyout{min-width:172px}.transform-tool-flyout [role=menuitem][data-current=yes]{background:#4772b3;color:#fff}.transform-tool-flyout [role=menuitem][data-highlighted]{background:#526f96}.transform-current{margin-left:auto;color:#e4ecff;font-weight:700}
</style>
