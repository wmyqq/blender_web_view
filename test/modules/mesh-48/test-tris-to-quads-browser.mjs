import {test} from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtemp, readFile, rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join, resolve} from 'node:path'

const chrome = process.env.CHROME_BIN
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
async function until(fn, label) {
  for (let i = 0; i < 180; i++) {
    const result = await fn()
    if (result) return result
    await sleep(35)
  }
  throw new Error('Timeout: ' + label)
}

test('real Chromium renders and operates the MESH-48 dialog over fixture transport',
  {skip: !chrome, timeout: 65000}, async () => {
    const [{createServer}, {default: vue}] = await Promise.all([import('vite'), import('@vitejs/plugin-vue')])
    const root = resolve(import.meta.dirname, '../../..')
    const profile = await mkdtemp(join(tmpdir(), 'mesh48-chromium-'))
    const server = await createServer({root, configFile: false, plugins: [vue()],
      cacheDir: join(profile, 'vite'), server: {host: '127.0.0.1', port: 0},
      optimizeDeps: {noDiscovery: true, include: ['vue', 'reka-ui']}})
    let child, ws
    try {
      await server.listen()
      child = spawn(chrome, ['--headless=new', '--no-sandbox', '--disable-dev-shm-usage',
        '--remote-debugging-port=0', '--window-size=1120,720', '--user-data-dir=' + profile, 'about:blank'],
      {stdio: 'ignore'})
      const port = await until(async () => {
        try { return Number((await readFile(join(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0]) }
        catch { return null }
      }, 'Chromium')
      const tabs = await fetch('http://127.0.0.1:' + port + '/json/list').then(response => response.json())
      ws = new WebSocket(tabs.find(tab => tab.type === 'page').webSocketDebuggerUrl)
      await once(ws, 'open')
      let next = 0
      const pending = new Map()
      ws.onmessage = event => {
        const result = JSON.parse(event.data)
        pending.get(result.id)?.(result)
      }
      async function cdp(method, params = {}) {
        const id = ++next
        const response = new Promise((resolve, reject) => {
          const timer = setTimeout(() => { pending.delete(id); reject(new Error(method + ' timeout')) }, 5500)
          pending.set(id, result => { clearTimeout(timer); pending.delete(id); resolve(result) })
        })
        ws.send(JSON.stringify({id, method, params}))
        const result = await response
        assert.ok(!result.error, JSON.stringify(result.error))
        return result.result
      }
      async function js(expression) {
        const result = await cdp('Runtime.evaluate', {expression, awaitPromise: true, returnByValue: true})
        assert.ok(!result.exceptionDetails, JSON.stringify(result.exceptionDetails))
        return result.result.value
      }
      const find = selector => 'document.querySelector(' + JSON.stringify(selector) + ')'
      const dialog = find('.tris-to-quads-dialog[data-state="open"]')
      const btn = label => '[...(' + dialog + '?.querySelectorAll("button")??[])].find(b=>b.textContent.trim()===' +
        JSON.stringify(label) + ')'
      const phase = value => until(() => js('document.querySelector("#phase")?.textContent===' + JSON.stringify(value)), value)
      const closed = () => until(async () => !await js('!!' + dialog), 'dialog closed')
      const records = () => js('JSON.parse(document.querySelector("#records").textContent)')
      const vary = next => js('trisFixture.vary(' + JSON.stringify(next) + ')')
      async function click(query) {
        const p = await until(() => js('(()=>{const e=' + query + ';if(!e?.getClientRects().length)return null;' +
          'e.scrollIntoView({block:"nearest",inline:"nearest"});const r=e.getBoundingClientRect();' +
          'return {x:r.x+r.width/2,y:r.y+r.height/2}})()'), query)
        for (const type of ['mousePressed', 'mouseReleased'])
          await cdp('Input.dispatchMouseEvent', {type, ...p, button: 'left', clickCount: 1})
      }
      async function key(key, code, windowsVirtualKeyCode, modifiers = 0) {
        for (const type of ['keyDown', 'keyUp'])
          await cdp('Input.dispatchKeyEvent', {type, key, code, windowsVirtualKeyCode, modifiers})
      }
      const face = find('.tris-to-quads-dialog input[type=number]')
      const uvs = find('.tris-to-quads-dialog input[type=checkbox]')
      async function angle(text) {
        await click(face)
        await key('a', 'KeyA', 65, 2)
        await cdp('Input.insertText', {text})
      }
      const open = find('#opener')
      const preview = btn('计算预览'), apply = btn('应用四边化'), discard = btn('调整参数')
      await cdp('Page.navigate', {url: 'http://127.0.0.1:' + server.httpServer.address().port +
        '/test/modules/mesh-48/browser/index.html'})
      await click(open)
      assert.equal(await js(face + '.value'), '40')
      assert.ok(await js(apply + '.disabled'))
      await angle('181')
      assert.ok(await js(preview + '.disabled'))
      await angle('65')
      await click(uvs)
      await key('Enter', 'Enter', 13)
      assert.deepEqual(await records(), [])
      await click(preview)
      await phase('ready')
      assert.match(await js(dialog + '.textContent'), /4／5／2\s*→\s*4／4／1/)
      assert.ok(await js(face + '.matches(":disabled")'))
      await click(discard)
      await phase('idle')
      assert.deepEqual((await records()).map(row => row.kind), ['preview', 'cancel'])
      await click(preview)
      await phase('ready')
      await click(apply)
      await closed()
      await phase('idle')
      const wrote = await records()
      assert.deepEqual(wrote.map(row => row.kind), ['preview', 'cancel', 'preview', 'commit'])
      assert.equal(wrote[0].cmd.triangles.uvs, true)
      assert.equal(wrote[0].cmd.triangles.faceThreshold, 65 / 180 * Math.PI)
      assert.deepEqual(wrote[3].cmd.data, {...wrote[2].cmd.triangles,
        confirm: true, sequence: wrote[2].cmd.sequence, proof: 'a'.repeat(64)})
      await until(() => js('document.activeElement.id==="opener"'), 'focus restored')

      await vary('slow')
      await click(open)
      await click(preview)
      await phase('pending')
      await key('Escape', 'Escape', 27)
      await closed()
      await phase('idle')
      assert.deepEqual((await records()).slice(-2).map(row => row.kind), ['preview', 'cancel'])
      await click(open)
      await click(preview)
      await phase('pending')
      await vary('stale')
      await closed()
      await phase('idle')
      assert.deepEqual((await records()).slice(-2).map(row => row.kind), ['preview', 'cancel'])

      await vary('reject')
      await click(open)
      await click(preview)
      await phase('error')
      assert.match(await js(dialog + '.textContent'), /no faces can be joined/)
      assert.ok(await js(apply + '.disabled'))
      await click(discard)
      await phase('idle')
      await key('Escape', 'Escape', 27)
      await closed()
      assert.equal((await records()).filter(row => row.kind === 'commit').length, 1)
    } finally {
      ws?.close()
      if (child && child.exitCode === null && child.signalCode === null) {
        child.kill('SIGTERM')
        await once(child, 'exit')
      }
      await server.close()
      await rm(profile, {recursive: true, force: true})
    }
  })
