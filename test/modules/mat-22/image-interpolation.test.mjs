import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {validInterpolationInfo,interpolationCommand,interpolationReceipt} from '../../../src/modules/mat-22/image-interpolation-contract.mjs'
const scope={id:'abc',object:'Cube',revision:4,index:0,fromCount:1,material:'Mat',canWrite:true}
const info={object:scope.object,revision:scope.revision,index:0,fromCount:1,material:'Mat',
 nodeName:'Image Texture',imageName:'tiny.png',asset:'1'.repeat(64),interpolation:'Closest',extension:'REPEAT',projection:'FLAT',editable:true,block:null}
test('MAT22 native sampler contract requires exact scope and old/new values',()=>{
 assert.ok(validInterpolationInfo(info,scope))
 const c=interpolationCommand(scope,info,'Linear');assert.equal(c.fromInterpolation,'Closest');assert.equal(c.asset,info.asset)
 assert.equal(interpolationCommand(scope,info,'Closest'),null)
 assert.equal(interpolationCommand(scope,info,'Cubic'),null)
 assert.equal(interpolationCommand({...scope,canWrite:false},info,'Linear'),null)
 assert.equal(interpolationCommand(scope,{...info,revision:3},'Linear'),null)
 assert.equal(interpolationCommand(scope,{...info,asset:'x'},'Linear'),null)
 const r={mesh:{name:'Cube'},revision:5,imageInterpolation:{...info,interpolation:'Linear'}}
 assert.ok(interpolationReceipt(r,scope,c,info))
 for(const field of ['asset','nodeName','imageName','material','interpolation','extension','projection'])assert.ok(!interpolationReceipt({...r,imageInterpolation:{...r.imageInterpolation,[field]:'bad'}},scope,c,info),field)
 assert.ok(!interpolationReceipt({...r,revision:6},scope,c,info))
})
test('MAT22 real native Blender direct packed sampler and scope guards',()=>{
 const script=fileURLToPath(new URL('./verify_image_interpolation.py',import.meta.url))
 const p=spawnSync(process.env.BLENDER_BIN||'blender',['-b','-Y','--factory-startup','--python-exit-code','13','--python',script],{encoding:'utf8',timeout:45000})
 assert.equal(p.status,0,p.stdout+'\n'+p.stderr);assert.match(p.stdout,/MAT22_NATIVE_PASS/)
})
