// This is a browser fixture, not an automatically discovered native test.
if(typeof document!=='undefined'){
const [{createApp,computed,ref,h},{default:Viewport},{default:Image},{sampleEntry,sampleLive}]=await Promise.all([
 import('vue'),import('../../../../src/modules/ref-02/ReferenceViewportProperties.vue'),
 import('../../../../src/modules/ref-01/ReferenceImageProperties.vue'),import('../reference-viewport-inspector-fixture.mjs'),
])
await import('../../../../src/styles.css')
const png='iVBORw0KGgoAAAANSUhEUgAAAAIAAAABCAYAAAD0In+KAAAAEUlEQVR4nGNYxSwwgcngzH8AC80DS3ePjggAAAAASUVORK5CYII='
createApp({
 setup(){
  const target=ref(sampleEntry()),revision=ref(20),busy=ref(false),receipts=ref(0)
  const live=computed(()=>sampleLive({target:target.value,revision:revision.value,enabled:!busy.value,blocked:busy.value}))
  async function commit(data){
   busy.value=true
   try{
    const response=await fetch('/api/edit',{method:'POST',headers:{'Content-Type':'application/json','X-Modeler-Token':'ref02-fixture'},body:JSON.stringify(data)})
    const body=await response.json()
    if(!response.ok)throw Object.assign(Error(body.error),{code:response.status})
    return body
   }finally{busy.value=false}
  }
  function receipt(reply){target.value=reply.objects[0];revision.value=reply.revision;receipts.value++}
  const loadImage=async(r,revision)=>({revision,object:r.name,mime:'image/png',imageBase64:png})
  return ()=>h('div',{class:'properties',style:{height:'100vh'}},[
   h('div',{class:'editorbar'},[
    h('button',{id:'rev',onClick:()=>{revision.value++}},'更新版本'),
    h('button',{id:'over',onClick:()=>{target.value=sampleEntry({inFront:true,canOrient:false});revision.value++}},'在前面'),
    h('output',{id:'receipts'},String(receipts.value)),
   ]),
   h(Viewport,{live:live.value,commit,onReceipt:receipt},{default:()=>h(Image,
    {object:target.value,canEdit:!busy.value,revision:revision.value,loadImage})}),
  ])
 },
}).mount('#app')
}
