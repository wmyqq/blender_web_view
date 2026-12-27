// Node --test also imports browser fixture entries; do not mount in Node.
if(typeof document!=='undefined'){
const {computed,createApp,h,nextTick,ref,shallowRef,watch}=await import('vue')
const {default:Dialog}=await import('../../../../src/modules/mesh-47/NativeSubdivideDialog.vue')
const {createSubdivideController}=await import('../../../../src/modules/mesh-47/subdivide-controller.mjs')
const {captureSubdivideScope,sameSubdivideBase,sameSubdivideScope,subdivideDefaults,subdivideEligibility,
 validSubdivideReceipt}=await import('../../../../src/modules/mesh-47/subdivide-ui.mjs')
await import('../../../../src/styles.css')

const mesh={name:'Samples',subdivideMeshBlock:null,vertices:[[0,0,0],[2,0,0],[1,1,0]],
  edges:[[0,1],[1,2],[2,0]],faces:[[0,1,2]],count:[3,3,1],hidden:{v:[],e:[],f:[]}}
const newGeometry={vertices:[...mesh.vertices,[1,0,0],[1.5,.5,0],[.5,.5,0]],edges:[[0,3],[3,1],[1,4],[4,2],[2,5],[5,0],[3,4],[4,5],[5,3]],
  faces:[[0,3,5],[1,4,3],[2,5,4],[3,4,5]],hidden:mesh.hidden}
const domains={v:[0,1,2,3,4,5],e:[0,1,2,3,4,5,6,7,8],f:[0,1,2,3]}
createApp({
 setup(){
  const displayed=ref(false),scope=shallowRef(null),draft=shallowRef(null),state=shallowRef({phase:'idle'}),opener=ref(null)
  const revision=ref(7),records=ref([]),mode=ref('f'),behavior=ref('ok'),phase=computed(()=>state.value.phase)
  const chosen={v:[2,0,1],e:[0,2],f:[0]}
  const getLive=()=>({object:'Samples',mesh,mode:mode.value,ids:chosen[mode.value],enabled:true,revision:revision.value,
   epoch:0,generation:0,workspace:'layout'})
  const record=(kind,payload)=>{records.value=[...records.value,{kind,payload}]}
  const sleep=ms=>new Promise(r=>setTimeout(r,ms))
  const controller=createSubdivideController({
   getLive,getDraft:()=>draft.value,blocked:()=>false,onState:s=>{state.value=s},
   preview:async req=>{
    record('preview',req)
    await sleep(behavior.value==='slow'?320:55)
    if(behavior.value==='reject')throw Error('Blender test rejected preview')
    const {ids,mode,...options}=req.subdivide
    return {...newGeometry,object:mesh.name,mode,kind:'SUBDIVIDE_MESH',sourceIds:ids,options,before:mesh.count,after:[6,9,4],
     selected:domains[mode],selectedDomains:domains,signature:'9e'.repeat(32),sequence:req.sequence,revision:req.revision,proof:'2d'.repeat(32)}
   },
   cancel:async payload=>{record('cancel',payload);await sleep(40)},
   commit:async(cmd,ctx)=>{
    record('commit',cmd)
    const p=ctx.preview
    const ok=validSubdivideReceipt({revision:ctx.scope.revision+1,mesh:{...newGeometry,name:mesh.name,count:p.after},
     selected:p.selected,subdivideMesh:p},ctx.scope,ctx.preview,ctx.sequence)
    if(ok){displayed.value=false;revision.value++}
    return ok
   }
  })
  function open(){
   const base=captureSubdivideScope(getLive())
   if(phase.value!=='idle'||!base)return
   scope.value=base;draft.value=subdivideDefaults();displayed.value=true
  }
  function setOpen(value){
   if(!value&&phase.value!=='committing'){displayed.value=false;controller.cancel()}
  }
  const current=computed(()=>subdivideEligibility(getLive(),draft.value))
  watch([revision,mode],()=>{
   if(displayed.value&&phase.value!=='committing'&&!sameSubdivideBase(captureSubdivideScope(getLive()),scope.value))setOpen(false)
   else controller.observe()
  },{flush:'sync'})
  window.subdivideFixture={
   async change(key,value){
    if(key==='revision')revision.value++
    if(key==='mode')mode.value=value
    if(key==='behavior')behavior.value=value
    await nextTick()
   }
  }
  return ()=>h('main',[
   h('button',{id:'open',ref:opener,onClick:open},'细分'),
   h('pre',{id:'requests'},JSON.stringify(records.value)),
   h('output',{id:'phase'},phase.value),
   h(Dialog,{open:displayed.value,scope:scope.value,draft:draft.value,state:state.value,
    canPreview:phase.value==='idle'&&sameSubdivideBase(scope.value,current.value),
    canApply:phase.value==='ready'&&sameSubdivideScope(state.value.scope,current.value),
    'onUpdate:open':setOpen,'onUpdate:draft':d=>{draft.value=d;controller.observe()},
    onPreview:()=>controller.open(),onDiscard:()=>controller.cancel(),onConfirm:c=>controller.apply(c,true),
    onReturnFocus:e=>{e.preventDefault();opener.value?.focus()}}),
  ])
 }
}).mount('#app')
}
