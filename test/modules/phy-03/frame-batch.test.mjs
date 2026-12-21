import {test} from 'node:test'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'

const script = fileURLToPath(new URL('./test_frame_batch.py', import.meta.url))
const root = fileURLToPath(new URL('../../../', import.meta.url))
const python = process.env.PYTHON_BIN || 'python3'

test('PHY-03 deterministic scheduler regressions', {timeout: 30000}, t => {
  const out = execFileSync(python, ['-B', '-u', script], {
    cwd: root, encoding: 'utf8', timeout: 25000, stdio: ['ignore', 'pipe', 'pipe'],
    env: {...process.env, PYTHONUNBUFFERED: '1'}
  })
  if (out.trim()) t.diagnostic(out.trim())
})

const native = fileURLToPath(new URL('./native_scheduler_e2e.py', import.meta.url))

test('PHY-03 real Blender scheduler closure, reverse replay and unchanged source fixture', {timeout: 105000}, t => {
  const out = execFileSync(python, ['-B', '-u', native], {
    cwd: root, encoding: 'utf8', timeout: 100000, stdio: ['ignore', 'pipe', 'pipe']
  })
  if (out.trim()) t.diagnostic(out.trim())
})
