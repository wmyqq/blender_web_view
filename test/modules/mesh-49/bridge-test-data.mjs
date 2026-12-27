import fixtures from './bridge-ui-fixtures.json' with {type:'json'}

const geometryCount=g=>['vertices','edges','faces'].map(key=>g[key].length)
const snakeToCamel=key=>key.replace(/_([a-z])/g,(_,c)=>c.toUpperCase())

export function nativeFixture(name){
 const {mode,ids,options,before,after,selectedDomains}=structuredClone(fixtures[name])
 const object='Samples',mesh={...before,name:object,count:geometryCount(before),bridgeEdgeLoopsBlock:null}
 const draft=Object.fromEntries(Object.entries(options).map(([k,v])=>[snakeToCamel(k),typeof v==='number'?String(v):v]))
 const live={object,mesh,mode,ids:[...ids].reverse(),enabled:true,revision:7,epoch:0,generation:0,workspace:'layout'}
 const geometry={...after,name:object,count:geometryCount(after),bridgeEdgeLoopsBlock:null}
 const operation={...after,object,kind:'BRIDGE_EDGE_LOOPS',sourceIds:ids,mode,
  options:Object.fromEntries(Object.entries(options).map(([k,v])=>[snakeToCamel(k),v])),
  before:mesh.count,after:geometry.count,selectedDomains,selected:selectedDomains[mode],signature:'6a'.repeat(32)}
 function preview(revision,sequence){
  return structuredClone({...operation,revision,sequence,proof:'ab'.repeat(32)})
 }
 function receipt(revision){
  return {bridgeEdgeLoops:{...structuredClone(operation),previewSignature:operation.signature},mesh:structuredClone(geometry),selected:[...operation.selected],revision}
 }
 return {draft,live,preview,receipt}
}
