<script setup>
import {onBeforeUnmount,ref} from 'vue'
import {DropdownMenuRoot,DropdownMenuTrigger,DropdownMenuPortal,DropdownMenuContent,DropdownMenuItem} from 'reka-ui'
import Icon from '../../Icon.vue'
const props=defineProps({active:Boolean,enabled:{type:Object,required:true},menuEnabled:Boolean,reasons:{type:Object,default:()=>({})}})
const emit=defineEmits(['run'])
// Only Region has an actual persistent viewport tool. The two available
// numeric leaves deliberately open their existing native-confirm dialogs.
const tools=[
  {id:'region',name:'挤出区域（法线手柄）',hint:'手柄拖动'},
  {id:'manifold',name:'流形挤出',hint:'尚未接入',path:'M3 14l7 3 11-5-7-3-11 5m0 0v5l7 3 11-5v-5M10 17v5M10 12V3m-4 4 4-4 4 4M18 2v5'},
  {id:'normals',name:'沿法线挤出…',hint:'数值确认',path:'M3 18l9 4 9-4-9-8-9 8M12 10V2m-3 3 3-3 3 3M6 15 2 10m0 0v4m0-4h4M18 15l4-5m0 0h-4m4 0v4'},
  {id:'individual',name:'挤出各个面…',hint:'数值确认',path:'M2 15l5 3 5-3-5-3-5 3m0 0v4l5 3 5-3v-4M7 12V4m-3 3 3-3 3 3M14 12l4 3 4-3-4-3-4 3m0 0v5l4 3 4-3v-5M18 9V2m-3 3 3-3 3 3'},
  {id:'cursor',name:'挤出到游标',hint:'尚未接入',path:'M3 18l7 3 7-3-7-3-7 3M10 15l5-8 4 3M19 2v7m-4-3h8'},
]
const open=ref(false)
let timer=null,held=false,pending=null
function clearHold(){if(timer!==null){clearTimeout(timer);timer=null}}
function beginHold(e){clearHold();held=false;if(e.button===0&&props.menuEnabled)timer=setTimeout(()=>{timer=null;held=true;open.value=true},450)}
function mainClick(e){clearHold();if(held){held=false;e.preventDefault();e.stopPropagation();return}if(props.enabled.region)emit('run','region')}
function choose(id){if(props.enabled[id])pending=id}
function closeAutoFocus(e){
  if(pending===null)return
  const id=pending;pending=null;e.preventDefault()
  // Leave the menu scope before the native dialog checks modal eligibility.
  emit('run',id)
}
onBeforeUnmount(clearHold)
</script>
<template>
  <div class="extrude-tool-group" role="group" aria-label="挤出工具组">
    <button type="button" class="extrude-main" :aria-pressed="active" :disabled="!enabled.region"
      aria-label="挤出选面（法线手柄）" title="先启用，再点击单个有效平面；拖动黄色＋沿法线，松开确认，Esc取消；长按或点击右下角查看挤出组"
      @pointerdown="beginHold" @pointerup="clearHold" @pointercancel="clearHold" @pointerleave="clearHold" @click="mainClick"
      @keydown.down.prevent.stop="open=menuEnabled" @contextmenu.prevent.stop="open=menuEnabled"><Icon name="extrude"/></button>
    <DropdownMenuRoot v-model:open="open" :modal="false">
      <DropdownMenuTrigger as-child>
        <button type="button" class="extrude-flyout-trigger" :disabled="!menuEnabled" aria-label="挤出工具组菜单" title="更多挤出操作"><span aria-hidden="true"></span></button>
      </DropdownMenuTrigger>
      <DropdownMenuPortal>
        <DropdownMenuContent class="pop extrude-tool-flyout" side="right" align="start" :side-offset="5" :collision-padding="8"
          aria-label="挤出工具组菜单" @close-auto-focus="closeAutoFocus">
          <DropdownMenuItem v-for="item in tools" :key="item.id" :disabled="!enabled[item.id]" :aria-label="item.name"
            :data-current="active&&item.id==='region'?'yes':undefined" :title="reasons[item.id]??item.hint" @select="choose(item.id)">
            <Icon v-if="item.id==='region'" name="extrude" :size="18"/>
            <svg v-else aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"><path :d="item.path"/></svg>
            <span>{{item.name}}</span><small>{{item.hint}}</small>
            <span v-if="active&&item.id==='region'" class="extrude-current" aria-hidden="true">✓</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenuPortal>
    </DropdownMenuRoot>
  </div>
</template>
<style scoped>
.extrude-tool-group{position:relative;display:flex;align-items:center;justify-content:center;flex:none}
.extrude-tool-group .extrude-flyout-trigger{position:absolute;bottom:0;right:0;width:12px;height:12px;min-width:12px;min-height:12px;margin:0;padding:0;display:grid;place-items:center;background:transparent;border:0;border-radius:0 0 3px 0}
.extrude-tool-group .extrude-flyout-trigger span{width:0;height:0;border-left:5px solid transparent;border-bottom:5px solid currentColor}
.extrude-tool-group .extrude-flyout-trigger:hover:not(:disabled){background:#666}
.extrude-tool-group .extrude-flyout-trigger:focus-visible{outline:2px solid #ffd39e;outline-offset:1px;z-index:1}
.extrude-tool-flyout{min-width:246px}
.extrude-tool-flyout [role=menuitem][data-current=yes]{background:#4772b3;color:#fff}
.extrude-tool-flyout [role=menuitem][data-highlighted]{background:#526f96}
.extrude-tool-flyout small{margin-left:auto;color:inherit;opacity:.8;font-size:10px;white-space:nowrap}
.extrude-current{color:#e4ecff;font-weight:700}
</style>
