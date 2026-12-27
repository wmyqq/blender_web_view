import test from 'node:test'
import assert from 'node:assert/strict'
import {buildParameterPatch,parameterDraft,shapeEvaluationMatches} from '../../../src/modules/key-02-ui/shape-parameter-contract.mjs'
const rec=(name,relativeKey,isBasis,value=0)=>({name,relativeKey,isBasis,value,sliderMin:0,sliderMax:1,mute:false})
const info={basis:'Rest',active:'Smile',editable:true,useRelative:true,keys:[rec('Rest','Rest',true),rec('Smile','Rest',false,.5),rec('Blink','Smile',false)],block:null}
const d=parameterDraft(info.keys[1])
test('exact sparse native numeric parameters, including Vue number input values',()=>{
 assert.equal(buildParameterPatch(info,d),null)
 assert.deepEqual(buildParameterPatch(info,{...d,value:.75}),{key:'Smile',value:.75})
 assert.deepEqual(buildParameterPatch(info,{...d,sliderMax:'0.25'}),{key:'Smile',sliderMax:.25})
 assert.deepEqual(buildParameterPatch(info,{...d,sliderMin:'-1',sliderMax:'2',value:'1.2',mute:true}),{key:'Smile',sliderMin:-1,sliderMax:2,value:Math.fround(1.2),mute:true})
})
test('invalid names, range, self/cyclic relative reference and no-op refuse',()=>{
 for(const p of [{value:''},{value:true},{value:'1.1'},{sliderMin:'2'},{sliderMax:'0.0001'},{sliderMin:'-11'},
  {relativeKey:'Smile'},{relativeKey:'Blink'},{relativeKey:'Missing'},{key:'Rest'}])assert.equal(buildParameterPatch(info,{...d,...p}),null)
 assert.equal(buildParameterPatch({...info,editable:false},{...d,value:.3}),null)
})
test('relative reference uses actual renamed native Basis identity',()=>{
 assert.deepEqual(buildParameterPatch(info,{...parameterDraft(info.keys[2]),relativeKey:'Rest'}),{key:'Blink',relativeKey:'Rest'})
})
test('evaluated positions require exact revision, name, topology order, and finite original indices',()=>{
 const mesh={name:'Cube',vertices:[[0,0,0],[1,0,0],[1,1,0]],edges:[[0,1],[1,2],[2,0]],faces:[[0,1,2]]}
 const scope={object:'Cube',revision:4}
 const r={object:'Cube',revision:4,positions:[[0,0,0],[1,0,.5],[1,1,0]],edges:mesh.edges,faces:mesh.faces}
 assert.ok(shapeEvaluationMatches(r,scope,mesh))
 for(const p of [{revision:3},{object:'Other'},{positions:[[0,0,0]]},{positions:[[0,0,NaN],[1,0,0],[1,1,0]]},
  {edges:[[1,0],[1,2],[2,0]]},{faces:[[0,2,1]]}])assert.equal(shapeEvaluationMatches({...r,...p},scope,mesh),false)
})
