// Advisory only. Existing native write authorization remains untouched.
const usableReason=value=>typeof value==='string'&&value.trim()&&value.length<=512?value:null

// Keep the historical hint only for older snapshots with no authoritative
// native reason. meshUsers counts data users, not necessarily objects.
export function showLegacySharedMeshHint(mesh){
  return !!(mesh?.meshUsers>1&&!usableReason(mesh.meshWriteBlock))
}

export function meshWriteNotice({mesh,objectPicked,pickedName,readOnlyObject,previewing,inCamera,display,canMakeSingleUser,canWriteObjectTransform}={}){
  // Non-mesh inspection already has its own dedicated readonly UI.
  // Do not use stale active mesh when selection is absent or multiselect.
  if(!objectPicked||readOnlyObject||!mesh||typeof pickedName!=='string'||mesh.name!==pickedName)return null
  if(previewing)return Object.freeze({reason:'当前为时间轴帧预览，不可修改存档。',viewport:false,help:'返回存档帧后继续检查编辑权限。'})
  if(inCamera)return Object.freeze({reason:'当前为只读相机取景。',viewport:false,help:'按 Num0 返回建模视口。'})
  if(mesh.editable!==false&&mesh.tooLarge!==true)return null
  // Never infer native ownership or library type from counts or filenames.
  // Precise wording belongs to backend meshWriteBlock. Too-large is an
  // existing independent display/editor capacity guard.
  const native=usableReason(mesh.meshWriteBlock)
  const reason=mesh.editable===false?native||'此原生网格不可编辑，当前状态未提供具体原因。':
    native||'网格超出当前几何编辑上限。'
  const tooLarge=mesh.tooLarge===true&&mesh.editable===false
  const share=mesh.sharedObjectTransform===true&&mesh.meshUsers>1&&!tooLarge
  let help=tooLarge&&!native?'网格同时超出当前几何编辑上限。':null
  if(share){
    help=canMakeSingleUser===true?'可在「对象」属性中解除网格共享；不改变其他对象的网格。':
      display==='edit'?'先切换到物体模式，再在「对象」属性检查是否可解除共享。':
      '解除共享资格由现有「对象」属性检查。'
    if(canWriteObjectTransform===true&&display==='object')help='物体变换仍可用。'+help
  }
  return Object.freeze({reason,viewport:true,help})
}
