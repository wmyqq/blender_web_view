// Node's default test discovery also visits fixture modules under test/.
if(typeof document!=='undefined'){
  const {createApp,ref,h,shallowRef,onMounted,onBeforeUnmount}=await import('vue')
  const {default:Dialog}=await import('../../../../src/modules/uv-15/UvProjectFromViewDialog.vue')
  const {captureProjectionView,defaultProjectFromViewSettings,projectFromViewEligibility,projectFromViewCommand}=
    await import('../../../../src/modules/uv-15/project-from-view.mjs')
  const T=await import('three')
  const {OrbitControls}=await import('three/addons/controls/OrbitControls.js')
  const {presetAxes,shortSideRatio,verticalFov}=await import('../../../../src/view-camera.js')
  await import('../../../../src/styles.css')
  const base={display:'edit',mode:'f',enabled:true,epoch:1,revision:4,object:'Fixture',projectFromViewBlock:null,
    projectFromViewLimit:30000,uvInfo:{block:null,active:'UVMap',maps:['UVMap','Other']},viewerOpen:false,
    faces:[[0,1,2,3],[1,4,5]],ids:[1,0]}
  createApp({setup(){
    const host=ref(),open=ref(false),settings=ref(null),scope=shallowRef(null),stale=ref(false),sent=ref([])
    const key=ref('iso'),target=new T.Vector3(.28,.11,-.33)
    const scene=new T.Scene(),render=new T.WebGLRenderer({antialias:true})
    const mesh=new T.Mesh(new T.BoxGeometry(1.4,2.1,1.8),
      new T.MeshNormalMaterial({flatShading:true}))
    mesh.rotation.set(.21,-.22,.31);scene.add(mesh);scene.background=new T.Color(0x303030)
    let camera,controls,observer,viewWidth,viewHeight
    function redraw(){
      render.render(scene,camera)
      host.value.dataset.inverseW=String(camera.matrixWorldInverse.elements[15])
    }
    function update(){
      controls?.dispose();controls=null
      viewWidth=host.value.clientWidth;viewHeight=host.value.clientHeight
      const {back,up}=presetAxes(key.value),span=8*shortSideRatio(viewWidth,viewHeight)
      camera=key.value==='iso'?new T.PerspectiveCamera(verticalFov(50,viewWidth,viewHeight),viewWidth/viewHeight,.01,200000):
        new T.OrthographicCamera(-span*viewWidth/viewHeight/2,span*viewWidth/viewHeight/2,span/2,-span/2,.01,200000)
      camera.position.copy(target).addScaledVector(back,8);camera.up.copy(up);camera.lookAt(target)
      render.setSize(viewWidth,viewHeight,false)
      if(camera.isPerspectiveCamera){
        // Match production input: real Three OrbitControls with MMB orbit.
        controls=new OrbitControls(camera,render.domElement)
        controls.mouseButtons={LEFT:null,MIDDLE:T.MOUSE.ROTATE,RIGHT:T.MOUSE.PAN}
        controls.enableDamping=false;controls.target.copy(target);controls.update()
        controls.addEventListener('change',redraw)
      }
      redraw()
    }
    onMounted(()=>{host.value.appendChild(render.domElement);observer=new ResizeObserver(update);observer.observe(host.value);update()})
    onBeforeUnmount(()=>{observer?.disconnect();controls?.dispose();mesh.geometry.dispose();mesh.material.dispose();render.dispose()})
    function state(){
      return {...base,view:host.value.clientWidth===viewWidth&&host.value.clientHeight===viewHeight?
        captureProjectionView(camera,viewWidth,viewHeight):null}
    }
    function choose(name){key.value=name;update()}
    function invoke(bounds=false){
      settings.value=defaultProjectFromViewSettings(bounds);scope.value=projectFromViewEligibility(state()).scope
      stale.value=false;open.value=!!scope.value
    }
    function confirm(){
      const command=projectFromViewCommand({scope:scope.value,settings:settings.value,invalidated:stale.value},state())
      if(!command){stale.value=true;return}
      sent.value.push(command);open.value=false
    }
    const button=(id,title,fn)=>h('button',{type:'button',id,onClick:fn},title)
    return ()=>h('main',[
      h('div',{class:'fixture-actions'},[
        button('project-view','从视角投影',()=>invoke(false)),
        button('project-bounds','从视角投影（边界）',()=>invoke(true)),
        ...['front','back','left','side','top','bottom','iso'].map(name=>button('view-'+name,name,()=>choose(name))),
      ]),
      h('div',{id:'fixture-view',ref:host,'data-camera':key.value}),
      h('output',{id:'requests'},JSON.stringify(sent.value)),
      h(Dialog,{open:open.value,session:scope.value,settings:settings.value,stale:stale.value,
        'onUpdate:open':next=>open.value=next,'onUpdate:settings':next=>settings.value=next,onConfirm:confirm}),
    ])
  }}).mount('#app')
}
