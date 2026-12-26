<script setup>
import {ref,onBeforeUnmount} from 'vue'
import {DropdownMenuRoot,DropdownMenuTrigger,DropdownMenuPortal,DropdownMenuContent,DropdownMenuItem} from 'reka-ui'
import Icon from '../../Icon.vue'
const props=defineProps({active:Boolean,knifeEnabled:Boolean,bisectEnabled:Boolean,menuEnabled:Boolean,
  knifeLabel:String,knifeReason:String,bisectReason:String})
const emit=defineEmits(['run'])
const open=ref(false)
let timer=null,held=false,pending=null
function clearHold(){if(timer!==null){clearTimeout(timer);timer=null}}
function beginHold(e){clearHold();held=false;if(e.button===0&&props.menuEnabled)timer=setTimeout(()=>{timer=null;held=true;open.value=true},450)}
function currentClick(e){clearHold();if(held){held=false;e.preventDefault();e.stopPropagation();return}if(props.knifeEnabled)emit('run','knife')}
function selectItem(id){if(id==='knife'?props.knifeEnabled:props.bisectEnabled)pending=id}
function closeAutoFocus(e){
  if(pending===null)return
  const id=pending;pending=null;e.preventDefault();emit('run',id)
}
onBeforeUnmount(clearHold)
</script>
<template>
  <div class="knife-bisect-group" role="group" aria-label="切割工具组">
    <button type="button" :aria-pressed="active" :disabled="!knifeEnabled" :aria-label="knifeLabel"
      :title="knifeReason+'；长按或点击右下角查看切割组'" @pointerdown="beginHold" @pointerup="clearHold" @pointercancel="clearHold"
      @pointerleave="clearHold" @click="currentClick" @keydown.down.prevent.stop="open=menuEnabled" @contextmenu.prevent.stop="open=menuEnabled"><Icon name="knife"/></button>
    <DropdownMenuRoot v-model:open="open" :modal="false">
      <DropdownMenuTrigger as-child>
        <button type="button" class="knife-group-trigger" :disabled="!menuEnabled" aria-label="切割工具组菜单" title="Knife / Bisect"><span aria-hidden="true"></span></button>
      </DropdownMenuTrigger>
      <DropdownMenuPortal>
        <DropdownMenuContent class="pop knife-group-flyout" side="right" align="start" :side-offset="5" :collision-padding="8"
          aria-label="切割工具组菜单" @close-auto-focus="closeAutoFocus">
          <DropdownMenuItem :disabled="!knifeEnabled" aria-label="切割 Knife" :title="knifeReason" @select="selectItem('knife')">
            <Icon name="knife" :size="18"/><span>切割 Knife</span><small>鼠标切割 · K</small>
          </DropdownMenuItem>
          <DropdownMenuItem :disabled="!bisectEnabled" aria-label="平分 Bisect…" :title="bisectReason" @select="selectItem('bisect')">
            <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"><path d="M3 5h18v14H3zM3 12h18M12 5v14M8 21 16 3"/></svg>
            <span>平分 Bisect…</span><small>局部轴 · 数值确认</small>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenuPortal>
    </DropdownMenuRoot>
  </div>
</template>
<style scoped>
.knife-bisect-group{position:relative;display:flex;align-items:center;justify-content:center;flex:none}
.knife-bisect-group .knife-group-trigger{position:absolute;bottom:0;right:0;width:12px;height:12px;min-width:12px;min-height:12px;margin:0;padding:0;display:grid;place-items:center;background:transparent;border:0;border-radius:0 0 3px 0}
.knife-bisect-group .knife-group-trigger span{width:0;height:0;border-left:5px solid transparent;border-bottom:5px solid currentColor}
.knife-bisect-group .knife-group-trigger:hover:not(:disabled){background:#666}
.knife-bisect-group .knife-group-trigger:focus-visible{outline:2px solid #ffd39e;outline-offset:1px;z-index:1}
.knife-group-flyout{min-width:218px}
.knife-group-flyout [role=menuitem][data-highlighted]{background:#526f96}
.knife-group-flyout small{margin-left:auto;color:inherit;opacity:.8;font-size:10px;white-space:nowrap}
</style>
