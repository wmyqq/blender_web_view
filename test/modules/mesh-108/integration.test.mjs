import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
const root=process.cwd();
test('MESH-108 native Edge Rotate is separate from legacy rotate_edge',async()=>{
 const [index,worker,mod,card]=await Promise.all([
  readFile(path.join(root,'server/index.mjs'),'utf8'),readFile(path.join(root,'server/worker.py'),'utf8'),
  readFile(path.join(root,'server/modules/mesh-108/native_edge_rotate.py'),'utf8'),
  readFile(path.join(root,'docs/tasks/mesh-108-native-edge-rotate.md'),'utf8')
 ]);
 assert.match(index,/'edge_rotate_native'/); assert.match(index,/原生旋转边/);
 assert.match(worker,/from native_edge_rotate import apply_edge_rotate_native/);
 assert.match(worker,/op == 'edge_rotate_native'/);
 assert.match(mod,/bpy\.ops\.mesh\.edge_rotate/); assert.match(mod,/use_ccw/);
 assert.match(card,/rotate_edge/); assert.match(card,/不修改 `src\/App\.vue`/);
});
