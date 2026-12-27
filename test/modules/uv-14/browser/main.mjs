// Node's default discovery also visits fixture modules under test/.
if(typeof document!=='undefined'){
  const {createApp,computed,ref,h,shallowRef,watch}=await import('vue')
  const {default:Dialog}=await import('../../../../src/modules/uv-14/UvFollowActiveQuadsDialog.vue')
  const {DEFAULT_FOLLOW_ACTIVE_QUADS,followActiveQuadsEligibility,sameFollowActiveQuadsScope,followActiveQuadsCommand}=
    await import('../../../../src/modules/uv-14/follow-active-quads.mjs')
  const {pickMeshElement}=await import('../../../../src/mesh-selection-domains.mjs')
  await import('../../../../src/styles.css')
  const mesh={faces:[[0,1,2,3],[1,4,5,2],[2,5,6],[7,8,9,10]],hidden:{f:[]}}
  const constraints={display:'edit',mode:'f',enabled:true,epoch:1,revision:5,object:'Fixture',
    followActiveQuadsBlock:null,followActiveQuadsLimit:30000,
    uvInfo:{block:null,active:'UVMap',maps:['UVMap','Other']},viewerOpen:false,...mesh}
  createApp({setup(){
    const pickState=shallowRef({selected:[0,1,2,3],history:[]}),revision=ref(constraints.revision)
    const open=ref(false),settings=ref(null),session=shallowRef(null),stale=ref(false),sent=ref([])
    const state=computed(()=>({...constraints,revision:revision.value,ids:pickState.value.selected,
      activeFace:pickState.value.history.at(-1)??null}))
    const eligibility=computed(()=>followActiveQuadsEligibility(state.value))
    watch(eligibility,next=>{
      if(open.value&&!sameFollowActiveQuadsScope(session.value,next.scope))stale.value=true
    },{flush:'sync'})
    const pick=(id,shift,current=pickState.value)=>pickMeshElement(mesh,'f',current.selected,current.history,id,shift)
    function invoke(){
      settings.value={...DEFAULT_FOLLOW_ACTIVE_QUADS};session.value=eligibility.value.scope
      stale.value=false;open.value=!!session.value
    }
    function confirm(){
      const request=followActiveQuadsCommand({scope:session.value,settings:settings.value,invalidated:stale.value},state.value)
      if(!request){stale.value=true;return}
      sent.value.push(request);open.value=false
    }
    const button=(id,label,fn,disabled=false)=>h('button',{id,type:'button',onClick:fn,disabled},label)
    return ()=>h('main',[
      h('div',{class:'fixture-actions'},[
        button('uv-follow-active-quads','沿活动四边面展开',invoke,!eligibility.value.scope),
        button('bulk','批量选择',()=>pickState.value={selected:[0,1,2,3],history:[]}),
        ...mesh.faces.map((_,id)=>button('pick-'+id,'点选面 #'+id,e=>pickState.value=pick(id,e.shiftKey))),
        // Model a new active quad while the selected set itself is unchanged.
        button('active-only','更新当前活动面',()=>pickState.value=pick(1,true,pick(1,true))),
        button('revision','更新存档版本',()=>revision.value++),
      ]),
      h('output',{id:'reason'},eligibility.value.reason??''),
      h('output',{id:'requests'},JSON.stringify(sent.value)),
      h(Dialog,{open:open.value,session:session.value,settings:settings.value,stale:stale.value,
        'onUpdate:open':next=>open.value=next,'onUpdate:settings':next=>settings.value=next,onConfirm:confirm}),
    ])
  }}).mount('#app')
}
