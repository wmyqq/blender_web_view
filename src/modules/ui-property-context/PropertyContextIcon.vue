<script setup>
defineProps({context:{type:String,required:true}})
</script>

<template>
  <svg :data-property-context="context" width="16" height="16" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
    <g v-if="context==='tool'" fill="currentColor">
      <path d="M4.2 1.5h1.6v8H4.2zM2.3 10H7.7v1.3H6.5v1.3c1.2.5 1.2 1.2 1.2 2.6v2a2.7 2.7 0 0 1-5.4 0v-2c0-1.4 0-2.1 1.2-2.6v-1.3H2.3z"/>
      <path d="M13 1.5v4l1.2 1.2h1.3L17 5.5v-4a4.6 4.6 0 0 1 2 3.8c0 2.2-1.1 3.5-2.5 4.3v7.9a1.8 1.8 0 0 1-3.6 0V9.6a4.8 4.8 0 0 1-2.6-4.3A4.6 4.6 0 0 1 13 1.5z"/>
    </g>
    <g v-else-if="context==='object'">
      <path d="M2.8 7V2.8H7m6 0h4.2V7m0 6v4.2H13m-6 0H2.8V13" fill="none" stroke="currentColor" stroke-width="1.4" opacity=".6"/>
      <rect x="6" y="6" width="8" height="8" rx=".25" fill="currentColor"/>
    </g>
    <g v-else-if="context==='mesh'" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" fill="none">
      <path d="M6 4.5h8M5.6 6.4 9 14m5.4-7.6L11 14"/>
      <rect x="2.4" y="2.4" width="4" height="4" rx=".2"/><rect x="13.6" y="2.4" width="4" height="4" rx=".2"/><rect x="8" y="14" width="4" height="4" rx=".2"/>
    </g>
    <path v-else-if="context==='mods'" d="M14 1.5c-3.3 0-5.6 2.7-5.2 5.7L2.5 13.5a2.7 2.7 0 0 0 3.8 3.8l6.3-6.3c3.2.4 5.8-2 5.8-5.2l-3.4 3.4-2.6-.4-.4-2.6 3.4-3.4z" fill="currentColor"/>
    <g v-else-if="context==='material'">
      <circle cx="10" cy="10" r="8.3" fill="none" stroke="currentColor" stroke-width="1.3"/>
      <path d="M10 1.7A8.3 8.3 0 0 0 1.7 10Q5 13.1 10 13.1zM10 13.1Q15 13.1 18.3 10A8.3 8.3 0 0 1 10 18.3z" fill="currentColor"/>
    </g>
  </svg>
</template>
