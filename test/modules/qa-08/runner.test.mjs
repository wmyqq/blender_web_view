import test from 'node:test'
import assert from 'node:assert/strict'
import { collectTestFiles } from '../../../scripts/run-node-tests.mjs'

test('runner discovers QA-06 and excludes browser helper entrypoints', async () => {
  const files = await collectTestFiles()
  assert.ok(files.includes('test/modules/qa-06/app-source-integrity.test.mjs'))
  assert.ok(files.includes('test/modules/qa-08/runner.test.mjs'))
  assert.ok(!files.includes('test/modules/mat-20/browser/main.mjs'))
  assert.ok(!files.includes('test/modules/ui-31/browser/main.mjs'))
  assert.ok(files.every(file => file.endsWith('.test.mjs')))
})
