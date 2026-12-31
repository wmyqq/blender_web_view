<script setup>
const props=defineProps({
  phase:{type:String,default:'idle'},
  result:{type:Object,default:null},
  error:{type:String,default:''},
  disabled:{type:Boolean,default:false}
})
const emit=defineEmits(['render'])
const phaseLabel={idle:'未渲染',loading:'Blender 原生渲染中…',ready:'原生 Render Result',error:'原生渲染失败'}
function requestRender(){if(!props.disabled&&props.phase!=='loading')emit('render')}
</script>

<template>
  <section class="native-render-result" aria-label="无头 Blender 原生渲染结果">
    <header class="native-render-header">
      <strong>原生 Blender 渲染</strong>
      <span class="native-render-phase" :class="phase">{{phaseLabel[phase]||phase}}</span>
      <button type="button" class="native-render-action" :disabled="disabled||phase==='loading'" @click="requestRender">{{phase==='loading'?'渲染中…':'渲染当前帧'}}</button>
    </header>
    <div v-if="phase==='loading'" class="native-render-message" role="status" aria-live="polite">正在等待 Blender Render Result；不会生成几何替代。</div>
    <div v-else-if="phase==='error'" class="native-render-message native-render-error" role="alert">{{error||'没有可显示的原生渲染结果'}}</div>
    <div v-else-if="phase==='ready'&&result" class="native-render-content">
      <div class="native-render-image-wrap">
        <img class="native-render-image" :src="result.imageSrc" :width="result.render.width" :height="result.render.height" alt="Blender 原生 Render Result" draggable="false">
      </div>
      <dl class="native-render-meta">
        <div><dt>来源</dt><dd>{{result.source}}</dd></div>
        <div><dt>帧</dt><dd>{{result.frame?.requested}} → {{result.frame?.actual}}<template v-if="result.frame?.subframe"> + {{result.frame.subframe}}</template></dd></div>
        <div><dt>尺寸</dt><dd>{{result.render.width}} × {{result.render.height}}</dd></div>
        <div><dt>格式</dt><dd>{{result.render.format}} · {{result.render.colorSpace||'sRGB'}}</dd></div>
        <div><dt>序列</dt><dd>{{result.sequence}}</dd></div>
        <div><dt>版本</dt><dd>{{result.revision}}</dd></div>
        <div><dt>字节</dt><dd>{{result.render.byteLength}}</dd></div>
        <div><dt>场景</dt><dd>{{result.scene||'—'}}<template v-if="result.camera"> · {{result.camera}}</template></dd></div>
      </dl>
    </div>
    <div v-else class="native-render-message">选择一个有效帧后，直接显示 Blender 的 PNG Render Result。</div>
  </section>
</template>

<style scoped>
.native-render-result{display:flex;flex-direction:column;min-height:0;background:#242424;border-top:1px solid #111;color:#ddd;font-size:11px}
.native-render-header{display:flex;align-items:center;gap:7px;padding:5px 8px;background:#303030;min-height:28px}
.native-render-header strong{font-size:12px;color:#f0f0f0}
.native-render-phase{color:#b9b9b9;white-space:nowrap}
.native-render-phase.ready{color:#a9d7a9}.native-render-phase.error{color:#f0a0a0}.native-render-phase.loading{color:#e5c48c}
.native-render-action{margin-left:auto;padding:3px 8px;border:1px solid #555;border-radius:3px;background:#414141;color:#eee;cursor:pointer}
.native-render-action:hover:not(:disabled){background:#555}.native-render-action:disabled{opacity:.5;cursor:default}
.native-render-message{padding:10px 12px;color:#bbb;min-height:28px;display:flex;align-items:center}
.native-render-error{color:#ffaaa8;background:#341f1f}
.native-render-content{display:flex;gap:10px;align-items:flex-start;padding:8px;overflow:auto;min-height:0}
.native-render-image-wrap{background:#171717;border:1px solid #454545;max-width:min(58vw,640px);max-height:34vh;overflow:auto;display:flex;align-items:center;justify-content:center}
.native-render-image{display:block;max-width:100%;height:auto;image-rendering:auto}
.native-render-meta{display:grid;grid-template-columns:auto minmax(70px,1fr);gap:3px 8px;margin:0;min-width:190px;font-variant-numeric:tabular-nums}
.native-render-meta div{display:contents}.native-render-meta dt{color:#aaa}.native-render-meta dd{margin:0;color:#e4e4e4;overflow-wrap:anywhere}
</style>
