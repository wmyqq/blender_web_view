<script setup>
const props=defineProps({info:{type:Object,required:true}})
</script>
<template>
  <fieldset v-if="info" class="auto-smooth-readback">
    <h4>{{info.modifier.name}} <small>原生只读</small></h4>
    <p class="hint">Geometry Nodes · 已验证 {{info.modifier.nodeGroup}}</p>
    <dl>
      <dt>固定最后 Pin to Last</dt><dd>{{info.modifier.pinLast?'是':'否'}}</dd>
      <dt>视口 / 渲染</dt><dd>{{info.modifier.showViewport?'启用':'关闭'}} / {{info.modifier.showRender?'启用':'关闭'}}</dd>
      <dt>角度 Angle</dt><dd>{{Number(info.angleDegrees.toFixed(6))}}° <code>{{info.angleBits}}</code></dd>
      <dt>Ignore Sharpness</dt><dd>{{info.ignoreSharpness?'true':'false'}} · 保留已标记锐边</dd>
      <dt>原始平滑面</dt><dd>{{info.smoothAfter}}／{{info.faceCount}}</dd>
      <dt>实际结果锐边</dt><dd>{{info.evaluated.sharpEdgeCount}}</dd>
    </dl>
    <p class="hint">已核验原生归档链接 ID、stock 节点与实际 evaluated 法线。本卡仅首次添加，当前设置只读。</p>
  </fieldset>
</template>
<style scoped>
.auto-smooth-readback{min-width:0;overflow-wrap:anywhere}
.auto-smooth-readback dl{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:4px 6px}
.auto-smooth-readback dd{margin:0;min-width:0}
.auto-smooth-readback code{font-size:11px}
</style>
