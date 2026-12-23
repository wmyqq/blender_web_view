import assert from 'node:assert/strict'
import {performance} from 'node:perf_hooks'
import os from 'node:os'
import {screenUvPinDots} from '../../../src/modules/uv-01/uv-pins.mjs'
import {projectUv} from '../../../src/modules/uv-01/uv-view.mjs'
import {screenUvPinDotsOptimized} from '../../../src/modules/uv-10/uv-pin-project.mjs'

const rows=120_000, warm=16, measured=64
const baseline=(corners,view)=>screenUvPinDots(corners,view,projectUv)
const methods=[baseline,screenUvPinDotsOptimized]
const rank=(sorted,p)=>sorted[Math.ceil(p*sorted.length)-1].toFixed(2)
const timed=(fn,corners,view,log)=>{
  const a=performance.now()
  const result=fn(corners,view)
  log?.push(performance.now()-a)
  return result.length
}

console.log(process.version,os.cpus()[0]?.model,
  'N='+rows+', '+warm+' warm-ups, '+measured+' paired alternating samples; helper only, no Canvas/Path2D/FPS.')
for(const [width,height] of [[320,180],[1280,720],[3840,2160],[8192,8192]]){
  const view={width,height,u:-.11,v:1.25,scale:height*.8}
  let seed=42
  const rand=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/2**32}
  const visible=Array.from({length:rows},()=>[view.u+(rand()-.5)*width/view.scale,view.v+(rand()-.5)*height/view.scale])
  const collapsed=Array.from({length:rows},(_,i)=>[view.u+(i%12)/160_000,view.v])
  const offscreen=visible.map(([u,v],i)=>i%20===0?[u,v]:[u+50,v])
  for(const [label,corners] of [['uniform-visible',visible],['one-cell',collapsed],['5%-visible',offscreen]]){
    assert.deepEqual(methods[1](corners,view),methods[0](corners,view))
    for(let i=0;i<warm;i++){
      timed(methods[i%2],corners,view);timed(methods[1-i%2],corners,view)
    }
    const times=[[],[]], count=[]
    for(let i=0;i<measured;i++){
      const a=i%2
      count[a]=timed(methods[a],corners,view,times[a])
      count[1-a]=timed(methods[1-a],corners,view,times[1-a])
    }
    times.forEach(t=>t.sort((a,b)=>a-b))
    console.log(width+'×'+height,label,count[0], 'old P50/P95',rank(times[0],.5),rank(times[0],.95),
      'new P50/P95',rank(times[1],.5),rank(times[1],.95),'ms')
  }
}
