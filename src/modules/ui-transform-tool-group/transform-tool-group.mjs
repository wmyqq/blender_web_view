/** Basic Blender T-toolbar transform tools shared by Object and Edit mode. */
export const TRANSFORM_TOOL_ROWS = Object.freeze([
  Object.freeze({id:'move',icon:'move',label:'移动工具',detail:'移动 G'}),
  Object.freeze({id:'rotate',icon:'rotate',label:'旋转工具',detail:'旋转 R'}),
  Object.freeze({id:'scale',icon:'scale',label:'缩放工具',detail:'缩放 S'}),
])

export function resolveTransformTool(active, enabled={}){
  const current=TRANSFORM_TOOL_ROWS.find(row=>row.id===active)
  if(current&&enabled[current.id]!==false)return current
  return TRANSFORM_TOOL_ROWS.find(row=>enabled[row.id]!==false)??TRANSFORM_TOOL_ROWS[0]
}
