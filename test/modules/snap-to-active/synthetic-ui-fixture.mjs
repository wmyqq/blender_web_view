// Synthetic transport envelope, not a native Blender execution witness.
import {float32Bits} from '../../../src/modules/snap-to-active/active-snap-contract.mjs'
const bits=a=>a.map(float32Bits)
const matrix=p=>[1,0,0,p[0],0,2,0,p[1],0,0,3,p[2],0,0,0,1]
export function fixture(pivot='MEDIAN_POINT',single=false){
 const cursor=[2,1,-6],anchor=[8,-3,4],origins={Survivor:[-5,1,0],Third:[8,-3,4],Target:[8,-3,4]}
 const nativeOrder=single?['Target']:['Survivor','Third','Target'],objects=single?['Target']:['Third','Target','Survivor']
 const members=nativeOrder.map(object=>{
  const before=origins[object],after=[...anchor],matrixBefore=matrix(before),matrixAfter=matrix(after)
  return {object,before,after,matrixBefore,matrixAfter,beforeBits:bits(before),afterBits:bits(after),
   matrixBeforeBits:bits(matrixBefore),matrixAfterBits:bits(matrixAfter),count:[4,4,1]}
 })
 return {kind:'OBJECT_ACTIVE_SNAP',target:'OBJECT_SELECTION_TO_ACTIVE',objects,active:'Target',nativeOrder,
  changed:members.filter(m=>m.before.some((x,i)=>x!==m.after[i])).map(m=>m.object),members,anchor,anchorBits:bits(anchor),cursor,cursorBits:bits(cursor),pivot,
  flags:{use_transform_data_origin:false,use_transform_skip_children:false,use_keyframe_insert_auto:false},
  scene:'Scene',frame:3,subframe:.25,archivedSelection:{active:'Camera',selected:['Camera']}}
}
export function fixtureState(p,after=false){
 const objects=p.members.map(m=>({name:m.object,kind:'MESH',editable:true,hidden:false,viewportHidden:false,
  viewportGloballyHidden:false,renderHidden:false,selectableInView:true,parent:null,collections:['Collection'],
  count:[...m.count],activeSnap:{block:null,origin:[...(after?m.after:m.before)],originBits:[...(after?m.afterBits:m.beforeBits)],
  matrix:[...(after?m.matrixAfter:m.matrixBefore)],matrixBits:[...(after?m.matrixAfterBits:m.matrixBeforeBits)],witnessCells:100}}))
 objects.push({name:'Camera',kind:'CAMERA',editable:false,hidden:false,viewportHidden:false,viewportGloballyHidden:false,
  renderHidden:false,selectableInView:true,parent:null,collections:['Collection'],count:null,
  activeSnap:{block:'Nonmesh',origin:null,originBits:null,matrix:null,matrixBits:null,witnessCells:null}})
 const m=objects.find(o=>o.name===p.active)
 return {objectActiveSnapEnabled:true,objectDeleteEnabled:true,revision:7+Number(after),scene:p.scene,frame:p.frame,
  timeline:{frame:p.frame,subframe:p.subframe},objectSelection:structuredClone(p.archivedSelection),
  transformPivot:{mode:p.pivot,cursorWorld:[...p.cursor]},objectActiveSnapContext:{block:null,pivot:p.pivot,flags:{...p.flags},
  cursor:[...p.cursor],cursorBits:[...p.cursorBits]},objects,mesh:{name:p.active,editable:true,objectHidden:false,count:[...m.count],
  position:[...m.activeSnap.origin],matrix:[...m.activeSnap.matrix]},context:[],
  ...(after?{objectActiveSnap:{...structuredClone(p),archivedSelectionBefore:structuredClone(p.archivedSelection),
  archivedSelectionAfter:structuredClone(p.archivedSelection)}}:{})}
}
