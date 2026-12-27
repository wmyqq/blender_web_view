import test from 'node:test'
import assert from 'node:assert/strict'
import {createQuadViewController} from '../../../src/modules/ui-29/quad-view-controller.mjs'

const ids=['top','perspective','front','right']
const clone=x=>structuredClone(x)
const originalPose={rotation:[.5,.5,.5,.5],target:[2,3,4],distance:7,lens:44,clipStart:.1,clipEnd:900,projection:'ORTHO'}
function fixture(){
 const host={dataset:{}},calls=[],events=[],changes=[],panes=new Map()
 const models=new Map(),created=[]
 let layout=null,blocked=false,fail=null
 function createLayout(_host,options){
  let active='perspective',quad=false,closed=false
  const make=id=>panes.set(id,{id})
  make(active)
  layout={
   pane:id=>panes.get(id),
   get activeId(){return active},
   get quad(){return quad},
   enter(){quad=true;for(const id of ids)if(!panes.has(id))make(id);return true},
   exit(){quad=false;active='perspective';for(const id of ids)if(id!==active)panes.delete(id);return true},
   close(){closed=true;panes.clear()},
   activate(id,opts={}){
    if(closed||!panes.has(id))return false
    if(active!==id){
     const meta={previous:active,reason:opts.reason??'pointerdown'}
     if(options.onActivate(id,meta)===false)return false
     active=id;options.onActivated(id,meta)
    }
    if(opts.focus)layout.focused=id
    return true
   },
   setLabel(id,label){panes.get(id).label=label},
   setGizmo(id,axes,onView,meta){Object.assign(panes.get(id),{axes,onView,meta})}
  }
  return layout
 }
 function createViewport(pane,handlers){
  const id=pane.id
  if(fail===id)throw Error('renderer failure')
  let pose=clone(originalPose),dead=false,busy=false,inScene=false,draft=null
  const log=(key,...args)=>{calls.push([id,key,...args]);return true}
  const model={id,handlers,
   currentNativePose:()=>inScene?null:clone(pose),
   quadGetCenter:()=>[...pose.target],
   quadBusy:()=>busy,
   setBusy:value=>busy=value,
   quadSetCenter(value){pose.target=[...value];log('center',value);handlers.projectionViewChanged()},
   nativeView(next,key){pose=clone(next);log('nativeView',next,key);return true},
   view(key,fit=false){pose.projection=key==='iso'?'PERSP':'ORTHO';pose.rotation=key==='top'?[1,0,0,0]:[0,1,0,0];log('view',key,fit)},
   project(value){pose.projection=value==='ortho'?'ORTHO':'PERSP';log('project',value)},
   stepOrbit(value){pose.projection='PERSP';log('stepOrbit',value);handlers.orbitStarted('persp','iso');return true},
   stepRoll(value){log('stepRoll',value);handlers.orbitStarted('ortho','iso');return true},
   stepOpposite(){log('stepOpposite');return true},
   alignActiveView(value){log('alignActiveView',value);return true},
   stepPan(delta){pose.target=pose.target.map((v,i)=>v+delta[i]);log('stepPan',delta);handlers.quadPoseChanged();return true},
   setMesh(...args){if(args[1]){pose.projection='PERSP';pose.target=[0,0,0]}return log('setMesh',...args)},
   setState(...args){return log('setState',...args)},
   setReferenceImages(...args){for(const ref of args[0]||[])handlers.loadReferenceImage(ref,args[1]);return log('setReferenceImages',...args)},
   linearPreview(...args){return log('linearPreview',...args)},
   insetPreview(...args){return log('insetPreview',...args)},
   weldPreview(...args){return log('weldPreview',...args)},
   duplicatePreview(...args){return log('duplicatePreview',...args)},
   clearCubePlacement(...args){return log('clearCubePlacement',...args)},
   quadDraftPreview(value){draft=value;return log('quadDraftPreview',value)},
   get passiveDraft(){return draft},
   frameAll(){pose.target=[7,8,9];log('frameAll');return {center:pose.target}},
   frameSelected(){pose.target=[8,9,10];log('frameSelected');return {center:pose.target}},
   beginGrab(...args){return log('beginGrab',...args)},
   hasGrab:()=>false,isCircleSelecting:()=>false,isLassoSelecting:()=>false,
   showSceneCamera(data){inScene=!!data;return true},
   close(){assert(!dead);dead=true;handlers.objectGrabCommit({bad:true});log('close')},
   get dead(){return dead}
  }
  handlers.gizmo({id})
  models.set(id,model);created.push(model);return model
 }
 const vp=createQuadViewController(host,{
  select:(...args)=>events.push(['select',...args]),
  objectGrabCommit:(...args)=>events.push(['commit',...args]),
  gizmo:(...args)=>events.push(['gizmo',...args]),
  orbitStarted:(...args)=>events.push(['orbit',...args]),
  projectionViewChanged:()=>events.push(['projection']),
  linearActive:()=>true,
  loadReferenceImage:(...args)=>{events.push(['load-reference',...args]);return Promise.resolve({packed:true})}
 },{
  createViewport,createLayout,
  canSwitch:()=>!blocked,onChange:x=>changes.push(x),
 })
 return {vp,layout,models,created,calls,events,changes,host,block:v=>blocked=v,fail:id=>fail=id}
}

test('single renderer stays permanent, quad presets retain original primary, ordinary exit retains current User pose',()=>{
 const f=fixture(),{vp,models,created,layout}=f
 assert.equal(created.length,1)
 const primary=models.get('perspective'),host=layout.pane('perspective')
 vp.nativeView(originalPose,'left')
 assert(vp.quadEnter());assert.equal(created.length,4)
 assert.equal(layout.pane('perspective'),host)
 assert.deepEqual(vp.quadSnapshot().panes.map(x=>[x.id,x.view,x.projection]),
  [['top','top','ortho'],['perspective','left','ortho'],['front','front','ortho'],['right','side','ortho']])
 assert.deepEqual(primary.currentNativePose(),originalPose)
 vp.stepPan([1,2,3]);vp.view('iso')
 assert.notDeepEqual(primary.currentNativePose(),originalPose)
 const current=primary.currentNativePose()
 assert(vp.quadSetActive('front'))
 vp.stepPan([20,0,0])
 assert.notDeepEqual(vp.currentNativePose(),current)
 assert(vp.quadExit());assert.deepEqual(primary.currentNativePose(),current)
 assert.equal(vp.quadSnapshot().view,'iso')
 assert.equal(layout.pane('perspective'),host);assert.equal(primary.dead,false)
 assert.equal(created.filter(x=>x.dead).length,3);assert(!vp.quadSnapshot().enabled)
 // Without any User navigation, collapse keeps that pose exactly.
 assert(vp.quadEnter());assert(vp.quadExit())
 assert.deepEqual(primary.currentNativePose(),current)
 // Only an explicit restore opts into recovering the pre-quad snapshot.
 assert(vp.quadEnter());vp.stepPan([1,1,1]);assert(vp.quadExit({restoreOriginal:true}))
 assert.deepEqual(primary.currentNativePose(),current)
 vp.close();assert.equal(created.filter(x=>x.dead).length,created.length)
 assert(!f.events.some(x=>x[0]==='commit'))
})

test('selection, confirmed mesh and visual previews broadcast; only active handler may commit or pick',()=>{
 const f=fixture(),{vp,calls,models,events}=f
 vp.setMesh({name:'A'},true,['ctx']);vp.setState({tool:'select',mode:'v'})
 vp.quadEnter()
 for(const id of ids.filter(id=>id!=='perspective')){
  assert(calls.some(x=>x[0]===id&&x[1]==='setMesh'&&x[2].name==='A'&&x[3]===false))
  assert(calls.some(x=>x[0]===id&&x[1]==='setState'))
 }
 calls.length=0;events.length=0
 vp.setState({tool:'select',sel:[1]})
 for(const key of ['linearPreview','insetPreview','weldPreview','duplicatePreview','clearCubePlacement'])
  vp[key]({value:key})
 for(const key of ['setState','linearPreview','insetPreview','weldPreview','duplicatePreview','clearCubePlacement'])
  assert.equal(calls.filter(x=>x[1]===key).length,4)
 assert(vp.quadSetActive('front'))
 assert.equal(calls.filter(x=>x[1]==='setState').length,6) // old + new tool scopes refresh, same selection
 assert(calls.filter(x=>x[1]==='setState').every(x=>x[2].sel[0]===1))
 for(const item of models.values()){item.handlers.select(item.id);item.handlers.objectGrabCommit(item.id)}
 assert.deepEqual(events.filter(e=>e[0]==='select'||e[0]==='commit'),[['select','front'],['commit','front']])
 assert.equal(models.get('front').handlers.linearActive(),true)
 assert.equal(models.get('top').handlers.linearActive(),undefined)
 calls.length=0;vp.beginGrab(1);assert.deepEqual(calls,[['front','beginGrab',1]])
 vp.setMesh({name:'B'},true,['next']);assert(calls.filter(x=>x[1]==='setMesh').every(x=>x[3]===false))
 assert(calls.some(x=>x[0]==='front'&&x[1]==='frameAll'))
 assert.equal(vp.quadSnapshot().view,'front')
 vp.close()
})

test('center sync opt-in links designated three panes, not primary, preserves camera metadata and zoom',()=>{
 const {vp,models}=fixture()
 vp.quadEnter();assert.equal(vp.quadLinked(),false)
 vp.quadSetActive('top');vp.stepPan([1,0,0])
 assert.notDeepEqual(models.get('top').currentNativePose().target,models.get('front').currentNativePose().target)
 const primary=models.get('perspective').currentNativePose()
 const oldRight=models.get('right').currentNativePose()
 assert(vp.quadSetLinked(true))
 assert.equal(models.get('front').currentNativePose().target[0],models.get('top').currentNativePose().target[0])
 assert.deepEqual(models.get('right').currentNativePose().target,oldRight.target)
 vp.quadSetActive('front');vp.stepPan([0,0,2])
 let current=models.get('front').currentNativePose().target
 assert.equal(models.get('top').currentNativePose().target[0],current[0])
 assert.equal(models.get('top').currentNativePose().target[2],originalPose.target[2])
 assert.equal(models.get('right').currentNativePose().target[2],current[2])
 assert.equal(models.get('right').currentNativePose().target[0],oldRight.target[0])
 assert.deepEqual(models.get('perspective').currentNativePose(),primary)
 assert.deepEqual(models.get('right').currentNativePose(),{...oldRight,target:[oldRight.target[0],oldRight.target[1],current[2]]})
 vp.project('persp')
 assert.equal(vp.quadSnapshot().panes.find(x=>x.id==='top').projection,'ortho')
 assert(vp.quadSetActive('perspective'));vp.stepPan([20,0,0])
 assert.deepEqual(models.get('top').currentNativePose().target,[current[0],current[1],originalPose.target[2]])
 vp.quadSetLinked(false);vp.quadSetActive('right');vp.stepPan([0,3,0])
 assert.notDeepEqual(models.get('right').currentNativePose().target,current)
 vp.close()
})

test('modal and native busy block changes; force exit drops saved single pose on document replacement',()=>{
 const f=fixture(),{vp,models}=f
 vp.nativeView(originalPose,'left')
 f.block(true);assert.equal(vp.quadEnter(),false)
 f.block(false);vp.quadEnter()
 models.get('perspective').setBusy(true)
 assert.equal(vp.quadSetActive('front'),false);assert.equal(vp.quadExit(),false)
 models.get('perspective').setBusy(false);vp.stepPan([0,7,0])
 const changed=models.get('perspective').currentNativePose()
 f.block(true)
 assert.equal(vp.quadExit({force:true}),true)
 assert.deepEqual(models.get('perspective').currentNativePose(),changed)
 vp.close()
})

test('scene camera prevents quad enter and partial renderer creation unwinds without losing primary',()=>{
 const f=fixture(),{vp,models,created,layout}=f
 vp.showSceneCamera({name:'Camera'});assert.equal(vp.quadEnter(),false)
 vp.showSceneCamera(null);f.fail('front');assert.equal(vp.quadEnter(),false)
 assert.equal(layout.quad,false);assert.equal(models.get('perspective').dead,false)
 assert(created.filter(x=>x.id!=='perspective').every(x=>x.dead))
 f.fail(null);assert(vp.quadEnter());vp.close()
})

test('native axes render in every pane; signed gizmo picks are guarded, activate and focus only their pane, and update App refs',()=>{
 const f=fixture(),{vp,layout,models,calls,events,changes}=f
 assert(vp.quadEnter())
 const axes={nx:[10,10,1],px:[20,20,2]}
 events.length=0;calls.length=0
 models.get('right').handlers.gizmo(axes)
 assert.deepEqual(layout.pane('right').axes,axes)
 assert(!events.some(e=>e[0]==='gizmo')) // inactive display cannot replace shared App axes
 const original=vp.quadActiveId()
 f.block(true)
 assert.equal(layout.pane('right').onView('front'),false)
 assert.equal(vp.quadActiveId(),original)
 assert.equal(layout.pane('perspective').onView('front'),false) // current pane also blocked
 f.block(false)
 assert.equal(layout.pane('right').onView('back'),false) // locked native side cannot change orientation
 assert(vp.quadSetRotationLocked(false))
 assert.equal(layout.pane('right').onView('back'),true)
 assert.equal(vp.quadActiveId(),'right')
 assert.equal(layout.focused,'right')
 assert.deepEqual(calls.filter(e=>e[1]==='view'),[['right','view','back',false]])
 assert.equal(changes.at(-1).view,'back');assert.equal(changes.at(-1).projection,'ortho')
 assert.deepEqual(layout.pane('right').meta,{view:'back',projection:'ortho',rotationLocked:false,canonicalView:'side'})
 assert(!events.some(e=>e[0]==='commit'))
 vp.close()
})

test('native vertex/matrix drafts relay only from active pane; clear on cancel, authority switch, save and force exit',()=>{
 const f=fixture(),{vp,models,calls,events}=f
 const p=models.get('perspective')
 const vertices={kind:'vertices',changes:[[2,[1,2,3]]]}
 const matrix={kind:'matrix',matrix:[1,0,0,0,0,1,0,0,0,0,1,0,1,2,3,1]}
 assert.equal(p.handlers.quadDraftActive(),false)
 p.handlers.quadDraftChanged(vertices)
 assert(!calls.some(c=>c[1]==='quadDraftPreview'))
 assert(vp.quadEnter())
 assert.equal(p.handlers.quadDraftActive(),true)
 assert.equal(models.get('front').handlers.quadDraftActive(),false)
 calls.length=0;models.get('front').handlers.quadDraftChanged(matrix)
 assert.equal(calls.length,0)
 p.handlers.quadDraftChanged(vertices)
 assert.equal(p.passiveDraft,null)
 assert.equal(calls.filter(c=>c[1]==='quadDraftPreview').length,3)
 for(const id of ['top','front','right'])assert.deepEqual(models.get(id).passiveDraft,vertices)
 p.handlers.quadDraftChanged(null)
 for(const id of ['top','front','right'])assert.equal(models.get(id).passiveDraft,null)
 assert(vp.quadSetActive('front'))
 const front=models.get('front')
 front.handlers.quadDraftChanged(matrix)
 assert.deepEqual(p.passiveDraft,matrix)
 // A pointer switch can precede the old pane's next null-render;
 // discard passive drafts before granting authority to the new pane.
 assert(vp.quadSetActive('right'))
 for(const model of models.values())assert.equal(model.passiveDraft,null)
 models.get('right').handlers.quadDraftChanged(vertices)
 vp.setMesh({name:'saved'},false,[])
 for(const model of models.values())assert.equal(model.passiveDraft,null)
 models.get('right').handlers.quadDraftChanged(matrix)
 assert.deepEqual(p.passiveDraft,matrix)
 assert(vp.quadExit({force:true}))
 assert.equal(p.passiveDraft,null)
 assert(!events.some(e=>e[0]==='commit'))
 vp.close()
})

test('native side-region rotation is locked regardless of active pane, User and single remain free',()=>{
 const {vp,models,calls,layout}=fixture()
 const user=models.get('perspective')
 assert.equal(user.handlers.quadRotationLocked(),false)
 assert.equal(vp.quadRotationLocked(),true)
 assert(vp.quadEnter())
 assert.equal(layout.pane('front').meta.rotationLocked,true)
 assert.equal(layout.pane('front').meta.canonicalView,'front')
 assert.equal(layout.pane('perspective').meta.rotationLocked,false)
 for(const id of ['top','front','right'])assert.equal(models.get(id).handlers.quadRotationLocked(),true)
 assert.equal(user.handlers.quadRotationLocked(),false)
 assert(vp.quadSetActive('front'))
 for(const id of ['top','front','right'])assert.equal(models.get(id).handlers.quadRotationLocked(),true)
 assert.equal(user.handlers.quadRotationLocked(),false)
 calls.length=0
 for(const [name,...args] of [['view','iso'],['project','persp'],['stepOrbit','Numpad4'],['stepRoll','Numpad4'],
   ['stepOpposite'],['alignActiveView','side'],['nativeView',originalPose],['showSceneCamera',{}]])
  assert.equal(vp[name](...args),false,name)
 assert(!calls.some(c=>['view','project','stepOrbit','stepRoll','stepOpposite','alignActiveView','nativeView'].includes(c[1])))
 assert(vp.quadSetLinked(true));assert(vp.quadSetRotationLocked(false));assert.equal(vp.quadLinked(),false)
 assert.equal(layout.pane('front').meta.rotationLocked,false)
 assert.equal(vp.quadSetLinked(true),false)
 for(const id of ['top','front','right'])assert.equal(models.get(id).handlers.quadRotationLocked(),false)
 vp.stepOrbit('Numpad4');vp.view('left');vp.stepPan([1,2,3])
 const center=models.get('front').currentNativePose().target
 assert(vp.quadSetRotationLocked(true));assert.equal(vp.quadRotationLocked(),true)
 assert.equal(layout.pane('front').meta.rotationLocked,true)
 assert.deepEqual(models.get('front').currentNativePose().target,center)
 assert.equal(vp.quadSnapshot().view,'front');assert.equal(vp.quadSnapshot().projection,'ortho')
 assert.equal(vp.quadLinked(),false)
 assert(vp.quadSetActive('perspective'))
 assert.equal(vp.stepOrbit('Numpad4'),true)
 assert(vp.quadExit())
 for(const id of ['top','front','right'])assert.equal(models.get(id).handlers.quadRotationLocked(),false)
 assert.equal(user.handlers.quadRotationLocked(),false)
 vp.close()
 assert.equal(user.handlers.quadRotationLocked(),false)
})


test('CORE65 packed reference layers retain exact revision/document across four real viewport lifetimes; passive panes may only read',()=>{
 const {vp,models,calls,events}=fixture()
 const before=[{name:'Ref A',imageName:'A.png'}],next=[{name:'Ref B',imageName:'B.png'}]
 vp.setReferenceImages(before,7,3,true)
 assert.deepEqual(calls.filter(row=>row[1]==='setReferenceImages'),[['perspective','setReferenceImages',before,7,3,true]])
 calls.length=0;events.length=0
 assert(vp.quadEnter())
 assert.equal(calls.filter(row=>row[1]==='setReferenceImages').length,3)
 assert(calls.filter(row=>row[1]==='setReferenceImages').every(r=>r[2]===before&&r[3]===7&&r[4]===3&&r[5]===true))
 assert.equal(events.filter(row=>row[0]==='load-reference').length,3,'transition passive loaders work')
 const old=models.get('top')
 assert(vp.quadSetActive('front'))
 calls.length=0;events.length=0
 vp.setReferenceImages(next,8,4,false)
 assert.equal(calls.filter(row=>row[1]==='setReferenceImages').length,4)
 assert(calls.filter(row=>row[1]==='setReferenceImages').every(r=>r[2]===next&&r[3]===8&&r[4]===4&&r[5]===false))
 assert.equal(events.filter(row=>row[0]==='load-reference').length,4)
 old.handlers.objectGrabCommit({bad:true});old.handlers.select('Ref B')
 assert.equal(events.filter(row=>row[0]==='commit'||row[0]==='select').length,0)
 assert(vp.quadExit());events.length=0
 assert.equal(old.handlers.loadReferenceImage(next[0],8),undefined)
 assert.equal(events.length,0,'retired viewport cannot issue image read')
 calls.length=0;assert(vp.quadEnter())
 assert.equal(calls.filter(row=>row[1]==='setReferenceImages'&&row[3]===8).length,3)
 vp.setReferenceImages([],9,5,false)
 assert.equal(calls.filter(row=>row[1]==='setReferenceImages'&&row[2].length===0&&row[3]===9).length,4)
 vp.close();events.length=0
 assert.equal(models.get('perspective').handlers.loadReferenceImage(next[0],9),undefined)
 assert.equal(events.length,0)
})
