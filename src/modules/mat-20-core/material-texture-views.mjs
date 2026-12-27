import {createMaterialTextureSurface} from '../mat-20/material-texture-surface.mjs'

// Own render-generation lifetimes; the original leaf owns exact texture
// metadata, UV corner layout, samplers, alpha and bitmap disposal.
export function createMaterialTextureViews({T,captureScope,loadAsset,report,frame,create=createMaterialTextureSurface}){
 const records=new Map()
 let mode=false,last=''
 const stop=r=>{
  r.wanted=false;r.generation++
  r.abort?.abort();r.abort=null
  r.surface?.dispose();r.surface=null
  r.phase='idle';r.reason=null
 }
 function status(){
  if(!mode){if(last){last='';report?.('')}return}
  const wanted=[...records.values()].filter(r=>r.wanted)
  const loading=wanted.filter(r=>r.phase==='loading').length
  const ready=wanted.filter(r=>r.phase==='ready').length
  const fallback=wanted.filter(r=>r.phase==='fallback')
  const graphFallback=wanted.filter(r=>r.phase==='ready'&&r.data.materialTextures?.materials?.some(m=>m.reason)).length
  const text=loading?'正在读取原生打包纹理…':
    ready?'原生材质预览 · '+ready+' 个显示表面'+(fallback.length||graphFallback?' · 部分回退':'')+(fallback[0]?.reason?'：'+fallback[0].reason:''):
    fallback.length?'材质预览回退：'+(fallback[0].reason??'原生纹理布局不可用'):'材质预览暂回退原始表面'
  if(text!==last){last=text;report?.(text)}
 }
 function register(source,data,triangles,triangleIds,bucket,object,sourceKind){
  if(records.has(source))stop(records.get(source))
  records.set(source,{source,data,triangles,triangleIds,bucket,object,sourceKind,wanted:false,phase:'idle',generation:0,stale:false})
 }
 function clear(bucket){
  for(const [source,r] of records)if(!bucket||r.bucket===bucket){stop(r);records.delete(source)}
  status()
 }
 function setMode(enabled){
  if(mode===enabled)return
  mode=enabled
  if(!mode)for(const r of records.values())stop(r)
  status()
 }
 function apply(source,enabled,renderable){
  const r=records.get(source)
  if(!r)return
  if(!mode||!enabled||!renderable){
   if(r.wanted)stop(r)
   return
  }
  r.wanted=true
  if(r.surface){r.surface.apply(true,true);return}
  if(r.phase==='loading'||r.phase==='fallback')return
  const meta=r.data.materialTextures
  if(r.stale||!meta||meta.block!==null){
   r.phase='fallback';r.reason=r.stale?'当前几何预览已变化，确认后重建':meta?.block??'没有当前原生显示纹理布局';return
  }
  const scope=captureScope?.(r.object,r.sourceKind)
  if(!scope){r.phase='fallback';r.reason='材质纹理版本范围不可用';return}
  r.phase='loading';const g=++r.generation,c=new AbortController();r.abort=c
  void Promise.resolve().then(()=>create(T,source,r.triangles,r.triangleIds,meta,(id,{signal}={})=>loadAsset(scope,id,{signal}),{signal:c.signal}))
   .then(surface=>{
    if(!mode||r.generation!==g||records.get(source)!==r||!r.wanted||c.signal.aborted||
       captureScope?.(r.object,r.sourceKind)?.id!==scope.id||!source.parent){
      surface.dispose()
      if(records.get(source)===r&&r.generation===g&&!c.signal.aborted){r.phase='fallback';r.reason='当前材质显示范围已变化';status();frame?.()}
      return
    }
    if(surface.kind!=='ready'){r.phase='fallback';r.reason=surface.reason;surface.dispose()}
    else{r.phase='ready';r.surface=surface;source.parent.add(surface.visual);surface.apply(true,true)}
    status();frame?.()
   }).catch(e=>{if(r.generation===g&&!c.signal.aborted){r.phase='fallback';r.reason=e?.message??'原生材质读取失败';status();frame?.()}})
 }
 function invalidate(source){const r=records.get(source);if(r){const wanted=r.wanted;stop(r);r.stale=true;r.wanted=wanted;r.phase='fallback';r.reason='当前几何预览已变化，确认后重建';status()}}
 return {register,clear,setMode,apply,invalidate,status}
}
