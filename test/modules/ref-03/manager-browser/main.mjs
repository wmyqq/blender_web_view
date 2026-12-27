// Standalone panel fixture, not the full native worker integration.
if(typeof document!=='undefined'){
 const [{createApp,computed,h,ref},{default:Panel},{managementLive}]=await Promise.all([
  import('vue'),import('../../../../src/modules/ref-03/ReferenceManagementPanel.vue'),import('../reference-management-fixture.mjs'),
 ])
 await import('../../../../src/styles.css')
 createApp({setup(){
  const snapshot=ref(managementLive()),busy=ref(false),receipts=ref(0)
  const live=computed(()=>({...snapshot.value,enabled:!busy.value,blocked:busy.value}))
  async function commit(data){
   busy.value=true
   try{
    const response=await fetch('/api/edit',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
    const body=await response.json()
    if(!response.ok)throw Object.assign(Error(body.error),{code:response.status})
    return body
   }finally{busy.value=false}
  }
  const receipt=reply=>{
   snapshot.value={...snapshot.value,...reply}
   receipts.value++
  }
  return ()=>h('div',{class:'properties',style:{height:'100vh',maxWidth:'100vw'}},[
   h('header',{class:'editorbar'},[
    h('button',{id:'resync',onClick:()=>{snapshot.value={...snapshot.value,epoch:snapshot.value.epoch+1}}},'重新同步'),
    h('output',{id:'receipts'},String(receipts.value)),
    h('output',{id:'active'},snapshot.value.active??''),
   ]),
   h(Panel,{class:'content inspect-readonly',live:live.value,commit,onReceipt:receipt},
    {default:()=>h('div',{id:'inspection-slot'},'Existing Reference Inspector')}),
  ])
 }}).mount('#app')
}
