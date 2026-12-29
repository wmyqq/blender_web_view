import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

const root = process.cwd();

test('MESH-112 native extrude repeat probe', { timeout: 120000 }, async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'blender-link-mesh112-'));
  try {
    const probe = path.join(root, 'server/modules/mesh-112/native_extrude_repeat.py');
    const out = execFileSync(process.env.BLENDER_BIN || 'blender', [
      '-b', '--factory-startup', '--python-exit-code', '13', '--python', probe, '--', dir,
    ], { cwd: root, encoding: 'utf8', timeout: 90000, maxBuffer: 2 * 1024 * 1024 });
    assert.match(out, /MESH112_NATIVE_PASS/);
    const result = JSON.parse(await fs.readFile(path.join(dir, 'native-extrude-repeat.json'), 'utf8'));
    assert.match(result.blender, /^4\.3\.2$/);
    assert.equal(result.operator, 'bpy.ops.mesh.extrude_repeat');
    assert.equal(result.steps, 2);
    assert.deepEqual(result.offset, [0, 0, -0.2]);
    assert.equal(result.scaleOffset, 1);
    assert.equal(result.poll, true);
    assert.deepEqual(result.operatorResult, ['FINISHED']);
    assert.equal(result.operatorError, null);
    assert.equal(result.geometryChanged, true);
    assert.equal(result.sourceUnchanged, true);
    assert.equal(result.invalid.operatorInvoked, false);
    assert.equal(result.invalid.poll, false);
    assert.equal(result.invalid.zeroWrite, true);
    assert.equal(result.cancelled.zeroWrite, true);
    assert.equal(result.budgetWithinLimit, true);
    assert.equal(result.pass, true);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});
