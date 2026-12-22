<script setup>
defineProps({message:{type:String,required:true}})
defineEmits(['dismiss'])
</script>

<template>
  <aside class="import-image-notice" aria-label="导入提示">
    <div role="status"><strong>导入提示</strong><div>{{message}}</div></div>
    <button type="button" aria-label="关闭导入提示" @click="$emit('dismiss')">关闭</button>
  </aside>
</template>

<style scoped>
.import-image-notice{position:fixed;left:8px;bottom:30px;z-index:12;box-sizing:border-box;width:max-content;max-width:calc(100vw - 16px);display:flex;align-items:flex-start;gap:12px;padding:8px 10px;border:1px solid #997742;border-radius:4px;background:#30291e;color:#ffe4b1}
[role=status]{min-width:0;overflow-wrap:anywhere}
.import-image-notice button{flex:none}
</style>
