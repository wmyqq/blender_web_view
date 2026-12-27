export const hiddenName='侧面参考'
export const visibleName='正面参考'
export const matrix=[[1,0,0,0],[0,1,0,0],[0,0,1,0],[0,0,0,1]]
export function managementEntry(name=visibleName,overrides={}){
 const m={
  name, location:[0,0,0],rotation:[1,0,0,0],rotationMode:'XYZ',rotationEuler:[0,0,0],scale:[1,1,1],
  lockLocation:[false,false,false],lockRotation:[false,false,false],lockScale:[false,false,false],
  lockRotationW:false,lockRotations4D:false,
  hideSelect:false,hidden:false,visible:true,parent:null,eligibleParents:['层级控制','模型'],
  canTransform:true,canManageFlags:true,canHide:true,canParent:true,matrixWorld:structuredClone(matrix),...overrides,
 }
 return {kind:'EMPTY',name,hidden:m.hidden,selectableInView:m.visible&&!m.hideSelect,
  inspection:{type:'IMAGE',referenceManagement:m}}
}
export function managementLive(overrides={}){
 return {enabled:true,blocked:false,display:'object',revision:8,epoch:2,workspace:'fixture',active:'模型',
  selected:['模型'],objects:[managementEntry(),managementEntry(hiddenName,{hidden:true,visible:false,
   hideSelect:true,canTransform:false,canParent:false}),{kind:'MESH',name:'模型'}],...overrides}
}
export function managementReceipt(live,request){
 const before=live.objects.find(o=>o.name===request.object).inspection.referenceManagement
 const {action,...data}=request.data
 if(action==='visibility'){
  data.visible=!data.hidden
  data.canTransform=data.visible&&!before.hideSelect
  data.canParent=data.canTransform
 }
 if(action==='flags'&&Object.hasOwn(data,'hideSelect')){
  data.canTransform=before.visible&&!data.hideSelect
  data.canParent=data.canTransform
 }
 if(action==='parent')delete data.keepWorld
 if(action==='transform'){
  const m=before.matrixWorld.map(a=>[...a])
  data.location?.forEach((value,i)=>{m[i][3]=value})
  data.scale?.forEach((value,i)=>{m[i][i]=value})
  data.matrixWorld=m
 }
 const row=managementEntry(request.object,{...before,...data})
 const objects=live.objects.map(o=>o.name===request.object?row:o)
 return {revision:request.revision+1,objects,referenceManagement:structuredClone(row.inspection.referenceManagement)}
}
