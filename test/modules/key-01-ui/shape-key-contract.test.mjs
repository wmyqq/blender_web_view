import test from 'node:test'
import assert from 'node:assert/strict'
import {validShapeKeyName,validateShapeKeys,validateShapeKeyReceipt,buildShapeKeyIntent} from '../../../src/modules/key-01-ui/shape-key-contract.mjs'
const rec=(name,relativeKey,isBasis,value=0)=>({name,relativeKey,isBasis,value,sliderMin:0,sliderMax:1,mute:false})
const empty={basis:null,active:null,keys:[],useRelative:true,editable:true,block:null}
const filled={...empty,basis:'Rest',active:'Smile',keys:[rec('Rest','Rest',true),rec('Smile','Rest',false,.4)]}
test('exact native names, UTF-8 byte cap and control rejection',()=>{
 for(const x of ['中文键','A'.repeat(63),'字'.repeat(21),'Basis'])assert.equal(validShapeKeyName(x),true)
 for(const x of ['', ' X','X ','X\u0000','X\ufeff','字'.repeat(22),'x'.repeat(64),42])assert.equal(validShapeKeyName(x),false)
})
test('native basis identity and read-only values are explicit',()=>{
 assert.ok(validateShapeKeys(empty));assert.ok(validateShapeKeys(filled))
 assert.equal(validateShapeKeys({...filled,basis:'Basis'}),false)
 assert.equal(validateShapeKeys({...filled,keys:[filled.keys[0],{...filled.keys[1],relativeKey:'Absent'}]}),false)
 assert.ok(validateShapeKeys({...filled,editable:false,block:'absolute',useRelative:false}))
})
test('name operations only with native edit permission and explicit existing key',()=>{
 assert.deepEqual(buildShapeKeyIntent(empty,{action:'create',name:'Smile'}),{op:'shape_key_create',data:{name:'Smile'}})
 assert.deepEqual(buildShapeKeyIntent(filled,{action:'rename',name:'Rest2',key:'Rest'}),{op:'shape_key_rename',data:{key:'Rest',newName:'Rest2'}})
 for(const d of [{action:'create',name:'Smile'},{action:'rename',key:'Rest',name:'Rest'},{action:'rename',key:'Absent',name:'New'}])assert.equal(buildShapeKeyIntent(filled,d),null)
 assert.equal(buildShapeKeyIntent({...empty,editable:false},{action:'create',name:'Basis'}),null)
})
test('native receipt requires exact next revision/object and name',()=>{
 const scope={revision:1,object:'Cube'}
 const reply={revision:2,mesh:{name:'Cube'},shapeKeys:filled}
 assert.ok(validateShapeKeyReceipt(reply,scope,'shape_key_create',{name:'Smile'}))
 assert.ok(validateShapeKeyReceipt(reply,scope,'shape_key_rename',{key:'Basis',newName:'Rest'}))
 for(const r of [{...reply,revision:3},{...reply,mesh:{name:'Other'}},{...reply,shapeKeys:empty}])
  assert.equal(validateShapeKeyReceipt(r,scope,'shape_key_create',{name:'Smile'}),false)
})
