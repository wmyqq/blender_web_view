import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
const root=process.cwd();
test('MESH-106 native Fill Grid wiring stays leaf-scoped and distinct from Grid Fill',async()=>{
 const [index,worker,mod,card]=await Promise.all([
  readFile(path.join(root,'server/index.mjs'),'utf8'),readFile(path.join(root,'server/worker.py'),'utf8'),
  readFile(path.join(root,'server/modules/mesh-106/native_fill_grid.py'),'utf8'),
  readFile(path.join(root,'docs/tasks/mesh-106-fill-grid.md'),'utf8')
 ]);
 assert.match(index,/'fill_grid_native'/);assert.match(index,/原生 Fill Grid/);
 assert.match(worker,/from native_fill_grid import apply_fill_grid/);assert.match(worker,/op == 'fill_grid_native'/);
 assert.match(mod,/bpy\.ops\.mesh\.fill_grid/);assert.match(mod,/one.*闭合|闭合边界/u);
 assert.match(card,/不是.*MESH-25|MESH-25/);
 assert.doesNotMatch(card,/src\/App\.vue.*修改/);
});
