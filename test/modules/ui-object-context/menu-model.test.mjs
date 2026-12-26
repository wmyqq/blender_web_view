import test from 'node:test'
import assert from 'node:assert/strict'
import {captureObjectContext,sameObjectContext,objectContextRows,objectContextOriginRows,objectContextAllowed,
 objectContextOriginAllowed,objectContextSnapAllowed,canOpenObjectContext,stepObjectContextRow} from '../../../src/modules/ui-object-context/object-context.mjs'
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
test('existing safe routes only, origin enum exact with independently allowed items; no generic operation or unsupported injection',()=>{
 assert.deepEqual(objectContextAllowed(scope()),route)
 assert.deepEqual(objectContextOriginRows.map(r=>r.kind),['GEOMETRY_ORIGIN','ORIGIN_GEOMETRY','ORIGIN_CURSOR','ORIGIN_CENTER_OF_MASS','ORIGIN_CENTER_OF_VOLUME'])
 assert.deepEqual(objectContextOriginRows.map(r=>r.english),['Geometry to Origin','Origin to Geometry','Origin to 3D Cursor','Origin to Center of Mass (Surface)','Origin to Center of Mass (Volume)'])
 assert.deepEqual(objectContextOriginAllowed(scope()),['GEOMETRY_ORIGIN','ORIGIN_CURSOR'])
 assert.deepEqual(objectContextOriginAllowed(scope({allowed:{ORIGIN_GEOMETRY:true}})),['ORIGIN_GEOMETRY'])
 assert.deepEqual(objectContextOriginAllowed(scope({allowed:{ORIGIN_GEOMETRY:true,ORIGIN_CURSOR:true}})),['ORIGIN_GEOMETRY','ORIGIN_CURSOR'])
 assert.deepEqual(objectContextOriginAllowed(scope({allowed:{GEOMETRY_ORIGIN:true,ORIGIN_CENTER_OF_MASS:true}})),['GEOMETRY_ORIGIN','ORIGIN_CENTER_OF_MASS'])
 assert.deepEqual(objectContextOriginAllowed(scope({allowed:{ORIGIN_CENTER_OF_MASS:true}})),['ORIGIN_CENTER_OF_MASS'])
 assert.deepEqual(objectContextOriginAllowed(scope({allowed:{ORIGIN_CENTER_OF_VOLUME:true}})),['ORIGIN_CENTER_OF_VOLUME'])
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

test('Native eight Snap rows, existing two cursor routes retain strict explicit pivot and visibility witness',async()=>{
 const {objectContextSnapRows,objectContextSnapAllowed}=await import('../../../src/modules/ui-object-context/object-context.mjs')
 assert.deepEqual(objectContextSnapRows.map(r=>r.kind),['SNAP_SELECTION_GRID','SNAP_SELECTION_CURSOR','SNAP_SELECTION_CURSOR_OFFSET','SNAP_SELECTION_ACTIVE','SNAP_CURSOR_SELECTED','SNAP_CURSOR_ORIGIN','SNAP_CURSOR_GRID','SNAP_CURSOR_ACTIVE'])
 assert.deepEqual(objectContextSnapRows.map(r=>r.english),['Selection to Grid','Selection to Cursor','Selection to Cursor (Keep Offset)','Selection to Active','Cursor to Selected','Cursor to World Origin','Cursor to Grid','Cursor to Active'])
 assert.deepEqual(objectContextSnapRows.filter(r=>r.separator).map(r=>r.kind),['SNAP_CURSOR_SELECTED'])
 assert.deepEqual(objectContextSnapRows.filter(r=>r.route).map(r=>r.kind),['SNAP_SELECTION_GRID','SNAP_SELECTION_CURSOR','SNAP_SELECTION_CURSOR_OFFSET','SNAP_SELECTION_ACTIVE','SNAP_CURSOR_SELECTED','SNAP_CURSOR_ORIGIN','SNAP_CURSOR_GRID','SNAP_CURSOR_ACTIVE'])
 const visible=objects.map(o=>({...o,hidden:false,viewportHidden:false,viewportGloballyHidden:false,selectableInView:true,cursorSnapSelectedEligible:true}))
 const allowed=Object.fromEntries(objectContextSnapRows.map(r=>[r.kind,!['SNAP_CURSOR_ORIGIN','SNAP_CURSOR_GRID'].includes(r.kind)]))
 const safe={allowed,objects:visible,selection:{selected:['A','B'],active:'A'},nativePivotMode:'MEDIAN_POINT'}
 const allSnap=scope(safe)
 assert.deepEqual(objectContextAllowed(allSnap),['SNAP'])
 assert.deepEqual(objectContextSnapAllowed(allSnap),['SNAP_CURSOR_SELECTED','SNAP_CURSOR_ACTIVE'])
 assert.deepEqual(allSnap.routes,['SNAP_CURSOR_SELECTED','SNAP_CURSOR_ACTIVE'])
 for(const nativePivotMode of [undefined,null,'MEDIAN_POINT ']){
  const changed=scope({...safe,nativePivotMode})
  assert.deepEqual(objectContextSnapAllowed(changed),['SNAP_CURSOR_ACTIVE'])
  assert.equal(sameObjectContext(allSnap,changed),false)
 }
 assert.deepEqual(objectContextSnapAllowed(scope({...safe,allowed:{SNAP_CURSOR_SELECTED:true},nativePivotMode:null})),[])
 assert.deepEqual(objectContextAllowed(scope({...safe,allowed:{SNAP:true,SNAP_CURSOR_GRID:true}})),['SNAP'])
 assert.deepEqual(objectContextAllowed(scope({...safe,projection:'ortho',allowed:{SNAP:true,SNAP_CURSOR_GRID:true}})),[])
 for(const nativePivotMode of ['CURSOR','ACTIVE_ELEMENT','BOUNDING_BOX_CENTER','INDIVIDUAL_ORIGINS']){
   const changed=scope({...safe,nativePivotMode})
   assert.deepEqual(objectContextSnapAllowed(changed),['SNAP_CURSOR_SELECTED','SNAP_CURSOR_ACTIVE'])
   assert.equal(sameObjectContext(allSnap,changed),false)
 }
 for(const selection of [{selected:['A'],active:null},{selected:['A','B'],active:'C'}])
   assert.deepEqual(objectContextSnapAllowed(scope({...safe,selection})),['SNAP_CURSOR_SELECTED'])
 const reject=[
  {selection:{selected:['A','Camera'],active:'A'}},
  {localTarget:'A'},
  ...['hidden','viewportHidden','viewportGloballyHidden'].flatMap(k=>[true,undefined].map(v=>({objects:[{...visible[0],[k]:v},...visible.slice(1)]}))),
  ...[false,undefined].flatMap(v=>['selectableInView','editable'].map(k=>({objects:[{...visible[0],[k]:v},...visible.slice(1)]})))
 ]
 for(const extra of reject){const s=scope({...safe,...extra});assert.ok(s);assert.deepEqual(objectContextSnapAllowed(s),[]);assert.ok(!objectContextAllowed(s).includes('SNAP'))}
 assert.deepEqual(objectContextSnapAllowed(scope({...safe,objects:visible.map(o=>({...o,cursorSnapSelectedEligible:false}))})),['SNAP_CURSOR_ACTIVE'])
 const many=Array.from({length:65},(_,i)=>({...visible[0],name:'M'+i}))
 const large={objects:many,selection:{selected:many.map(o=>o.name),active:'M0'}}
 assert.deepEqual(objectContextSnapAllowed(scope({...safe,...large})),[])
 assert.deepEqual(objectContextSnapAllowed(scope({...safe,objects:many,selection:{selected:many.slice(0,64).map(o=>o.name),active:'M0'}})),['SNAP_CURSOR_SELECTED','SNAP_CURSOR_ACTIVE'])
 assert.equal(sameObjectContext(allSnap,scope({...safe,selection:{selected:['B','A'],active:'A'}})),false)
 assert.equal(sameObjectContext(allSnap,scope({...safe,epoch:8})),false)
})

test('Selection to Active uses explicit independent object eligibility, not cursor pivot',()=>{
 const objects2=objects.map(o=>({...o,hidden:false,viewportHidden:false,viewportGloballyHidden:false,selectableInView:true,snapToActiveEligible:true}))
 const input={objects:objects2,selection:{selected:['A','B'],active:'A'},allowed:{SNAP_SELECTION_ACTIVE:true},nativePivotMode:'BOUNDING_BOX_CENTER'}
 assert.deepEqual(objectContextSnapAllowed(scope(input)),['SNAP_SELECTION_ACTIVE'])
 assert.deepEqual(objectContextSnapAllowed(scope({...input,selection:{selected:['A'],active:'A'}})),[])
 const blocked=objects2.map((o,i)=>i===1?{...o,snapToActiveEligible:false}:o)
 assert.deepEqual(objectContextSnapAllowed(scope({...input,objects:blocked})),[])
 assert.equal(sameObjectContext(scope(input),scope({...input,objects:blocked})),false)
})

test('Selection to Cursor without offset does not open Keep Offset without its distinct native proof',()=>{
 const objects2=objects.map(o=>({...o,hidden:false,viewportHidden:false,viewportGloballyHidden:false,selectableInView:true,snapToActiveEligible:true}))
 const args={objects:objects2,selection:{selected:['A'],active:'A'},allowed:{SNAP_SELECTION_CURSOR:true,SNAP_SELECTION_ACTIVE:true,SNAP_SELECTION_CURSOR_OFFSET:true},nativePivotMode:'ACTIVE_ELEMENT'}
 assert.deepEqual(objectContextSnapAllowed(scope(args)),['SNAP_SELECTION_CURSOR'])
 assert.deepEqual(objectContextSnapAllowed(scope({...args,objects:objects2.map((o,i)=>i===0?{...o,snapToActiveEligible:false}:o)})),[])
})

test('Cursor to World Origin depends on exact native reset eligibility, not active object or pivot',()=>{
 const allowed={SNAP_CURSOR_ORIGIN:true}
 for(const selection of [{active:null,selected:[]},{active:'A',selected:[]},{active:'A',selected:['A','Camera']}])
   assert.deepEqual(objectContextSnapAllowed(scope({allowed,selection,nativePivotMode:'CURSOR'})),['SNAP_CURSOR_ORIGIN'])
 assert.deepEqual(objectContextSnapAllowed(scope({allowed:{SNAP_CURSOR_ORIGIN:false}})),[])
 assert.deepEqual(objectContextSnapAllowed(scope({allowed,localTarget:'A'})),[])
})

test('Keep Offset requires visible editable independent mesh, explicit native pivot and actual selected active',()=>{
 const objects2=objects.map(o=>({...o,hidden:false,viewportHidden:false,viewportGloballyHidden:false,selectableInView:true,snapToActiveEligible:true,cursorSnapSelectedEligible:true}))
 const args={objects:objects2,selection:{selected:['A','B'],active:'B'},allowed:{SNAP_SELECTION_CURSOR_OFFSET:true},nativePivotMode:'ACTIVE_ELEMENT'}
 for(const nativePivotMode of ['BOUNDING_BOX_CENTER','MEDIAN_POINT','ACTIVE_ELEMENT'])
   assert.deepEqual(objectContextSnapAllowed(scope({...args,nativePivotMode})),['SNAP_SELECTION_CURSOR_OFFSET'])
 assert.deepEqual(objectContextSnapAllowed(scope({...args,nativePivotMode:null})),[])
 assert.deepEqual(objectContextSnapAllowed(scope({...args,selection:{selected:['A','B'],active:'C'}})),[])
 assert.deepEqual(objectContextSnapAllowed(scope({...args,objects:objects2.map(o=>({...o,cursorSnapSelectedEligible:false}))})),[])
 assert.deepEqual(objectContextSnapAllowed(scope({...args,objects:objects2.map(o=>({...o,snapToActiveEligible:false}))})),[])
})

test('Cursor to Grid is independent of selected objects but scope must be perspective with approved eligibility',()=>{
 const allowed={SNAP_CURSOR_GRID:true}
 assert.deepEqual(objectContextSnapAllowed(scope({allowed,selection:{active:null,selected:[]}})),['SNAP_CURSOR_GRID'])
 assert.deepEqual(objectContextSnapAllowed(scope({allowed,projection:'ortho'})),[])
 assert.deepEqual(objectContextSnapAllowed(scope({allowed,localTarget:'A'})),[])
 assert.deepEqual(objectContextSnapAllowed(scope({allowed:{SNAP_CURSOR_GRID:false}})),[])
})

test('Selection to Grid requires actual per-object known off-grid proof and perspective; already-grid peers allowed, all-grid rejected',()=>{
 const rows=objects.map((o,i)=>({...o,hidden:false,viewportHidden:false,viewportGloballyHidden:false,selectableInView:true,snapToActiveEligible:true,gridSnapNeedsMove:i===0}))
 const args={objects:rows,selection:{selected:['A','B'],active:'B'},allowed:{SNAP_SELECTION_GRID:true},nativePivotMode:'ACTIVE_ELEMENT'}
 assert.deepEqual(objectContextSnapAllowed(scope(args)),['SNAP_SELECTION_GRID'])
 assert.deepEqual(objectContextSnapAllowed(scope({...args,projection:'ortho'})),[])
 assert.deepEqual(objectContextSnapAllowed(scope({...args,selection:{selected:['B'],active:'B'}})),[])
 assert.deepEqual(objectContextSnapAllowed(scope({...args,objects:rows.map(o=>o.name==='B'?{...o,gridSnapNeedsMove:null}:o)})),[])
 assert.deepEqual(objectContextSnapAllowed(scope({...args,selection:{selected:['A','B'],active:'C'}})),[])
})
