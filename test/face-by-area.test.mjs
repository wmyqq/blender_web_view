import test from 'node:test'
import assert from 'node:assert/strict'
import {similarFaceArea,similarFaceMetric} from '../src/face-by-area.mjs'
const fixture=()=>{
 const vertices=[],faces=[]
 for(const quad of [
 [[0,0,0],[1,0,0],[1,1,0],[0,1,0]],
 [[2,0,0],[3,0,0],[3,0,1],[2,0,1]],
 [[4,0,0],[4,2,0],[4,2,1],[4,0,1]],
 [[5,0,0],[6,0,0],[6,1,0],[5,1,0]],
 [[7,0,0],[8,0,0],[8,1.02,0],[7,1.02,0]],
 ]){faces.push(quad.map((_,i)=>vertices.length+i));vertices.push(...quad)}
 return {vertices,faces,hidden:{f:[3]},matrix:[2,0,0,900,0,1,0,400,0,0,1,400,0,0,0,1]}
}
test('face-area similarity uses scaled world polygon area, tolerates multiple seeds and skips hidden faces',()=>{
 const m=fixture()
 assert.deepEqual(similarFaceArea(m,[0],0.01),[0,1,2])
 m.matrix[0]=3
 assert.deepEqual(similarFaceArea(m,[0],0.01),[0,1])
 assert.deepEqual(similarFaceArea(m,[0,2],0.1),[0,1,2,4])
 assert.deepEqual(similarFaceArea(m,[0],0),[0,1])
 assert.equal(similarFaceArea(m,[3],0.01),null)
 assert.equal(similarFaceArea(m,[0],''),null)
})

test('world perimeter sums only edges of each original face, not render diagonals',()=>{
 const m=fixture()
 assert.deepEqual(similarFaceMetric(m,[0],0.01,'PERIMETER'),[0,1,2])
 assert.deepEqual(similarFaceMetric(m,[0],0.05,'PERIMETER'),[0,1,2,4])
 m.matrix[0]=3
 assert.deepEqual(similarFaceMetric(m,[0],0.01,'PERIMETER'),[0,1])
 assert.equal(similarFaceMetric(m,[0],0.01,'INVALID'),null)
})
