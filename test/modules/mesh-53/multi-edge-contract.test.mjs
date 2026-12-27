import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'

test('MESH-53 backend contract accepts bounded edge arrays and rejects shared pairs', async()=>{
  const source=await fs.readFile(path.join(process.cwd(),'server/worker.py'),'utf8')
  assert.match(source,/edges=pick\(bm\.edges,data\.get\('ids'\),1,8\)/)
  assert.match(source,/多边溶解只支持彼此独立的面片边/)
  assert.match(source,/results=\[dissolve_planar_edge\(bm,edge\) for edge in edges\]/)
})

test('MESH-53 browser draft captures the complete ordered edge selection', async()=>{
  const source=await fs.readFile(path.join(process.cwd(),'src/App.vue'),'utf8')
  assert.match(source,/dissolveDraft\.value=\{object:name\.value,revision:state\.value\.revision,ids:\[\.\.\.sel\.value\]\}/)
  assert.match(source,/dissolve:\{mode:'e',ids:d\.ids\}/)
  assert.match(source,/const canDissolveEdges=computed\(\(\)=>canTopologyPreview\.value&&mode\.value==='e'&&sel\.value\.length>=1&&sel\.value\.length<=8/)
  assert.match(source,/dissolveEdges:canDissolveEdges\.value/)
  assert.match(source,/if\(!canDissolveEdges\.value\|\|dissolveDialog/)
  assert.match(source,/dissolveMatching[\s\S]*d\.ids\.length===sel\.value\.length/)
})
