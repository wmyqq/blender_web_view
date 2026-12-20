import {test} from 'node:test'
import assert from 'node:assert/strict'
import {blenderReference,blenderSourceLink,runtimeSummary,runtimeBuildSummary} from '../src/release-meta.mjs'
test('reference commit is not presented as backend version or as offline compatibility evidence',()=>{
  assert.match(blenderSourceLink,/^https:\/\/github\.com\/blender\/blender\/tree\/[0-9a-f]{40}$/)
  assert.equal(blenderReference.version,'4.3.2')
  assert.match(runtimeSummary(' 4.3.2 ',true).label,/一致/)
  assert.match(runtimeSummary('5.3.0',true).label,/未验证/)
  assert.match(runtimeSummary('4.3.2',false).label,/未连接/)
  assert.equal(runtimeSummary('',true).version,null)
})
test('runtime build identity distinguishes unknown, short prefix, full match and mismatch',()=>{
  const commit=blenderReference.commit
  assert.match(runtimeBuildSummary(null,true).label,/未报告/)
  assert.match(runtimeBuildSummary('Unknown',true).label,/未报告/)
  assert.match(runtimeBuildSummary(commit,false).label,/未连接/)
  assert.match(runtimeBuildSummary(commit.slice(0,7),true).label,/过短/)
  assert.match(runtimeBuildSummary(commit.slice(0,12),true).label,/未核实完整/)
  assert.match(runtimeBuildSummary(commit.toUpperCase(),true).label,/自报提交与对照源码一致/)
  assert.match(runtimeBuildSummary('f'.repeat(40),true).label,/不同/)
})
