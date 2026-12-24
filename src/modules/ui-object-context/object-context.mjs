// Source-aligned bounded Object context menu (Blender 5.3.1).
// VIEW3D_MT_object_context_menu in space_view3d.py:3099–3336.
// This is a leaf UI contract, not an authority to mutate native objects.
// App must provide fresh route predicates and compare scope before dispatch.
const row=(kind,label,english,route=false,separator=false,submenu=false)=>
 Object.freeze({kind,label,english,route,separator,submenu})
const shadeRows=Object.freeze([
 row('SHADE_SMOOTH','平滑着色','Shade Smooth'),
 row('SHADE_AUTO_SMOOTH','自动平滑着色','Shade Auto Smooth'),
 row('SHADE_FLAT','平直着色','Shade Flat')
])
const joinRow=row('JOIN','合并','Join',true,true)
const convertRows=Object.freeze([
 row('CONVERT','转换','Convert',false,false,true),
 row('SET_ORIGIN','设置原点','Set Origin',true,false,true)
])
const commonRows=Object.freeze([
 row('COPY_OBJECTS','复制物体','Copy Objects'),
 row('PASTE_OBJECTS','粘贴物体','Paste Objects'),
 row('DUPLICATE','复制物体','Duplicate Objects',true,true),
 row('DUPLICATE_LINKED','关联复制','Duplicate Linked',true),
 row('RENAME','重命名活动物体…','Rename Active Object…',true,true),
 row('MIRROR','镜像','Mirror',false,true,true),
 row('SNAP','吸附','Snap',false,false,true),
 row('PARENT','父级','Parent',false,false,true)
])
const collection=row('MOVE_TO_COLLECTION','移动到集合','Move to Collection',false,false,true)
const localRemove=row('REMOVE_LOCAL_VIEW','从局部视图移除','Remove from Local View')
const endRows=Object.freeze([
 row('INSERT_KEYFRAME','插入关键帧','Insert Keyframe',false,true),
 row('INSERT_KEYFRAME_SET','使用关键帧集插入…','Insert Keyframe with Keying Set…'),
 row('DELETE','删除','Delete',true,true)
])
// Official matching Blender 5.3.1 source (6dba84d904e6),
// source/blender/editors/object/object_transform.cc:1877–1908.
export const objectContextOriginRows=Object.freeze([
 row('GEOMETRY_ORIGIN','几何体到原点','Geometry to Origin'),
 row('ORIGIN_GEOMETRY','原点到几何体','Origin to Geometry'),
 row('ORIGIN_CURSOR','原点到 3D 游标','Origin to 3D Cursor',true),
 row('ORIGIN_CENTER_OF_MASS','原点到质心（表面）','Origin to Center of Mass (Surface)'),
 row('ORIGIN_CENTER_OF_VOLUME','原点到质心（体积）','Origin to Center of Mass (Volume)')
])
const withDivider=r=>r.separator?r:Object.freeze({...r,separator:true})
export function objectContextRows(scope){
 if(!scope||!Array.isArray(scope.selected)||!['MESH',null].includes(scope.activeKind))return []
 return scope.activeKind==='MESH'?
  [...shadeRows,...(scope.selected.length>1?[joinRow,...convertRows]:[withDivider(convertRows[0]),convertRows[1]]),
   withDivider(commonRows[0]),...commonRows.slice(1),scope.localTarget?localRemove:collection,...endRows]:
  [...commonRows,scope.localTarget?localRemove:collection,...endRows]
}
const supported=Object.freeze(['JOIN','DUPLICATE','DUPLICATE_LINKED','RENAME','ORIGIN_CURSOR','DELETE'])
const validName=v=>typeof v==='string'&&v.length>0
const booleanOrNull=v=>typeof v==='boolean'?v:null
const objectFingerprint=o=>Object.freeze([o.name,o.kind,booleanOrNull(o.editable),booleanOrNull(o.hidden),
 booleanOrNull(o.viewportHidden),booleanOrNull(o.viewportGloballyHidden),booleanOrNull(o.selectableInView)])
// Focus is based on existing viewport selection, never a right-click pick.
// Reject unknown/nonmesh active types in this bounded first card.
export function captureObjectContext({enabled,display,tool,revision,epoch,workspace,camera,projection,
 localTarget=null,selection,objects,allowed={}}={}){
 if(enabled!==true||display!=='object'||tool!=='select'||!Number.isSafeInteger(revision)||revision<0||
  !Number.isSafeInteger(epoch)||epoch<0||![workspace,camera,projection].every(validName)||
  !(localTarget===null||validName(localTarget))||!Array.isArray(selection?.selected)||
  !selection.selected.every(validName)||new Set(selection.selected).size!==selection.selected.length||
  !(selection.active===null||validName(selection.active))||!Array.isArray(objects)||
  objects.some(o=>!o||!validName(o.name)||!validName(o.kind))||new Set(objects.map(o=>o.name)).size!==objects.length)return null
 const selected=Object.freeze([...selection.selected]),active=selection.active
 const index=new Map(objects.map(o=>[o.name,o])),selectedObjects=selected.map(n=>index.get(n)),activeObject=active===null?null:index.get(active)
 if(selectedObjects.some(o=>!o)||(active!==null&&!activeObject)||activeObject&&activeObject.kind!=='MESH'||
  (localTarget!==null&&!index.has(localTarget)))return null
 const activeKind=activeObject?.kind??null
 const safeMesh=o=>o?.kind==='MESH'&&o.editable===true&&!o.hidden&&!o.viewportHidden&&!o.viewportGloballyHidden&&o.selectableInView!==false
 const hasActive=active!==null&&selected.includes(active),safeSingle=hasActive&&selected.length===1&&safeMesh(activeObject)&&!localTarget
 const safeJoin=hasActive&&selected.length===2&&selectedObjects.every(safeMesh)&&!localTarget
 const routes=Object.freeze(supported.filter(kind=>allowed?.[kind]===true&&(kind==='JOIN'?safeJoin:safeSingle)))
 const records=Object.freeze([...new Set([...selected,...(active===null?[]:[active]),...(localTarget===null?[]:[localTarget])])].map(n=>objectFingerprint(index.get(n))))
 const key=JSON.stringify([revision,epoch,workspace,camera,projection,localTarget,active,selected,records,routes])
 return Object.freeze({revision,epoch,workspace,camera,projection,localTarget,active,activeKind,selected,records,routes,key})
}
export const sameObjectContext=(a,b)=>!!a&&!!b&&typeof a.key==='string'&&a.key===b.key
export function objectContextAllowed(scope){
 if(!scope||!Array.isArray(scope.routes))return []
 return objectContextRows(scope).filter(r=>r.route&&(r.kind==='SET_ORIGIN'?scope.routes.includes('ORIGIN_CURSOR'):scope.routes.includes(r.kind))).map(r=>r.kind)
}
export function objectContextOriginAllowed(scope){
 return objectContextAllowed(scope).includes('SET_ORIGIN')?['ORIGIN_CURSOR']:[]
}
export function canOpenObjectContext(event,{canvas,scope,blocked=false}={}){
 return !!event&&!!canvas&&!!scope&&!blocked&&event.target===canvas&&canvas.isConnected!==false&&
  event.type==='contextmenu'&&event.button===2&&(!event.pointerType||event.pointerType==='mouse')&&
  !event.shiftKey&&!event.ctrlKey&&!event.altKey&&!event.metaKey&&!event.defaultPrevented&&
  !event.repeat&&!event.isComposing&&event.keyCode!==229&&[event.clientX,event.clientY].every(Number.isFinite)
}
export function stepObjectContextRow(active,allowed,step){
 if(!allowed.length)return null
 const i=allowed.indexOf(active)
 return allowed[i<0?(step<0?allowed.length-1:0):(i+step+allowed.length)%allowed.length]
}
