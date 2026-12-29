import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

const root = process.cwd()

const expected = new Map([
  ['bpy.ops.mesh.extrude_region', ['FINISHED']],
  ['bpy.ops.mesh.extrude_region_move', ['FINISHED']],
  ['bpy.ops.mesh.quads_convert_to_tris', ['FINISHED']],
  ['bpy.ops.mesh.subdivide', ['FINISHED']],
  ['bpy.ops.mesh.bevel', ['CANCELLED']],
  ['bpy.ops.mesh.edge_crease', null],
  ['bpy.ops.mesh.mark_seam', ['FINISHED']],
  ['bpy.ops.mesh.mark_sharp', ['FINISHED']],
])

test('MESH-114 Blender 4.3.2 headless native no-op evidence', { timeout: 120000 }, async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'blender-link-mesh114-'))
  try {
    const probe = path.join(root, 'server/modules/mesh-114/headless_native_noop.py')
    const stdout = execFileSync(process.env.BLENDER_BIN || 'blender', [
      '-b', '--factory-startup', '--python-exit-code', '13', '--python', probe, '--', dir,
    ], { cwd: root, encoding: 'utf8', timeout: 90000, maxBuffer: 4 * 1024 * 1024 })
    assert.match(stdout, /MESH114_HEADLESS_NATIVE_PASS/)
    const report = JSON.parse(await fs.readFile(path.join(dir, 'native-headless-noop.json'), 'utf8'))
    assert.match(report.blender, /^4\.3\.2$/)
    assert.equal(report.background, true)
    assert.equal(report.context, 'factory-startup background EXEC_DEFAULT')
    assert.equal(report.pass, true)
    assert.equal(report.cases.length, expected.size)
    for (const item of report.cases) {
      assert.equal(expected.has(item.operator), true, `unexpected operator ${item.operator}`)
      const expectedResult = expected.get(item.operator)
      assert.equal(item.available, expectedResult !== null, item.operator)
      assert.equal(item.noWrite, true, item.operator)
      assert.equal(item.changedGeometry, false, item.operator)
      assert.equal(item.changedAuthored, false, item.operator)
      assert.equal(item.sourceUnchanged, true, item.operator)
      assert.equal(item.finite, true, item.operator)
      assert.equal(item.budgetWithinLimit, true, item.operator)
      if (item.operator === 'bpy.ops.mesh.edge_crease') {
        assert.match(item.error, /could not be found/)
        assert.deepEqual(item.operatorResult, [])
      } else {
        assert.deepEqual(item.operatorResult, expectedResult, item.operator)
        assert.equal(item.error, null, item.operator)
      }
    }
  } finally {
    await fs.rm(dir, { recursive: true, force: true })
  }
})
