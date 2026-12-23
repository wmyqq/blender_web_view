<script setup>
defineProps({
  notice:{type:Object,default:null},
  variant:{type:String,default:'panel'},
})
</script>
<template>
  <div v-if="notice&&(variant!=='viewport'||notice.viewport)" :class="['mesh-write-notice',variant==='viewport'?'mesh-write-viewport':'mesh-write-panel']"
    :role="variant==='panel'?'status':undefined" :aria-live="variant==='panel'?'polite':undefined">
    <strong>几何只读</strong><span>{{notice.reason}}</span>
    <small v-if="variant==='panel'&&notice.help">{{notice.help}}</small>
  </div>
</template>
<style scoped>
.mesh-write-notice{min-width:0;color:#ffd0a2;font-size:11px;line-height:1.25}
.mesh-write-viewport{display:flex;gap:4px;white-space:nowrap;max-inline-size:24em;pointer-events:none;font-size:10px;margin-top:2px}
.mesh-write-viewport strong{flex:none}
.mesh-write-viewport span{min-width:0;overflow:hidden;text-overflow:ellipsis}
.mesh-write-panel{display:grid;gap:2px;flex:0 0 auto;max-height:7em;overflow:auto;overflow-wrap:anywhere;white-space:normal;padding:5px 7px;border-left:2px solid #e7ae73;background:#332e28}
.mesh-write-panel small{color:#d5c0a8;font-size:10px}
</style>
