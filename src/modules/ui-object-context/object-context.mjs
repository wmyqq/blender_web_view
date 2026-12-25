// Source-aligned bounded Object context menu (Blender 5.3.1).
// VIEW3D_MT_object_context_menu in space_view3d.py:3099–3336.
// This is a leaf UI contract, not an authority to mutate native objects.
// App must provide fresh route predicates and compare scope before dispatch.
const row=(kind,label,english,route=false,separator=false,submenu=false)=>
 Object.freeze({kind,label,english,route,separator,submenu})
const shadeRows=Object.freeze([
 row('SHADE_SMOOTH','平滑着色','Shade Smooth',true),
 row('SHADE_AUTO_SMOOTH','自动平滑着色','Shade Auto Smooth',true),
 row('SHADE_FLAT','平直着色','Shade Flat',true)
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
 row('SNAP','吸附','Snap',true,false,true),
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
 row('GEOMETRY_ORIGIN','几何体到原点','Geometry to Origin',true),
 row('ORIGIN_GEOMETRY','原点到几何体','Origin to Geometry',true),
 row('ORIGIN_CURSOR','原点到 3D 游标','Origin to 3D Cursor',true),
 row('ORIGIN_CENTER_OF_MASS','原点到质心（表面）','Origin to Center of Mass (Surface)',true),
 row('ORIGIN_CENTER_OF_VOLUME','原点到质心（体积）','Origin to Center of Mass (Volume)',true)
])
// VIEW3D_MT_snap in official Blender 5.3.1 space_view3d.py:1489–1507.
export const objectContextSnapRows=Object.freeze([
 row('SNAP_SELECTION_GRID','选中项到栅格','Selection to Grid'),
 row('SNAP_SELECTION_CURSOR','选中项到游标','Selection to Cursor',true),
 row('SNAP_SELECTION_CURSOR_OFFSET','选中项到游标（保留偏移）','Selection to Cursor (Keep Offset)',true),
 row('SNAP_SELECTION_ACTIVE','选中项到活动项','Selection to Active',true),
 row('SNAP_CURSOR_SELECTED','游标到选中项','Cursor to Selected',true,true),
 row('SNAP_CURSOR_ORIGIN','游标到世界原点（位置和旋转）','Cursor to World Origin',true),
 row('SNAP_CURSOR_GRID','游标到栅格','Cursor to Grid'),
 row('SNAP_CURSOR_ACTIVE','游标到活动项','Cursor to Active',true)
])
const originSupported=Object.freeze(['GEOMETRY_ORIGIN','ORIGIN_GEOMETRY','ORIGIN_CURSOR','ORIGIN_CENTER_OF_MASS','ORIGIN_CENTER_OF_VOLUME'])
const snapSupported=Object.freeze(['SNAP_SELECTION_CURSOR','SNAP_SELECTION_CURSOR_OFFSET','SNAP_SELECTION_ACTIVE','SNAP_CURSOR_SELECTED','SNAP_CURSOR_ORIGIN','SNAP_CURSOR_ACTIVE'])
const resetEulerModes=new Set(['XYZ','XZY','YXZ','YZX','ZXY','ZYX'])
const resetIdentity=Object.freeze(Array.from({length:16},(_,i)=>+(i%5===0)))
const finiteTuple=(a,n,limit)=>Array.isArray(a)&&a.length===n&&Array.from(a).every(v=>Number.isFinite(v)&&Math.abs(v)<=limit)
const exactTuple=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i])
// Only raw native snapshot metadata, never approximated position or UI pivot.
// Capture immutable coordinates to catch in-place shallowRef changes at accept.
export function captureCursorOriginReset(meta,world){
 if(!meta||typeof meta!=='object'||Array.isArray(meta)||
  Object.keys(meta).sort().join(',')!=='activeRotation,location,matrix,needed,rotationMode'||
  meta.needed!==true||!finiteTuple(meta.location,3,10000)||!finiteTuple(world,3,10000)||
  !exactTuple(meta.location,world)||!finiteTuple(meta.matrix,16,10000))return null
 const canonical=resetEulerModes.has(meta.rotationMode)?[0,0,0]:meta.rotationMode==='QUATERNION'?[1,0,0,0]:
  meta.rotationMode==='AXIS_ANGLE'?[0,0,1,0]:null
 if(!canonical||!finiteTuple(meta.activeRotation,canonical.length,1e6))return null
 const a=meta.activeRotation,m=meta.matrix
 if(!exactTuple([m[3],m[7],m[11]],meta.location)||!exactTuple(m.slice(12),[0,0,0,1]))return null
 if(meta.rotationMode==='QUATERNION'&&Math.abs(a.reduce((n,x)=>n+x*x,0)-1)>1e-5)return null
 if(meta.rotationMode==='AXIS_ANGLE'&&Math.abs(a.slice(1).reduce((n,x)=>n+x*x,0)-1)>1e-5)return null
 const c=[0,1,2].map(i=>[m[i],m[i+4],m[i+8]])
 for(let i=0;i<3;i++)for(let j=0;j<3;j++)
  if(Math.abs(c[i].reduce((sum,x,k)=>sum+x*c[j][k],0)-+(i===j))>2e-5)return null
 const [x,y,z]=c,det=x[0]*(y[1]*z[2]-y[2]*z[1])-x[1]*(y[0]*z[2]-y[2]*z[0])+x[2]*(y[0]*z[1]-y[1]*z[0])
 if(Math.abs(det-1)>2e-5||exactTuple(a,canonical)&&exactTuple(m,resetIdentity)&&meta.location.every(v=>v===0))return null
 return Object.freeze([meta.rotationMode,Object.freeze([...meta.location]),Object.freeze([...a]),Object.freeze([...m])])
}
const withDivider=r=>r.separator?r:Object.freeze({...r,separator:true})
export function objectContextRows(scope){
 if(!scope||!Array.isArray(scope.selected)||!['MESH',null].includes(scope.activeKind))return []
 return scope.activeKind==='MESH'?
  [...shadeRows,...(scope.selected.length>1?[joinRow,...convertRows]:[withDivider(convertRows[0]),convertRows[1]]),
   withDivider(commonRows[0]),...commonRows.slice(1),scope.localTarget?localRemove:collection,...endRows]:
  [...commonRows,scope.localTarget?localRemove:collection,...endRows]
}
const shadeSupported=Object.freeze(['SHADE_SMOOTH','SHADE_FLAT'])
const supported=Object.freeze(['JOIN','DUPLICATE','DUPLICATE_LINKED','RENAME','ORIGIN_CURSOR','DELETE'])
const validName=v=>typeof v==='string'&&v.length>0
const booleanOrNull=v=>typeof v==='boolean'?v:null
const objectFingerprint=o=>Object.freeze([o.name,o.kind,booleanOrNull(o.editable),booleanOrNull(o.hidden),
 booleanOrNull(o.viewportHidden),booleanOrNull(o.viewportGloballyHidden),booleanOrNull(o.selectableInView)])
// Focus is based on existing viewport selection, never a right-click pick.
// Reject unknown/nonmesh active types in this bounded first card.
export function captureObjectContext({enabled,display,tool,revision,epoch,workspace,camera,projection,
 localTarget=null,selection,objects,allowed={},nativePivotMode=null,cursorOriginReset=null,cursorWorld=null,objectShadeState=null,keepOffsetKey=null,individualSnapKey=null,activeSnapKey=null,geometryOriginKey=null,autoSmoothKey=null,originToGeometryKey=null,originToSurfaceKey=null,originToVolumeKey=null}={}){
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
 // A conservative read/coordinate scope; no reliance on an inferred default
 // pivot or omitted visibility metadata. Cursor actions still mutate the archive.
 const snapSafe=hasActive&&!localTarget&&selected.length>=1&&selected.length<=64&&selected.every(n=>n.length<=256)&&
  selectedObjects.every(o=>o.kind==='MESH'&&o.editable===true&&o.hidden===false&&o.viewportHidden===false&&
   o.viewportGloballyHidden===false&&o.selectableInView===true)
 const nativePivot=typeof nativePivotMode==='string'?nativePivotMode:null
 const reset=allowed?.SNAP_CURSOR_ORIGIN===true?captureCursorOriginReset(cursorOriginReset,cursorWorld):null
 const keep=allowed?.SNAP_SELECTION_CURSOR_OFFSET===true&&typeof keepOffsetKey==='string'&&keepOffsetKey.length>0&&snapSafe&&selected.length>=2&&nativePivot==='MEDIAN_POINT'?keepOffsetKey:null
 const individual=allowed?.SNAP_SELECTION_CURSOR===true&&typeof individualSnapKey==='string'&&individualSnapKey.length>0&&snapSafe&&
  ['MEDIAN_POINT','BOUNDING_BOX_CENTER','ACTIVE_ELEMENT','INDIVIDUAL_ORIGINS','CURSOR'].includes(nativePivot)?individualSnapKey:null
 const activeSnap=allowed?.SNAP_SELECTION_ACTIVE===true&&typeof activeSnapKey==='string'&&activeSnapKey.length>0&&snapSafe&&selected.length>=2&&
  ['MEDIAN_POINT','BOUNDING_BOX_CENTER','ACTIVE_ELEMENT','INDIVIDUAL_ORIGINS','CURSOR'].includes(nativePivot)?activeSnapKey:null
 const snapRoutes=snapSupported.filter(kind=>snapSafe&&allowed?.[kind]===true&&
  (kind!=='SNAP_CURSOR_SELECTED'||nativePivot==='MEDIAN_POINT')&&(kind!=='SNAP_CURSOR_ORIGIN'||!!reset)&&(kind!=='SNAP_SELECTION_CURSOR_OFFSET'||!!keep)&&(kind!=='SNAP_SELECTION_CURSOR'||!!individual)&&(kind!=='SNAP_SELECTION_ACTIVE'||!!activeSnap))
 // Native shading metadata is another write-authority dimension. Capture
 // exact counts even when both routes remain enabled after a mixed-state change.
 const shade=Array.isArray(objectShadeState)&&objectShadeState.length===3&&objectShadeState[0]===active&&
  Number.isSafeInteger(objectShadeState[1])&&objectShadeState[1]>0&&objectShadeState[1]<=30000&&
  Number.isSafeInteger(objectShadeState[2])&&objectShadeState[2]>=0&&objectShadeState[2]<=objectShadeState[1]?
  Object.freeze([...objectShadeState]):null
 const shadeRoutes=shadeSupported.filter(kind=>snapSafe&&selected.length===1&&shade&&allowed?.[kind]===true&&
  shade[2]!==(kind==='SHADE_SMOOTH'?shade[1]:0))
 const geometryOrigin=allowed?.GEOMETRY_ORIGIN===true&&safeSingle&&typeof geometryOriginKey==='string'&&geometryOriginKey.length>0?geometryOriginKey:null
 const originToGeometry=allowed?.ORIGIN_GEOMETRY===true&&safeSingle&&typeof originToGeometryKey==='string'&&originToGeometryKey.length>0?originToGeometryKey:null
 const originToSurface=allowed?.ORIGIN_CENTER_OF_MASS===true&&safeSingle&&typeof originToSurfaceKey==='string'&&originToSurfaceKey.length>0?originToSurfaceKey:null
 const originToVolume=allowed?.ORIGIN_CENTER_OF_VOLUME===true&&safeSingle&&typeof originToVolumeKey==='string'&&originToVolumeKey.length>0?originToVolumeKey:null
 const autoSmooth=allowed?.SHADE_AUTO_SMOOTH===true&&safeSingle&&typeof autoSmoothKey==='string'&&autoSmoothKey.length>0?autoSmoothKey:null
 const routes=Object.freeze([...supported.filter(kind=>allowed?.[kind]===true&&(kind==='JOIN'?safeJoin:safeSingle)),...snapRoutes,...shadeRoutes,...(autoSmooth?['SHADE_AUTO_SMOOTH']:[]),...(geometryOrigin?['GEOMETRY_ORIGIN']:[]),...(originToGeometry?['ORIGIN_GEOMETRY']:[]),...(originToSurface?['ORIGIN_CENTER_OF_MASS']:[]),...(originToVolume?['ORIGIN_CENTER_OF_VOLUME']:[])])
 const records=Object.freeze([...new Set([...selected,...(active===null?[]:[active]),...(localTarget===null?[]:[localTarget])])].map(n=>objectFingerprint(index.get(n))))
 const key=JSON.stringify([revision,epoch,workspace,camera,projection,localTarget,active,selected,records,routes,nativePivot,reset,shade,keep,individual,activeSnap,geometryOrigin,autoSmooth,originToGeometry,...(originToSurface?[originToSurface]:[]),...(originToVolume?[originToVolume]:[])])
 return Object.freeze({revision,epoch,workspace,camera,projection,localTarget,active,activeKind,selected,records,routes,nativePivot,reset,shade,keep,individual,activeSnap,geometryOrigin,autoSmooth,originToGeometry,...(originToSurface?{originToSurface}:{}),...(originToVolume?{originToVolume}:{}),key})
}
export const sameObjectContext=(a,b)=>!!a&&!!b&&typeof a.key==='string'&&a.key===b.key
export function objectContextAllowed(scope){
 if(!scope||!Array.isArray(scope.routes))return []
 return objectContextRows(scope).filter(r=>r.route&&(r.kind==='SET_ORIGIN'?objectContextOriginAllowed(scope).length>0:r.kind==='SNAP'?objectContextSnapAllowed(scope).length>0:scope.routes.includes(r.kind))).map(r=>r.kind)
}
export function objectContextOriginAllowed(scope){
 return scope?.activeKind==='MESH'&&Array.isArray(scope.routes)?originSupported.filter(kind=>scope.routes.includes(kind)):[]
}
export function objectContextSnapAllowed(scope){
 if(!scope||!Array.isArray(scope.routes))return []
 return snapSupported.filter(kind=>scope.routes.includes(kind))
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
