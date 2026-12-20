import test from 'node:test'
import assert from 'node:assert/strict'
import {nativeDimensions,printLength,dimensionDraftValues,dimensionDraftToNative} from '../src/native-length.mjs'

test('native dimensions preserve Blender units and convert declared scene length',()=>{
 const raw=[3,.8,6]
 assert.deepEqual(nativeDimensions({raw,system:'METRIC',lengthUnit:'ADAPTIVE',scaleLength:.5}),{raw,values:[1.5,.4,3],unit:'m'})
 assert.deepEqual(nativeDimensions({raw,system:'METRIC',lengthUnit:'CENTIMETERS',scaleLength:.5}),{raw,values:[150,40,300],unit:'cm'})
 assert.deepEqual(nativeDimensions({raw,system:'NONE',scaleLength:.5}),{raw,values:[3,.8,6],unit:'BU'})
 const inch=[.0254,.0508,0]
 assert.deepEqual(nativeDimensions({raw:inch,system:'IMPERIAL',lengthUnit:'INCHES',scaleLength:1}),{raw:inch,values:[1,2,0],unit:'in'})
})
test('invalid dimensions stay unavailable and nonzero tiny parts do not render as zero',()=>{
 assert.equal(nativeDimensions({raw:[1,2,Infinity],system:'METRIC',scaleLength:1}),null)
 assert.equal(nativeDimensions({raw:[1,2,3],system:'METRIC',scaleLength:0}),null)
 assert.equal(printLength(1e-6),'1.000e-6')
 assert.equal(printLength(.8000000119),'0.8')
})

test('readable rounded dimension drafts preserve the exact saved axes not edited',()=>{
 const raw=[3.0015,.800000011920929,6.00075],factor=.5;
 const fields=dimensionDraftValues(raw.map(x=>x*factor));
 assert.deepEqual(fields,[1.501,.4,3]);
 assert.deepEqual(dimensionDraftToNative(raw,fields,fields,factor),raw);
 assert.deepEqual(dimensionDraftToNative(raw,fields,[123.456,.4,3],factor),[246.912,raw[1],raw[2]]);
 assert.notEqual(dimensionDraftValues([1e-7])[0],0);
});
