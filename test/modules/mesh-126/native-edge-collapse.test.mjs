import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

const root = process.cwd()

test('MESH-126 Blender 4.3.2 native Edge Collapse', { timeout: 120000 }, async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'blender-link-mesh126-'))
  try {
    const probe = path.join(root, 'test/modules/mesh-126/native_edge_collapse_fixture.py')
    const stdout = execFileSync(process.env.BLENDER_BIN || 'blender', [
      '-b', '--factory-startup', '--python-exit-code', '13', '--python', probe, '--', dir,
    ], { cwd: root, encoding: 'utf8', timeout: 90000, maxBuffer: 4 * 1024 * 1024 })
    assert.match(stdout, /MESH126_NATIVE_EDGE_COLLAPSE_PASS/)
    const report = JSON.parse(await fs.readFile(path.join(dir, 'native-edge-collapse.json'), 'utf8'))
    assert.match(report.blender, /^4\.3\.2$/)
    assert.equal(report.background, true)
    assert.equal(report.context, 'factory-startup background EXEC_DEFAULT')
    assert.equal(report.operator, 'bpy.ops.mesh.edge_collapse')
    assert.deepEqual(report.positive.before, [3, 1, 0, 0])
    assert.deepEqual(report.positive.after, [2, 0, 0, 0])
    assert.deepEqual(report.positive.midpoint, [0.5, 0, 0])
    assert.equal(report.geometryChanged, true)
    assert.equal(report.sourceUnchanged, true)
    assert.equal(report.finite, true)
    assert.equal(report.budgetWithinLimit, true)
    assert.equal(report.invalid.zeroWrite, true)
    assert.match(report.invalid.error, /端点不能连接其他边|不接受零长度边/)
    assert.equal(report.nativeEmptySelection.zeroWrite, true)
    assert.deepEqual(report.nativeEmptySelection.result, ['FINISHED'])
    assert.equal(report.pass, true)
  } finally {
    await fs.rm(dir, { recursive: true, force: true })
  }
})