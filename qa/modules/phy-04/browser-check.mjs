// Opt-in Chromium acceptance of the actual Vue panel on a loopback-only Vite host.
import {spawn, spawnSync} from 'node:child_process'
import {once} from 'node:events'
import {mkdtemp, rm} from 'node:fs/promises'
import {createServer} from 'node:http'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {parseArgs} from 'node:util'
import {createServer as createVite} from 'vite'

const {values} = parseArgs({options:{
  chrome:{type:'string', default:process.env.CHROME_BIN ?? 'chromium'},
  timeout:{type:'string', default:'45'},
}})
const timeout = Number(values.timeout)
if (!Number.isInteger(timeout) || timeout < 5 || timeout > 180) throw new Error('--timeout must be 5–180 seconds')
const root = fileURLToPath(new URL('../../../', import.meta.url))

async function run() {
  const ver = spawnSync(values.chrome, ['--version'], {encoding:'utf8', timeout:10000})
  if (ver.status !== 0) throw new Error(`Chromium executable unavailable: ${ver.error?.code ?? ver.status}`)
  const scratch = await mkdtemp(join(tmpdir(), 'phy04-browser-'))
  let vite, web, browser, timer
  let diagnostic = ''
  try {
    vite = await createVite({root, cacheDir:join(scratch, 'vite'), logLevel:'warn',
      server:{middlewareMode:true, host:'127.0.0.1', hmr:false}})
    let resolveResult, rejectResult
    const result = new Promise((resolve, reject) => {resolveResult=resolve; rejectResult=reject})
    web = createServer(async (req, res) => {
      if (req.method !== 'POST' || req.url !== '/__phy04_result') {
        vite.middlewares(req, res, () => res.writeHead(404).end())
        return
      }
      try {
        const chunks = []
        let bytes = 0
        for await (const chunk of req) {
          bytes += chunk.length
          if (bytes > 16384) throw new Error('Oversized result')
          chunks.push(chunk)
        }
        const report = JSON.parse(Buffer.concat(chunks).toString('utf8'))
        if (report.schema !== 'phy04-vue-dom-v1' || !['failed','passed'].includes(report.status) ||
            !Array.isArray(report.checks) || report.transport !== 'deterministic mock' || report.matrices !== 'synthetic') {
          throw new Error('Invalid browser report')
        }
        res.writeHead(204).end()
        resolveResult(report)
      } catch (error) {
        res.writeHead(400).end()
        rejectResult(error)
      }
    })
    web.listen(0, '127.0.0.1')
    await once(web, 'listening')
    const url = `http://127.0.0.1:${web.address().port}/qa/modules/phy-04/demo.html?verify=1`
    browser = spawn(values.chrome, [
      '--headless=new', '--no-first-run', '--disable-background-networking', '--disable-dev-shm-usage',
      '--no-proxy-server', `--user-data-dir=${join(scratch,'chrome')}`, url,
    ], {stdio:['ignore','ignore','pipe']})
    browser.stderr.on('data', buffer => {diagnostic=(diagnostic+buffer).slice(-3000)})
    browser.once('error', rejectResult)
    browser.once('exit', (code, signal) => rejectResult(new Error(`Chromium exited before reporting: ${code ?? signal}`)))
    timer = setTimeout(() => rejectResult(new Error('Timed out waiting for actual browser DOM checks')), timeout*1000)
    const report = await result
    return {...report, browser:ver.stdout.trim()}
  } catch (error) {
    if (diagnostic) console.error(diagnostic.replaceAll(scratch,'[profile]'))
    throw error
  } finally {
    clearTimeout(timer)
    if (browser?.pid && browser.exitCode === null && browser.signalCode === null) {
      const exit = once(browser, 'exit')
      browser.kill('SIGTERM')
      const kill = setTimeout(() => browser.kill('SIGKILL'), 1200)
      await exit
      clearTimeout(kill)
    }
    if (web?.listening) {
      web.closeAllConnections()
      await new Promise(resolve => web.close(resolve))
    }
    if (vite) await vite.close()
    await rm(scratch,{recursive:true,force:true})
  }
}

try {
  const result = await run()
  console.log(JSON.stringify(result,null,2))
  if (result.status !== 'passed') process.exitCode = 1
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
