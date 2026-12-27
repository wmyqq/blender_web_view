// UI-31 narrow native last-operation adjustment. The journal binds the exact
// selected original edge IDs, object, and input archive to one committed edge
// bevel weight result. A browser can change only the numeric parameter.
const idPattern=/^[0-9a-f-]{36}$/
const validValue=value=>typeof value==='number'&&Number.isFinite(value)&&value>=0&&value<=1
const validObject=name=>typeof name==='string'&&name.length>0&&name.length<=256&&!name.includes('\0')
const validIds=ids=>Array.isArray(ids)&&ids.length>0&&ids.length<=2000&&
 ids.every(i=>Number.isSafeInteger(i)&&i>=0)&&new Set(ids).size===ids.length
const exactKeys=(value,keys)=>!!value&&typeof value==='object'&&!Array.isArray(value)&&
 Object.keys(value).sort().join(',')===keys
const sameIds=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((x,i)=>x===b[i])
export function bevelWeightRedoInput(object,data){
 if(!validObject(object)||!exactKeys(data,'ids,mode,value')||data.mode!=='e'||!validIds(data.ids)||!validValue(data.value))return null
 return {object,ids:[...data.ids],value:data.value}
}
export function verifiedBevelWeightRedo(object,data,result){
 const scope=bevelWeightRedoInput(object,data),m=result?.mesh
 if(!scope||m?.name!==object||!Array.isArray(m.edges)||!sameIds(result.selected,scope.ids)||
    !Array.isArray(m.edgeBevelWeights)||scope.ids.some(i=>i>=m.edges.length||m.hidden?.e?.includes(i)))return null
 const marks=new Map()
 for(const row of m.edgeBevelWeights){
  if(!Array.isArray(row)||row.length!==2||!Number.isSafeInteger(row[0])||row[0]<0||row[0]>=m.edges.length||
     marks.has(row[0])||!validValue(row[1])||row[1]<=0)return null
  marks.set(row[0],row[1])
 }
 if(scope.ids.some(i=>(marks.get(i)??0)!==Math.fround(scope.value)))return null
 return scope
}
export function lastBevelWeightRedo(journal){
 if(journal?.lastEdgeCrease)return null
 const entry=journal?.lastEdgeBevelWeight
 if(!entry||!Array.isArray(journal.entries)||journal.cursor!==journal.entries.length-1||journal.cursor<1||
    !idPattern.test(entry.id)||!idPattern.test(entry.previous)||
    entry.id!==journal.entries[journal.cursor]||entry.previous!==journal.entries[journal.cursor-1]||
    entry.id===entry.previous)return null
 return bevelWeightRedoInput(entry.object,{mode:'e',ids:entry.ids,value:entry.value})
}
export function bevelWeightRedoRequest(journal,raw){
 const scope=lastBevelWeightRedo(journal)
 if(!scope||!exactKeys(raw,'data,object,op,revision')||raw.op!=='adjust_edge_bevel_weight'||
    raw.object!==scope.object||raw.revision!==journal.revision||
    !exactKeys(raw.data,'value')||!validValue(raw.data.value)||Math.fround(raw.data.value)===Math.fround(scope.value))return null
 return {object:scope.object,data:{mode:'e',ids:[...scope.ids],value:raw.data.value}}
}
