import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const probe = path.join(root, 'server/modules/mesh-114/native_decimate.py');
const blender = process.env.BLENDER_BIN || 'blender';

test('MESH-114 native decimate probe contract', () => {
  const temp = mkdtempSync(path.join(tmpdir(), 'mesh114-'));
  const output = path.join(temp, 'result.json');
  try {
    const run = spawnSync(blender, ['-b', '--factory-startup', '--python', probe, '--', output], {
      cwd: root,
      encoding: 'utf8',
      maxBuffer: 8 * 1024 * 1024,
    });
    assert.equal(run.status, 0, run.stdout + '\n' + run.stderr);
    const result = JSON.parse(readFileSync(output, 'utf8'));
    assert.equal(result.pass, true);
    assert.equal(result.blender, '4.3.2');
    assert.equal(result.operator, 'bpy.ops.mesh.decimate');
    assert.equal(result.ratio, 0.5);
    assert.deepEqual([result.valid.before.vertices, result.valid.before.edges, result.valid.before.faces], [42, 120, 80]);
    assert.deepEqual([result.valid.after.vertices, result.valid.after.edges, result.valid.after.faces], [22, 60, 40]);
    assert.equal(result.valid.operatorInvoked, true);
    assert.deepEqual(result.valid.operatorResult, ['FINISHED']);
    assert.equal(result.valid.geometryChanged, true);
    assert.equal(result.emptyGuard.operatorInvoked, false);
    assert.equal(result.emptyGuard.zeroWrite, true);
    assert.equal(result.partialGuard.operatorInvoked, false);
    assert.equal(result.partialGuard.zeroWrite, true);
    assert.equal(result.source.unchanged, true);
    assert.equal(result.budgetWithinLimit, true);
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
});
