import {test} from 'node:test';
import assert from 'node:assert/strict';
import {
  BufferGeometry,Float32BufferAttribute,Group,LineSegments,Mesh,Vector3
} from 'three';
import {encodeMeshBuffers,decodeMeshBuffers} from '../../../src/modules/sync-03/mesh-buffer.mjs';
import {
  applyBlenderWorldMatrix,createGeometryAdapter
} from '../../../src/modules/view-03/geometry-adapter.mjs';

const faceLayout={
  positions:[0,0,0,2,0,0,0,2,0,2,2,0],
  edges:[0,1,1,3,3,2,2,0,1,2],
  polygonIndices:[0,1,2,2,1,3],
  polygonOffsets:[0,3,6]
};
const f32=Float32Array.from.bind(Float32Array);
const u32=Uint32Array.from.bind(Uint32Array);

function base() {
  const packet=encodeMeshBuffers({meshId:'cage',topologyRev:9,positionRev:20,...faceLayout});
  return {kind:'base',...decodeMeshBuffers(packet)};
}
function evaluated() {
  // Six display vertices for two triangles: base vertices 1 and 2 are split
  // across a UV seam, so the second triangle has separate UVs for those points.
  return {kind:'evaluated',meshId:'display',topologyRev:4,layoutRev:6,positionRev:12,
    positions:f32([0,0,0,2,0,0,0,2,0,0,2,0,2,0,0,2,2,0]),
    triangles:u32([0,1,2,3,4,5]),
    uvs:f32([0,0,1,0,0,1,.25,1,.75,0,1,1]),
    materials:u32([0,2])
  };
}
function update(state,ranges,extra={}) {
  return {meshId:state.meshId,topologyRev:state.topologyRev,layoutRev:state.layoutRev,
    positionRev:state.positionRev+1,ranges,...extra};
}
function rectangle(geometry) {
  return [geometry.boundingBox.min.toArray(),geometry.boundingBox.max.toArray()];
}
function positions(geometry) {
  return [...geometry.getAttribute('position').array];
}
function close(actual,expected) {
  assert.equal(actual.length,expected.length);
  for (let i=0;i<actual.length;i++)
    assert.ok(Math.abs(actual[i]-expected[i])<1e-9,`component ${i}: ${actual[i]} != ${expected[i]}`);
}

test('decoded SYNC-03 cage uses edge indices and keeps index and position attributes through dirty updates',()=>{
  const placeholder=new BufferGeometry();
  const target=new LineSegments(placeholder);
  const adapter=createGeometryAdapter({target});
  let originalDisposals=0;
  placeholder.addEventListener('dispose',()=>originalDisposals++);
  const initial=adapter.replace(base());
  const {geometry}=initial;
  assert.ok(geometry instanceof BufferGeometry);
  assert.strictEqual(target.geometry,geometry);
  const index=geometry.getIndex(),position=geometry.getAttribute('position');
  const indexBytes=index.array;
  const positionBytes=position.array;
  const indexVersion=index.version,positionVersion=position.version;
  assert.deepEqual([...indexBytes],faceLayout.edges);
  assert.deepEqual([...initial.polygonIndices],faceLayout.polygonIndices);
  assert.deepEqual([...initial.polygonOffsets],faceLayout.polygonOffsets);
  assert.deepEqual(rectangle(geometry),[[0,0,0],[2,2,0]]);
  const first=adapter.updatePositions(update(initial,[{start:0,positions:f32([-3,0,0])}]));
  const second=adapter.updatePositions(update(first,[{start:2,positions:f32([0,5,1])}]));
  assert.equal(second.positionRev,22);
  assert.strictEqual(geometry,second.geometry);
  assert.strictEqual(index,geometry.getIndex());
  assert.strictEqual(index.array,indexBytes);
  assert.equal(index.version,indexVersion);
  assert.strictEqual(position,geometry.getAttribute('position'));
  assert.strictEqual(position.array,positionBytes);
  assert.equal(position.version,positionVersion+2);
  assert.deepEqual(positions(geometry),[-3,0,0,2,0,0,0,5,1,2,2,0]);
  assert.deepEqual(rectangle(geometry),[[-3,0,0],[2,5,1]]);
  assert.ok(geometry.boundingSphere.radius>0);
  // No renderer has consumed these ranges yet. Both edits must be pending.
  const scalars=new Set();
  for (const {start,count} of position.updateRanges)
    for (let i=start;i<start+count;i++) scalars.add(i);
  assert.deepEqual([...scalars].sort((a,b)=>a-b),[0,1,2,6,7,8]);
  adapter.dispose();
  assert.strictEqual(target.geometry,placeholder);
  assert.equal(originalDisposals,0);
  placeholder.dispose();
});

test('a stale or partly invalid dirty update cannot mutate the existing geometry',()=>{
  const adapter=createGeometryAdapter();
  const initial=adapter.replace(base());
  const {geometry}=initial;
  const position=geometry.getAttribute('position');
  const before={version:position.version,ranges:position.updateRanges.slice(),coords:positions(geometry),bounds:rectangle(geometry)};
  const valid={start:0,positions:f32([-3,0,0])};
  for (const invalid of [
    update(initial,[valid],{positionRev:initial.positionRev}),
    update(initial,[valid],{layoutRev:initial.layoutRev+1}),
    update(initial,[valid],{topologyRev:initial.topologyRev+1}),
    update(initial,[valid,{start:4,positions:f32([0,0,0])}]),
    update(initial,[valid,{start:0,positions:f32([9,9,9])}])
  ]) {
    assert.throws(()=>adapter.updatePositions(invalid));
    assert.strictEqual(adapter.getState().geometry,geometry);
    assert.equal(adapter.getState().positionRev,initial.positionRev);
    assert.equal(position.version,before.version);
    assert.deepEqual(position.updateRanges,before.ranges);
    assert.deepEqual(positions(geometry),before.coords);
    assert.deepEqual(rectangle(geometry),before.bounds);
  }
  adapter.dispose();
});

test('evaluated position updates refresh computed normals without changing indices or seam UVs',()=>{
  const adapter=createGeometryAdapter();
  const state=adapter.replace(evaluated());
  const {geometry}=state;
  const index=geometry.getIndex(),uv=geometry.getAttribute('uv');
  assert.deepEqual([...geometry.getAttribute('normal').array.subarray(0,3)],[0,0,1]);
  const oldUV=[...uv.array];
  const next=adapter.updatePositions(update(state,[{start:0,positions:f32([0,0,1])}]));
  assert.strictEqual(next.geometry,geometry);
  assert.strictEqual(geometry.getIndex(),index);
  assert.strictEqual(geometry.getAttribute('uv'),uv);
  assert.deepEqual([...uv.array],oldUV);
  const normal=[...geometry.getAttribute('normal').array.subarray(0,3)];
  assert.ok(normal[0]>.3 && normal[1]>.3 && normal[2]>.7,`updated normal: ${normal}`);
  assert.deepEqual([...geometry.getAttribute('normal').array.subarray(9,12)],[0,0,1]);
  adapter.dispose();
});

test('same-count seam remap requires a new layout epoch and publishes it before releasing old geometry',()=>{
  const target=new Mesh();
  const adapter=createGeometryAdapter({target});
  const initialLayout=evaluated();
  const initial=adapter.replace(initialLayout);
  const old=initial.geometry;
  const oldUV=[...old.getAttribute('uv').array],oldIndex=[...old.getIndex().array];
  let released=0,activeAtRelease;
  old.addEventListener('dispose',()=>{
    released++;
    activeAtRelease={target:target.geometry,adapter:adapter.getState().geometry};
  });
  const remap={...initialLayout,layoutRev:7,
    positions:f32([2,0,0,0,2,0,0,0,0,2,0,0,2,2,0,0,2,0]),
    triangles:u32([2,0,1,5,3,4]),uvs:f32([1,0,0,1,0,0,.6,0,1,1,.4,1]),
    materials:u32([3,1])
  };
  // Neither an epoch-less seam remap nor a malformed whole epoch may displace the old scene.
  assert.throws(()=>adapter.replace({...remap,layoutRev:6}));
  assert.throws(()=>adapter.replace({...remap,triangles:u32([2,0,1,5,3,6])}));
  assert.throws(()=>adapter.replace({...remap,uvs:f32([0,0])}));
  assert.strictEqual(adapter.getState().geometry,old);
  assert.strictEqual(target.geometry,old);
  assert.deepEqual([...old.getAttribute('uv').array],oldUV);
  assert.deepEqual([...old.getIndex().array],oldIndex);
  assert.equal(released,0);
  const next=adapter.replace(remap);
  assert.equal(next.layoutRev,7);
  assert.equal(next.topologyRev,initial.topologyRev);
  assert.notStrictEqual(next.geometry,old);
  assert.equal(next.geometry.getAttribute('position').count,old.getAttribute('position').count);
  assert.deepEqual([...next.geometry.getIndex().array],[...remap.triangles]);
  assert.deepEqual([...next.geometry.getAttribute('uv').array],[...remap.uvs]);
  assert.deepEqual(next.geometry.groups.map(({start,count,materialIndex})=>[start,count,materialIndex]),[[0,3,3],[3,3,1]]);
  assert.deepEqual(activeAtRelease,{target:next.geometry,adapter:next.geometry});
  assert.equal(released,1);
  let currentReleased=0;
  next.geometry.addEventListener('dispose',()=>currentReleased++);
  adapter.dispose();
  adapter.dispose();
  assert.equal(currentReleased,1);
  assert.equal(released,1);
});

test('a topology epoch replaces every base buffer and refuses delayed position patches from the prior epoch',()=>{
  const target=new LineSegments();
  const adapter=createGeometryAdapter({target});
  const first=adapter.replace(base());
  const old=first.geometry;
  let releases=0;
  old.addEventListener('dispose',()=>releases++);
  const input={meshId:first.meshId,topologyRev:10,positionRev:0,positions:faceLayout.positions,
    edges:[0,1,1,2,2,0],polygonIndices:[0,1,2],polygonOffsets:[0,3]};
  const next=adapter.replace({kind:'base',...decodeMeshBuffers(encodeMeshBuffers(input))});
  assert.notStrictEqual(next.geometry,old);
  assert.notStrictEqual(next.geometry.getAttribute('position'),old.getAttribute('position'));
  assert.notStrictEqual(next.geometry.getIndex(),old.getIndex());
  assert.strictEqual(target.geometry,next.geometry);
  assert.deepEqual([...next.geometry.getIndex().array],input.edges);
  assert.deepEqual([...next.polygonIndices],input.polygonIndices);
  assert.deepEqual([...next.polygonOffsets],input.polygonOffsets);
  assert.equal(releases,1);
  assert.throws(()=>adapter.updatePositions(update(first,[{start:0,positions:f32([9,9,9])}])));
  assert.deepEqual(positions(next.geometry),input.positions);
  adapter.dispose();
  assert.equal(releases,1);
});

test('a column-major Blender world matrix with reflected scale and shear is applied exactly once in flat and parented groups',()=>{
  // Parent linear columns [0,2,0],[-3,0,0],[.5,-.25,.5] and origin [7,-3,11].
  // Child scale [-2,.5,3] and relative origin [1,-2,4] give the world columns below.
  const parentColumnMajor=[0,2,0,0,-3,0,0,0,.5,-.25,.5,0,7,-3,11,1];
  const worldColumnMajor=[0,-4,0,0,-1.5,0,0,0,1.5,-.75,1.5,0,15,-2,13,1];
  const local=[1,2,4,-1,1,0,0,0,-2];
  const reference=[[18,-9,19],[13.5,2,13],[12,-.5,10]];
  const parent=new Group();
  parent.matrixAutoUpdate=false;
  parent.matrix.fromArray(parentColumnMajor);
  parent.updateMatrixWorld(true);
  for (const container of [null,parent]) {
    const geometry=new BufferGeometry().setAttribute('position',new Float32BufferAttribute(local,3));
    const target=new Mesh(geometry);
    container?.add(target);
    applyBlenderWorldMatrix(target,worldColumnMajor);
    (container??target).updateMatrixWorld(true);
    assert.equal(target.matrixAutoUpdate,false);
    assert.ok(target.matrixWorld.determinant()<0);
    close(target.matrixWorld.elements,worldColumnMajor);
    for (let i=0;i<reference.length;i++) {
      const point=new Vector3().fromBufferAttribute(geometry.getAttribute('position'),i);
      close(target.localToWorld(point).toArray(),reference[i]);
    }
    assert.deepEqual(positions(geometry),local);
    container?.remove(target);
    geometry.dispose();
  }
});
