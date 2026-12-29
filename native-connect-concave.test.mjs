import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

const root = process.cwd()

test('MESH-117 Blender native face_split_by_edges S0 leaf contract', { timeout: 120000 }, async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'blender-link-mesh117-'))
  try {
    const probe = path.join(root, 'server/modules/mesh-117/native_face_split_by_edges.py')
    const stdout = execFileSync(process.env.BLENDER_BIN || 'blender', [
      '-b', '--factory-startup', '--python-exit-code', '13', '--python', probe, '--', dir,
    ], { cwd: root, encoding: 'utf8', timeout: 90000, maxBuffer: 12 * 1024 * 1024 })
    assert.match(stdout, /MESH117_NATIVE_FACE_SPLIT_BY_EDGES_PASS/)
    const report = JSON.parse(await fs.readFile(path.join(dir, 'native-face-split-by-edges.json'), 'utf8'))
    assert.equal(report.blender, '4.3.2')
    assert.equal(report.background, true)
    assert.equal(report.operator, 'bpy.ops.mesh.face_split_by_edges')
    assert.deepEqual(report.contract.validQuadInputCounts, [4, 5, 1, 4])
    assert.deepEqual(report.contract.validQuadOutputCounts, [4, 5, 2, 6])
    assert.deepEqual(report.contract.validConcaveInputCounts, [5, 6, 1, 5])
    assert.deepEqual(report.contract.validConcaveOutputCounts, [5, 6, 2, 7])
    assert.equal(report.pass, true)
    const byName = Object.fromEntries(report.cases.map((entry) => [entry.name, entry]))
    for (const name of ['valid_quad', 'valid_concave_ngon']) {
      const valid = byName[name]
      assert.equal(valid.valid, true, name)
      assert.equal(valid.operatorInvoked, true, name)
      assert.deepEqual(valid.operatorResult, ['FINISHED'], name)
      assert.equal(valid.changedGeometry, true, name)
      assert.equal(valid.noWrite, false, name)
      assert.equal(valid.sourceUnchanged, true, name)
      assert.equal(valid.finite, true, name)
      assert.equal(valid.before.payload.uvLayers[0].name, 'MESH117UV', name)
      assert.equal(valid.before.payload.materials[0].name, `MESH117Source_${name}Material`, name)
      assert.equal(valid.before.payload.attributes.some((attribute) => attribute.name === 'MESH117Weight'), true, name)
    }
    assert.deepEqual(byName.valid_quad.before.counts, { vertices: 4, edges: 5, polygons: 1, loops: 4 })
    assert.deepEqual(byName.valid_quad.after.counts, { vertices: 4, edges: 5, polygons: 2, loops: 6 })
    assert.deepEqual(byName.valid_concave_ngon.before.counts, { vertices: 5, edges: 6, polygons: 1, loops: 5 })
    assert.deepEqual(byName.valid_concave_ngon.after.counts, { vertices: 5, edges: 6, polygons: 2, loops: 7 })
    for (const name of ['empty_selection', 'hidden_face', 'degenerate_duplicate', 'nonintersecting_edge', 'linked_mesh']) {
      const invalid = byName[name]
      assert.equal(invalid.valid, false, name)
      assert.equal(invalid.operatorInvoked, false, name)
      assert.deepEqual(invalid.operatorResult, [], name)
      assert.equal(invalid.error, null, name)
      assert.equal(invalid.noWrite, true, name)
      assert.equal(invalid.sourceUnchanged, true, name)
      assert.equal(invalid.pass, true, name)
      assert.equal(invalid.finite, true, name)
    }
    assert.ok(byName.empty_selection.guardReasons.includes('requires_one_selected_face'))
    assert.ok(byName.hidden_face.guardReasons.includes('hidden_geometry'))
    assert.ok(byName.degenerate_duplicate.guardReasons.includes('duplicate_vertex'))
    assert.ok(byName.nonintersecting_edge.guardReasons.includes('requires_selected_internal_edge'))
    assert.ok(byName.linked_mesh.guardReasons.includes('linked_mesh'))
  } finally {
    await fs.rm(dir, { recursive: true, force: true })
  }
})
