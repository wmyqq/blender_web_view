<script setup>
defineProps({name:String,size:{type:Number,default:15}})
const paths={
 logo:'M12 2 22 8v8l-10 6L2 16V8z M2 8l10 6 10-6m-10 6v8m-5-10 10-6',
 select:'m5 3 14 9-7 1-3 7z',move:'M12 2v20M2 12h20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3m14-6 3 3-3 3',
 cursor:'M12 2v5m0 10v5M2 12h5m10 0h5M18 12a6 6 0 1 1-12 0 6 6 0 1 1 12 0',
 rotate:'M19.3 8a8 8 0 1 0 .5 7M19.3 3v5h-5M12 9v6m-3-3h6',
 scale:'M4 4h8v8H4zM12 12l8 8m0-7v7h-7',
 knife:'M4 20l5-7 9-10 3 3-10 11-7 3zm5-7 2 4M3 8l5 3m7 9 4-4',
 orthographic:'M6 5h12v14H6zM10 5v14m4-14v14M6 10h12m-12 4h12',
 perspective:'M3 5l18 3v8L3 19zM9 6v12m6-11v10M3 10l18 1M3 14l18-1',
 vertex:'m12 5 7 7-7 7-7-7z',edge:'M4 19 20 5M2 18h4v4H2zm16-16h4v4h-4z',
 face:'M5 5h14v14H5z',grid:'M3 3h18v18H3zm0 6h18M3 15h18M9 3v18m6-18v18',
 plus:'M12 4v16M4 12h16',orbit:'M22 12a10 10 0 1 1-4-8m0-3v5h5M9 12h6m-3-3v6',
 camera:'M3 7h12v11H3zM15 10l6-3v11l-6-3',
 cameraOff:'M4 4l16 16M9 7h6v4m0 4v3H3V8m15 .5 3-1.5v8',
 light:'M9 18h6m-5 4h4m-2-20a6 6 0 0 0-4 10l1 3h6l1-3a6 6 0 0 0-4-10z',
 scene:'M4 4h16v16H4zM7 16l4-5 3 3 2-2 3 4m-6-9h1',
 material:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M4 6l16 12M3 12l9 9M12 3l9 9',
 stack:'M2 10 12 4l10 6-10 6z M3 14l9 5 9-5',
 tree:'M4 4h6v4H4zm10 8h6v4h-6zm0 6h6v4h-6zM7 8v12h7m-7-6h7',
 search:'M21 21l-5-5M18 11a7 7 0 1 1-14 0 7 7 0 0 1 14 0',
 plane:'M3 17 8 7h13l-5 10z',
 mirror:'M12 2v20m-3-4H3l6-12zm6 0h6l-6-12z',
 cut:'M5 5h14v14H5zM12 2v20m-3-9 3 2 3-2',
 bool:'M3 3h13v13H3zm5 5h13v13H8z',
 time:'M4 5h16v14H4zM8 9h8m-6 3v4m4-4v4',
 arrow:'m8 5 9 7-9 7z',back:'M18 5l-9 7 9 7zM6 5v14',next:'m6 5 9 7-9 7zM18 5v14',
 fit:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
 wrench:'M15 3a5 5 0 0 0-6 6l-6 6v4h4l6-6a5 5 0 0 0 6-6l-3 3-3-3z',
 info:'M12 11v6m0-10h.01M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',
 folder:'M3 6h7l2 3h9v10H3z',
 download:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
 chevron:'m6 9 6 6 6-6'
}
</script>
<template><svg :width="size" :height="size" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path :d="paths[name]||paths.face"/></svg></template>
