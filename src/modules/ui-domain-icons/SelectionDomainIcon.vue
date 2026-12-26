<script setup>
// Read-only header glyph; the existing picker owns selection and shortcuts.
defineProps({domain:{type:String,required:true}})
</script>

<template>
  <svg width="15" height="15" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
    <!-- A shared faint cage identifies the three domains as the same mesh. -->
    <path d="M3.5 6.5 6.5 3.5H18v11l-3 3H3.5zm0 0H15v11m0-11 3-3"
      fill="none" stroke="currentColor" stroke-width="1.35" opacity=".6" stroke-linejoin="round"/>
    <rect v-if="domain==='v'" x="1.5" y="4.5" width="4.2" height="4.2" rx=".45" fill="currentColor"/>
    <rect v-else-if="domain==='e'" x="2" y="6" width="3" height="12" rx=".4" fill="currentColor"/>
    <rect v-else-if="domain==='f'" x="3.5" y="6.5" width="11.5" height="11" rx=".3" fill="currentColor"/>
  </svg>
</template>
