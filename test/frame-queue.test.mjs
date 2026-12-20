import test from 'node:test'
import assert from 'node:assert/strict'
import {frameQueue} from '../src/frame-queue.js'
const tick=()=>new Promise(resolve=>setImmediate(resolve))
test('rapid forward/backward scrubs apply only most recent valid response',async()=>{
  let revision=8
  const jobs=[],visible=[]
  const q=frameQueue(()=>revision,job=>new Promise(resolve=>jobs.push({job,resolve})),r=>visible.push(r.frame))
  q.submit(70,'Cube');q.submit(10,'Cube');q.submit(30,'Cube')
  assert.deepEqual(jobs.map(x=>x.job.frame),[70])
  jobs[0].resolve(jobs[0].job);await tick()
  assert.deepEqual(visible,[])
  assert.deepEqual(jobs.map(x=>x.job.frame),[70,30])
  jobs[1].resolve(jobs[1].job);await tick()
  assert.deepEqual(visible,[30])
  q.submit(17,'Cube');revision=9
  jobs[2].resolve(jobs[2].job);await tick()
  assert.deepEqual(visible,[30])
  q.submit(30,'Cube');q.invalidate()
  jobs[3].resolve(jobs[3].job);await tick()
  assert.deepEqual(visible,[30])
})
