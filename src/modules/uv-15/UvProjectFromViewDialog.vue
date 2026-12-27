<script setup>
import {computed,ref,watch} from 'vue'
import {DialogRoot,DialogPortal,DialogOverlay,DialogContent,DialogTitle,DialogDescription,DialogClose} from 'reka-ui'
import {projectFromViewSettings} from './project-from-view.mjs'

const props=defineProps({
  open:Boolean, session:{type:Object,default:null},settings:{type:Object,default:null},
  disabled:Boolean,stale:Boolean,reason:{type:String,default:null},
})
const emit=defineEmits(['update:open','update:settings','confirm'])
const cancelButton=ref(null),sent=ref(false)
watch(()=>props.open,open=>{if(open)sent.value=false},{flush:'sync'})
const currentView=computed(()=>props.session?.view)
const validSession=computed(()=>!!props.session?.uvMap&&props.session.ids?.length>0&&
  ['PERSP','ORTHO'].includes(currentView.value?.kind)&&currentView.value.width>0&&currentView.value.height>0)
const valid=computed(()=>!!projectFromViewSettings(props.settings))
const locked=computed(()=>!props.open||props.disabled||props.stale||!!props.reason||!validSession.value||sent.value)
const status=computed(()=>props.stale?'视角、视口尺寸、选区或活动 UV 图层已变化，请重新打开此命令。':
  props.reason??(props.disabled||!validSession.value?'当前状态不能从视角投影。':!valid.value?'请检查投影参数。':null))
function set(key,value){if(!locked.value)emit('update:settings',{...props.settings,[key]:value})}
function focusCancel(event){if(cancelButton.value){event.preventDefault();cancelButton.value.focus({preventScroll:true})}}
function confirm(){if(!locked.value&&valid.value){sent.value=true;emit('confirm')}}
</script>

<template>
  <DialogRoot :open="open" @update:open="emit('update:open',$event)">
    <DialogPortal>
      <DialogOverlay class="veil inset-veil" />
      <DialogContent class="help inset-help uv-project-from-view-dialog" @open-auto-focus="focusCancel">
        <DialogTitle>从视角投影</DialogTitle>
        <div class="uv-project-from-view-body">
          <DialogDescription>使用当前建模视口投影所选面，只写入原生活动 UV 图层的所选角点。</DialogDescription>
          <dl v-if="session" class="uv-project-from-view-scope">
            <dt>活动 UV 图层</dt><dd><code>{{session.uvMap}}</code></dd>
            <dt>选区</dt><dd>{{session.ids?.length??0}} 个面 · {{session.loopCount}} 个角点</dd>
            <template v-if="currentView">
              <dt>视口</dt><dd>{{currentView.kind==='ORTHO'?'正交':'透视'}} · {{currentView.width}} × {{currentView.height}}</dd>
            </template>
          </dl>
          <fieldset class="uv-project-from-view-options" :disabled="locked">
            <label><input type="checkbox" :checked="settings?.orthographic" @change="set('orthographic',$event.target.checked)">强制正交（Orthographic）</label>
            <label><input type="checkbox" disabled :checked="false" aria-describedby="uv15-camera-bounds-note">相机边界（Camera Bounds）</label>
            <label><input type="checkbox" :checked="settings?.correctAspect" @change="set('correctAspect',$event.target.checked)">校正宽高比（Correct Aspect）</label>
            <label><input type="checkbox" :checked="settings?.clipToBounds" @change="set('clipToBounds',$event.target.checked)">裁剪到边界（Clip to Bounds）</label>
            <label><input type="checkbox" :checked="settings?.scaleToBounds" @change="set('scaleToBounds',$event.target.checked)">缩放到边界（Scale to Bounds）</label>
          </fieldset>
          <p v-if="settings?.orthographic" class="hint">强制正交沿当前视口朝向投影，不使用视口的透视、平移或缩放。</p>
          <p class="hint" id="uv15-camera-bounds-note">相机边界仅适用于场景相机视图，此处不可用。“从视角投影（边界）”预选的是缩放到边界。</p>
          <p class="hint">未选角点、其它 UV 图层与固定标记保持不变。</p>
          <p v-if="status" class="inset-stage" role="status">{{status}}</p>
        </div>
        <div class="dialog-actions">
          <DialogClose as-child><button ref="cancelButton" type="button">取消</button></DialogClose>
          <button type="button" class="apply" :disabled="locked||!valid" @click="confirm">投影并写入</button>
        </div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>

<style scoped>
.uv-project-from-view-dialog{max-height:calc(100dvh - 44px);display:flex;flex-direction:column;overflow:hidden}
.uv-project-from-view-body{min-height:0;overflow:auto;overscroll-behavior:contain}
.uv-project-from-view-dialog .dialog-actions{flex-shrink:0;margin-top:8px}
.uv-project-from-view-scope{display:grid;grid-template-columns:auto minmax(0,1fr);gap:4px 10px;margin:8px 0}
.uv-project-from-view-scope dd{margin:0;min-width:0;overflow-wrap:anywhere}
.uv-project-from-view-options{border:0;padding:0;margin:8px 0;display:grid;gap:6px;min-width:0}
.uv-project-from-view-options label{display:flex;align-items:center;gap:8px}
</style>
