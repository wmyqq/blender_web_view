import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

const root = process.cwd()

test('MESH-116 Blender 4.3.2 native concave-connect S0 leaf contract', { timeout: 120000 }, async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'blender-link-mesh116-'))
  try {
    const probe = path.join(root, 'server/modules/mesh-116/native_connect_concave.py')
    const stdout = execFileSync(process.env.BLENDER_BIN || 'blender', [
      '-b', '--factory-startup', '--python-exit-code', '13', '--python', probe, '--', dir,
    ], { cwd: root, encoding: 'utf8', timeout: 90000, maxBuffer: 12 * 1024 * 1024 })
    assert.match(stdout, /MESH116_NATIVE_CONNECT_CONCAVE_PASS/)
    const report = JSON.parse(await fs.readFile(path.join(dir, 'native-connect-concave.json'), 'utf8'))
    assert.equal(report.blender, '4.3.2')
    assert.equal(report.background, true)
    assert.equal(report.operator, 'bpy.ops.mesh.vert_connect_concave')
    assert.deepEqual(report.contract.inputCounts, [5, 5, 1, 5])
    assert.deepEqual(report.contract.outputCounts, [5, 7, 3, 9])
    assert.equal(report.pass, true)
    assert.equal(report.cases.length, 7)

    const byName = Object.fromEntries(report.cases.map((entry) => [entry.name, entry]))
    const valid = byName.valid_concave_pentagon
    assert.equal(valid.valid, true)
    assert.equal(valid.operatorInvoked, true)
    assert.deepEqual(valid.operatorResult, ['FINISHED'])
    assert.deepEqual(valid.before.counts, { vertices: 5, edges: 5, polygons: 1, loops: 5 })
    assert.deepEqual(valid.after.counts, { vertices: 5, edges: 7, polygons: 3, loops: 9 })
    assert.equal(valid.changedGeometry, true)
    assert.equal(valid.noWrite, false)
    assert.equal(valid.sourceUnchanged, true)
    assert.equal(valid.before.payload.uvLayers[0].name, 'MESH116UV')
    assert.equal(valid.before.payload.materials[0].name, 'MESH116Source_valid_concave_pentagonMaterial')
    assert.equal(valid.before.payload.attributes.some((attribute) => attribute.name === 'MESH116Weight'), true)
    assert.equal(valid.finite, true)
    assert.equal(valid.budgetWithinLimit, true)

    for (const name of ['convex_pentagon', 'triangle', 'quad', 'empty_selection', 'degenerate_duplicate', 'hidden_face']) {
      const invalid = byName[name]
      assert.equal(invalid.valid, false, name)
      assert.equal(invalid.operatorInvoked, false, name)
      assert.deepEqual(invalid.operatorResult, [], name)
      assert.equal(invalid.error, null, name)
      assert.equal(invalid.noWrite, true, name)
      assert.equal(invalid.sourceUnchanged, true, name)
      assert.equal(invalid.pass, true, name)
    }
    assert.ok(byName.convex_pentagon.guardReasons.includes('requires_concave_ngon'))
    assert.ok(byName.triangle.guardReasons.includes('requires_5_to_32_sides'))
    assert.ok(byName.quad.guardReasons.includes('requires_5_to_32_sides'))
    assert.ok(byName.empty_selection.guardReasons.includes('empty_selection'))
    assert.ok(byName.degenerate_duplicate.guardReasons.includes('duplicate_vertex'))
    assert.ok(byName.hidden_face.guardReasons.includes('hidden_geometry'))
  } finally {
    await fs.rm(dir, { recursive: true, force: true })
  }
})
