import {meshFormatExportFilename} from '../../../src/modules/io-02/mesh-format-export-ui.mjs'

export const sampleLive=overrides=>({enabled:true,revision:7,epoch:0,workspace:'Layout',objects:['雕塑','Cube'],...overrides})

export function exportBytes(format){
 const bytes=new Uint8Array(64),header=new DataView(bytes.buffer)
 if(format==='FBX'){
  bytes.set(new TextEncoder().encode('Kaydara FBX Binary  \0\x1a\0'),0)
  header.setUint32(23,7400,true)
 }else header.setUint32(0,0x04034b50,true)
 // Synthetic transfer fixture; independent native oracle verifies full geometry/archive.
 return bytes
}
export function exportResponse(payload,{status=200,error='Blender fixture rejected export',bytes,headers={}}={}){
 if(status!==200)return new Response(JSON.stringify({error}),{status,headers:{'Content-Type':'application/json',...headers}})
 bytes??=exportBytes(payload.format)
 return new Response(bytes,{status,headers:{
  'Content-Type':payload.format==='OBJ'?'application/zip':'application/octet-stream',
  'Content-Disposition':`attachment; filename="${meshFormatExportFilename(payload.format,payload.revision)}"`,
  'Content-Length':String(bytes.byteLength),...headers}})
}
export function deferred(){let resolve,reject;const promise=new Promise((r,j)=>{resolve=r;reject=j});return {promise,resolve,reject}}
