import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const text=async p=>readFile(new URL(p,import.meta.url),'utf8')

test('CORE15 default-on independent kill switch and normal native discovery; existing Shift+S ORIGIN remains legacy location-only',async()=>{
 const [server,worker,native,app]=await Promise.all([
  text('../../../server/index.mjs'),text('../../../server/worker.py'),text('./cursor-origin-http.test.mjs'),text('../../../src/App.vue')
 ])
 assert.match(server,/const cursorOriginResetEnabled=process\.env\.MODELER_DISABLE_CURSOR_ORIGIN_RESET!=='1'/)
 assert.match(server,/if\(raw\.op==='cursor_place'&&raw\.data\?\.target==='ORIGIN_MATRIX'\)\{\s*if\(!cursorOriginResetEnabled/)
 assert.equal((worker.match(/os\.environ\.get\("MODELER_DISABLE_CURSOR_ORIGIN_RESET"\) != "1"/g)||[]).length,2)
 assert.doesNotMatch(server+worker+native,/MODELER_ENABLE_DRAFT_CURSOR_ORIGIN_RESET|MODELER_RUN_DRAFT_CURSOR_ORIGIN_RESET/)
 assert.match(native,/delete env\.MODELER_DISABLE_CURSOR_ORIGIN_RESET;if\(!enabled\)env\.MODELER_DISABLE_CURSOR_ORIGIN_RESET='1'/)
 assert.doesNotMatch(native,/skip:|test\.skip\(|test\.todo\(/)
 assert.equal((native.match(/^test\(/gm)||[]).length,1)
 assert.match(native,/const r=await s\.edit\(s\.init\.revision,\{target:'ORIGIN'\}\)/)
 const snap=app.slice(app.indexOf('const snapDialog=ref('),app.indexOf('function placeCursorFromView'))
 assert.match(snap,/originAvailable\.value\?\{target:'ORIGIN'\}:null/)
 assert.doesNotMatch(snap,/ORIGIN_MATRIX|cursorOriginReset/)
 const context=app.slice(app.indexOf('// UI21: source-aligned Object context menu'))
 assert.match(context,/SNAP_CURSOR_ORIGIN:\!\!snap&&display\.value==='object'&&state\.value\?\.cursorOriginReset\?\.needed===true/)
 assert.match(context,/if\(kind==='SNAP_CURSOR_ORIGIN'\)return edit\('cursor_place',\{target:'ORIGIN_MATRIX'\}\)/)
})
