import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtemp, readFile, rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {test} from 'node:test'
import {fileURLToPath} from 'node:url'

const blender = process.env.BLENDER_BIN || 'blender'
const root = fileURLToPath(new URL('../../../', import.meta.url))
const script = fileURLToPath(new URL('./native-constraint.py', import.meta.url))

function run(caseName, path) {
  const args = ['--background', '--factory-startup', '--disable-autoexec', '-t', '2', '--python-exit-code', '17']
  if (caseName === 'reopen' || caseName === 'reject') args.push(path)
  args.push('--python', script, '--', caseName)
  if (caseName === 'direct' || caseName === 'module') args.push(path)
  const out = execFileSync(blender, args, {cwd: root, encoding: 'utf8', timeout: 25000})
  const marker = out.split('\n').find(line => line.startsWith('PHY02_NATIVE_TEST '))
  assert.ok(marker, out)
  return JSON.parse(marker.slice('PHY02_NATIVE_TEST '.length))
}

test('PHY-02: FIXED/HINGE constraints match native Blender, persist endpoint pointers and asymmetric local-Z limits', {timeout: 90000}, async t => {
  const dir = await mkdtemp(join(tmpdir(), 'phy02-native-'))
  t.after(() => rm(dir, {recursive: true, force: true}))
  const directFile = join(dir, 'native.blend')
  const moduleFile = join(dir, 'module.blend')
  const control = run('direct', directFile)
  const controlFresh = run('reopen', directFile)
  const candidate = run('module', moduleFile)
  const original = await readFile(moduleFile)
  const fresh = run('reopen', moduleFile)

  assert.deepEqual(candidate.build, control.build)
  assert.deepEqual(fresh.build, candidate.build)
  assert.deepEqual(controlFresh.after, control.after)
  assert.deepEqual(candidate.before, control.before)
  assert.deepEqual(candidate.after, control.after)
  assert.deepEqual(fresh.after, candidate.after)
  assert.deepEqual(await readFile(moduleFile), original)

  assert.equal(fresh.after.frame, 1)
  assert.deepEqual(fresh.after.worldMembers, ['FixedPiece', 'HingePiece', 'Static'])
  assert.deepEqual(fresh.after.constraintMembers, ['FixedJoint', 'HingeJoint'])
  assert.equal(candidate.before.constraintMembers.length, 0)
  assert.deepEqual(candidate.after.world, candidate.before.world)
  assert.deepEqual(candidate.after.selection, candidate.before.selection)
  for (const [name, item] of Object.entries(candidate.before.objects)) {
    assert.deepEqual(candidate.after.objects[name].transform, item.transform, name)
    assert.equal(candidate.after.objects[name].body, item.body, name)
  }

  const fixed = fresh.after.objects.FixedJoint.joint
  assert.equal(fixed.type, 'FIXED')
  assert.deepEqual([fixed.object1, fixed.object2], ['Static', 'FixedPiece'])
  assert.equal(fixed.use_limit_ang_z, false)
  const hinge = fresh.after.objects.HingeJoint.joint
  assert.equal(hinge.type, 'HINGE')
  assert.deepEqual([hinge.object1, hinge.object2], ['Static', 'HingePiece'])
  assert.equal(hinge.use_limit_ang_z, true)
  assert.deepEqual([hinge.limit_ang_z_lower, hinge.limit_ang_z_upper], [-0.625, 0.375])
  t.diagnostic(`Blender ${fresh.build.version}; build hash ${fresh.build.buildHash}; HINGE limits -0.625…+0.375 radians`)

  await t.test('reject invalid refs, unsafe context and invalid limits without new joint, saved byte edits or partial updates', () => {
    const invalid = run('reject', moduleFile)
    assert.equal(invalid.rejected, true)
    assert.deepEqual(invalid.after, fresh.after)
  })
  assert.deepEqual(await readFile(moduleFile), original)
  assert.deepEqual(run('reopen', moduleFile).after, fresh.after)
})
