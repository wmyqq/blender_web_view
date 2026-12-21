import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {createRequire} from 'node:module';
import * as THREE from 'three';
import {applyBlenderWorldMatrix, createGeometryAdapter} from '../../../src/modules/view-03/geometry-adapter.mjs';
import {cage, splitDisplay} from './seam-fixture.mjs';

const require = createRequire(import.meta.url);
const lock = JSON.parse(await readFile(new URL('../../../package-lock.json', import.meta.url), 'utf8'));
const installed = JSON.parse(await readFile(path.join(path.dirname(require.resolve('three')), '..', 'package.json'), 'utf8'));
assert.equal(installed.version, lock.packages['node_modules/three'].version, 'use the locked real Three package');
assert.equal(THREE.REVISION, '181');

const initial = cage(31);
const moved = cage(32, 0.75);
assert.deepEqual(initial.edges, moved.edges);
assert.deepEqual(initial.polygonIndices, moved.polygonIndices);
assert.deepEqual(initial.polygonOffsets, new Uint32Array([0, 4, 8, 12]));

const cageSeed = new THREE.BufferGeometry();
const lines = new THREE.LineSegments(cageSeed, new THREE.LineBasicMaterial());
const cageAdapter = createGeometryAdapter({target: lines});
cageAdapter.replace({kind: 'base', ...initial});
assert.ok(lines.geometry instanceof THREE.BufferGeometry);
assert.deepEqual(lines.geometry.getAttribute('position').array, initial.positions);
assert.deepEqual(lines.geometry.getIndex().array, initial.edges);
assert.deepEqual(cageAdapter.getState().polygonIndices, initial.polygonIndices);
assert.deepEqual(cageAdapter.getState().polygonOffsets, initial.polygonOffsets);

const a = splitDisplay(initial, 1, 21);
const b = splitDisplay(moved, 2, 22);
assert.deepEqual(Array.from(a.displayToCage), [0, 2, 3, 1, 2, 4, 5, 3, 6, 7]);
assert.deepEqual(Array.from(b.displayToCage), [0, 2, 3, 1, 4, 5, 4, 6, 7, 5]);
assert.deepEqual(Array.from(a.layout.triangles), [0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7, 5, 8, 9, 5, 9, 6]);
assert.deepEqual(Array.from(b.layout.triangles), [0, 1, 2, 0, 2, 3, 1, 4, 5, 1, 5, 2, 6, 7, 8, 6, 8, 9]);
assert.notDeepEqual(a.layout.uvs, b.layout.uvs);
assert.equal(a.layout.positions.length, 30);
assert.equal(b.layout.positions.length, 30);
assert.equal(a.layout.triangles.length, 18);
assert.equal(b.layout.triangles.length, 18);
assert.equal(a.layout.topologyRev, b.layout.topologyRev);

const meshSeed = new THREE.BufferGeometry();
let externalDisposals = 0;
meshSeed.addEventListener('dispose', () => externalDisposals++);
const materials = Array.from({length: 6}, () => new THREE.MeshBasicMaterial());
const mesh = new THREE.Mesh(meshSeed, materials);
const adapter = createGeometryAdapter({target: mesh});
adapter.replace(a.layout);
assert.ok(mesh.geometry instanceof THREE.BufferGeometry);
assert.notEqual(mesh.geometry, meshSeed);
assert.equal(externalDisposals, 0);

const geometryA = mesh.geometry;
const indexA = geometryA.getIndex();
const positionA = geometryA.getAttribute('position');
const uvA = geometryA.getAttribute('uv');
const beforePositionRev = positionA.version;
let aDisposals = 0;
let geometryDuringADispose;
geometryA.addEventListener('dispose', () => {
  aDisposals++;
  geometryDuringADispose = mesh.geometry;
});
assert.deepEqual(indexA.array, a.layout.triangles);
assert.deepEqual(uvA.array, a.layout.uvs);
assert.deepEqual(geometryA.groups, [
  {start: 0, count: 6, materialIndex: 2}, {start: 6, count: 12, materialIndex: 5},
]);

const positionUpdate = {
  meshId: moved.meshId, topologyRev: moved.topologyRev, positionRev: moved.positionRev,
  layoutRev: a.layout.layoutRev, ranges: [{start: 0, positions: moved.positions.slice(0, 3)}],
};
assert.throws(() => adapter.updatePositions({...positionUpdate, layoutRev: b.layout.layoutRev}), {
  code: 'VERSION_MISMATCH',
});
assert.throws(() => adapter.replace({...b.layout, uvs: b.layout.uvs.subarray(0, 18)}), {
  code: 'INVALID_GEOMETRY',
});
assert.equal(mesh.geometry, geometryA);
assert.equal(aDisposals, 0);
assert.equal(positionA.getZ(0), 0);
assert.equal(adapter.getState().positionRev, 31);

adapter.updatePositions(positionUpdate);
assert.equal(mesh.geometry, geometryA);
assert.equal(geometryA.getIndex(), indexA);
assert.equal(geometryA.getAttribute('position'), positionA);
assert.equal(geometryA.getAttribute('uv'), uvA);
assert.equal(positionA.getZ(0), 0.75);
assert.equal(geometryA.boundingBox.max.z, 0.75);
assert.ok(positionA.version > beforePositionRev, 'actual Three position attribute marked dirty');
assert.deepEqual(positionA.updateRanges, [{start: 0, count: 3}]);
assert.equal(aDisposals, 0);

adapter.replace(b.layout);
const geometryB = mesh.geometry;
let bDisposals = 0;
geometryB.addEventListener('dispose', () => bDisposals++);
assert.notEqual(geometryB, geometryA);
assert.equal(aDisposals, 1);
assert.equal(geometryDuringADispose, geometryB, 'target swapped before visible old geometry is released');
assert.deepEqual(geometryB.getAttribute('position').array, b.layout.positions);
assert.equal(geometryA.getAttribute('position').getX(4), 1);
assert.equal(geometryB.getAttribute('position').getX(4), 2);
assert.deepEqual(geometryB.getIndex().array, b.layout.triangles);
assert.deepEqual(geometryB.getAttribute('uv').array, b.layout.uvs);
assert.equal(adapter.getState().layoutRev, 22);

assert.throws(() => adapter.updatePositions({...positionUpdate, positionRev: 33}), {
  code: 'VERSION_MISMATCH',
});
assert.equal(mesh.geometry, geometryB);
assert.equal(adapter.getState().positionRev, 32);
assert.equal(bDisposals, 0);

// Independent analytic coordinates: parent gives (x,y,z) -> (10-3y,-3-2x,5+0.5z);
// the child's pre-parent offset (4,1,-2) gives the supplied Blender world.
const scene = new THREE.Scene();
const parent = new THREE.Group();
parent.position.set(10, -3, 5);
parent.rotation.z = Math.PI / 2;
parent.scale.set(-2, 3, 0.5);
scene.add(parent);
parent.add(mesh);
scene.updateMatrixWorld(true);
const world = new THREE.Matrix4().set(
  0, -3, 0, 7,
  -2, 0, 0, -11,
  0, 0, 0.5, 4,
  0, 0, 0, 1,
);
applyBlenderWorldMatrix(mesh, world.toArray());
scene.updateMatrixWorld(true);
const point = new THREE.Vector3(1, 2, 3).applyMatrix4(mesh.matrixWorld);
assert.ok(point.distanceTo(new THREE.Vector3(1, -13, 5.5)) < 1e-10, 'Blender world must be applied once');
assert.ok(mesh.matrixWorld.determinant() < 0);
assert.equal(mesh.matrixAutoUpdate, false);

adapter.dispose();
adapter.dispose();
cageAdapter.dispose();
assert.equal(aDisposals, 1);
assert.equal(bDisposals, 1);
assert.equal(externalDisposals, 0);
assert.equal(mesh.geometry, meshSeed);
assert.equal(lines.geometry, cageSeed);
cageSeed.dispose();
meshSeed.dispose();
lines.material.dispose();
for (const material of materials) material.dispose();

console.log(JSON.stringify({
  status: 'PASS', threeVersion: installed.version, cage: {vertices: 8, edges: 10, quads: 3},
  display: {vertices: 10, indices: 18, layouts: [21, 22], changedSourceMapping: true},
  staleEpochsRejectedBeforeDisposal: 2, malformedReplacementRejected: true, disposedOwnedGeometries: [aDisposals, bDisposals],
  transformedWorldPoint: point.toArray(),
}, null, 2));
