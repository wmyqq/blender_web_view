import test from 'node:test'
import assert from 'node:assert/strict'
import {screenUvPinDots} from '../../../src/modules/uv-01/uv-pins.mjs'
import {projectUv} from '../../../src/modules/uv-01/uv-view.mjs'
import {screenUvPinDotsOptimized} from '../../../src/modules/uv-10/uv-pin-project.mjs'

const base={width:1279.5,height:719.75,u:-.35,v:1.2,scale:1075.3}
const original=(corners,view)=>screenUvPinDots(corners,view,projectUv)
const compare=(corners,view)=>assert.deepEqual(screenUvPinDotsOptimized(corners,view),original(corners,view))

test('exact same projected doubles and first-real-anchor ordering across typical/tiny/8K/large-fallback viewports',()=>{
  let seed=222
  const rand=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/2**32}
  const corners=Array.from({length:20_000},()=>[rand()*12-6,rand()*12-6])
  for(const view of [base,{...base,width:31,height:22}, {...base,width:7680,height:4320},
    {...base,width:8192,height:8192,scale:1820},{...base,width:12000,height:10000,scale:1320},
    {...base,width:320,height:240,scale:100,u:0,v:0}]){
    compare(corners,view)
    compare(corners.slice(0,12),view)
  }
})
test('all visible overlaps coalesce, yet counted selected corner input is not mutated',()=>{
  const corners=Object.freeze(Array.from({length:120_000},(_,i)=>Object.freeze([-.35+(i%16)/300_000,1.2])))
  const dots=screenUvPinDotsOptimized(corners,base)
  compare(corners,base)
  assert.equal(dots.length,1)
  assert.equal(corners.length,120_000)
  assert.deepEqual(dots[0],projectUv(base,...corners[0]))
})
test('retains UV transform offset, 4px transitions, strictly clips beyond -3.5/size+3.5',()=>{
  const view={width:32,height:24,u:4,v:-2,scale:1}
  const fromScreen=([x,y])=>[view.u+(x-view.width/2),view.v-(y-view.height/2)]
  const points=[[-3.5,0],[-3.5000001,0],[0,0],[3.999,0],[4,0],[35.5,24],[35.5000001,24],
    [0,-3.5],[0,-3.5000001],[0,27.5],[0,27.5000001]]
  const corners=points.map(fromScreen)
  const expected=[[-3.5,0],[0,0],[4,0],[35.5,24],[0,-3.5],[0,27.5]]
  compare(corners,view)
  assert.deepEqual(screenUvPinDotsOptimized(corners,view),expected)
  compare(Array(64).fill(corners).flat(),view) // typed path
  assert.deepEqual(screenUvPinDotsOptimized([[Infinity,4],[3,NaN]],view),[])
  assert.deepEqual(screenUvPinDotsOptimized(corners,{...view,width:Infinity}),[])
  assert.deepEqual(screenUvPinDotsOptimized(corners,{...view,height:0}),[])
})
test('safe sparse keys when a physically implausible viewport would overflow integer keys',()=>{
  const view={width:16_000_000_000,height:12_000_000_000,u:0,v:0,scale:1}
  const corners=[[0,0],[4,0],[8,0],[4,0],[0,4],[0,8]]
  const centers=corners.filter((_,i)=>i!==3).map(pair=>projectUv(view,...pair))
  assert.deepEqual(screenUvPinDotsOptimized(corners,view),centers)
})
