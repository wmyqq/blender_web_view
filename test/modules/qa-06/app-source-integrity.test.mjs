import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..')
const appPath = path.join(repoRoot, 'src', 'App.vue')
const forbiddenMarkers = [
  'Warning: truncated output',
  'tokens truncated',
  '… tokens truncated …',
]

export function scanAppSource(bytes) {
  const issues = []
  if (bytes.includes(Buffer.from([0]))) issues.push('contains NUL byte(s)')
  try {
    new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    issues.push('is not valid UTF-8')
  }
  const text = new TextDecoder('utf-8').decode(bytes)
  for (const marker of forbiddenMarkers) {
    if (text.includes(marker)) issues.push('contains forbidden marker: ' + marker)
  }
  return issues
}

test('src/App.vue is text-safe and free of transcript truncation markers', () => {
  const bytes = fs.readFileSync(appPath)
  const issues = scanAppSource(bytes)
  assert.deepEqual(issues, [], issues.join('; '))
})

test('ordinary ellipses and spread syntax are not corruption markers', () => {
  const bytes = Buffer.from('const status = "连接 Blender…"; const clone = {...source}\\n')
  assert.deepEqual(scanAppSource(bytes), [])
})

test('NUL and transcript marker are reported together', () => {
  const bytes = Buffer.from('ok\0Warning: truncated output\n')
  assert.deepEqual(scanAppSource(bytes), [
    'contains NUL byte(s)',
    'contains forbidden marker: Warning: truncated output',
  ])
})
