<script setup>
import {ref,onBeforeUnmount} from 'vue'
import {DialogRoot,DialogPortal,DialogOverlay,DialogContent,DialogTitle,DialogDescription} from 'reka-ui'
const props=defineProps({sequence:{type:Number,required:true},stage:{type:String,required:true},message:{type:String,default:''},bind:{type:Function,required:true}})
const emit=defineEmits(['preview','apply','cancel'])
const closeButton=ref(null)
let content=null,bound=false,dead=false
// Reka asChild forwards the actual DialogContent DOM attributes to our
// owned section. Bind its real element ref before focus/observer delivery,
// never query for the marker or use a foreign DOM target.
function bindContent(instance){
 if(dead)return
 if(!instance){if(bound){dead=true;props.bind(null)}return}
 const node=instance
 if(content===node&&bound)return
 if(content||!node?.isConnected||node.getAttribute?.('role')!=='dialog'){dead=true;emit('cancel',false);return}
 content=node
 if(props.bind(node)!==true){dead=true;emit('cancel',false);return}
 bound=true
}
function openFocus(e){
 e.preventDefault()
 if(dead||!bound||!content?.isConnected||!closeButton.value?.isConnected||!content.contains(closeButton.value)){emit('cancel',false);return}
 closeButton.value.focus({preventScroll:true})
}
function closeFocus(e){e.preventDefault()}
function close(){if(!dead)emit('cancel',true)}
onBeforeUnmount(()=>{if(bound&&!dead){dead=true;props.bind(null)}})
</script>
<template>
 <DialogRoot :open="true" @update:open="v=>{if(!v)close()}">
  <DialogPortal>
   <DialogOverlay class="veil"/>
   <DialogContent as-child
    @open-auto-focus="openFocus" @close-auto-focus="closeFocus" @escape-key-down.prevent="close"
    @pointer-down-outside.prevent="close" @interact-outside.prevent>
    <section :ref="bindContent" class="help beautify-faces-dialog" :data-beautify-owner="sequence">
    <DialogTitle>优化填充 <small>Beautify Faces</small></DialogTitle>
    <DialogDescription>固定原生最大角度 180°。预览只核验原生结果，不写入存档。</DialogDescription>
    <p class="beautify-angle">最大角度 Angle <strong>180°</strong></p>
    <p class="beautify-legend"><span class="removed">红色：旧对角线</span> · <span class="added">青色：实际新对角线</span></p>
    <p role="status">{{message}}</p>
    <div class="beautify-buttons">
     <button type="button" class="beautify-preview" :disabled="stage!=='draft'" @click="emit('preview')">预览 Preview</button>
     <button type="button" class="beautify-apply" :disabled="stage!=='ready'" @click="emit('apply')">应用 Apply</button>
     <button ref="closeButton" type="button" class="beautify-close" @click="close">{{stage==='commit'?'关闭（结果待核验）':'取消 Cancel'}}</button>
    </div>
    </section>
   </DialogContent>
  </DialogPortal>
 </DialogRoot>
</template>
<style scoped>
.beautify-faces-dialog{width:min(420px,calc(100vw - 32px));padding:14px}
.beautify-faces-dialog small{font-size:12px;color:#b6b6b6}
.beautify-angle{display:flex;justify-content:space-between;background:#292929;padding:9px;border-radius:3px}
.beautify-legend{font-size:12px}.removed{color:#ff5757}.added{color:#43e8e1}
.beautify-buttons{display:flex;gap:6px;justify-content:flex-end;flex-wrap:wrap}
</style>
