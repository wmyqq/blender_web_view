import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {validExtensionInfo,extensionCommand,extensionReceipt} from '../../../src/modules/mat-23/image-extension-contract.mjs'
const scope={id:'abc',object:'Cube',revision:4,index:0,fromCount:1,material:'Mat',canWrite:true}
const info={object:scope.object,revision:scope.revision,index:0,fromCount:1,material:'Mat',
 nodeName:'Image Texture',imageName:'tiny.png',asset:'1'.repeat(64),interpolation:'Closest',extension:'REPEAT',projection:'FLAT',editable:true,block:null}
test('MAT23 native sampler contract requires exact scope and old/new values',()=>{
 assert.ok(validExtensionInfo(info,scope))
 const c=extensionCommand(scope,info,'EXTEND');assert.equal(c.fromExtension,'REPEAT');assert.equal(c.asset,info.asset)
 assert.equal(extensionCommand(scope,info,'REPEAT'),null)
 assert.equal(extensionCommand(scope,info,'CLIP'),null)
 assert.equal(extensionCommand({...scope,canWrite:false},info,'EXTEND'),null)
 assert.equal(extensionCommand(scope,{...info,revision:3},'MIRROR'),null)
 assert.equal(extensionCommand(scope,{...info,asset:'x'},'EXTEND'),null)
 const r={mesh:{name:'Cube'},revision:5,imageExtension:{...info,extension:'EXTEND'}}
 assert.ok(extensionReceipt(r,scope,c,info))
 for(const field of ['asset','nodeName','imageName','material','interpolation','extension','projection'])assert.ok(!extensionReceipt({...r,imageExtension:{...r.imageExtension,[field]:'bad'}},scope,c,info),field)
 assert.ok(!extensionReceipt({...r,revision:6},scope,c,info))
})
test('MAT23 real native Blender direct packed sampler and scope guards',()=>{
 const script=fileURLToPath(new URL('./verify_image_extension.py',import.meta.url))
 const p=spawnSync(process.env.BLENDER_BIN||'blender',['-b','-Y','--factory-startup','--python-exit-code','13','--python',script],{encoding:'utf8',timeout:45000})
 assert.equal(p.status,0,p.stdout+'\n'+p.stderr);assert.match(p.stdout,/MAT23_NATIVE_PASS/)
})
