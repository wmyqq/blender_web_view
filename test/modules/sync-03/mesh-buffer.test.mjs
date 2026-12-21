import {test} from 'node:test';
import assert from 'node:assert/strict';
import {decodeMeshBuffers,encodeMeshBuffers} from '../../../src/modules/sync-03/mesh-buffer.mjs';

const identity={meshId:'mesh-triangle',topologyRev:9,positionRev:13};
const input={
  ...identity,
  positions:[1,-2.5,.125,4.25,-.5,3,-1.75,2,0],
  edges:[2,0,0,1,1,2],
  polygonIndices:[2,0,1],
  polygonOffsets:[0,3]
};
const words=[
  // Position rows: IEEE-754 binary32, least significant byte first.
  '0000803f 000020c0 0000003e',
  '00008840 000000bf 00004040',
  '0000e0bf 00000040 00000000',
  // Edges, polygon corners, and terminal polygon offset: uint32 LE.
  '02000000 00000000 00000000 01000000 01000000 02000000',
  '02000000 00000000 01000000',
  '00000000 03000000'
];
const golden=Buffer.from(words.join(' ').replace(/\s+/g,''),'hex');

function packet() {
  const common={meshId:identity.meshId,topologyRev:identity.topologyRev};
  return {
    ...identity, buffer:Uint8Array.from(golden).buffer,
    sections:{
      positions:{...common,positionRev:13,type:'f32',components:3,elementCount:3,byteOffset:0,byteLength:36},
      edges:{...common,type:'u32',components:2,elementCount:3,byteOffset:36,byteLength:24},
      polygonIndices:{...common,type:'u32',components:1,elementCount:3,byteOffset:60,byteLength:12},
      polygonOffsets:{...common,type:'u32',components:1,elementCount:2,byteOffset:72,byteLength:8}
    }
  };
}
function assertMesh(actual, expected=input) {
  for (const key of ['meshId','topologyRev','positionRev']) assert.equal(actual[key],expected[key],key);
  assert.ok(actual.positions instanceof Float32Array);
  for (const key of ['edges','polygonIndices','polygonOffsets']) assert.ok(actual[key] instanceof Uint32Array,key);
  for (const key of ['positions','edges','polygonIndices','polygonOffsets'])
    assert.deepEqual(Array.from(actual[key]),expected[key],key);
}
function reject(tweak,code,options) {
  const candidate=packet();
  tweak(candidate);
  assert.throws(()=>decodeMeshBuffers(candidate,options),{code});
}

test('encodes named sections and matches each byte of an independent little-endian triangle fixture',()=>{
  assert.equal(golden.length,80);
  const actual=encodeMeshBuffers(input);
  assert.ok(actual.buffer instanceof ArrayBuffer);
  assert.deepEqual(Buffer.from(actual.buffer),golden);
  assert.deepEqual(actual.sections,packet().sections);
  for (const key of ['meshId','topologyRev','positionRev']) assert.equal(actual[key],identity[key]);
});

test('decodes the golden packet and reads only the byte span of a view with surrounding bytes',()=>{
  assertMesh(decodeMeshBuffers(packet(),{expected:identity}));
  // The wire sections remain aligned relative to the packet, not the parent allocation.
  const span=new Uint8Array(5+golden.length+7).fill(0xcc);
  span.set(golden,5);
  const candidate=packet();
  candidate.buffer=span.subarray(5,5+golden.length);
  assertMesh(decodeMeshBuffers(candidate));
});

test('honors valid descriptor order independently of the encoder packing order',()=>{
  const candidate=packet();
  const order=['polygonOffsets','polygonIndices','positions','edges'];
  const bytes=new Uint8Array(golden.length);
  let cursor=0;
  for (const key of order) {
    const descriptor=candidate.sections[key];
    bytes.set(golden.subarray(descriptor.byteOffset,descriptor.byteOffset+descriptor.byteLength),cursor);
    descriptor.byteOffset=cursor;
    cursor+=descriptor.byteLength;
  }
  candidate.buffer=bytes.buffer;
  assertMesh(decodeMeshBuffers(candidate));
});

test('rejects inconsistent observed lengths, component schema, offsets, overlaps and trailing bytes',()=>{
  for (const tweak of [
    p=>{p.buffer=p.buffer.slice(0,79)},
    p=>{p.buffer=new ArrayBuffer(81)},
    p=>{p.sections.positions.byteLength=32},
    p=>{p.sections.positions.components=2},
    p=>{p.sections.edges.type='f32'},
    p=>{p.sections.edges.elementCount=2},
    p=>{p.sections.edges.byteOffset=38},
    p=>{p.sections.polygonIndices.byteOffset=56},
    p=>{p.sections.polygonOffsets.byteOffset=76}
  ]) reject(tweak,'INVALID_LAYOUT');
});

test('rejects out-of-range indices, while max vertex ID n-1 is valid',()=>{
  assertMesh(decodeMeshBuffers(packet()));
  // Little-endian 3 is exactly beyond the valid vertex IDs 0..2.
  for (const field of ['edges','polygonIndices']) {
    reject(p=>{
      const view=new Uint8Array(p.buffer);
      view.set([3,0,0,0],p.sections[field].byteOffset);
    },'INVALID_MESH');
  }
  assert.throws(()=>encodeMeshBuffers({...input,edges:[3,0]}),{code:'INVALID_MESH'});
  assert.throws(()=>encodeMeshBuffers({...input,polygonIndices:[2,0,3]}),{code:'INVALID_MESH'});
});

test('rejects either stale or future topology and mixed identities from valid-size sections',()=>{
  for (const topologyRev of [8,10]) {
    reject(p=>{p.sections.edges.topologyRev=topologyRev},'VERSION_MISMATCH');
    reject(p=>{p.sections.polygonIndices.topologyRev=topologyRev},'VERSION_MISMATCH');
    reject(p=>{p.sections.polygonOffsets.topologyRev=topologyRev},'VERSION_MISMATCH');
  }
  reject(p=>{p.sections.polygonIndices.meshId='other-mesh'},'VERSION_MISMATCH');
  reject(p=>{p.sections.positions.positionRev=12},'VERSION_MISMATCH');
  reject(()=>{},'VERSION_MISMATCH',{expected:{...identity,topologyRev:10}});
  reject(()=>{},'VERSION_MISMATCH',{expected:{...identity,positionRev:12}});
  reject(()=>{},'VERSION_MISMATCH',{expected:{...identity,meshId:'other-mesh'}});
});

test('a position revision can advance without changing topology or any index byte',()=>{
  const moved={...input,positionRev:14,positions:[2,...input.positions.slice(1)]};
  const result=encodeMeshBuffers(moved);
  assert.equal(result.topologyRev,9);
  assert.deepEqual([...new Uint8Array(result.buffer,0,4)],[0,0,0,0x40]);
  assert.deepEqual(Buffer.from(result.buffer).subarray(36),golden.subarray(36));
  assertMesh(decodeMeshBuffers(result,{expected:{...identity,positionRev:14}}),moved);
});

test('validates the polygon offset sentinel and exact byte budget; allows an empty mesh',()=>{
  reject(p=>{new Uint8Array(p.buffer)[72]=1},'INVALID_MESH');
  reject(p=>{new Uint8Array(p.buffer)[76]=2},'INVALID_MESH');
  assert.throws(()=>encodeMeshBuffers(input,{maxBytes:79}),{code:'BUFFER_LIMIT'});
  reject(()=>{},'BUFFER_LIMIT',{maxBytes:79});
  assertMesh(decodeMeshBuffers(packet(),{maxBytes:80}));
  const empty={...identity,positions:[],edges:[],polygonIndices:[],polygonOffsets:[0]};
  assertMesh(decodeMeshBuffers(encodeMeshBuffers(empty)),empty);
});

test('decoded results do not change when the caller reuses a backing buffer',()=>{
  const inputPacket=packet();
  const decoded=decodeMeshBuffers(inputPacket);
  new Uint8Array(inputPacket.buffer).fill(0);
  assertMesh(decoded);
});
