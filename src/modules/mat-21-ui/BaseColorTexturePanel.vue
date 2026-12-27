<script setup>
import {computed,onBeforeUnmount,ref,shallowRef,watch} from 'vue'
import {prepareReferenceFile,REFERENCE_IMAGE_ACCEPT} from '../ref-01/reference-image-file.mjs'
import {packedTextureUrl,validateTextureInfo} from './base-color-texture-contract.mjs'
const props=defineProps({scope:Object,load:{type:Function,required:true},loadContent:{type:Function,required:true},commit:{type:Function,required:true}})
const info=shallowRef(null),descriptor=shallowRef(null),packedPreview=ref(null),loading=ref(false),decoding=ref(false),sending=ref(false),error=ref(''),status=ref(''),picker=ref(null)
let generation=0,choiceGeneration=0,controller=null
const canWrite=computed(()=>!!props.scope?.canWrite&&!!info.value?.editable&&!loading.value&&!decoding.value&&!sending.value)
const texture=computed(()=>info.value?.texture)
function cancel(){
  if(sending.value)return
  ++choiceGeneration;descriptor.value=null;decoding.value=false
  if(picker.value)picker.value.value=''
  status.value='已取消本地图片选择 · 未上传'
}
async function reload(){
  const s=props.scope,g=++generation;++choiceGeneration
  controller?.abort();controller=null;info.value=null;descriptor.value=null;packedPreview.value=null;loading.value=false;decoding.value=false;error.value='';status.value=''
  if(picker.value)picker.value.value=''
  if(!s)return
  const c=new AbortController();controller=c;loading.value=true
  try{
    const r=await props.load(s,c.signal)
    if(g!==generation||props.scope?.id!==s.id)return
    if(!validateTextureInfo(r,s))throw Error('原生活动材质槽图像数据无法确认')
    info.value=r
    if(r.texture?.packed&&r.texture.mime){
      try{
        const data=await props.loadContent(s,c.signal)
        if(g!==generation||props.scope?.id!==s.id)return
        packedPreview.value=packedTextureUrl(data,s,r)
      }catch(e){if(g===generation&&!c.signal.aborted)status.value='原生图像元数据已读取；打包缩略图不可读取'}
    }
  }catch(e){if(g===generation&&!c.signal.aborted)error.value=e?.message??'读取原生 Base Color 图像失败'}
  finally{if(g===generation)loading.value=false}
}
watch(()=>props.scope?.id,reload,{immediate:true,flush:'sync'})
watch(()=>props.scope?.canWrite,yes=>{if(!yes&&!sending.value&&(descriptor.value||decoding.value))cancel()})
onBeforeUnmount(()=>{++generation;++choiceGeneration;controller?.abort()})
async function choose(e){
  const file=e.target.files?.[0];if(!canWrite.value||!file)return
  const scope=props.scope,g=++choiceGeneration;descriptor.value=null;decoding.value=true;error.value='';status.value=''
  try{
    const d=await prepareReferenceFile(file)
    if(choiceGeneration!==g||props.scope?.id!==scope.id)return
    descriptor.value=d;status.value='本地预览就绪 · 未上传、未写入'
  }catch(e){if(g===choiceGeneration)error.value=e?.message??'无法读取本地 PNG/JPEG'}
  finally{if(g===choiceGeneration)decoding.value=false}
}
async function confirm(){
  const scope=props.scope,d=descriptor.value
  if(!scope||!d||!canWrite.value)return
  sending.value=true;status.value='正在验证并提交已确认图像…';error.value=''
  try{
    const ok=await props.commit(scope,d)
    if(props.scope?.id!==scope.id)return
    descriptor.value=null;if(picker.value)picker.value.value=''
    if(ok!==true){status.value='未获得原生提交确认';error.value='请核对当前存档，重新选择图像，不会自动重试'}
  }catch(e){if(props.scope?.id===scope.id){descriptor.value=null;error.value=e?.message??'原生图像提交未获确认'}}
  finally{sending.value=false}
}
</script>
<template>
  <section class="base-color-texture-panel" aria-label="Base Color 图像纹理" @keydown.esc.stop.prevent="cancel">
    <h4>Base Color <small>图像纹理</small></h4>
    <p v-if="!scope" class="hint">请选择单个活动网格。</p>
    <p v-else-if="loading" role="status" class="hint">正在读取原生 Base Color…</p>
    <template v-else-if="info">
      <p class="hint">{{info.material??'当前槽无材质'}} · 槽 {{info.index===null?'—':info.index+1}} / {{info.fromCount}}</p>
      <p v-if="!texture" class="hint">{{info.baseColorLinked===false?'Base Color 未连接图像':'未检测到受支持的直接图像链路'}}</p>
      <template v-else>
        <div v-if="packedPreview" class="texture-thumbnail"><img :src="packedPreview" alt="原生已打包 Base Color 缩略图" @error="packedPreview=null"></div>
        <dl class="texture-meta">
          <dt>节点</dt><dd>{{texture.nodeName}}</dd><dt>图像</dt><dd>{{texture.imageName??'—'}}</dd>
          <dt>尺寸</dt><dd>{{texture.dimensions?.join(' × ')??'—'}}</dd><dt>颜色空间</dt><dd>{{texture.colorSpace??'—'}}</dd>
          <dt>状态</dt><dd>{{texture.packed?'已打包到 .blend':'未打包（不读取外部文件）'}}</dd>
        </dl>
      </template>
      <p v-if="info.block" class="hint">{{info.block}}</p>
      <p v-else-if="!scope.canWrite&&!sending" class="hint">在物体模式确认活动原生材质槽。</p>
      <label v-if="info.editable" class="texture-file">
        {{texture?'替换本地图像':'选择本地图像'}}
        <input ref="picker" type="file" aria-label="选择 Base Color 本地图像" :accept="REFERENCE_IMAGE_ACCEPT" :disabled="!canWrite" @change="choose">
      </label>
      <p v-if="decoding" role="status" class="hint">正在读取本地图像…</p>
      <form v-if="descriptor" class="texture-draft" @submit.prevent="confirm">
        <div class="texture-thumbnail"><img :src="descriptor.url" alt="本地待确认图像预览"></div>
        <p class="hint">{{scope.object}} · 槽 {{scope.index+1}} · {{scope.material}}<br>{{descriptor.name}} ({{descriptor.width}} × {{descriptor.height}})</p>
        <p class="hint">{{texture?'仅替换当前受支持的原生 Image Texture 图像':'新增原生 Image Texture → Base Color'}}，确认后打包。</p>
        <div><button type="button" :disabled="sending" @click="cancel">取消</button><button type="submit" class="apply" :disabled="!canWrite">确认打包并连接</button></div>
      </form>
      <p class="hint">当前仅原生节点与图像打包；缩略图不表示实时材质纹理视口。</p>
    </template>
    <p v-if="status" role="status" class="hint">{{status}}</p>
    <p v-if="error" role="alert" class="hint">{{error}}</p>
    <button v-if="error&&scope" type="button" class="wide" :disabled="sending||loading" @click="reload">重新读取</button>
  </section>
</template>
<style scoped>
.base-color-texture-panel{border-top:1px solid #454545;margin-top:8px;padding-top:6px;min-width:0}.base-color-texture-panel h4{margin:0 0 5px;font-size:12px}.base-color-texture-panel small{font-size:10px;color:#9c9c9c;font-weight:400}
.texture-thumbnail{background:#242424;border:1px solid #454545;min-height:42px;display:flex;align-items:center;justify-content:center;padding:3px}
.texture-thumbnail img{display:block;width:100%;max-width:180px;max-height:100px;object-fit:contain;image-rendering:auto}
.texture-meta{display:grid;grid-template-columns:auto minmax(0,1fr);gap:3px 5px;margin:5px 0}.texture-meta dd{margin:0;overflow-wrap:anywhere}
.texture-file{display:grid;gap:4px;margin:5px 0}.texture-file input{font-size:11px;width:100%;min-width:0;box-sizing:border-box}
.texture-draft{display:grid;gap:4px}.texture-draft .hint{overflow-wrap:anywhere}.texture-draft>div:last-child{display:flex;justify-content:flex-end;gap:4px;flex-wrap:wrap}
</style>
