<script setup>
import {computed,ref,shallowRef,nextTick,onBeforeUnmount,watch} from 'vue'
import {MODIFIER_GROUPS,visibleModifierRows,snapshotKey,modifierIntent,modifierPopup} from './modifier-add-menu.mjs'
const props=defineProps({state:{type:Object,required:true}})
const emit=defineEmits(['add'])
const open=ref(false),query=ref(''),group=ref('generate'),active=ref(-1)
const captured=shallowRef(null),box=shallowRef(null),button=ref(null),popup=ref(null),input=ref(null)
const rows=computed(()=>visibleModifierRows(query.value,group.value,props.state))
const key=computed(()=>snapshotKey(props.state))
const style=computed(()=>box.value?{left:box.value.left+'px',top:box.value.top+'px',width:box.value.width+'px',maxHeight:box.value.maxHeight+'px'}:{visibility:'hidden'})
function layout(){
 if(!open.value||!button.value)return
 box.value=modifierPopup(button.value.getBoundingClientRect(),window.innerWidth,window.innerHeight)
 if(!box.value)close(false)
}
function outside(event){if(!button.value?.contains(event.target)&&!popup.value?.contains(event.target))close(false)}
function close(focus=true){
 if(!open.value)return
 open.value=false;captured.value=null
 window.removeEventListener('resize',layout);window.removeEventListener('scroll',layout,true);window.removeEventListener('blur',blur)
 document.removeEventListener('pointerdown',outside,true);document.removeEventListener('focusin',outside,true)
 if(focus)button.value?.focus({preventScroll:true})
}
function blur(){close(false)}
async function show(){
 if(open.value){close();return}
 if(!key.value)return
 captured.value=key.value;query.value='';group.value='generate';active.value=-1;open.value=true
 layout()
 window.addEventListener('resize',layout);window.addEventListener('scroll',layout,true);window.addEventListener('blur',blur)
 document.addEventListener('pointerdown',outside,true);document.addEventListener('focusin',outside,true)
 await nextTick();if(open.value)input.value?.focus({preventScroll:true})
}
function setGroup(g){query.value='';group.value=g;active.value=-1;input.value?.focus({preventScroll:true})}
function pick(row){
 const intent=modifierIntent(row,props.state,captured.value)
 if(!intent)return
 close();emit('add',intent)
}
function move(direction){
 if(!rows.value.length)return
 let i=active.value<0?(direction>0?-1:0):active.value
 for(let n=0;n<rows.value.length;n++){
   i=(i+direction+rows.value.length)%rows.value.length
   if(!rows.value[i].reason){active.value=i;break}
 }
 nextTick(()=>popup.value?.querySelector('[data-active=true]')?.scrollIntoView({block:'nearest'}))
}
function categoryKeys(e){
 if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key)||e.isComposing)return
 const choices=[...e.currentTarget.querySelectorAll('button')]
 const i=choices.indexOf(e.target);if(i<0)return
 const next=e.key==='Home'?0:e.key==='End'?choices.length-1:(i+(e.key==='ArrowLeft'?-1:1)+choices.length)%choices.length
 e.preventDefault();e.stopPropagation();choices[next]?.focus()
}
function keys(e){
 if(e.isComposing||e.keyCode===229)return
 if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();return}
 if(e.target!==input.value)return
 if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();e.stopPropagation();move(e.key==='ArrowDown'?1:-1)}
 else if(e.key==='Enter'){e.preventDefault();e.stopPropagation();if(!e.repeat){const row=active.value>=0?rows.value[active.value]:query.value?rows.value.find(r=>!r.reason):null;if(row)pick(row)}}
}
watch(key,()=>{if(open.value&&key.value!==captured.value)close(false)},{flush:'sync'})
watch(query,()=>{active.value=-1})
onBeforeUnmount(()=>close(false))
</script>
<template>
 <button ref="button" class="modifier-add-button wide" type="button" aria-haspopup="dialog" :aria-expanded="open" :disabled="!key" @click="show">＋ 添加修改器…</button>
 <Teleport to="body">
  <section v-if="open" ref="popup" class="modifier-add-popup" :style="style" role="dialog" aria-label="添加修改器"
    :data-side="box?.side" @keydown="keys">
   <header><b>添加修改器</b><button type="button" aria-label="关闭添加修改器" @click="close()">×</button></header>
   <label><span class="sr">搜索修改器</span><input ref="input" :value="query" @input="query=$event.target.value" placeholder="搜索修改器…" aria-label="搜索修改器" type="search" autocomplete="off"></label>
   <nav v-if="!query" aria-label="修改器类别" @keydown="categoryKeys">
    <button v-for="g in MODIFIER_GROUPS" :key="g.id" type="button" :aria-pressed="group===g.id" @click="setGroup(g.id)">{{g.label}} <small>{{g.en}}</small></button>
   </nav>
   <div class="modifier-results" role="group" :aria-label="query?'搜索结果':'类别内修改器'">
     <p v-if="!rows.length">无匹配修改器</p>
     <button v-for="(row,i) in rows" :key="row.kind" type="button" :data-active="active===i" :aria-disabled="row.reason?'true':undefined" :title="row.reason??'提交前由 Blender 校验原生范围'" @pointermove="active=i" @click="pick(row)">
       <span aria-hidden="true" class="glyph">{{row.icon}}</span><span>{{row.label}} <small>{{row.en}}</small></span><small v-if="row.reason" class="reason">{{row.reason}}</small>
     </button>
   </div>
   <p class="sr" role="status">{{active>=0?rows[active]?.label+((rows[active]?.reason)?' · ' +rows[active]?.reason:''):''}}</p>
   <footer>Enter 选择 · Esc 取消；不可用项不会写入项目。</footer>
  </section>
 </Teleport>
</template>
<style scoped>
.modifier-add-popup{position:fixed;z-index:2500;box-sizing:border-box;display:grid;grid-template-rows:auto auto auto minmax(0,1fr) auto;gap:5px;padding:6px;overflow:hidden;background:#252527;color:#e8e9ec;border:1px solid #585858;border-radius:5px;box-shadow:0 6px 16px #0008;font:12px sans-serif}
.modifier-add-popup header{display:flex;align-items:center;justify-content:space-between}.modifier-add-popup input{width:100%;box-sizing:border-box;min-width:0;background:#343436;color:inherit;border:1px solid #656565;border-radius:3px;padding:5px}
.modifier-add-popup nav{display:flex;flex-wrap:wrap;gap:2px}.modifier-add-popup button{color:inherit;min-width:0;padding:4px;background:#38383a;border:1px solid transparent;border-radius:3px;white-space:normal;text-align:left}
.modifier-add-popup button[aria-pressed=true],.modifier-add-popup button[data-active=true]{background:#445570}.modifier-add-popup button[aria-disabled=true]{opacity:.52;cursor:default}.modifier-add-popup button:focus-visible,.modifier-add-popup input:focus-visible{outline:2px solid #9cb4eb}
.modifier-results{overflow:auto;min-height:0;display:grid;grid-auto-rows:min-content;gap:2px}.modifier-results button{display:grid;grid-template-columns:17px minmax(0,1fr);align-items:center}.reason{grid-column:2;overflow-wrap:anywhere}.glyph{text-align:center}.modifier-add-popup small,.modifier-add-popup footer{font-size:10px;color:#c9cbd0}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)}
</style>
