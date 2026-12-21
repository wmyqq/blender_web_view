import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {decodeMeshBuffers, encodeMeshBuffers} from '../../../src/modules/sync-03/mesh-buffer.mjs';

const python = process.env.PYTHON_BIN || 'python3';
const reference = fileURLToPath(new URL('./golden_mesh.py', import.meta.url));
const temp = await fs.mkdtemp(path.join(os.tmpdir(), 'sync03-interop-'));

try {
  execFileSync(python, ['-I', reference, 'emit', temp], {timeout: 10000});
  const meta = JSON.parse(await fs.readFile(path.join(temp, 'python.json'), 'utf8'));
  const body = await fs.readFile(path.join(temp, 'python.bin'));
  assert.equal(body.length, 148);

  // Exercise the exact input view instead of its larger backing buffer.
  const carrier = Buffer.alloc(body.length + 22, 0xaa);
  body.copy(carrier, 9);
  const buffer = carrier.subarray(9, 9 + body.length);
  const expected = {meshId: 'mesh-golden', topologyRev: 17, positionRev: 41};
  const decoded = decodeMeshBuffers({...meta, buffer}, {expected});
  assert.equal(decoded.meshId, expected.meshId);
  assert.equal(decoded.topologyRev, expected.topologyRev);
  assert.equal(decoded.positionRev, expected.positionRev);
  assert.ok(decoded.positions instanceof Float32Array);
  assert.ok(decoded.edges instanceof Uint32Array);
  assert.ok(decoded.polygonIndices instanceof Uint32Array);
  assert.ok(decoded.polygonOffsets instanceof Uint32Array);
  assert.deepEqual(Array.from(decoded.positions), [
    -3.5, 1.25, 0.5, 2, -4.75, 0.03125, 1.5, 8.125, -0.25,
    -1024, 0.015625, 9, 0.125, 255.5, -16,
  ]);
  assert.deepEqual(Array.from(decoded.edges), [0, 1, 1, 2, 2, 0, 2, 3, 3, 4, 4, 1]);
  assert.deepEqual(Array.from(decoded.polygonIndices), [0, 1, 2, 2, 1, 4, 3]);
  assert.deepEqual(Array.from(decoded.polygonOffsets), [0, 3, 7]);
  assert.throws(() => decodeMeshBuffers({...meta, buffer}, {
    expected: {...expected, topologyRev: 18},
  }), {code: 'VERSION_MISMATCH'}, 'valid packet from the wrong topology cannot replace a newer mesh');
  assert.throws(() => decodeMeshBuffers({
    ...meta, buffer,
    sections: {...meta.sections, edges: {...meta.sections.edges, topologyRev: 16}},
  }, {expected}), {code: 'VERSION_MISMATCH'}, 'edges from a different topology cannot join valid positions');

  assert.throws(() => decodeMeshBuffers({...meta, buffer}, {
    expected: {...expected, positionRev: 42},
  }), {code: 'VERSION_MISMATCH'}, 'old positions cannot replace the current positions');

  const {buffer: encodedBody, ...encodedMeta} = encodeMeshBuffers({...expected,
    positions: decoded.positions, edges: decoded.edges,
    polygonIndices: decoded.polygonIndices, polygonOffsets: decoded.polygonOffsets,
  });
  await fs.writeFile(path.join(temp, 'node.json'), JSON.stringify(encodedMeta));
  await fs.writeFile(path.join(temp, 'node.bin'), Buffer.from(encodedBody));
  const confirmation = execFileSync(python, ['-I', reference, 'verify', temp], {timeout: 10000}).toString().trim();
  assert.match(confirmation, /Python verified 148 bytes/);
  console.log('SYNC-03 Python → Node → Python: PASS');
  console.log(confirmation);
} finally {
  await fs.rm(temp, {recursive: true, force: true});
}
