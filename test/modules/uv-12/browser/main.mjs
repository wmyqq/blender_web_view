// Node's default discovery also visits fixture modules under test/.
if(typeof document!=='undefined'){
 const {createApp,ref,h,shallowRef,onMounted,onUnmounted}=await import('vue')
 const {default:Dialog}=await import('../../../../src/modules/uv-12/UvNativeProjectionDialog.vue')
 const {DEFAULT_NATIVE_PROJECTION: Defaults,UV_PROJECTION_CHOICES,nativeProjectionEligibility,nativeProjectionCommand}=
   await import('../../../../src/modules/uv-12/native-projection.mjs')
 const {viewport}=await import('../../../../src/viewport.js')
 await import('../../../../src/styles.css')
 const core={display:'edit',mode:'f',enabled:true,epoch:1,revision:4,object:'Fixture',nativeProjectionBlock:null,
   nativeProjectionLimit:30000,uvInfo:{block:null,active:'UVMap',maps:['UVMap']},viewerOpen:false,
   faces:[[0,1,2],[2,3,4]],ids:[1,0]}
 createApp({setup(){
   const host=ref(),open=ref(false),projection=ref(null),settings=ref(null),scope=shallowRef(null),stale=ref(false)
   const sent=ref([])
   let vp,hideView=false
   const state=()=>({...core,viewRotation:hideView?null:vp?.currentNativePose()?.rotation})
   onMounted(()=>{vp=viewport(host.value,{})})
   onUnmounted(()=>vp?.close())
   function invoke(kind){
     settings.value={...Defaults[kind]};projection.value=kind;stale.value=false
     scope.value=nativeProjectionEligibility(state()).scope
     open.value=!!scope.value
   }
   function confirm(){
     const command=nativeProjectionCommand({scope:scope.value,projection:projection.value,
       settings:settings.value,invalidated:stale.value},state())
     if(!command){stale.value=true;return}
     sent.value.push(command)
     open.value=false
   }
   const button=(id,label,fn)=>h('button',{id,type:'button',onClick:fn},label)
   return ()=>h('main',[
     h('div',{class:'fixture-views'},UV_PROJECTION_CHOICES.map(c=>button(c.id,c.label,()=>invoke(c.projection)))),
     h('div',{class:'fixture-views'},[
       button('front','前视',()=>{hideView=false;vp.view('front',true)}),
       button('side','右视',()=>{hideView=false;vp.view('side',true)}),
       button('no-view','无法读取视角',()=>{hideView=true}),
       button('expire','使选区失效',()=>{stale.value=true}),
     ]),
     h('div',{ref:host,class:'fixture-viewport'}),
     h('output',{id:'requests'},JSON.stringify(sent.value)),
     h(Dialog,{open:open.value,projection:projection.value,settings:settings.value,session:scope.value,stale:stale.value,
       'onUpdate:open':v=>open.value=v,'onUpdate:settings':v=>settings.value=v,onConfirm:confirm}),
   ])
 }}).mount('#app')
}
