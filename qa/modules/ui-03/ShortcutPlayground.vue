<script setup>
import {nextTick,onMounted,onUnmounted,ref} from 'vue';
import {routeShortcut} from '../../../src/modules/ui-03/shortcut-router.mjs';
import {getKeyboardContext} from '../../../src/modules/ui-03/keyboard-context.mjs';
const viewport=ref(null),search=ref(null),modal=ref(null),value=ref(''),results=ref([]),query=ref(''),commits=ref(0),cancels=ref(0),undos=ref(0);
const binding=(owner,key,action,extra={})=>({owner,key,action,preventDefault:true,...extra});
const bindings=[
  binding('region','g','start',{region:'viewport'}),
  binding('region','F3','search',{region:'viewport'}),
  binding('region','z','undo',{region:'viewport',ctrlKey:true}),
  {owner:'region',code:'Numpad0',action:'camera',region:'viewport',preventDefault:true},
  binding('modal','F3','blocked',{modal:'move',region:'viewport'}),
  binding('modal','z','blocked',{modal:'move',region:'viewport',ctrlKey:true}),
  binding('modal','x','axis',{modal:'move'}),
  binding('modal','2','amount',{modal:'move'}),
  binding('modal','Escape','cancel',{modal:'move'}),
  binding('modal','Enter','select',{modal:'search',focus:'popup'}),
  binding('modal','Escape','dismiss',{modal:'search',focus:'popup'}),
];
function returnFocus(){nextTick(()=>viewport.value?.focus());}
function cancelMove(restore){if(modal.value!=='move')return;modal.value=null;value.value='';cancels.value++;if(restore)returnFocus();}
function onKey(event){
  const context=getKeyboardContext(event,{mode:'edit',modal:modal.value});
  const r=routeShortcut(event,context,bindings);
  if(r.preventDefault)event.preventDefault();
  results.value=[event.key+' / '+event.code+' · '+context.focus+' · '+(r.owner??'none')+' · '+(r.action??'原样')+(r.preventDefault?' · 接管':''),...results.value].slice(0,8);
  switch(r.action){
    case 'start':modal.value='move';value.value='移动预览';break;
    case 'axis':value.value='移动预览 · X';break;
    case 'amount':value.value='移动预览 · X = 2';break;
    case 'cancel':cancelMove(true);break;
    case 'search':modal.value='search';query.value='';nextTick(()=>search.value?.focus());break;
    case 'select':commits.value++;modal.value=null;returnFocus();break;
    case 'dismiss':modal.value=null;returnFocus();break;
    case 'camera':value.value='相机视图（模拟）';break;
    case 'undo':undos.value++;break;
  }
}
const leave=()=>cancelMove(false);
const hidden=()=>{if(document.hidden)leave();};
const focusOutside=e=>{if(modal.value==='move'&&!viewport.value?.contains(e.target))leave();};
onMounted(()=>{window.addEventListener('keydown',onKey);window.addEventListener('blur',leave);document.addEventListener('visibilitychange',hidden);document.addEventListener('focusin',focusOutside);});
onUnmounted(()=>{window.removeEventListener('keydown',onKey);window.removeEventListener('blur',leave);document.removeEventListener('visibilitychange',hidden);document.removeEventListener('focusin',focusOutside);});
</script>
<template>
  <header>Blender Link · UI-03 快捷键验收</header>
  <main>
    <section ref="viewport" class="viewport" data-ui-region="viewport" tabindex="0" aria-label="三维视口">
      <h1>3D 视口</h1><p>G → X → 2 模拟移动；Num0 模拟相机；F3 搜索。</p>
      <p aria-live="polite">{{value||'没有活动变换'}}</p>
    </section>
    <aside data-ui-region="outliner">
      <h2>大纲 / 输入</h2><input aria-label="大纲搜索" maxlength="40">
      <div role="textbox" aria-label="面板备注" contenteditable="true" class="notes"></div>
      <label>坐标系 <select><option>世界</option><option>局部</option></select></label>
      <button type="button">面板按钮</button>
      <p>搜索确认 {{commits}} · 移动取消 {{cancels}} · 模拟撤销 {{undos}}</p>
      <ol aria-label="键盘归属"><li v-for="(row,i) in results" :key="i">{{row}}</li></ol>
    </aside>
  </main>
  <Teleport to="body"><section v-if="modal==='search'" class="search" role="dialog" aria-label="操作搜索" data-ui-popup data-ui-region="viewport">
    <input ref="search" aria-label="输入操作名" v-model="query"><p>Enter 确认 · Esc 取消</p>
  </section></Teleport>
  <footer>所有动作仅记入样例，不连接 Blender，不写入 .blend</footer>
</template>
<style scoped>
:global(body){margin:0;background:#282a2d;color:#e7e8e9;font:14px system-ui,sans-serif;color-scheme:dark}header,footer{padding:8px 14px;background:#202125}main{display:grid;grid-template-columns:minmax(0,1fr) 300px;min-height:85vh}.viewport,aside{padding:14px}.viewport{background:repeating-linear-gradient(0deg,#393a3c 0px,#393a3c 28px,#404143 29px)}.viewport:focus{outline:2px solid #daa65f;outline-offset:-2px}aside{display:grid;align-content:start;gap:8px}.notes{min-height:2rem;border:1px solid #666}.search{position:fixed;top:18%;left:25%;padding:20px;background:#303136;box-shadow:0 4px 18px #0009}
</style>
