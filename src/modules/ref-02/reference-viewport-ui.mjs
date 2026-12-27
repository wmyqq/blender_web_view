// The inspector consumes only original Blender Image Empty metadata. It does
// not update the viewport/scene optimistically; the host accepts the native
// snapshot only after its revision, object and applied values are confirmed.
export const IMAGE_DEPTHS=Object.freeze(['DEFAULT','FRONT','BACK'])
export const IMAGE_SIDES=Object.freeze(['DOUBLE_SIDED','FRONT','BACK'])
export const IMAGE_ORIENTATIONS=Object.freeze(['FRONT','RIGHT','BACK','LEFT','TOP','BOTTOM'])
const alphaModes=Object.freeze(['STRAIGHT','PREMUL','CHANNEL_PACKED','NONE'])
const booleanKeys=Object.freeze(['showPerspective','showOrthographic','onlyAxisAligned'])
const draftKeys=Object.freeze(['depth','side',...booleanKeys,'orientation'])
const finite=Number.isFinite
const validRevision=n=>Number.isSafeInteger(n)&&n>=0
const validName=s=>typeof s==='string'&&s.length>0&&s.length<=256&&!/\p{Cc}/u.test(s)
const options=(keys,k)=>keys.includes(k)
const nums=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(finite)
const dims=a=>a===null||nums(a,2)&&a.every(n=>Number.isSafeInteger(n)&&n>=0)
const eq=(a,b)=>a===b||Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((v,i)=>v===b[i])
const matrixEqual=(a,b)=>a.length===b.length&&a.every((v,i)=>eq(v,b[i]))
const bools=r=>booleanKeys.every(k=>typeof r[k]==='boolean')
const frozenArray=a=>Object.freeze([...a])

function metadata(r,expectedName){
 if(!r||!validName(expectedName)||r.name!==expectedName||!validName(r.imageName)||
   !dims(r.dimensions)||!finite(r.displaySize)||r.displaySize<0||
   !finite(r.opacity)||r.opacity<0||r.opacity>1||!nums(r.offset,2)||!nums(r.tint,3)||
   !nums(r.displayAspect,2)||!r.displayAspect.every(n=>n>0)||!options(alphaModes,r.alphaMode)||
   !Array.isArray(r.matrixWorld)||r.matrixWorld.length!==4||!r.matrixWorld.every(row=>nums(row,4))||
   !eq(r.matrixWorld[3],[0,0,0,1])||
   !['packed','useAlpha','visible','editable','canOrient','inFront'].every(k=>typeof r[k]==='boolean')||
   !options(IMAGE_DEPTHS,r.depth)||!options(IMAGE_SIDES,r.side)||!bools(r)||
   !(r.orientation===null||options(IMAGE_ORIENTATIONS,r.orientation)))return null
 return Object.freeze({...r,dimensions:r.dimensions===null?null:frozenArray(r.dimensions),offset:frozenArray(r.offset),
  tint:frozenArray(r.tint),displayAspect:frozenArray(r.displayAspect),matrixWorld:Object.freeze(r.matrixWorld.map(frozenArray))})
}

export function referenceViewportState(entry){
 return entry?.kind==='EMPTY'&&entry.inspection?.type==='IMAGE'
  ? metadata(entry.inspection.referenceViewport,entry.name):null
}

export function captureReferenceViewportScope(live,{allowUnavailable=false}={}){
 if(!live||(!allowUnavailable&&(live.enabled!==true||live.blocked===true))||
  live.display!=='object'||!validRevision(live.revision)||!validRevision(live.epoch)||!validName(live.workspace)||
  !validName(live.active)||!eq(live.selected,[live.active]))return null
 const view=referenceViewportState(live.target)
 if(!view||view.name!==live.active||!view.visible||!view.editable||live.target.hidden||
   live.target.selectableInView===false)return null
 return Object.freeze({revision:live.revision,epoch:live.epoch,workspace:live.workspace,active:live.active,view})
}

const stableKeys=['name','imageName','packed','displaySize','opacity','format','mime','useAlpha','inFront','alphaMode']
const flags=['depth','side',...booleanKeys]
function sameOriginal(a,b){
 return stableKeys.every(k=>a[k]===b[k])&&['dimensions','offset','tint','displayAspect'].every(k=>eq(a[k],b[k]))
}
function sameView(a,b){
 return sameOriginal(a,b)&&[...flags,'orientation','kind','visible','editable','canOrient'].every(k=>a[k]===b[k])&&
  matrixEqual(a.matrixWorld,b.matrixWorld)
}
export function sameReferenceViewportScope(a,b){
 return !!a&&!!b&&['revision','epoch','workspace','active'].every(k=>a[k]===b[k])&&sameView(a.view,b.view)
}

export function referenceViewportDraft(view){
 return view ? Object.freeze({
  depth:view.depth,side:view.side,showPerspective:view.showPerspective,showOrthographic:view.showOrthographic,
  onlyAxisAligned:view.onlyAxisAligned,orientation:null
 }) : null
}

export function referenceViewportValues(draft,view){
 if(!draft||!view||Object.keys(draft).length!==draftKeys.length||!draftKeys.every(k=>Object.hasOwn(draft,k))||
  !options(IMAGE_DEPTHS,draft.depth)||!options(IMAGE_SIDES,draft.side)||!bools(draft)||
  view.inFront&&draft.depth!==view.depth||
  !(draft.orientation===null||view.canOrient&&options(IMAGE_ORIENTATIONS,draft.orientation)))return null
 return Object.freeze({...draft,orientation:draft.orientation===view.orientation?null:draft.orientation})
}

export function referenceViewportIntent(scope,live,draft,confirmed){
 if(confirmed!==true||!sameReferenceViewportScope(scope,captureReferenceViewportScope(live))||
  scope.revision===Number.MAX_SAFE_INTEGER)return null
 const data=referenceViewportValues(draft,scope.view)
 if(!data||data.orientation===null&&flags.every(k=>data[k]===scope.view[k]))return null
 return Object.freeze({
  op:'reference_viewport_update',object:scope.active,revision:scope.revision,data,
 })
}

const presetBasis=Object.freeze({
 FRONT:[[1,0,0],[0,0,1],[0,-1,0]],RIGHT:[[0,1,0],[0,0,1],[1,0,0]],
 BACK:[[-1,0,0],[0,0,1],[0,1,0]],LEFT:[[0,-1,0],[0,0,1],[-1,0,0]],
 TOP:[[1,0,0],[0,1,0],[0,0,1]],BOTTOM:[[1,0,0],[0,-1,0],[0,0,-1]],
})
function matchesPlacement(before,after,preset){
 // Signed local scale is preserved by Blender. Metadata gives a clockwise/
 // counterclockwise basis with signed columns, not the authored scale signs.
 const basis=presetBasis[preset]
 if(!basis||!before.slice(0,3).every((r,i)=>r[3]===after[i][3])||!eq(before[3],after[3]))return false
 const scales=m=>[0,1,2].map(j=>Math.hypot(m[0][j],m[1][j],m[2][j]))
 const a=scales(before),b=scales(after)
 if(!a.every((n,j)=>n>0&&b[j]>0&&Math.abs(n-b[j])<=1e-5*Math.max(n,b[j])))return false
 return basis.every((c,j)=>{
  const axis=c.findIndex(x=>x!==0),sign=Math.sign(after[axis][j])*c[axis]
  return c.every((x,i)=>Math.abs(after[i][j]/b[j]-sign*x)<=1e-5)
 })
}

export function validReferenceViewportReceipt(reply,scope,request){
 if(!scope||request?.op!=='reference_viewport_update'||request.revision!==scope.revision||
  request.object!==scope.active||reply?.revision!==scope.revision+1||!Array.isArray(reply.objects))return false
 const original=scope.view,result=metadata(reply.referenceViewport,scope.active)
 const rows=reply.objects.filter(row=>row?.name===scope.active)
 const actual=rows.length===1?referenceViewportState(rows[0]):null
 if(!result||!actual||!sameView(result,actual)||!sameOriginal(result,original)||
   result.visible!==original.visible||result.editable!==original.editable||result.canOrient!==original.canOrient||
   !flags.every(k=>result[k]===request.data?.[k])||
   result.kind!==(result.depth==='BACK'&&result.side==='FRONT'?'BACKGROUND':'REFERENCE'))return false
 return request.data.orientation===null
   ? result.orientation===original.orientation&&matrixEqual(result.matrixWorld,original.matrixWorld)
   : result.orientation===request.data.orientation&&matchesPlacement(original.matrixWorld,result.matrixWorld,request.data.orientation)
}
