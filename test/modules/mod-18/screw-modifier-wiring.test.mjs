import assert from 'node:assert/strict'
import test from 'node:test'
import {readFile} from 'node:fs/promises'

const read=async path=>readFile(new URL('../../../'+path,import.meta.url),'utf8')

test('MOD18 Screw modifier is connected through worker, server allow-list, App and control slot',async()=>{
  const [adapter,worker,server,app,panel,layout]=await Promise.all([
    read('server/modules/mod-18/screw_modifier.py'),
    read('server/worker.py'),
    read('server/index.mjs'),
    read('src/App.vue'),
    read('src/modules/mod-18/ScrewPanel.vue'),
    read('src/modules/ui-07/modifier-control-layout.mjs'),
  ])
  assert.match(adapter,/configure_screw/)
  assert.match(adapter,/screw_preview_block/)
  assert.match(worker,/from screw_modifier import configure_screw, screw_preview_block/)
  assert.match(worker,/if op=='screw_modifier':/)
  assert.match(worker,/"screwPreviewBlock"/)
  assert.match(server,/'screw_modifier'/)
  assert.match(app,/ScrewPanel/)
  assert.match(app,/edit\('screw_modifier'/)
  assert.match(app,/#SCREW/)
  assert.match(layout,/'SCREW'/)
})
