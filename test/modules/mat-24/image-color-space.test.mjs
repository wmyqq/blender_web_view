import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {validColorSpaceInfo,colorSpaceCommand,colorSpaceReceipt} from '../../../src/modules/mat-24/image-color-space-contract.mjs'
const scope={id:'abc',object:'Cube',revision:4,index:0,fromCount:1,material:'Mat',canWrite:true}
const info={object:scope.object,revision:scope.revision,index:0,fromCount:1,material:'Mat',
 nodeName:'Image Texture',imageName:'tiny.png',asset:'1'.repeat(64),interpolation:'Closest',extension:'REPEAT',projection:'FLAT',colorSpace:'sRGB',imageUsers:1,editable:true,block:null}
test('MAT24 native sampler contract requires exact scope and old/new values',()=>{
 assert.ok(validColorSpaceInfo(info,scope))
 assert.equal(colorSpaceCommand(scope,{...info,imageUsers:2},'Non-Color'),null)
 const c=colorSpaceCommand(scope,info,'Non-Color');assert.equal(c.fromColorSpace,'sRGB');assert.equal(c.asset,info.asset)
 assert.equal(colorSpaceCommand(scope,info,'sRGB'),null)
 assert.equal(colorSpaceCommand(scope,info,'Linear Rec.709'),null)
 assert.equal(colorSpaceCommand({...scope,canWrite:false},info,'Non-Color'),null)
 assert.equal(colorSpaceCommand(scope,{...info,revision:3},'Non-Color'),null)
 assert.equal(colorSpaceCommand(scope,{...info,asset:'x'},'Non-Color'),null)
 const r={mesh:{name:'Cube'},revision:5,imageColorSpace:{...info,colorSpace:'Non-Color'}}
 assert.ok(colorSpaceReceipt(r,scope,c,info))
 for(const field of ['asset','nodeName','imageName','material','interpolation','extension','projection','colorSpace','imageUsers'])assert.ok(!colorSpaceReceipt({...r,imageColorSpace:{...r.imageColorSpace,[field]:'bad'}},scope,c,info),field)
 assert.ok(!colorSpaceReceipt({...r,revision:6},scope,c,info))
})
test('MAT24 real native Blender direct packed sampler and scope guards',()=>{
 const script=fileURLToPath(new URL('./verify_image_color_space.py',import.meta.url))
 const p=spawnSync(process.env.BLENDER_BIN||'blender',['-b','-Y','--factory-startup','--python-exit-code','13','--python',script],{encoding:'utf8',timeout:45000})
 assert.equal(p.status,0,p.stdout+'\n'+p.stderr);assert.match(p.stdout,/MAT24_NATIVE_PASS/)
})
