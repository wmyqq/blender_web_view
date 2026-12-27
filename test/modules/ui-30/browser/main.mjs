// Isolated real Vue + actual existing UV-01 viewer. The 3D slot is an
// independent fixture with a real Three.js camera, not production App.vue.
import {createApp,defineComponent,h,ref,onMounted,onBeforeUnmount,nextTick,markRaw} from 'vue'
import * as T from 'three'
import UvWorkspace from '../../../../src/modules/ui-30/UvWorkspace.vue'
import UvViewer from '../../../../src/modules/uv-01/UvViewer.vue'
import {readUvGeometry} from '../../../../src/modules/uv-01/uv-view.mjs'

const state={viewportMount:0,viewportUnmount:0,uvMount:0,uvUnmount:0,
  focus:[],ratios:[],outerKey:[],outerWheel:0,uvWheel:0,viewportWheel:0,viewportZoom:1,uvView:null}
const layout=markRaw(readUvGeometry({faces:[
  {id:0,uv:[[.12,.18],[.81,.23],[.66,.84],[.2,.72]]},
  {id:1,uv:[[.33,.1],[.91,.4],[.54,.95]]}
]},[[0,1,2,3],[3,4,5]]))
const UvSlot=defineComponent({
 setup(){
  onMounted(()=>state.uvMount++)
  onBeforeUnmount(()=>{state.uvUnmount++;state.uvView=null})
  return()=>h(UvViewer, {maps:['UV fixture'],activeMap:'UV fixture',map:'UV fixture',geometry:layout,
    viewKey:'native-fixture',selectedFaceIds:[0],editableSurface:true},{
    'surface-overlay':({view})=>{
      state.uvView=view?{...view}:null
      return h('output',{class:'fixture-readout','data-uv-fit':view?.fitScale,'data-uv-scale':view?.scale}, '')
    }
  })
 }
})
const ViewportFixture=defineComponent({
 setup(){
  const host=ref(null),canvas=ref(null),zoom=ref(1)
  let renderer,scene,camera,mesh,observer
  function render(){
   if(!renderer||!host.value)return
   const w=Math.max(1,host.value.clientWidth),h=Math.max(1,host.value.clientHeight)
   renderer.setSize(w,h,false);camera.aspect=w/h;camera.zoom=zoom.value;camera.updateProjectionMatrix()
   renderer.render(scene,camera)
  }
  onMounted(()=>{
   state.viewportMount++
   scene=new T.Scene();scene.background=new T.Color(0x2b323b)
   camera=new T.PerspectiveCamera(45,1,.1,100);camera.position.set(3,3,4);camera.lookAt(0,0,0)
   renderer=new T.WebGLRenderer({canvas:canvas.value,antialias:false})
   mesh=new T.Mesh(new T.BoxGeometry(1,1,1),new T.MeshNormalMaterial())
   scene.add(mesh)
   observer=new ResizeObserver(render);observer.observe(host.value);render()
  })
  function change(factor){zoom.value*=factor;state.viewportZoom=zoom.value;render()}
  function wheel(event){event.preventDefault();state.viewportWheel++;change(Math.exp(-event.deltaY*.001))}
  function key(event){
    if(event.key==='+'||event.key==='='){event.preventDefault();change(1.25)}
    else if(event.key==='-'){event.preventDefault();change(.8)}
  }
  onBeforeUnmount(()=>{
    state.viewportUnmount++;observer?.disconnect();mesh?.geometry.dispose();mesh?.material.dispose();renderer?.dispose()
  })
  return()=>h('section',{ref:host,class:'fixture-viewport','data-viewport-fixture':'true','data-ui-region':'viewport','data-ui30-return-focus':'true',tabindex:0,
    'aria-label':'3D fixture viewport',onWheel:wheel,onKeydown:key},[
    h('canvas',{ref:canvas}),h('span',{class:'fixture-label'},'3D 视图测试槽'),h('output',{class:'fixture-readout','data-viewport-zoom':zoom.value},String(zoom.value))
  ])
 }
})
const app=defineComponent({
 setup(){
   const open=ref(true),workspaceKey=ref('UV Editing'),allowed=ref(true),width=ref(1586),height=ref(1034),component=ref(null)
   let externalAllowed=true
   function focus(region){state.focus.push(region)}
   async function setSize(w,h){width.value=w;height.value=h;await nextTick()}
   window.ui30Fixture={
    state,
    async setSize(w,h){await setSize(w,h)},
    async setOpen(value){open.value=value;await nextTick()},
    async setWorkspaceKey(value){workspaceKey.value=value;await nextTick()},
    setAllowed(value){allowed.value=value},
    setExternalAllowed(value){externalAllowed=value},
    async reset(){component.value?.reset?.();await nextTick()},
    async resetDocument(){component.value?.resetDocument?.();await nextTick()},
    ready(){return !!component.value&&!!state.uvView}
   }
   return()=>h('main',{onKeydown:e=>state.outerKey.push(e.key),onWheel:()=>state.outerWheel++},[
     h('div',{class:'fixture-tools'},[
      h('button',{id:'toggle',onClick:()=>open.value=!open.value},'Toggle UV'),
      h('button',{id:'reset',onClick:()=>component.value?.reset?.()},'Reset split')
     ]),
     h('div',{id:'workspace-host',style:{width:width.value+'px',height:height.value+'px'}},[
       h(UvWorkspace,{ref:component,open:open.value,workspaceKey:workspaceKey.value,canChange:()=>allowed.value&&externalAllowed,onFocusRegion:focus,onRatioChange:r=>state.ratios.push(r)},{
         uv:()=>h(UvSlot),viewport:()=>h(ViewportFixture)
       })
     ])
   ])
 }
})
const root=createApp(app)
root.mount('#app')
window.ui30Fixture.unmount=()=>root.unmount()
