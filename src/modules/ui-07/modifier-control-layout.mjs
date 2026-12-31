/** Display arrangement only. Capability, writes and preview remain with the
 * original modifier panels and their existing native guards. */
const legacyOrder=Object.freeze(['BOOLEAN','MIRROR','ARRAY','BEVEL','DECIMATE','EDGE_SPLIT','SCREW','SOLIDIFY','SUBSURF','TRIANGULATE','WELD'])
const supported=new Set(legacyOrder)
export function partitionModifierPanels(stack){
 const existing=[]
 if(Array.isArray(stack))for(const m of stack){
  if(supported.has(m?.kind)&&!existing.includes(m.kind))existing.push(m.kind)
 }
 return {existing,more:legacyOrder.filter(kind=>!existing.includes(kind))}
}
export function missingModifierPanel(stack,kind){
 return supported.has(kind)&&!partitionModifierPanels(stack).existing.includes(kind)
}
