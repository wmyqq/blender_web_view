export const RECEIPT_ID='79cdb21c-6119-49c7-a5b4-2fba50371a93'
export const receipt=(revision=7,angle=5)=>({
 id:RECEIPT_ID,operation:'limited_dissolve',object:'网格 Cube',params:{angle},
 fields:[{key:'angle',type:'number',label:'最大角度',min:0,max:180,step:1,unit:'°'}],revision
})
export const liveState=(revision=7,angle=5)=>({
 enabled:true,available:true,revision,documentEpoch:8,workspace:'Layout',object:'网格 Cube',lastOperation:receipt(revision,angle)
})
export const deferral=()=>{let resolve,reject;const promise=new Promise((ok,err)=>{resolve=ok;reject=err});return {promise,resolve,reject}}
