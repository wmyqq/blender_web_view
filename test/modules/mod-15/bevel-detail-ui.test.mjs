import assert from 'node:assert/strict'
import test from 'node:test'
import {bevelDetailDraft,bevelDetailPatch} from '../../../src/modules/mod-15/bevel-detail.mjs'

const superellipse={profileType:'SUPERELLIPSE',profile:Math.fround(.37),
  hardenNormals:false,markSeam:true,markSharp:false}
const draft=(bevel,changes={})=>({...bevelDetailDraft(bevel),...changes})

test('Bevel profile draft shows a short native-equivalent value and writes only distinct valid native floats',()=>{
  assert.equal(bevelDetailDraft(superellipse).profile,.37)
  assert.deepEqual(bevelDetailPatch(superellipse,draft(superellipse)),{})
  assert.deepEqual(bevelDetailPatch(superellipse,draft(superellipse,{profile:.37000000001,segments:2})),{})
  for (const profile of [-.01,1.01,Infinity,NaN,'0.25',null]) {
    assert.deepEqual(bevelDetailPatch(superellipse,draft(superellipse,{profile})),{})
  }
  for (const profile of [0,.23,1]) {
    assert.deepEqual(bevelDetailPatch(superellipse,draft(superellipse,{profile})),{profile})
  }
})

test('Bevel detail draft retains a custom curve and transmits only explicit boolean changes',()=>{
  const custom={...superellipse,profileType:'CUSTOM'}
  assert.equal(bevelDetailDraft(custom).profile,null)
  assert.deepEqual(bevelDetailPatch(custom,draft(custom,{profile:.9,hardenNormals:true,markSeam:false,
    markSharp:true,affect:'EDGES',width:.05})),{hardenNormals:true,markSeam:false,markSharp:true})
  assert.deepEqual(bevelDetailPatch(custom,draft(custom,{hardenNormals:1,markSeam:'false',markSharp:null})),{})
  assert.deepEqual(bevelDetailPatch({},draft({},{profile:.9,hardenNormals:true})),{})
})

test('Bevel detail omits edge-marking changes only when the draft scope is vertices',()=>{
  const changes={profile:0,hardenNormals:true,markSeam:false,markSharp:true}
  assert.deepEqual(bevelDetailPatch({...superellipse,affect:'EDGES'},draft(superellipse,{...changes,
    affect:'VERTICES'})),{profile:0,hardenNormals:true})
  assert.deepEqual(bevelDetailPatch({...superellipse,affect:'VERTICES'},draft(superellipse,{...changes,
    affect:'EDGES'})),changes)
})
