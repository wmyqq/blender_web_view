import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import test from 'node:test'

const script = fileURLToPath(new URL('./verify_native_base_color_texture.py', import.meta.url))

test('MAT-21 native Base Color Image Texture packs PNG/JPEG and survives source deletion and reopen', {timeout:120_000}, () => {
  const result = spawnSync(process.env.BLENDER_BIN || 'blender',
    ['-b', '--factory-startup', '--python-exit-code', '1', '--python', script],
    {encoding:'utf8', timeout:110_000, maxBuffer:2 * 1024 * 1024})
  assert.ifError(result.error)
  assert.equal(result.status, 0, [result.stdout, result.stderr].join('\n'))
  assert.match(result.stdout, /MAT21_NATIVE_PASS/, [result.stdout,result.stderr].join('\n'))
})
