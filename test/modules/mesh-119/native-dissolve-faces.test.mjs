import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = process.cwd()

test('MESH-119 Blender 4.3.2 native Dissolve Faces', { timeout: 120000 }, async () => {
  // The managed cloud checkout can be mounted read-only during verification;
  // allow a caller-provided writable disposable root (defaults to /dev/shm).
  const tempRoot = process.env.MESH119_TMP || '/dev/shm'
  await fs.mkdir(tempRoot, { recursive: true })
  const dir = await fs.mkdtemp(path.join(tempRoot, 'blender-link-mesh119-'))
  try {
    const probe = fileURLToPath(new URL('./native_dissolve_faces_fixture.py', import.meta.url))
    const stdout = execFileSync(process.env.BLENDER_BIN || 'blender', [
      '-b', '--factory-startup', '--python-exit-code', '13', '--python', probe, '--', dir,
    ], { cwd: root, encoding: 'utf8', timeout: 90000, maxBuffer: 4 * 1024 * 1024 })
    assert.match(stdout, /MESH119_NATIVE_DISSOLVE_FACES_PASS/)
    const report = JSON.parse(await fs.readFile(path.join(dir, 'native-dissolve-faces.json'), 'utf8'))
    assert.match(report.blender, /^4\.3\.2$/)
    assert.equal(report.background, true)
    assert.equal(report.context, 'factory-startup background EXEC_DEFAULT')
    assert.equal(report.operator, 'bpy.ops.mesh.dissolve_faces')
    assert.deepEqual(report.positive.before, [4, 5, 2, 6])
    assert.deepEqual(report.positive.after, [4, 4, 1, 4])
    assert.equal(report.geometryChanged, true)
    assert.equal(report.sourceUnchanged, true)
    assert.equal(report.sourceFileUnchanged, true)
    assert.equal(report.unrelatedUnchanged, true)
    assert.equal(report.finite, true)
    assert.equal(report.budgetWithinLimit, true)
    assert.equal(report.invalid.zeroWrite, true)
    assert.match(report.invalid.error, /共享且只共享一条内部边/)
    assert.equal(report.nativeEmptySelection.zeroWrite, true)
    assert.equal(report.pass, true)
  } finally {
    await fs.rm(dir, { recursive: true, force: true })
  }
})
