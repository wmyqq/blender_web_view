import {Euler,Matrix4,Quaternion} from 'three'

export const REFERENCE_ACTIONS=Object.freeze(['transform','flags','visibility','parent'])
export const TRANSFORM_FIELDS=Object.freeze(['location','rotation','scale'])
export const LOCK_FIELDS=Object.freeze(['lockLocation','lockRotation','lockScale'])
const flagFields=[...LOCK_FIELDS,'lockRotationW','lockRotations4D','hideSelect']
const enabledBy={transform:'canTransform',flags:'canManageFlags',visibility:'canHide',parent:'canParent'}
const statusFields=['lockRotationW','lockRotations4D','hideSelect','hidden','visible',...Object.values(enabledBy)]
const eulerModes=['XYZ','XZY','YXZ','YZX','ZXY','ZYX']
const rotationModes=[...eulerModes,'QUATERNION','AXIS_ANGLE']
const scalar=Number.isFinite
const version=n=>Number.isSafeInteger(n)&&n>=0
const name=s=>typeof s==='string'&&s.length>0&&s.length<=256&&!/\p{Cc}/u.test(s)
const bool=v=>typeof v==='boolean'
const vector=(v,n,check=scalar)=>Array.isArray(v)&&v.length===n&&v.every(check)
const tuple=v=>Object.freeze([...v])
const equal=(a,b)=>a===b||Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((v,i)=>v===b[i])
const near=(a,b)=>scalar(a)&&scalar(b)&&Math.abs(a-b)<=2e-5*Math.max(1,Math.abs(a),Math.abs(b))
const nearTuple=(a,b)=>a.length===b.length&&a.every((v,i)=>near(v,b[i]))
const nearMat=(a,b)=>a.every((v,i)=>nearTuple(v,b[i]))
const quatMatrix=([w,x,y,z])=>new Matrix4().makeRotationFromQuaternion(new Quaternion(x,y,z,w).normalize()).elements
function nearRotation(a,b){
 const next=quatMatrix(b)
 return quatMatrix(a).every((v,i)=>Math.abs(v-next[i])<=1.1e-6)
}
const isUnit=v=>vector(v,4)&&Math.abs(Math.hypot(...v)-1)<=1e-5
const allowedParent=(parent,view)=>parent===null||view.eligibleParents.includes(parent)
const suffixOf={location:'lockLocation',rotation:'lockRotation',scale:'lockScale'}
const radToDeg=180/Math.PI

function metadata(data,expectedName){
 if(!data||!name(expectedName)||expectedName!==data.name||!vector(data.location,3)||
    !isUnit(data.rotation)||!rotationModes.includes(data.rotationMode)||!vector(data.scale,3)||
    !LOCK_FIELDS.every(k=>vector(data[k],3,bool))||!statusFields.every(k=>bool(data[k]))||
    (data.hidden&&data.visible)||((!data.visible||data.hideSelect)&&(data.canTransform||data.canParent))||
    !(data.parent===null||name(data.parent)&&data.parent!==expectedName)||
    !Array.isArray(data.eligibleParents)||!data.eligibleParents.every(p=>name(p)&&p!==expectedName)||
    new Set(data.eligibleParents).size!==data.eligibleParents.length||
    !Array.isArray(data.matrixWorld)||data.matrixWorld.length!==4||
    !data.matrixWorld.every(row=>vector(row,4))||!equal(data.matrixWorld[3],[0,0,0,1])||
    !(data.rotationEuler==null||eulerModes.includes(data.rotationMode)&&vector(data.rotationEuler,3)))return null
 return Object.freeze({
  name:expectedName,rotationMode:data.rotationMode,parent:data.parent,
  location:tuple(data.location),rotation:tuple(data.rotation),scale:tuple(data.scale),
  rotationEuler:data.rotationEuler?tuple(data.rotationEuler):null,
  ...Object.fromEntries(LOCK_FIELDS.map(k=>[k,tuple(data[k])])),
  ...Object.fromEntries(statusFields.map(k=>[k,data[k]])),
  eligibleParents:tuple(data.eligibleParents),
  matrixWorld:Object.freeze(data.matrixWorld.map(tuple)),
 })
}

export function referenceManagementState(row){
 return row?.kind==='EMPTY'&&row.inspection?.type==='IMAGE'
  ?metadata(row.inspection.referenceManagement,row.name):null
}

// Use every original reference in the snapshot, not the selectable outliner
// subset. This is the only control path guaranteed to include hidden items.
export function referenceManagementList(objects){
 if(!Array.isArray(objects))return []
 const counts=new Map()
 for(const row of objects)if(name(row?.name))counts.set(row.name,(counts.get(row.name)??0)+1)
 return objects.filter(row=>counts.get(row?.name)===1).map(referenceManagementState).filter(Boolean)
}

export function captureReferenceManagementScope(live,target,{allowUnavailable=false}={}){
 if(!live||(!allowUnavailable&&(live.enabled!==true||live.blocked===true))||
    live.display!=='object'||!version(live.revision)||!version(live.epoch)||
    !name(live.workspace)||!(live.active===null||live.active===''||name(live.active))||
    !Array.isArray(live.selected)||!live.selected.every(name)||new Set(live.selected).size!==live.selected.length||
    !name(target))return null
 const view=referenceManagementList(live.objects).find(row=>row.name===target)
 if(!view)return null
 return Object.freeze({revision:live.revision,epoch:live.epoch,workspace:live.workspace,
  active:live.active,selected:tuple(live.selected),view})
}

function sameView(a,b){
 return ['name','parent','rotationMode',...statusFields].every(k=>a[k]===b[k])&&
  [...TRANSFORM_FIELDS,...LOCK_FIELDS,'rotationEuler','eligibleParents'].every(k=>equal(a[k],b[k]))&&
  a.matrixWorld.every((r,i)=>equal(r,b.matrixWorld[i]))
}

export function sameReferenceManagementScope(a,b){
 return !!a&&!!b&&['revision','epoch','workspace','active'].every(k=>a[k]===b[k])&&
  equal(a.selected,b.selected)&&sameView(a.view,b.view)
}

export function managementActionEnabled(view,action){
 return !!view&&REFERENCE_ACTIONS.includes(action)&&view[enabledBy[action]]===true
}

function threeEulerOrder(mode){
 // Blender orders are extrinsic; Three.js Euler orders are intrinsic.
 return eulerModes.includes(mode)?[...mode].reverse().join(''):'ZYX'
}

export function rotationDegrees(view){
 if(view.rotationEuler)return view.rotationEuler.map(n=>n*radToDeg)
 const [w,x,y,z]=view.rotation
 const e=new Euler().setFromQuaternion(new Quaternion(x,y,z,w).normalize(),threeEulerOrder(view.rotationMode))
 return [e.x,e.y,e.z].map(n=>n*radToDeg)
}

export function degreesToNativeQuaternion(values,mode){
 if(!vector(values,3))return null
 const e=new Euler(...values.map(n=>n/radToDeg),threeEulerOrder(mode))
 const {w,x,y,z}=new Quaternion().setFromEuler(e).normalize()
 return [w,x,y,z]
}

export function transformAxisLocked(view,field,index){
 const locks=view[suffixOf[field]]
 if(!locks)return true
 if(field!=='rotation')return locks[index]
 // A quaternion component lock, or a lock in axis-angle mode, cannot
 // be safely represented as a change to an XYZ Euler input.
 if(['AXIS_ANGLE','QUATERNION'].includes(view.rotationMode)&&view.lockRotations4D)
  return locks.some(Boolean)||view.lockRotationW
 return locks[index]
}

export function referenceManagementDraft(view,action){
 if(!view)return null
 switch(action){
 case 'transform':
  return freezeDraft({location:view.location.map(String),rotation:rotationDegrees(view).map(String),scale:view.scale.map(String)})
 case 'flags':
  return freezeDraft(Object.fromEntries(flagFields.map(k=>[k,view[k]])))
 case 'visibility':
  return freezeDraft({hidden:view.hidden})
 case 'parent':
  return freezeDraft({parent:view.parent,keepWorld:true})
 default:
  return null
 }
}

function freezeDraft(draft){
 return Object.freeze(Object.fromEntries(Object.entries(draft).map(([k,v])=>[k,Array.isArray(v)?tuple(v):v])))
}

export function setReferenceManagementDraft(draft,view,action,key,value,index){
 if(!draft||!Object.hasOwn(draft,key)||!managementActionEnabled(view,action))return null
 if(action==='transform'){
  if(![0,1,2].includes(index)||transformAxisLocked(view,key,index)||typeof value!=='string'||value.length>64)return null
  const channel=[...draft[key]]
  channel[index]=value
  return freezeDraft({...draft,[key]:channel})
 }
 if(action==='flags'&&LOCK_FIELDS.includes(key)){
  if(![0,1,2].includes(index)||!bool(value))return null
  const channel=[...draft[key]]
  channel[index]=value
  return freezeDraft({...draft,[key]:channel})
 }
 if(index!==undefined||!(key==='parent'?allowedParent(value,view):bool(value)))return null
 return freezeDraft({...draft,[key]:value})
}

function numericString(v){
 if(typeof v!=='string'||!/^[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[-+]?\d+)?$/i.test(v.trim()))return NaN
 return Number(v)
}

export function referenceManagementIntent(scope,live,draft,action,confirmed){
 if(!scope||confirmed!==true||!sameReferenceManagementScope(scope,captureReferenceManagementScope(live,scope.view.name))||
    !managementActionEnabled(scope.view,action)||scope.revision===Number.MAX_SAFE_INTEGER||!draft)return null
 const view=scope.view
 const data={action}
 switch(action){
 case 'transform': {
  const defaults=referenceManagementDraft(view,action)
  if(!TRANSFORM_FIELDS.every(k=>vector(draft[k],3,v=>typeof v==='string')))return null
  for(const field of TRANSFORM_FIELDS){
   const values=draft[field].map(numericString),initial=defaults[field].map(numericString)
   if(!values.every(scalar)||values.some((v,i)=>v!==initial[i]&&transformAxisLocked(view,field,i)))return null
   if(equal(values,initial))continue
   const native=field==='rotation'?degreesToNativeQuaternion(values,view.rotationMode):values.map(value=>
    field==='scale'&&Math.abs(value)===Math.fround(.0001)?Math.sign(value)*.0001:value)
   if(field==='scale'&&native.some(n=>Math.abs(n)<.0001||Math.abs(n)>10000)||
      field==='location'&&native.some(n=>Math.abs(n)>10000))return null
   if(field==='rotation'?nearRotation(native,view.rotation):equal(native.map(Math.fround),view[field]))continue
   data[field]=tuple(native)
  }
  break
 }
 case 'flags':
  if(!flagFields.every(k=>LOCK_FIELDS.includes(k)?vector(draft[k],3,bool):bool(draft[k])))return null
  for(const k of flagFields)if(!equal(draft[k],view[k]))data[k]=Array.isArray(draft[k])?tuple(draft[k]):draft[k]
  break
 case 'visibility':
  if(!bool(draft.hidden)||draft.hidden===view.hidden)return null
  data.hidden=draft.hidden
  break
 case 'parent':
  if(!bool(draft.keepWorld)||draft.parent===view.parent||!allowedParent(draft.parent,view))return null
  data.parent=draft.parent
  data.keepWorld=draft.keepWorld
  break
 }
 if(Object.keys(data).length===1)return null
 return Object.freeze({op:'reference_manage',object:view.name,revision:scope.revision,data:Object.freeze(data)})
}

export function validReferenceManagementReceipt(reply,scope,request){
 if(!scope||request?.op!=='reference_manage'||request.revision!==scope.revision||
    request.object!==scope.view.name||reply?.revision!==scope.revision+1||!Array.isArray(reply.objects))return false
 const before=scope.view,after=metadata(reply.referenceManagement,before.name)
 const rows=reply.objects.filter(row=>row?.name===before.name)
 const actual=rows.length===1?referenceManagementState(rows[0]):null
 const data=request.data
 if(!data||!after||!actual||!sameView(after,actual)||after.rotationMode!==before.rotationMode)return false
 if(data.action!=='visibility'&&(after.hidden!==before.hidden||after.visible!==before.visible))return false
 if(data.action!=='flags'&&!flagFields.every(k=>equal(after[k],before[k])))return false
 if(data.action!=='parent'&&after.parent!==before.parent)return false
 function localMatches(values={}){
  return equal(after.location,values.location?values.location.map(Math.fround):before.location)&&
   equal(after.scale,values.scale?values.scale.map(Math.fround):before.scale)&&
   nearRotation(after.rotation,values.rotation??before.rotation)
 }
 switch(data.action){
 case 'transform':return localMatches(data)
 case 'flags':return flagFields.every(k=>equal(after[k],data[k]??before[k]))&&
  localMatches()&&nearMat(after.matrixWorld,before.matrixWorld)
 case 'visibility':return after.hidden===data.hidden&&(!data.hidden||!after.visible)&&
  localMatches()&&nearMat(after.matrixWorld,before.matrixWorld)
 case 'parent':return after.parent===data.parent&&(!data.keepWorld||nearMat(after.matrixWorld,before.matrixWorld))&&
  (data.keepWorld&&data.parent===null||localMatches())
 default:return false
 }
}
