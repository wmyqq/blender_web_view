// Node's default test discovery also imports browser fixtures. Only mount
// the Vue component when this module is executing in an actual browser.
if(typeof document!=='undefined'){
const {computed,createApp,h,nextTick,onMounted,ref,shallowRef,watchEffect}=await import('vue')
const {default:UvEditCanvas}=await import('../../../../src/modules/uv-16/UvEditCanvas.vue')
const {fitUv,readUvGeometry,projectUv}=await import('../../../../src/modules/uv-01/uv-view.mjs')

const faces=[[0,1,4,3],[1,2,5,4],[6,7,8],[9,10,11]]
// Edge 1 is marked as a seam but its two UV endpoints remain stitched.
const seamEdges=[1]
const touchingFaces=[...faces.slice(0,3),[6,10,11]]
const edges=[[0,1],[1,4],[4,3],[3,0],[1,2],[2,5],[5,4],[6,7],[7,8],[8,6],[9,10],[10,11],[11,9]]
const rows=[
  {id:0,uv:[[.1,.2],[.3,.2],[.3,.5],[.1,.5]],pinned:[true,false,false,false]},
  {id:1,uv:[[.3,.2],[.5,.2],[.5,.5],[.3,.5]]},
  {id:2,uv:[[.6,.4],[.8,.4],[.8,.6]]},
  {id:3,uv:[[.1,.65],[.3,.65],[.2,.85]]},
]
createApp({
  setup(){
    const pane=ref(null),bg=ref(null),size=shallowRef([0,0]),viewed=ref('Main'),active=ref('Main')
    const revision=ref(42),epoch=ref(3),object=ref('Fixture'),busy=ref(false),enabled=ref(true),hide=ref(false)
    const commands=ref([]),histories=ref([]),leaked=ref([]),hold=ref(false)
    const reading=ref(false),native=ref(false),overlap=ref(false),touching=ref(false),collapsed=ref(false),stored=shallowRef(rows)
    const activeFaces=computed(()=>touching.value?touchingFaces:faces)
    const geometry=computed(()=>{
      if(reading.value)return null
      const source=collapsed.value?rows.map(row=>row.id===3?{...row,uv:[[.62,.73],[.73,.73],[.84,.73]]}:row):
        touching.value?rows.map(row=>row.id===3?{...row,uv:[[.6,.4],[.61,.75],[.46,.69]]}:row):
        overlap.value?stored.value.map(row=>row.id===3?{...row,uv:stored.value[2].uv}:row):stored.value
      return readUvGeometry({faces:hide.value?source.slice(0,3):source},activeFaces.value)
    })
    const view=computed(()=>fitUv(geometry.value?.bounds,...size.value))
    function accept(command,context){
      commands.value=[...commands.value,{...command,epoch:context}]
      if(hold.value)return
      busy.value=true
      if(!native.value){
        setTimeout(()=>{busy.value=false;revision.value++},100)
        return
      }
      const {corners,delta}=command.data
      const selected=new Set(corners.map(({face,corner})=>face+':'+corner))
      const after=stored.value.map(row=>({...row,uv:row.uv.map((uv,corner)=>
        selected.has(row.id+':'+corner)?uv.map((value,axis)=>Math.fround(value+delta[axis])):uv)}))
      reading.value=true
      setTimeout(()=>{revision.value++},75)
      setTimeout(()=>{busy.value=false},95)
      setTimeout(()=>{stored.value=after;reading.value=false},155)
    }
    onMounted(()=>{
      const measure=()=>{size.value=[pane.value.clientWidth,pane.value.clientHeight]}
      new ResizeObserver(measure).observe(pane.value)
      measure()
      document.body.dataset.ready='yes'
      window.addEventListener('keydown',event=>{
        if(['a','g','r','s','x','y','z','Enter','Escape'].includes(event.key))
          leaked.value=[...leaked.value,event.key]
      })
    })
    watchEffect(()=>{
      if(!bg.value||!view.value)return
      bg.value.width=size.value[0];bg.value.height=size.value[1]
      const ctx=bg.value.getContext('2d')
      ctx.strokeStyle='#9aa0ab'
      for(const {uv} of geometry.value?.visible??[]){
        ctx.beginPath();ctx.moveTo(...projectUv(view.value,...uv[0]))
        for(const p of uv.slice(1))ctx.lineTo(...projectUv(view.value,...p))
        ctx.closePath();ctx.stroke()
      }
      pane.value.dataset.view=JSON.stringify(view.value)
    },{flush:'post'})
    const controls={
      rev:()=>revision.value++,epoch:()=>epoch.value++,object:()=>{object.value=object.value==='Fixture'?'Other mesh':'Fixture'},
      map:()=>{viewed.value=viewed.value==='Main'?'Copy':'Main'},
      active:()=>{active.value=active.value==='Main'?'Copy':'Main'},
      hidden:()=>{hide.value=!hide.value},
      enabled:()=>{enabled.value=!enabled.value},
      busy:()=>{busy.value=!busy.value},
      hold:()=>{hold.value=!hold.value},
      native:()=>{native.value=!native.value},
      overlap:()=>{overlap.value=!overlap.value},
      touching:()=>{touching.value=!touching.value},
      collapsed:()=>{collapsed.value=!collapsed.value},
    }
    window.uv16Fixture={
      async activate(name){controls[name]();await nextTick()},
    }
    return ()=>h('main',[
      h('div',{id:'case',ref:pane},[
        h('canvas',{ref:bg,class:'base'}),
        h(UvEditCanvas,{view:view.value,geometry:geometry.value,baseFaces:activeFaces.value,edges,seamEdges,
          object:object.value,revision:revision.value,epoch:epoch.value,uvMap:viewed.value,activeMap:active.value,
          enabled:enabled.value&&!reading.value,busy:busy.value,onCommand:accept,onHistory:op=>{histories.value=[...histories.value,op]}}),
      ]),
      h('div',{id:'other'}, Object.entries(controls).map(([id,onClick])=>h('button',{id,onClick},id))),
      h('pre',{id:'requests'},JSON.stringify(commands.value)),
      h('pre',{id:'leaked'},JSON.stringify(leaked.value)),
      h('pre',{id:'histories'},JSON.stringify(histories.value)),
    ])
  },
}).mount('#app')
}
