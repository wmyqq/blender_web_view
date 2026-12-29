import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

const root = process.cwd()

test('MESH-115 Blender 4.3.2 native extrude-to-cursor S0 context evidence', { timeout: 120000 }, async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'blender-link-mesh115-'))
  try {
    const probe = path.join(root, 'server/modules/mesh-115/native_extrude_cursor.py')
    const stdout = execFileSync(process.env.BLENDER_BIN || 'blender', [
      '-b', '--factory-startup', '--python-exit-code', '13', '--python', probe, '--', dir,
    ], { cwd: root, encoding: 'utf8', timeout: 90000, maxBuffer: 8 * 1024 * 1024 })
    assert.match(stdout, /MESH115_NATIVE_EXTRUDE_CURSOR_PASS/)
    const report = JSON.parse(await fs.readFile(path.join(dir, 'native-extrude-cursor.json'), 'utf8'))
    assert.equal(report.operator, 'bpy.ops.mesh.dupli_extrude_cursor')
    assert.deepEqual(report.arguments, { rotate_source: false })
    assert.match(report.blender, /^4\.3\.2$/)
    assert.equal(report.background, true)
    assert.equal(report.context.contextArea, null)
    assert.equal(report.context.contextRegion, null)
    assert.equal(report.context.headlessPoll, false)
    assert.equal(report.context.overrideAvailable, true)
    assert.equal(report.context.view3DAreaCount >= 1, true)
    assert.equal(report.context.windowRegionCount >= 1, true)
    assert.deepEqual(report.override, { areaType: 'VIEW_3D', poll: true, regionType: 'WINDOW' })
    assert.equal(report.operatorInvoked, true)
    assert.deepEqual(report.operatorResult, ['PASS_THROUGH'])
    assert.equal(report.error, null)
    assert.equal(report.noWrite, true)
    assert.equal(report.changedGeometry, false)
    assert.equal(report.sourceUnchanged, true)
    assert.equal(report.finite, true)
    assert.equal(report.budgetWithinLimit, true)
    assert.equal(report.pass, true)
    assert.deepEqual(report.before.counts, { vertices: 8, edges: 12, polygons: 6, loops: 24 })
    assert.deepEqual(report.after.counts, report.before.counts)
    assert.deepEqual(report.before.payload.cursor.location, [0, 0, 1.25])
    assert.equal(report.before.sha256, report.after.sha256)
    assert.equal(report.sourceBefore.sha256, report.sourceAfter.sha256)
    assert.equal(report.before.payload.geometry.polygons.filter((polygon) => polygon.select).length, 1)
  } finally {
    await fs.rm(dir, { recursive: true, force: true })
  }
})
