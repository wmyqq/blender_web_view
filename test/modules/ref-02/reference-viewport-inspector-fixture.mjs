// Native-shaped metadata for inspector tests only; not a native oracle.
const matrices={
 TOP:[[1,0,0,2],[0,1,0,3],[0,0,1,4],[0,0,0,1]],
 FRONT:[[1,0,0,2],[0,0,-1,3],[0,1,0,4],[0,0,0,1]],
 RIGHT:[[0,0,1,2],[1,0,0,3],[0,1,0,4],[0,0,0,1]],
 BACK:[[-1,0,0,2],[0,0,1,3],[0,1,0,4],[0,0,0,1]],
 LEFT:[[0,0,-1,2],[-1,0,0,3],[0,1,0,4],[0,0,0,1]],
 BOTTOM:[[1,0,0,2],[0,-1,0,3],[0,0,-1,4],[0,0,0,1]],
}
export const fixtureName='人物正面'
export function sampleEntry(overrides={}){
 const view={name:fixtureName,imageName:'人物正面.png',dimensions:[2,1],packed:true,displaySize:5,opacity:.6,
  kind:'REFERENCE',format:'PNG',mime:'image/png',useAlpha:true,alphaMode:'STRAIGHT',displayAspect:[1,1],tint:[1,1,1],offset:[-.5,-.5],
  depth:'DEFAULT',side:'DOUBLE_SIDED',showPerspective:true,showOrthographic:true,onlyAxisAligned:false,
  matrixWorld:matrices.TOP.map(r=>[...r]),orientation:'TOP',visible:true,editable:true,canOrient:true,inFront:false,...overrides}
 return {name:view.name,kind:'EMPTY',inspection:{type:'IMAGE',referenceImage:view,referenceViewport:view}}
}
export function sampleLive(overrides={}){
 const target=overrides.target??sampleEntry()
 return {enabled:true,blocked:false,display:'object',revision:20,epoch:3,workspace:'layout',
  active:target.name,selected:[target.name],target,...overrides}
}
export function appliedReceipt(request,target){
 const before=target.inspection.referenceViewport,{orientation,...data}=request.data
 const view={...before,...data,kind:data.depth==='BACK'&&data.side==='FRONT'?'BACKGROUND':'REFERENCE',
  orientation:orientation??before.orientation,matrixWorld:orientation?matrices[orientation].map(r=>[...r]):before.matrixWorld}
 const entry=sampleEntry(view)
 return {revision:request.revision+1,referenceViewport:view,objects:[entry]}
}
