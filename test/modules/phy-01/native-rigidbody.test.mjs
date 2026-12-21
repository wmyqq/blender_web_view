import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtemp, readFile, rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {test} from 'node:test'
import {fileURLToPath} from 'node:url'

const blender = process.env.BLENDER_BIN || 'blender'
const script = fileURLToPath(new URL('./native-rigidbody.py', import.meta.url))
const root = fileURLToPath(new URL('../../../', import.meta.url))
const CUBE = 'Fall'
const GROUND = 'Ground'

function run(caseName, path) {
  const args = ['--background', '--factory-startup', '--disable-autoexec', '-t', '2', '--python-exit-code', '17']
  if (caseName === 'reopen') args.push(path)
  args.push('--python', script, '--', caseName)
  if (caseName.startsWith('boot-')) args.push(path)
  const out = execFileSync(blender, args, {cwd: root, encoding: 'utf8', timeout: 25000})
  const marker = out.split('\n').find(line => line.startsWith('PHY_NATIVE_TEST '))
  assert.ok(marker, out)
  return JSON.parse(marker.slice('PHY_NATIVE_TEST '.length))
}

function compareTrajectories(actual, expected) {
  assert.equal(actual.length, 48)
  assert.equal(expected.length, 48)
  for (let i = 0; i < 48; i++) {
    assert.equal(actual[i].frame, i + 1)
    assert.equal(expected[i].frame, i + 1)
    for (const name of [CUBE, GROUND]) {
      const a = actual[i].matrixWorldRows[name]
      const b = expected[i].matrixWorldRows[name]
      assert.equal(a.length, 4)
      for (let r = 0; r < 4; r++) {
        assert.equal(a[r].length, 4)
        for (let c = 0; c < 4; c++) {
          assert.ok(Number.isFinite(a[r][c]) && Math.abs(a[r][c] - b[r][c]) < 1e-5,
            `frame ${i + 1}, ${name} [${r},${c}] (${a[r][c]} vs ${b[r][c]})`)
        }
      }
    }
  }
}

test('PHY-01: real Blender body/world setup equals independent operator trajectory and fresh-file reopening', {timeout: 80000}, async t => {
  const dir = await mkdtemp(join(tmpdir(), 'phy01-native-'))
  t.after(() => rm(dir, {recursive: true, force: true}))
  const direct = run('boot-native', join(dir, 'direct.blend'))
  const moduleFile = join(dir, 'module.blend')
  const candidate = run('boot-module', moduleFile)
  const before = await readFile(moduleFile)
  const fresh = run('reopen', moduleFile)

  assert.equal(candidate.saved.bodies[CUBE].type, 'ACTIVE')
  assert.equal(candidate.saved.bodies[GROUND].type, 'PASSIVE')
  assert.equal(candidate.saved.bodies[GROUND].collision_shape, 'MESH')
  assert.deepEqual(candidate.saved.worldMembers, [CUBE, GROUND])
  assert.deepEqual(candidate.saved.sourceTransform.cubeLocation, [0, 0, 4])
  assert.equal(candidate.saved.world.substeps_per_frame, 7)
  assert.equal(candidate.saved.world.solver_iterations, 16)
  assert.deepEqual(candidate.saved.world.gravity, [0, 0, -9.75])
  assert.equal(candidate.saved.frame, 1)
  assert.equal(candidate.saved.fps, 24)
  assert.equal(candidate.after.frame, 48)

  assert.deepEqual(candidate.build, direct.build)
  assert.deepEqual(fresh.build, candidate.build)
  assert.deepEqual(candidate.saved, direct.saved)
  assert.deepEqual(fresh.saved, candidate.saved)
  assert.deepEqual(await readFile(moduleFile), before)
  for (const run of [direct, candidate, fresh]) {
    assert.deepEqual(run.after.sourceTransform, run.saved.sourceTransform)
    assert.equal(run.saved.cacheBaked, false)
    assert.equal(run.after.cacheBaked, false)
  }

  const z = frame => candidate.frames[frame - 1].matrixWorldRows[CUBE][2][3]
  assert.equal(z(1), 4)
  assert.ok(z(12) < 3.25 && z(18) < z(12), 'Active cube should accelerate downward before hitting')
  assert.ok(z(48) > 0.99 && z(48) < 1.2 && Math.abs(z(48) - z(40)) < 0.01, 'Cube should settle onto the passive plane')
  assert.ok(candidate.frames.every(row => row.matrixWorldRows[GROUND][2][3] === 0), 'Passive plane should stay at Z=0')
  compareTrajectories(candidate.frames, direct.frames)
  compareTrajectories(fresh.frames, candidate.frames)
  t.diagnostic(`Blender ${candidate.build.version}; build hash ${candidate.build.buildHash}; ` +
    `Z(1/12/18/24/36/48) = ${[1, 12, 18, 24, 36, 48].map(f => z(f).toFixed(6)).join('/')}`)
})

test('PHY-01: invalid body and world inputs are atomic; body update and removal preserve selection', {timeout: 30000}, () => {
  assert.equal(run('reject').rejected, true)
})


test('PHY-01 control: passive metadata without rigid body world membership cannot catch a falling cube', {timeout: 30000}, t => {
  const native = run('unlinked-passive')
  assert.deepEqual(native.saved.worldMembers, [CUBE])
  assert.equal(native.saved.bodies[GROUND].type, 'PASSIVE')
  const z = native.frames.at(-1).matrixWorldRows[CUBE][2][3]
  assert.ok(z < -10, `Unlinked ground incorrectly stopped cube at Z=${z}`)
  assert.deepEqual(native.after.sourceTransform, native.saved.sourceTransform)
  t.diagnostic(`Unlinked passive ground control: cube Z(48) = ${z.toFixed(6)}`)
})
