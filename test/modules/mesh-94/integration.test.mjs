import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
const root=path.resolve(fileURLToPath(new URL('../../../',import.meta.url)))
test('MESH94 public worker/API/Edge menu route is wired without widening native scope',async()=>{
 const [index,worker,app,menu]=await Promise.all(['server/index.mjs','server/worker.py','src/App.vue','src/modules/ui-edge-menu/edge-menu.mjs'].map(x=>readFile(path.join(root,x),'utf8')))
 assert.match(index,/'freestyle_edge'/);assert.match(index,/raw\.op==='freestyle_edge'/)
 assert.match(worker,/from native_freestyle_edge import apply_freestyle_edge/);assert.match(worker,/op == 'freestyle_edge'/)
 assert.match(menu,/MARK_FREESTYLE.*true/);assert.match(menu,/CLEAR_FREESTYLE.*true/);assert.match(menu,/freestyleEdgePreflight/)
 assert.match(app,/freestyleEdgePreflight/);assert.match(app,/edit\('freestyle_edge',\{mode:'e',ids:\[\.\.\.sel\.value\],clear:kind==='CLEAR_FREESTYLE'\}/)
})
