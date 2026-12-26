import {test} from 'node:test'
import assert from 'node:assert/strict'
import {objectMirrorAvailable,applyObjectMirrorQuery} from '../../../src/object-select-mirror.mjs'
const row=(name,kind='MESH',visibleInView=true,selectableInView=visibleInView)=>({name,kind,visibleInView,selectableInView})
const objects=[row('Arm.L'),row('Arm.R'),row('Body.001'),row('Body'),row('Center'),row('Hidden','MESH',false),row('Locked','MESH',true,false),row('Curve','CURVE')]
const visible=['Arm.L','Arm.R','Body.001','Body','Center','Locked','Curve']
const current={active:'Arm.R',selected:['Arm.R','Arm.L','Hidden','Body.001','Center']}
const draft={revision:2,selected:[...current.selected],extend:false}
const steps=[{source:'Arm.L',flipped:'Arm.R',target:'Arm.R'},{source:'Arm.R',flipped:'Arm.L',target:'Arm.L'},
  {source:'Body.001',flipped:'Body',target:'Body'},{source:'Center',flipped:'Center',target:null}]
const result={...draft,visible,steps}
test('default applies native ordered initial-seed operations, not a simultaneous swap',()=>{
 assert.deepEqual(applyObjectMirrorQuery(current,objects,draft,result),{active:'Arm.R',selected:['Hidden','Arm.L','Body']})
 assert.deepEqual(applyObjectMirrorQuery(current,objects,{...draft,extend:true},{...result,extend:true}),
   {active:'Arm.R',selected:['Arm.R','Arm.L','Hidden','Body.001','Center','Body']})
})
test('native source scope is visible supported selected only; long name and locked seed refuse',()=>{
 assert.ok(objectMirrorAvailable(current,objects))
 assert.equal(objectMirrorAvailable({selected:['Hidden'],active:'Hidden'},objects),false)
 assert.equal(objectMirrorAvailable({selected:['Locked'],active:'Locked'},objects),false)
 assert.equal(objectMirrorAvailable({selected:['Curve'],active:'Curve'},objects),false)
 const name='甲'.repeat(21)
 assert.equal(objectMirrorAvailable({selected:[name],active:name},[row(name)]),false)
})
test('reject malformed or stale steps, wrong order, unsupported target, omitted visible domain',()=>{
 for(const patch of [{revision:3},{extend:true},{selected:['Arm.L']},{visible:['Arm.L','Arm.R']},
   {steps:[...steps].reverse()},{steps:steps.slice(1)},{steps:[{...steps[0],target:'Locked',flipped:'Locked'},...steps.slice(1)]},
   {steps:[{...steps[0],target:'Curve',flipped:'Curve'},...steps.slice(1)]},
   {steps:[{...steps[0],target:'Hidden',flipped:'Hidden'},...steps.slice(1)]},
   {steps:[{...steps[0],target:'Arm.L',flipped:'Arm.L'},...steps.slice(1)]}])
   assert.equal(applyObjectMirrorQuery(current,objects,draft,{...result,...patch}),null,JSON.stringify(patch))
})
