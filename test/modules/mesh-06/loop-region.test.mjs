import {readFileSync} from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {loopRegion} from '../../../src/modules/mesh-06/loop-region.mjs'

// Synthetic cages and exact selected edge IDs recorded with Blender 4.3.2
// bpy.ops.mesh.loop_to_region(select_bigger=...) in edge mode.
const cases=JSON.parse(readFileSync(new URL('./native-432.json',import.meta.url)))
for(const {fixture,bigger,mesh,selected,expected} of cases){
  test(fixture+' / bigger='+bigger,()=>{
    const before=JSON.stringify({mesh,selected})
    assert.deepEqual(loopRegion(mesh,selected,bigger),expected)
    assert.equal(JSON.stringify({mesh,selected}),before)
  })
}

const ties=JSON.parse(readFileSync(new URL('./native-432-ties.json',import.meta.url)))
for(const {kind,larger,mesh,selected,expected} of ties){
  test(kind+' / bigger='+larger,()=>{
    assert.deepEqual(loopRegion(mesh,selected,larger),expected)
  })
}
