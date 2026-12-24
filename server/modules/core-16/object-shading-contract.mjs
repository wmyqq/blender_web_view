// CORE-16 default-off native object shading. Strict two-value interface;
// the reversible archive transaction is still the write authority.
export const objectShadingEnabled=env=>env.MODELER_ENABLE_DRAFT_OBJECT_SHADING==='1'&&env.MODELER_DISABLE_OBJECT_SHADING!=='1'
const exact=(x,keys)=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k))
const name=n=>typeof n==='string'&&Buffer.byteLength(n,'utf8')>=1&&Buffer.byteLength(n,'utf8')<=63&&
 [...n].every(c=>{const cp=c.codePointAt(0);return cp>=32&&cp!==127&&(cp<0xd800||cp>0xdfff)})
export function validObjectShadingRequest(raw){
 const d=raw?.data,n=raw?.object
 return exact(raw,['op','object','data','revision'])&&raw.op==='object_shading'&&name(n)&&Number.isSafeInteger(raw.revision)&&raw.revision>=0&&
  exact(d,['mode','selected','smooth','keepSharpEdges'])&&d.mode==='OBJECT'&&Array.isArray(d.selected)&&d.selected.length===1&&d.selected[0]===n&&
  typeof d.smooth==='boolean'&&d.keepSharpEdges===true
}
export function validObjectShadingReceipt(result,raw){
 if(!validObjectShadingRequest(raw))return false
 const receipt=result?.objectShading,mesh=result?.mesh,smooth=raw.data.smooth,count=receipt?.faceCount
 return exact(receipt,['kind','object','smooth','keepSharpEdges','faceCount','smoothBefore','smoothAfter'])&&
  receipt.kind==='OBJECT_SHADING'&&receipt.object===raw.object&&receipt.smooth===smooth&&receipt.keepSharpEdges===true&&
  Number.isSafeInteger(count)&&count>0&&count<=30000&&Number.isSafeInteger(receipt.smoothBefore)&&receipt.smoothBefore>=0&&receipt.smoothBefore<=count&&
  receipt.smoothAfter===(smooth?count:0)&&receipt.smoothBefore!==receipt.smoothAfter&&
  mesh?.name===raw.object&&Array.isArray(mesh.count)&&mesh.count.length===3&&mesh.count[2]===count&&
  exact(mesh.objectShade,['block','faceCount','smoothCount'])&&mesh.objectShade.block===null&&mesh.objectShade.faceCount===count&&mesh.objectShade.smoothCount===receipt.smoothAfter
}
