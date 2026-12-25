import test from 'node:test'
import assert from 'node:assert/strict'
import {captureObjectContext,sameObjectContext,objectContextRows,objectContextOriginRows,objectContextAllowed,
 objectContextOriginAllowed,canOpenObjectContext,stepObjectContextRow} from '../../../src/modules/ui-object-context/object-context.mjs'
const all={JOIN:true,DUPLICATE:true,DUPLICATE_LINKED:true,RENAME:true,ORIGIN_CURSOR:true,DELETE:true,CONVERT:true,SHADE_SMOOTH:true,SNAP:true,GEOMETRY_ORIGIN:true}
const objects=[{name:'A',kind:'MESH',editable:true},{name:'B',kind:'MESH',editable:true},{name:'C',kind:'MESH',editable:true},{name:'Camera',kind:'CAMERA',editable:true}]
export const input=(extra={})=>({enabled:true,display:'object',tool:'select',revision:3,epoch:7,workspace:'layout',camera:'iso',projection:'persp',localTarget:null,
 selection:{selected:['A'],active:'A'},objects,allowed:all,...extra})
const scope=extra=>captureObjectContext(input(extra))
const ids=x=>objectContextRows(x).map(r=>r.kind)
const top=['SHADE_SMOOTH','SHADE_AUTO_SMOOTH','SHADE_FLAT','CONVERT','SET_ORIGIN','COPY_OBJECTS','PASTE_OBJECTS','DUPLICATE','DUPLICATE_LINKED','RENAME','MIRROR','SNAP','PARENT','MOVE_TO_COLLECTION','INSERT_KEYFRAME','INSERT_KEYFRAME_SET','DELETE']
const route=['SET_ORIGIN','DUPLICATE','DUPLICATE_LINKED','RENAME','DELETE']
test('native mesh rows and separators, Join only drawn over one selected object; no active uses common native rows not Add',()=>{
 const one=scope(),pair=scope({selection:{selected:['A','B'],active:'A'}}),three=scope({selection:{selected:['A','B','C'],active:'A'}})
 assert.deepEqual(ids(one),top)
 assert.deepEqual(ids(pair),[...top.slice(0,3),'JOIN',...top.slice(3)])
 assert.deepEqual(ids(three),ids(pair))
 assert.deepEqual(objectContextRows(one).filter(r=>r.separator).map(r=>r.kind),['CONVERT','COPY_OBJECTS','DUPLICATE','RENAME','MIRROR','INSERT_KEYFRAME','DELETE'])
 assert.deepEqual(objectContextRows(pair).filter(r=>r.separator).map(r=>r.kind),['JOIN','COPY_OBJECTS','DUPLICATE','RENAME','MIRROR','INSERT_KEYFRAME','DELETE'])
 const none=scope({selection:{selected:[],active:null}})
 assert.deepEqual(ids(none),top.slice(5));assert.deepEqual(objectContextAllowed(none),[])
 const unselected=scope({selection:{selected:[],active:'A'}})
 assert.deepEqual(ids(unselected),top);assert.deepEqual(objectContextAllowed(unselected),[])
 assert.deepEqual(ids(scope({localTarget:'A'})),top.map(k=>k==='MOVE_TO_COLLECTION'?'REMOVE_LOCAL_VIEW':k))
 assert.equal(scope({selection:{selected:['Camera'],active:'Camera'}}),null)
})
test('existing safe routes only, origin enum exact with single supported item; no generic operation or unsupported injection',()=>{
 assert.deepEqual(objectContextAllowed(scope()),route)
 assert.deepEqual(objectContextOriginRows.map(r=>r.kind),['GEOMETRY_ORIGIN','ORIGIN_GEOMETRY','ORIGIN_CURSOR','ORIGIN_CENTER_OF_MASS','ORIGIN_CENTER_OF_VOLUME'])
 assert.deepEqual(objectContextOriginRows.map(r=>r.english),['Geometry to Origin','Origin to Geometry','Origin to 3D Cursor','Origin to Center of Mass (Surface)','Origin to Center of Mass (Volume)'])
 assert.deepEqual(objectContextOriginAllowed(scope()),['ORIGIN_CURSOR'])
 const onlyDelete=scope({allowed:{DELETE:true,ORIGIN_CURSOR:false,CONVERT:true}})
 assert.deepEqual(objectContextAllowed(onlyDelete),['DELETE']);assert.deepEqual(objectContextOriginAllowed(onlyDelete),[])
 assert.deepEqual(objectContextAllowed(scope({selection:{selected:['A','B'],active:'A'}})),['JOIN'])
 for(const extra of [{localTarget:'A'},{selection:{selected:['A','B','C'],active:'A'}},{selection:{selected:['A','B'],active:'C'}},{selection:{selected:['A','Camera'],active:'A'}},
  ...['hidden','viewportHidden','viewportGloballyHidden'].map(k=>({objects:[{...objects[0],[k]:true},...objects.slice(1)]})),{objects:[{...objects[0],editable:false},...objects.slice(1)]},{objects:[{...objects[0],selectableInView:false},...objects.slice(1)]}]){
   const s=scope(extra);assert.ok(s);assert.deepEqual(objectContextAllowed(s),[])
 }
})
test('captured scope immutable and exact equality rejects epoch/revision/active/ordered selection/context/route/data changes',()=>{
 const original=input(),old=captureObjectContext(original)
 assert.ok(Object.isFrozen(old)&&Object.isFrozen(old.records)&&Object.isFrozen(old.records[0])&&Object.isFrozen(old.selected)&&Object.isFrozen(old.routes))
 assert.ok(sameObjectContext(old,scope()))
 original.selection.selected.push('B');assert.deepEqual(old.selected,['A']);assert.equal(sameObjectContext(old,captureObjectContext(original)),false)
 for(const changed of [{revision:4},{epoch:8},{workspace:'modeling'},{camera:'front'},{projection:'ortho'},{localTarget:'A'},
  {selection:{selected:['B'],active:'B'}},{selection:{selected:['A'],active:null}},{allowed:{...all,DELETE:false}},
  {objects:[{...objects[0],hidden:true},...objects.slice(1)]}])assert.equal(sameObjectContext(old,scope(changed)),false)
 assert.equal(sameObjectContext(scope({selection:{selected:['A','B'],active:'A'}}),scope({selection:{selected:['B','A'],active:'A'}})),false)
 for(const bad of [{enabled:false},{display:'edit'},{tool:'loop'},{revision:NaN},{epoch:-1},{workspace:''},{camera:null},{projection:null},{localTarget:'Missing'},
  {objects:[objects[0],objects[0]]},{selection:{selected:['A','A'],active:'A'}},{selection:{selected:['Missing'],active:'A'}},{selection:{selected:[],active:'Missing'}},
  {selection:{selected:[],active:undefined}}])assert.equal(scope(bad),null)
})
test('plain RMB context event target only; modifier RMB/cursor, wrong mode, stale/blocked, touch, IME ignored; no pick',()=>{
 const canvas={isConnected:true},s=scope(),event={type:'contextmenu',target:canvas,button:2,clientX:20,clientY:40,pointerType:'mouse'},state={canvas,scope:s}
 assert.equal(canOpenObjectContext(event,state),true)
 assert.equal(canOpenObjectContext({...event,pointerType:undefined},state),true)
 for(const change of [{target:{}},{type:'pointerdown'},{button:0},{shiftKey:true},{ctrlKey:true},{altKey:true},{metaKey:true},{defaultPrevented:true},{repeat:true},{isComposing:true},{keyCode:229},{clientX:NaN},{pointerType:'touch'}])assert.equal(canOpenObjectContext({...event,...change},state),false)
 assert.equal(canOpenObjectContext(event,{...state,blocked:true}),false)
 assert.equal(canOpenObjectContext(event,{...state,scope:null}),false)
 assert.equal(canOpenObjectContext(event,{...state,canvas:{...canvas,isConnected:false}}),false)
 assert.equal(stepObjectContextRow(null,route,1),route[0]);assert.equal(stepObjectContextRow(route[0],route,-1),route.at(-1));assert.equal(stepObjectContextRow(null,[],-1),null)
})

test('UI22 native eight Snap rows, two original coordinate routes without reset metadata, strict pivot and visibility',async()=>{
 const {objectContextSnapRows,objectContextSnapAllowed}=await import('../../../src/modules/ui-object-context/object-context.mjs')
 assert.deepEqual(objectContextSnapRows.map(r=>r.kind),['SNAP_SELECTION_GRID','SNAP_SELECTION_CURSOR','SNAP_SELECTION_CURSOR_OFFSET','SNAP_SELECTION_ACTIVE','SNAP_CURSOR_SELECTED','SNAP_CURSOR_ORIGIN','SNAP_CURSOR_GRID','SNAP_CURSOR_ACTIVE'])
 assert.deepEqual(objectContextSnapRows.map(r=>r.english),['Selection to Grid','Selection to Cursor','Selection to Cursor (Keep Offset)','Selection to Active','Cursor to Selected','Cursor to World Origin','Cursor to Grid','Cursor to Active'])
 assert.deepEqual(objectContextSnapRows.filter(r=>r.separator).map(r=>r.kind),['SNAP_CURSOR_SELECTED'])
 assert.deepEqual(objectContextSnapRows.filter(r=>r.route).map(r=>r.kind),['SNAP_SELECTION_CURSOR','SNAP_SELECTION_CURSOR_OFFSET','SNAP_SELECTION_ACTIVE','SNAP_CURSOR_SELECTED','SNAP_CURSOR_ORIGIN','SNAP_CURSOR_ACTIVE'])
 const visible=objects.map(o=>({...o,hidden:false,viewportHidden:false,viewportGloballyHidden:false,selectableInView:true}))
 const allowed=Object.fromEntries(objectContextSnapRows.map(r=>[r.kind,true]))
 const safe={allowed,objects:visible,selection:{selected:['A','B'],active:'A'},nativePivotMode:'MEDIAN_POINT'}
 const allSnap=scope(safe)
 assert.deepEqual(objectContextAllowed(allSnap),['SNAP'])
 assert.deepEqual(objectContextSnapAllowed(allSnap),['SNAP_CURSOR_SELECTED','SNAP_CURSOR_ACTIVE'])
 assert.deepEqual(allSnap.routes,['SNAP_CURSOR_SELECTED','SNAP_CURSOR_ACTIVE'])
 for(const nativePivotMode of [undefined,null,'CURSOR','ACTIVE_ELEMENT','BOUNDING_BOX_CENTER','INDIVIDUAL_ORIGINS','MEDIAN_POINT ']){
  const changed=scope({...safe,nativePivotMode})
  assert.deepEqual(objectContextSnapAllowed(changed),['SNAP_CURSOR_ACTIVE'])
  assert.equal(sameObjectContext(allSnap,changed),false)
 }
 assert.deepEqual(objectContextSnapAllowed(scope({...safe,allowed:{SNAP_CURSOR_SELECTED:true},nativePivotMode:null})),[])
 assert.deepEqual(objectContextAllowed(scope({...safe,allowed:{SNAP:true,SNAP_CURSOR_GRID:true}})),[])
 const reject=[
  {selection:{selected:['A'],active:null}},
  {selection:{selected:['A','B'],active:'C'}},
  {selection:{selected:['A','Camera'],active:'A'}},
  {localTarget:'A'},
  ...['hidden','viewportHidden','viewportGloballyHidden'].flatMap(k=>[true,undefined].map(v=>({objects:[{...visible[0],[k]:v},...visible.slice(1)]}))),
  ...[false,undefined].flatMap(v=>['selectableInView','editable'].map(k=>({objects:[{...visible[0],[k]:v},...visible.slice(1)]})))
 ]
 for(const extra of reject){const s=scope({...safe,...extra});assert.ok(s);assert.deepEqual(objectContextSnapAllowed(s),[]);assert.ok(!objectContextAllowed(s).includes('SNAP'))}
 const many=Array.from({length:65},(_,i)=>({...visible[0],name:'M'+i}))
 const large={objects:many,selection:{selected:many.map(o=>o.name),active:'M0'}}
 assert.deepEqual(objectContextSnapAllowed(scope({...safe,...large})),[])
 assert.deepEqual(objectContextSnapAllowed(scope({...safe,objects:many,selection:{selected:many.slice(0,64).map(o=>o.name),active:'M0'}})),['SNAP_CURSOR_SELECTED','SNAP_CURSOR_ACTIVE'])
 assert.equal(sameObjectContext(allSnap,scope({...safe,selection:{selected:['B','A'],active:'A'}})),false)
 assert.equal(sameObjectContext(allSnap,scope({...safe,epoch:8})),false)
})

test('CORE15 full-reset row requires raw native matrix metadata and same world cursor; no synthetic origin fallback',async()=>{
 const {captureCursorOriginReset,objectContextSnapAllowed}=await import('../../../src/modules/ui-object-context/object-context.mjs')
 const grid=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]
 const metadata={rotationMode:'QUATERNION',location:[0,0,0],activeRotation:[.5,.5,.5,.5],
  matrix:[0,0,1,0,1,0,0,0,0,1,0,0,0,0,0,1],needed:true}
 const visible=objects.map(o=>({...o,hidden:false,viewportHidden:false,viewportGloballyHidden:false,selectableInView:true}))
 const safe={objects:visible,allowed:{SNAP_CURSOR_ORIGIN:true},cursorOriginReset:metadata,cursorWorld:[0,0,0]}
 const captured=scope(safe)
 assert.deepEqual(objectContextAllowed(captured),['SNAP'])
 assert.deepEqual(objectContextSnapAllowed(captured),['SNAP_CURSOR_ORIGIN'])
 assert.ok(Object.isFrozen(captured.reset)&&Object.isFrozen(captured.reset[3]))
 for(const meta of [null,undefined, {...metadata,needed:false},{...metadata,rotationMode:'UNKNOWN'},
  {...metadata,activeRotation:[0,0,0,0]},{...metadata,matrix:Array(16)},{...metadata,location:[0,0,1]},
  {...metadata,matrix:[...grid.slice(0,15),0]},{...metadata,extra:true},
  {...metadata,activeRotation:[1,0,0,0],matrix:grid},{...metadata,matrix:[2,...grid.slice(1)]}]){
  assert.equal(captureCursorOriginReset(meta,[0,0,0]),null)
  assert.deepEqual(objectContextSnapAllowed(scope({...safe,cursorOriginReset:meta})),[])
 }
 assert.equal(captureCursorOriginReset(metadata,[1,0,0]),null)
 assert.deepEqual(objectContextSnapAllowed(scope({...safe,localTarget:'A'})),[])
 assert.equal(scope({...safe,display:'edit'}),null)
 assert.deepEqual(objectContextSnapAllowed(scope({...safe,objects:[{...visible[0],hidden:true},...visible.slice(1)]})),[])
 const other={...metadata,rotationMode:'AXIS_ANGLE',activeRotation:[0,1,0,0],matrix:grid}
 assert.ok(captureCursorOriginReset(other,[0,0,0]),'noncanonical zero-angle axis still resets')
 assert.equal(sameObjectContext(captured,scope({...safe,cursorOriginReset:other})),false)
 metadata.activeRotation[0]=.4
 assert.deepEqual(captured.reset[2],[.5,.5,.5,.5])
 assert.equal(sameObjectContext(captured,scope(safe)),false)
})

test('CORE17 native-shaped offset row is ordered but cannot dispatch with missing raw eligibility witness or incorrect selection/pivot',async()=>{
 const {objectContextSnapAllowed}=await import('../../../src/modules/ui-object-context/object-context.mjs')
 const visible=objects.map(o=>({...o,hidden:false,viewportHidden:false,viewportGloballyHidden:false,selectableInView:true}))
 const raw={allowed:{SNAP_SELECTION_CURSOR_OFFSET:true},objects:visible,
  selection:{selected:['B','A'],active:'A'},nativePivotMode:'MEDIAN_POINT',keepOffsetKey:'exact-native-scope-1'}
 const one=scope(raw)
 assert.deepEqual(objectContextSnapAllowed(one),['SNAP_SELECTION_CURSOR_OFFSET'])
 assert.equal(one.keep,raw.keepOffsetKey)
 for(const extra of [{keepOffsetKey:null},{keepOffsetKey:''},{nativePivotMode:'BOUNDING_BOX_CENTER'},{selection:{selected:['A'],active:'A'}},
  {objects:[{...visible[0],selectableInView:false},...visible.slice(1)]},{allowed:{SNAP_SELECTION_CURSOR_OFFSET:false}}]){
  assert.deepEqual(objectContextSnapAllowed(scope({...raw,...extra})),[])
 }
 const changed=scope({...raw,keepOffsetKey:'exact-native-scope-2'})
 assert.deepEqual(objectContextSnapAllowed(changed),objectContextSnapAllowed(one))
 assert.equal(sameObjectContext(one,changed),false)
})

test('CORE18 plain Snap row independently keyed for every raw pivot and singleton, never enables Keep Offset from plain witness',async()=>{
 const {objectContextSnapAllowed}=await import('../../../src/modules/ui-object-context/object-context.mjs')
 const visible=objects.map(o=>({...o,hidden:false,viewportHidden:false,viewportGloballyHidden:false,selectableInView:true}))
 const raw={allowed:{SNAP_SELECTION_CURSOR:true,SNAP_SELECTION_CURSOR_OFFSET:true},objects:visible,
  selection:{selected:['A'],active:'A'},individualSnapKey:'exact-native-scope-1'}
 for(const nativePivotMode of ['MEDIAN_POINT','BOUNDING_BOX_CENTER','ACTIVE_ELEMENT','INDIVIDUAL_ORIGINS','CURSOR']){
  const one=scope({...raw,nativePivotMode})
  assert.deepEqual(objectContextSnapAllowed(one),['SNAP_SELECTION_CURSOR']);assert.equal(one.individual,raw.individualSnapKey)
  assert.equal(sameObjectContext(one,scope({...raw,nativePivotMode,individualSnapKey:'exact-native-scope-2'})),false)
 }
 for(const extra of [{nativePivotMode:null},{nativePivotMode:'unknown'},{individualSnapKey:null},{allowed:{SNAP_SELECTION_CURSOR:false}}])
  assert.deepEqual(objectContextSnapAllowed(scope({...raw,nativePivotMode:'MEDIAN_POINT',...extra})),[])
})

test('CORE19 Selection to Active independent native row 2–64 all five pivots, no Cursor to Active alias',async()=>{
 const {objectContextSnapAllowed}=await import('../../../src/modules/ui-object-context/object-context.mjs')
 const visible=objects.map(o=>({...o,hidden:false,viewportHidden:false,viewportGloballyHidden:false,selectableInView:true}))
 const raw={allowed:{SNAP_SELECTION_ACTIVE:true,SNAP_SELECTION_CURSOR:true,SNAP_SELECTION_CURSOR_OFFSET:true},objects:visible,
  selection:{selected:['B','A'],active:'A'},activeSnapKey:'exact-native-active-scope-1'}
 for(const nativePivotMode of ['MEDIAN_POINT','BOUNDING_BOX_CENTER','ACTIVE_ELEMENT','INDIVIDUAL_ORIGINS','CURSOR']){
  const one=scope({...raw,nativePivotMode})
  assert.deepEqual(objectContextSnapAllowed(one),['SNAP_SELECTION_ACTIVE']);assert.equal(one.activeSnap,raw.activeSnapKey)
  assert.equal(sameObjectContext(one,scope({...raw,nativePivotMode,activeSnapKey:'exact-native-active-scope-2'})),false)
 }
 for(const extra of [{nativePivotMode:null},{nativePivotMode:'unknown'},{activeSnapKey:null},{allowed:{SNAP_SELECTION_ACTIVE:false}},
   {selection:{selected:['A'],active:'A'}}])assert.deepEqual(objectContextSnapAllowed(scope({...raw,nativePivotMode:'MEDIAN_POINT',...extra})),[])
})

test('CORE20 exact native first Origin row independently keyed, safe singleton only; disabled capability never reuses cursor route',()=>{
 const enabled=scope({allowed:{GEOMETRY_ORIGIN:true},geometryOriginKey:'native-one'})
 assert.deepEqual(objectContextAllowed(enabled),['SET_ORIGIN']);assert.deepEqual(objectContextOriginAllowed(enabled),['GEOMETRY_ORIGIN'])
 const both=scope({allowed:{GEOMETRY_ORIGIN:true,ORIGIN_CURSOR:true},geometryOriginKey:'native-two'})
 assert.deepEqual(objectContextOriginAllowed(both),['GEOMETRY_ORIGIN','ORIGIN_CURSOR'])
 assert.equal(sameObjectContext(enabled,scope({allowed:{GEOMETRY_ORIGIN:true},geometryOriginKey:'native-other'})),false)
 for(const extra of [{geometryOriginKey:null},{allowed:{GEOMETRY_ORIGIN:false}},{selection:{selected:['A','B'],active:'A'}},{localTarget:'A'}]){
  const s=scope({allowed:{GEOMETRY_ORIGIN:true},geometryOriginKey:'native-one',...extra})
  assert.deepEqual(objectContextOriginAllowed(s),[])
 }
})

test('CORE21 native Shade Auto Smooth independent middle row only when exact scoped key; existing Shade Smooth/Flat unaffected',()=>{
 const visible=objects.map(o=>({...o,hidden:false,viewportHidden:false,viewportGloballyHidden:false,selectableInView:true}))
 const flags={SHADE_SMOOTH:true,SHADE_AUTO_SMOOTH:true,SHADE_FLAT:true}
 const both=scope({objects:visible,allowed:flags,objectShadeState:['A',4,2],autoSmoothKey:'native-stock-scope'})
 assert.deepEqual(objectContextAllowed(both),['SHADE_SMOOTH','SHADE_AUTO_SMOOTH','SHADE_FLAT'])
 assert.deepEqual(objectContextAllowed(scope({objects:visible,allowed:flags,objectShadeState:['A',4,2]})),['SHADE_SMOOTH','SHADE_FLAT'])
 assert.deepEqual(objectContextAllowed(scope({objects:visible,allowed:{SHADE_AUTO_SMOOTH:true},autoSmoothKey:'native-stock-scope'})),['SHADE_AUTO_SMOOTH'])
 assert.equal(sameObjectContext(both,scope({objects:visible,allowed:flags,objectShadeState:['A',4,2],autoSmoothKey:'different'})),false)
 assert.deepEqual(objectContextAllowed(scope({objects:visible,allowed:flags,autoSmoothKey:'native-stock-scope',selection:{selected:['A','B'],active:'A'}})),[])
})

test('CORE23 independent second Set Origin key: no reverse or cursor fallback, exact safe singleton and route fingerprint',()=>{
 const both={allowed:{GEOMETRY_ORIGIN:true,ORIGIN_GEOMETRY:true,ORIGIN_CURSOR:true},geometryOriginKey:'old',originToGeometryKey:'new'}
 assert.deepEqual(objectContextOriginAllowed(scope(both)),['GEOMETRY_ORIGIN','ORIGIN_GEOMETRY','ORIGIN_CURSOR'])
 const one=scope({...both,geometryOriginKey:null})
 assert.deepEqual(objectContextOriginAllowed(one),['ORIGIN_GEOMETRY','ORIGIN_CURSOR'])
 assert.equal(one.originToGeometry,'new')
 assert.equal(sameObjectContext(one,scope({...both,geometryOriginKey:null,originToGeometryKey:'changed'})),false)
 assert.deepEqual(objectContextOriginAllowed(scope({...both,originToGeometryKey:null})),['GEOMETRY_ORIGIN','ORIGIN_CURSOR'])
 assert.deepEqual(objectContextOriginAllowed(scope({...both,localTarget:'A'})),[])
 assert.deepEqual(objectContextOriginAllowed(scope({...both,selection:{active:'A',selected:['A','B']}})),[])
})


test('CORE24 Surface fourth scoped child is independent, Volume never dispatches and old fingerprint stays stable when absent',()=>{
 const old={allowed:{GEOMETRY_ORIGIN:true,ORIGIN_GEOMETRY:true,ORIGIN_CURSOR:true},geometryOriginKey:'old',originToGeometryKey:'geometry'}
 const all={...old,allowed:{...old.allowed,ORIGIN_CENTER_OF_MASS:true,ORIGIN_CENTER_OF_VOLUME:true},originToSurfaceKey:'surface'}
 assert.deepEqual(objectContextOriginAllowed(scope(all)),['GEOMETRY_ORIGIN','ORIGIN_GEOMETRY','ORIGIN_CURSOR','ORIGIN_CENTER_OF_MASS'])
 assert.equal(scope(all).originToSurface,'surface')
 assert.equal(sameObjectContext(scope(old),scope({...all,originToSurfaceKey:null})),true)
 assert.equal(sameObjectContext(scope(all),scope({...all,originToSurfaceKey:'stale'})),false)
 for(const change of [{originToSurfaceKey:null},{localTarget:'A'},{selection:{active:'A',selected:['A','B']}}]){
  assert.equal(objectContextOriginAllowed(scope({...all,...change})).includes('ORIGIN_CENTER_OF_MASS'),false)
 }
})
