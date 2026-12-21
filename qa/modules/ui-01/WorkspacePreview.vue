<script setup>
import {computed,onMounted,onBeforeUnmount,reactive,ref} from 'vue';
import {arrange,joinPair,minimum,resizeSplit,workspaces} from '../../../src/modules/ui-01/workspace-layout.mjs';
import PreviewScene from './PreviewScene.vue';

const title={viewport:'3D 视口',outliner:'大纲',properties:'属性',timeline:'时间线'};
const seams={'':'视口和右栏','0':'视口和时间线','1':'大纲和属性'};
const ws=ref('Layout'),states=reactive({...workspaces}),max=reactive({Layout:null,Modeling:null});
const host=ref(null),size=ref([0,0]),note=ref('仅验证布局 · 不修改 Blender 工程');
let observer,drag;
onMounted(()=>{observer=new ResizeObserver(([entry])=>{const r=entry.contentRect;size.value=[Math.floor(r.width),Math.floor(r.height)];});observer.observe(host.value);});
onBeforeUnmount(()=>observer?.disconnect());
const layout=computed(()=>{
  const [w,h]=size.value,root=states[ws.value],selected=max[ws.value];
  const [mw,mh]=minimum(root);
  if(w<mw||h<mh)return {areas:[],seams:[]};
  return selected?{areas:[{id:selected,x:0,y:0,w,h}],seams:[]}:arrange(root,w,h);
});
const rect=(r)=>({left:r.x+'px',top:r.y+'px',width:r.w+'px',height:r.h+'px'});
const handle=(s)=>rect(s.axis==='x'?{...s,x:s.x-3,w:7}:{...s,y:s.y-3,h:7});
function choose(name){drag=null;ws.value=name;}
function resize(s,delta){states[ws.value]=resizeSplit(states[ws.value],s,s.firstSize+delta);}
function down(e,s){if(e.button!==0)return;e.currentTarget.focus({preventScroll:true});e.currentTarget.setPointerCapture(e.pointerId);drag={s,p:s.axis==='x'?e.clientX:e.clientY,name:ws.value,id:e.pointerId};}
function move(e){if(!drag||drag.id!==e.pointerId||drag.name!==ws.value)return;const p=drag.s.axis==='x'?e.clientX:e.clientY;resize(drag.s,p-drag.p);}
function key(e,s){const keys=s.axis==='x'?['ArrowLeft','ArrowRight']:['ArrowUp','ArrowDown'];if(!keys.includes(e.key))return;e.preventDefault();resize(s,(e.key===keys[0]?-1:1)*(e.shiftKey?32:8));}
function expand(id){max[ws.value]=max[ws.value]?null:id;}
function joinTimeline(){states.Layout=joinPair(states.Layout,'0','viewport');note.value='时间线已合并到视口 · 不修改工程';}
function reset(){states[ws.value]=workspaces[ws.value];max[ws.value]=null;note.value='布局已重置 · 不修改 Blender 工程';}
</script>

<template>
<div class="shell">
  <header class="top">
    <strong>Blender Link</strong>
    <nav aria-label="工作区"><button v-for="(name,label) in {'布局':'Layout','建模':'Modeling'}" :key="name" :aria-pressed="ws===name" @click="choose(name)">{{label}}</button></nav>
    <span class="top-note">UI-01 工作区预览</span><button class="reset" @click="reset">重置布局</button>
  </header>
  <main class="host" ref="host">
    <p v-if="!layout.areas.length" class="hint">请扩大浏览器窗口，给各区域留出最小空间。</p>
    <section v-for="r in layout.areas" :key="r.id" class="area" :data-panel="r.id" :style="rect(r)" :aria-label="title[r.id]">
      <header class="area-header">
        <span class="title">{{title[r.id]}}</span>
        <template v-if="r.id==='viewport'"><span class="chip">{{ws==='Modeling'?'编辑模式':'物体模式'}}</span><span class="secondary">视图</span><span class="secondary">选择</span><span class="secondary">添加</span></template>
        <span class="space"></span>
        <button v-if="r.id==='timeline'&&!max[ws]" aria-label="将时间线合并到视口" @click="joinTimeline">合并到视口</button>
        <button :aria-label="(max[ws]?'还原':'最大化')+title[r.id]" @click="expand(r.id)">{{max[ws]?'还原':'□'}}</button>
      </header>
      <template v-if="r.id==='viewport'">
        <div class="view-body"><PreviewScene/><span class="view-label">用户透视<br>场景 / Cube</span>
          <div class="tools" aria-hidden="true"><span>⌖</span><span>✥</span><span>⟳</span><span>⬚</span></div>
          <div class="axes" aria-hidden="true"><span>Z</span><span>Y</span><span>X</span></div>
        </div>
      </template>
      <template v-if="r.id==='outliner'">
        <div class="tree"><div>▾　场景集合</div><div class="folder">▾　集合</div><div class="entity chosen">◇　Cube</div><div class="entity">◉　摄像机</div><div class="entity">✧　灯光</div></div>
      </template>
      <template v-if="r.id==='properties'">
        <div class="properties"><aside aria-hidden="true">◉<br>▤<br>◇<br>⚙</aside><div class="fields"><h2>Cube</h2>
          <details open><summary>变换</summary><div v-for="(label,i) in ['位置','旋转','缩放']" :key="label" class="values"><b>{{label}}</b><span>X　{{i===2?'1':'0'}}</span><span>Y　{{i===2?'1':'0'}}</span><span>Z　{{i===2?'1':'0'}}</span></div></details>
          <details v-for="label in ['关系','集合','视口显示']" :key="label"><summary>{{label}}</summary><p>布局预览占位</p></details>
        </div></div>
      </template>
      <div v-if="r.id==='timeline'" class="time"><span v-for="frame in [1,30,60,90,120,150,180,210,240]" :key="frame">{{frame}}</span></div>
    </section>
    <div v-for="s in layout.seams" :key="s.path" role="separator" tabindex="0"
      :aria-label="seams[s.path]" :aria-valuenow="Math.round(100*s.firstSize/s.total)" :aria-orientation="s.axis==='x'?'vertical':'horizontal'"
      class="seam" :class="s.axis" :style="handle(s)" @pointerdown="down($event,s)" @pointermove="move" @lostpointercapture="drag=null" @keydown="key($event,s)"></div>
  </main>
  <footer>{{note}}<span>布局验证 · Vue + Three.js</span></footer>
</div>
</template>

<style>
*{box-sizing:border-box}body{margin:0;background:#232426;color:#dedfe0;font:13px system-ui,sans-serif}button{font:inherit;color:inherit;background:#3b3c3f;border:1px solid #505155;border-radius:3px;padding:3px 8px;cursor:pointer}button:hover{background:#505155}button:focus-visible,.seam:focus-visible{outline:2px solid #a7cbff;outline-offset:-2px}
.shell{height:100dvh;display:grid;grid-template-rows:31px minmax(0,1fr) 23px}.top,footer{display:flex;align-items:center;gap:12px;padding:0 10px;background:#26272a;border-bottom:1px solid #171719}.top strong{font-weight:650;color:#ffb568;letter-spacing:.25px}.top nav{display:flex;gap:2px}.top nav button{min-width:59px;background:transparent;border-color:transparent}.top nav button[aria-pressed=true]{background:#47494d;border-color:#505156}.top-note{color:#b8babc}.reset{margin-left:auto}.host{position:relative;overflow:hidden;background:#161719;touch-action:none}.area{position:absolute;overflow:hidden;display:flex;flex-direction:column;background:#303134}.area-header{flex:0 0 28px;display:flex;align-items:center;gap:8px;padding:0 7px;background:#292a2d;border-bottom:1px solid #1c1d1e;white-space:nowrap;font-size:12px}.area-header button{padding:1px 6px;min-height:19px;font-size:11px}.area-header .title{font-weight:600}.space{flex:1}.chip{padding:2px 5px;border-radius:3px;background:#383a3f}.secondary{color:#bfc1c2}
.view-body{position:relative;flex:1;min-height:0}.view-label{position:absolute;top:11px;left:52px;color:#e6e6e6;pointer-events:none}.tools{position:absolute;top:10px;left:9px;display:grid;gap:4px}.tools span{width:30px;height:29px;display:grid;place-items:center;background:#25272abf;border:1px solid #56585b;border-radius:4px;font-size:17px}.tools span:first-child{background:#3d5875}.axes{position:absolute;top:12px;right:13px;display:grid;grid-template-columns:repeat(2,19px);gap:2px}.axes span{display:grid;place-items:center;border-radius:50%;color:#111;font-size:11px;font-weight:700}.axes span:nth-child(1){grid-column:1;background:#76a9ea}.axes span:nth-child(2){grid-column:2;background:#9ec756}.axes span:nth-child(3){grid-column:1;background:#e26b69}
.tree{overflow:auto;padding:4px 0;line-height:20px;font-size:12px}.tree div{padding-left:9px}.tree .folder{padding-left:23px}.tree .entity{padding-left:36px}.tree .chosen{background:#405978}.properties{display:flex;height:100%;min-height:0}.properties aside{flex:0 0 29px;padding:10px 7px;line-height:27px;border-right:1px solid #222;background:#2a2b2e;color:#b6c7d7}.fields{padding:6px;overflow:auto;flex:1}.fields h2{font-size:12px;margin:4px}.fields details{margin:4px 0;background:#38393c;border:1px solid #46474a;border-radius:4px}.fields summary{cursor:pointer;padding:5px;font-weight:600}.fields p{padding:0 7px;color:#bfc1c2}.values{display:grid;grid-template-columns:40px 1fr;font-size:11px;gap:2px 5px;padding:4px 8px}.values b{grid-row:span 3;font-weight:400}.values span{background:#47484b;padding:2px 5px;border-radius:2px}.time{display:flex;justify-content:space-around;align-items:start;color:#acadb1;font-size:11px;padding-top:5px;background:repeating-linear-gradient(90deg,#303134 0%,#303134 4.8%,#3c3d40 5%);flex:1}.seam{position:absolute;z-index:5;touch-action:none}.seam.x{cursor:col-resize}.seam.y{cursor:row-resize}.seam:hover{background:#6388af80}footer{border-top:1px solid #161719;border-bottom:0;font-size:11px;color:#babcbe}footer span{margin-left:auto}.hint{margin:16px}
</style>
