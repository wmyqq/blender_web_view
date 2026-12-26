<script setup>
import {computed} from 'vue'
const p=defineProps({
  view:{type:String,required:true},projection:{type:String,required:true},
  inCamera:Boolean,cameraName:{type:String,default:''},cameraType:{type:String,default:''},
  local:Boolean,previewing:Boolean,editing:Boolean,
  frame:{type:Number,default:null},sceneName:{type:String,default:''},
  activeName:{type:String,default:''},activeSelected:Boolean,
})
const viewNames={front:'前视',back:'后视',left:'左视',side:'右视',top:'顶视',bottom:'底视',iso:'用户'}
const viewTitle=computed(()=>{
  const title=p.inCamera
    ? '相机取景 · '+p.cameraName+'（'+(p.cameraType==='ORTHO'?'正交':'透视')+' · 只读）'
    : (viewNames[p.view]||'用户')+(p.projection==='persp'?'透视':'正交')
  return title+(p.local?'（局部视图）':'')
})
const frameLabel=computed(()=>Number.isFinite(p.frame)?'('+Number(p.frame.toFixed(3))+')':'')
// Native Blender displays the active layer collection in Object Mode; the
// current snapshot has only the actual scene name, so label that explicitly
// rather than guessing a collection from object membership.
const identity=computed(()=>{
  const scene=!p.editing&&p.sceneName?'场景 '+p.sceneName:''
  return [scene,p.activeName].filter(Boolean).join(' | ')
})
const contextLine=computed(()=>[frameLabel.value,identity.value].filter(Boolean).join(' '))
</script>

<template>
  <div class="viewlabel viewport-info">
    <div class="viewport-info-line">{{viewTitle}}</div>
    <div class="viewport-info-line">
      <span>{{contextLine}}</span>
      <span v-if="activeName&&!activeSelected" class="viewport-info-note"> · 活动未选</span>
      <span v-if="previewing" class="frame-preview-badge"> · 时间轴只读</span>
    </div>
    <slot/>
  </div>
</template>

<style scoped>
/* Two ordinary widget-font lines, not a heading plus a subordinate caption.
   Keep the existing Stats OFF behavior and all existing viewport hit targets. */
.viewport-info.viewlabel{left:10px;top:8px;max-width:calc(100% - 100px);font-size:11px;color:#e6e6e6;line-height:16px;pointer-events:none}
.viewport-info-line{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-height:16px}
.viewport-info-note{color:#c8c8c8}
</style>
