import {gltfExportFilename} from '../../../src/modules/io-01/gltf-export-ui.mjs'

export const sampleLive=overrides=>({enabled:true,revision:7,epoch:0,workspace:'Layout',objects:['雕塑','Cube'],...overrides})

export function exportBytes(format){
 if(format==='GLB'){
  const json=new TextEncoder().encode('{"asset":{"version":"2.0"}} ')
  const bytes=new Uint8Array(20+json.length), header=new DataView(bytes.buffer)
  header.setUint32(0,0x46546c67,true);header.setUint32(4,2,true);header.setUint32(8,bytes.length,true)
  header.setUint32(12,json.length,true);header.setUint32(16,0x4e4f534a,true);bytes.set(json,20)
  return bytes
 }
 // Stub archive magic only. The backend oracle verifies the complete ZIP and every dependency.
 const bytes=new Uint8Array(48)
 new DataView(bytes.buffer).setUint32(0,0x04034b50,true)
 return bytes
}
export function exportResponse(payload,{status=200,error='Blender fixture rejected export',bytes,headers={}}={}){
 if(status!==200)return new Response(JSON.stringify({error}),{status,headers:{'Content-Type':'application/json',...headers}})
 bytes??=exportBytes(payload.format)
 return new Response(bytes,{status,headers:{
  'Content-Type':payload.format==='GLB'?'model/gltf-binary':'application/zip',
  'Content-Disposition':`attachment; filename="${gltfExportFilename(payload.format,payload.revision)}"`,
  'Content-Length':String(bytes.byteLength),...headers}})
}
export function deferred(){let resolve,reject;const promise=new Promise((r,j)=>{resolve=r;reject=j});return {promise,resolve,reject}}
