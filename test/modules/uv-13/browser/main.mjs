// Node's default discovery also visits fixture modules under test/.
if(typeof document!=='undefined'){
  const {createApp,ref,h,shallowRef}=await import('vue')
  const {default:Dialog}=await import('../../../../src/modules/uv-13/UvLightmapPackDialog.vue')
  const {DEFAULT_LIGHTMAP_PACK,lightmapPackEligibility,lightmapPackCommand}=
    await import('../../../../src/modules/uv-13/lightmap-pack.mjs')
  await import('../../../../src/styles.css')
  const base={display:'edit',mode:'f',enabled:true,epoch:1,revision:5,object:'Fixture',
    lightmapPackBlock:null,lightmapPackLimit:30000,
    uvInfo:{block:null,active:'UVMap',maps:['UVMap','Tail']},viewerOpen:false,
    faces:[[0,1,2],[2,3,4,5],[0,4,5]],ids:[1,0],hidden:{f:[2]}}
  createApp({setup(){
    const state=shallowRef(base),open=ref(false),settings=ref(null),scope=shallowRef(null),stale=ref(false),sent=ref([])
    function invoke(){
      settings.value={...DEFAULT_LIGHTMAP_PACK};scope.value=lightmapPackEligibility(state.value).scope
      stale.value=false;open.value=!!scope.value
    }
    function confirm(){
      const request=lightmapPackCommand({scope:scope.value,settings:settings.value,invalidated:stale.value},state.value)
      if(!request){stale.value=true;return}
      sent.value.push(request);open.value=false
    }
    const button=(id,label,fn)=>h('button',{id,type:'button',onClick:fn},label)
    return ()=>h('main',[
      h('div',{class:'fixture-actions'},[
        button('uv-lightmap-pack','光照贴图打包',invoke),
        button('clear','清空面选择',()=>state.value={...state.value,ids:[]}),
        button('reset','重置选择',()=>state.value={...base}),
        button('max-maps','填满原生层',()=>state.value={...state.value,
          uvInfo:{...base.uvInfo,maps:['UVMap','A','B','C','D','E','F','G']}}),
        button('change-revision','改版本',()=>state.value={...state.value,revision:state.value.revision+1}),
      ]),
      h('output',{id:'requests'},JSON.stringify(sent.value)),
      h(Dialog,{open:open.value,session:scope.value,settings:settings.value,stale:stale.value,
        'onUpdate:open':next=>open.value=next,'onUpdate:settings':next=>settings.value=next,onConfirm:confirm}),
    ])
  }}).mount('#app')
}
