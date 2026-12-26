<script setup>
import {computed,onBeforeUnmount,ref,watch} from 'vue'
import {DropdownMenuRoot,DropdownMenuTrigger,DropdownMenuPortal,DropdownMenuContent,DropdownMenuItem} from 'reka-ui'
import Icon from '../../Icon.vue'

const props=defineProps({
  active:{type:String,default:null},
  enabled:{type:Object,required:true},
})
const emit=defineEmits(['select'])
const tools=[
  {id:'select',icon:'select',label:'选择工具',detail:'单击选择'},
  {id:'box',icon:'selectBox',label:'持续框选工具',detail:'拖框按顶栏模式 · Shift 加选 · Ctrl 减选'},
  {id:'circle',icon:'selectCircle',label:'持续圈选工具',detail:'逐笔圈选按顶栏模式 · Shift 加选 · Ctrl 减选'},
  {id:'lasso',icon:'selectLasso',label:'持续套索工具',detail:'物体原点／编辑穿透 · Shift 加选 · Ctrl 减选'},
]
const byId=Object.fromEntries(tools.map(item=>[item.id,item]))
const lastUsed=ref('select')
watch(()=>props.active,id=>{if(byId[id])lastUsed.value=id},{immediate:true})
const current=computed(()=>byId[props.active]??byId[props.enabled[lastUsed.value]?lastUsed.value:'select'])
const open=ref(false)
let holdTimer=null,openedByHold=false,selectedFromMenu=false
function clearHold(){
  if(holdTimer!==null){clearTimeout(holdTimer);holdTimer=null}
}
function beginHold(event){
  clearHold();openedByHold=false
  if(event.button!==0)return
  holdTimer=setTimeout(()=>{holdTimer=null;openedByHold=true;open.value=true},450)
}
function currentClick(event){
  clearHold()
  if(openedByHold){openedByHold=false;event.preventDefault();event.stopPropagation();return}
  if(props.enabled[current.value.id])emit('select',current.value.id)
}
function selectItem(id){
  if(!props.enabled[id])return
  selectedFromMenu=true
  emit('select',id)
}
function closeAutoFocus(event){
  if(selectedFromMenu){selectedFromMenu=false;event.preventDefault()}
}
onBeforeUnmount(clearHold)
</script>

<template>
  <div class="selection-tool-group" role="group" aria-label="选择工具组">
    <button type="button" class="selection-main" :aria-pressed="active===current.id"
      :aria-label="current.label" :title="current.detail+'；长按或点击右下角切换选择工具'"
      :disabled="!enabled[current.id]" @pointerdown="beginHold" @pointerup="clearHold" @pointercancel="clearHold" @pointerleave="clearHold"
      @click="currentClick" @keydown.down.prevent.stop="open=true" @contextmenu.prevent.stop="open=true">
      <Icon :name="current.icon"/>
    </button>
    <DropdownMenuRoot v-model:open="open" :modal="false">
      <DropdownMenuTrigger as-child>
        <button type="button" class="selection-flyout-trigger" aria-label="选择工具组菜单" title="切换选择工具"><span aria-hidden="true"></span></button>
      </DropdownMenuTrigger>
      <DropdownMenuPortal>
        <DropdownMenuContent class="pop selection-tool-flyout" side="right" align="start" :side-offset="5" :collision-padding="8"
          aria-label="选择工具组菜单" @close-auto-focus="closeAutoFocus">
          <DropdownMenuItem v-for="item in tools" :key="item.id" :disabled="!enabled[item.id]"
            :aria-label="item.label" :data-current="active===item.id?'yes':undefined" :title="item.detail" @select="selectItem(item.id)">
            <Icon :name="item.icon" :size="18"/>
            <span>{{item.label}}</span>
            <span v-if="active===item.id" class="selection-current-mark" aria-hidden="true">✓</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenuPortal>
    </DropdownMenuRoot>
  </div>
</template>

<style scoped>
.selection-tool-group { position:relative; display:flex; align-items:center; justify-content:center; flex:none; }
.selection-tool-group .selection-flyout-trigger {
  position:absolute; bottom:0; right:0; width:12px; height:12px;
  min-width:12px; min-height:12px; margin:0; padding:0;
  display:grid; place-items:center; background:transparent; border:0;
  border-radius:0 0 3px 0;
}
.selection-tool-group .selection-flyout-trigger span {
  width:0; height:0; border-left:5px solid transparent; border-bottom:5px solid currentColor;
}
.selection-tool-group .selection-flyout-trigger:hover { background:#666; }
.selection-tool-group .selection-flyout-trigger:focus-visible { outline:2px solid #ffd39e; outline-offset:1px; z-index:1; }
.selection-tool-flyout { min-width:172px; }
.selection-tool-flyout [role=menuitem][data-current=yes] { background:#4772b3; color:#fff; }
.selection-tool-flyout [role=menuitem][data-highlighted] { background:#526f96; }
.selection-current-mark { margin-left:auto; color:#e4ecff; font-weight:700; }
</style>
