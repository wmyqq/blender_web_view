import test from 'node:test'
import assert from 'node:assert/strict'
import {validateTextureInfo,validateTextureStage,validateTextureReceipt,packedTextureUrl} from '../../../src/modules/mat-21-ui/base-color-texture-contract.mjs'
const scope={revision:1,object:'Cube',index:0,fromCount:1,material:'Mat'}
const d={name:'x.png',mime:'image/png',width:3,height:2,file:{size:100}}
const tex={nodeName:'Image Texture',imageName:'x.png',source:'FILE',packed:true,dimensions:[3,2],format:'PNG',mime:'image/png',colorSpace:'sRGB',packedPath:'//textures/base-color-'+'a'.repeat(64)+'.png'}
test('native info requires exact slot/active object and version, not arbitrary node URL',()=>{
 const r={...scope,editable:true,block:null,baseColorLinked:true,texture:tex}
 assert.ok(validateTextureInfo(r,scope));assert.equal(validateTextureInfo({...r,index:1},scope),false)
 assert.equal(validateTextureInfo({...r,revision:2},scope),false)
 assert.equal(validateTextureInfo({...r,texture:'https://example.com'},scope),false)
})
test('staging and receipt prove original target, dimensions, native sRGB packed path',()=>{
 const stage={...scope,uploadId:'a'.repeat(48),size:100,filename:'x.png',format:'PNG',dimensions:[3,2]}
 assert.ok(validateTextureStage(stage,scope,d));assert.equal(validateTextureStage({...stage,material:'Other'},scope,d),false)
 const r={revision:2,mesh:{name:'Cube'},baseColorTexture:{...scope,baseColorLinked:true,texture:tex}}
 assert.ok(validateTextureReceipt(r,scope,d))
 assert.equal(validateTextureReceipt({...r,baseColorTexture:{...scope,baseColorLinked:true,texture:{...tex,packedPath:'C:/secret'}}},scope,d),false)
})
test('thumbnail only bounded validated packed data, no external URL or stale scope',()=>{
 const info={...scope,texture:tex}
 assert.equal(packedTextureUrl({...scope,mime:'image/png',imageBase64:'YWJjZGVm'},scope,info),'data:image/png;base64,YWJjZGVm')
 assert.equal(packedTextureUrl({...scope,mime:'image/svg+xml',imageBase64:'YWJjZGVm'},scope,info),null)
 assert.equal(packedTextureUrl({...scope,revision:2,mime:'image/png',imageBase64:'YWJjZGVm'},scope,info),null)
 assert.equal(packedTextureUrl({...scope,mime:'image/png',imageBase64:'https://example.com'},scope,info),null)
})
