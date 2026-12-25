// UI25: independent source-only Object-mode snap menu authority.
// Direction/label order is the existing 4.3.2/5.3.1 native pie. Never
// approximate grid increments or run the legacy position/group operations.
import {snapSlots} from '../../snap-pie.mjs'
import {objectContextSnapAllowed,sameObjectContext} from '../ui-object-context/object-context.mjs'
import {sameKeepOffsetScope} from '../snap-keep-offset/keep-offset-ui.mjs'
import {sameIndividualSnapScope} from '../snap-individual/individual-snap-ui.mjs'
import {sameActiveSnapScope} from '../snap-to-active/active-snap-ui.mjs'
const mappings=Object.freeze({
 'cursor-grid':['Cursor to Grid',null],
 'selection-grid':['Selection to Grid',null],
 'cursor-selection':['Cursor to Selected','SNAP_CURSOR_SELECTED'],
 'selection-cursor':['Selection to Cursor','SNAP_SELECTION_CURSOR'],
 'selection-cursor-offset':['Selection to Cursor (Keep Offset)','SNAP_SELECTION_CURSOR_OFFSET'],
 'selection-active':['Selection to Active','SNAP_SELECTION_ACTIVE'],
 'cursor-origin':['Cursor to World Origin','SNAP_CURSOR_ORIGIN'],
 'cursor-active':['Cursor to Active','SNAP_CURSOR_ACTIVE']
})
export const nativeObjectSnapSlots=Object.freeze(snapSlots.map(s=>Object.freeze({...s,english:mappings[s.id][0]})))
const issued=new WeakSet()
// Worker snapshots are Blender RNA float32, not rounded display strings or
// arbitrary finite JS doubles. Preserve the exact raw signed zero as well.
const rawF32=v=>Number.isFinite(v)&&Object.is(Math.fround(v),v)
const tuple=(a,n)=>Array.isArray(a)&&a.length===n&&Array.from({length:n},(_,i)=>Object.hasOwn(a,i)&&rawF32(a[i])).every(Boolean)?Object.freeze([...a]):null
const affine=a=>{
 const m=tuple(a,16)
 // Accept signed zeros and singular spatial axes: Blender can have zero
 // object scale, and affine world-origin evidence does not require inversion.
 return m&&m[12]===0&&m[13]===0&&m[14]===0&&m[15]===1?m:null
}
const eq=(a,b)=>!!a&&!!b&&a.length===b.length&&a.every((x,i)=>Object.is(x,b[i]))
const sameNullable=(a,b)=>a===null&&b===null||eq(a,b)
// Coordinate-only cursor routes do not have CORE17–19 proof scopes when
// those gates are off. Bind the actual published native world matrices;
// never calculate a target/mean or invent missing peer positions. The
// context renderer can omit a peer due to its display budget. In that
// case Cursor to Selected is disabled unless a certified member has it.
function cursorWitness(state,mesh,context,proofs){
 const cursor=tuple(state.transformPivot?.cursorWorld,3),matrix=affine(mesh?.matrix),position=tuple(mesh?.position,3)
 const rows=Array.isArray(state.context)?state.context:[],selected=context.selected
 const peers=Object.freeze(selected.map(name=>{
  if(name===context.active)return matrix
  const matches=rows.filter(row=>row?.name===name)
  if(matches.length>1||matches.length===1&&matches[0].kind!=='MESH')return null
  const candidates=[]
  if(matches.length===1){const m=affine(matches[0].matrix);if(!m)return null;candidates.push(m)}
  for(const proof of proofs){
   if(!proof)continue
   const member=proof.metadata.members.find(m=>m.object===name)
   const m=affine(member?.matrixBefore);if(!m)return null;candidates.push(m)
  }
  return candidates.length&&candidates.every(m=>eq(m,candidates[0]))?candidates[0]:null
 }))
 // CORE15 already validates the native rigid pose and independent reset
 // capability. Its existing context key uses JSON (loses -0); keep a
 // separate raw immutable witness only for the eligible native reset.
 const meta=state.cursorOriginReset,reset=context.reset&&meta?.rotationMode===context.reset[0]?(()=>{
  const location=tuple(meta.location,3),rotation=tuple(meta.activeRotation,context.reset[2].length),matrix=affine(meta.matrix)
  return eq(location,context.reset[1])&&eq(rotation,context.reset[2])&&eq(matrix,context.reset[3])?
   Object.freeze({mode:meta.rotationMode,location,rotation,matrix}):null
 })():null
 return Object.freeze({cursor,matrix,position,peers,reset})
}
const sameReset=(a,b)=>a===null&&b===null||!!a&&!!b&&a.mode===b.mode&&eq(a.location,b.location)&&eq(a.rotation,b.rotation)&&eq(a.matrix,b.matrix)
const sameCursorWitness=(a,b)=>sameNullable(a.cursor,b.cursor)&&sameNullable(a.matrix,b.matrix)&&sameNullable(a.position,b.position)&&
 a.peers.length===b.peers.length&&a.peers.every((m,i)=>sameNullable(m,b.peers[i]))&&sameReset(a.reset,b.reset)
export function captureNativeObjectSnap({state,mesh,selection,canvas,context,keep,individual,active}={}){
 if(!state||!canvas||canvas.isConnected!==true||!context||context.revision!==state.revision||context.active!==selection?.active||
   mesh!==state.mesh||context.active!==mesh?.name||!Array.isArray(selection?.selected)||
   context.selected.length!==selection.selected.length||context.selected.some((n,i)=>n!==selection.selected[i]))return null
 const routes=objectContextSnapAllowed(context)
 const exact=(scope,key)=>!!scope&&scope.key===key&&scope.state===state&&scope.mesh===mesh&&scope.selection===selection&&scope.canvas===canvas
 const keepScope=exact(keep,context.keep)?keep:null,individualScope=exact(individual,context.individual)?individual:null,activeScope=exact(active,context.activeSnap)?active:null
 const witness=cursorWitness(state,mesh,context,[keepScope,individualScope,activeScope])
 const cursorReady=!!witness.cursor&&!!witness.matrix&&!!witness.position
 const allowed=Object.freeze(nativeObjectSnapSlots.filter(s=>{
  const route=mappings[s.id][1]
  return route!==null&&routes.includes(route)&&
    (s.id!=='selection-cursor-offset'||!!keepScope)&&(s.id!=='selection-cursor'||!!individualScope)&&(s.id!=='selection-active'||!!activeScope)&&
    (s.id!=='cursor-active'||cursorReady)&&(s.id!=='cursor-origin'||cursorReady&&!!witness.reset)&&
    (s.id!=='cursor-selection'||cursorReady&&witness.peers.every(Boolean))
 }).map(s=>s.id))
 const intent=Object.freeze({state,mesh,selection,canvas,context,keep:keepScope,individual:individualScope,active:activeScope,allowed,witness,
   scene:state.scene,frame:state.frame,subframe:state.timeline?.subframe})
 issued.add(intent);return intent
}
const both=(a,b,compare)=>a===null&&b===null||!!a&&!!b&&compare(a,b)
export function sameNativeObjectSnap(a,b){
 return issued.has(a)&&issued.has(b)&&['state','mesh','selection','canvas','scene','frame','subframe'].every(k=>a[k]===b[k])&&
   sameObjectContext(a.context,b.context)&&sameCursorWitness(a.witness,b.witness)&&a.allowed.length===b.allowed.length&&a.allowed.every((id,i)=>id===b.allowed[i])&&
   both(a.keep,b.keep,sameKeepOffsetScope)&&both(a.individual,b.individual,sameIndividualSnapScope)&&both(a.active,b.active,sameActiveSnapScope)
}
export function nativeObjectSnapAction(captured,id){
 if(!issued.has(captured)||!captured.allowed.includes(id))return null
 const command=(op,data)=>Object.freeze({op,data:Object.freeze(data)})
 switch(id){
  case 'selection-cursor-offset':return Object.freeze({kind:'keep',key:captured.keep.key})
  case 'selection-cursor':return Object.freeze({kind:'individual',key:captured.individual.key})
  case 'selection-active':return Object.freeze({kind:'active',key:captured.active.key})
  case 'cursor-selection':return command('cursor_place',{target:'OBJECT_SELECTION',objects:Object.freeze([...captured.context.selected])})
  case 'cursor-active':return command('cursor_place',{target:'OBJECT_ACTIVE',active:captured.context.active,objects:Object.freeze([...captured.context.selected])})
  case 'cursor-origin':return command('cursor_place',{target:'ORIGIN_MATRIX'})
  default:return null
 }
}
