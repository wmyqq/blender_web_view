<script setup>
// These identify existing editors. They are intentionally not editor menus.
defineProps({kind:{type:String,required:true}})
</script>

<template>
  <svg :data-editor-type="kind" width="15" height="15" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
    <g v-if="kind==='viewport'">
      <path d="M2.5 11.5h10m-11 4.5h17M7 7.5 4.5 18.5m10-7 1.5 7"
        stroke="currentColor" stroke-width="1.3" opacity=".8" stroke-linecap="round" fill="none"/>
      <path d="M14.5 1.5a4.4 4.4 0 1 1 0 8.8 4.4 4.4 0 1 1 0-8.8zM14.5 3.2a2.7 2.7 0 0 0-2.7 2.7h1.1a1.6 1.6 0 0 1 1.6-1.6z"
        fill="currentColor" fill-rule="evenodd"/>
    </g>
    <g v-else-if="kind==='outliner'">
      <path d="M5.5 6.5v11h4.5m-4.5-5.5h4.5" fill="none" stroke="currentColor" stroke-width="1.2" opacity=".6"/>
      <g fill="currentColor"><rect x="2" y="2" width="7" height="4" rx=".7"/><rect x="10" y="10" width="8" height="4" rx=".7"/><rect x="10" y="15.5" width="8" height="4" rx=".7"/></g>
    </g>
    <g v-else-if="kind==='properties'">
      <g stroke="currentColor" stroke-width="1.15" fill="none">
        <rect x="1.6" y="2" width="16.8" height="7" rx="3.1"/><rect x="1.6" y="11" width="16.8" height="7" rx="3.1"/>
      </g>
      <path d="M4.7 2H9v7H4.7a3.1 3.1 0 0 1-3.1-3.1v-.8A3.1 3.1 0 0 1 4.7 2zM4.7 11H13v7H4.7a3.1 3.1 0 0 1-3.1-3.1v-.8a3.1 3.1 0 0 1 3.1-3.1z" fill="currentColor"/>
    </g>
    <path v-else-if="kind==='timeline'" d="M10 1.3a8.7 8.7 0 1 1 0 17.4 8.7 8.7 0 1 1 0-17.4zM9.1 5v5.3l4 4.3 1.3-1.2-3.6-3.9V5z"
      fill="currentColor" fill-rule="evenodd"/>
  </svg>
</template>
