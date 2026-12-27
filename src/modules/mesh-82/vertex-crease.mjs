import {computed,ref,shallowRef,watch} from 'vue'

const unit=x=>typeof x==='number'&&Number.isFinite(x)&&x>=0&&x<=1
const index=x=>Number.isSafeInteger(x)&&x>=0

// Only the strict POINT/FLOAT readback from the original mesh is accepted.
// vertexCreases is sparse exact source data, not the quantized overlay colors.
export function vertexCreaseScope(live){
  const {object,mesh,ids,revision,epoch,workspace}=live??{}
  if(live?.enabled!==true||live.display!=='edit'||live.mode!=='v'||
     typeof object!=='string'||!object||mesh?.name!==object||mesh.editable!==true||mesh.objectHidden||
     mesh.meshUsers!==1||!index(revision)||!index(epoch)||typeof workspace!=='string'||
     !Array.isArray(mesh.vertices)||!Array.isArray(mesh.vertexCreases)||!Array.isArray(mesh.hidden?.v)||
     !Array.isArray(ids)||!ids.length||ids.length>2000||new Set(ids).size!==ids.length)return null
  const hidden=new Set(mesh.hidden.v)
  for(const i of ids)if(!index(i)||i>=mesh.vertices.length||hidden.has(i))return null
  const known=new Map()
  for(const pair of mesh.vertexCreases){
    if(!Array.isArray(pair)||pair.length!==2||!index(pair[0])||pair[0]>=mesh.vertices.length||
       !unit(pair[1])||known.has(pair[0]))return null
    known.set(pair[0],pair[1])
  }
  return {object,mesh,revision,epoch,workspace,ids:[...ids],values:ids.map(i=>known.get(i)??0)}
}
const sameList=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i])
const same=(a,b)=>!!a&&!!b&&a.object===b.object&&a.mesh===b.mesh&&a.revision===b.revision&&
  a.epoch===b.epoch&&a.workspace===b.workspace&&sameList(a.ids,b.ids)&&sameList(a.values,b.values)

// Must be created in setup() or an effectScope. getLive must read reactive App state.
// edit is the existing App edit(op, payload, object) entry point. No preview writes.
export function useVertexCrease(getLive,edit){
  const live=computed(()=>vertexCreaseScope(getLive()))
  const draft=shallowRef(null),value=ref(null)
  const current=computed(()=>same(draft.value,live.value))
  const valid=computed(()=>current.value&&unit(value.value)&&
    draft.value.values.some(v=>Math.fround(v)!==Math.fround(value.value)))
  function cancel(){draft.value=null;value.value=null}
  watch(live,next=>{if(draft.value&&!same(draft.value,next))cancel()},{flush:'sync'})
  function open(){
    if(draft.value||!live.value)return false
    const d=live.value
    value.value=d.values.every(v=>v===d.values[0])?d.values[0]:null
    draft.value=d;return true
  }
  function setValue(n){if(draft.value)value.value=typeof n==='number'&&Number.isFinite(n)?n:null}
  function apply(){
    if(!valid.value)return false
    const d=draft.value,n=value.value;cancel()
    return edit('vertex_crease',{mode:'v',ids:[...d.ids],value:n},d.object)
  }
  return {get isOpen(){return !!draft.value},get available(){return !!live.value},
    get valid(){return valid.value},get value(){return value.value},
    get count(){return draft.value?.ids.length??0},open,cancel,setValue,apply}
}
