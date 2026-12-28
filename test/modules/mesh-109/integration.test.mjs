import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
const root=process.cwd();
test('MESH-109 native UV Seam stays separate from legacy edge_seam',async()=>{
 const [index,worker,mod,card]=await Promise.all([
  readFile(path.join(root,'server/index.mjs'),'utf8'),readFile(path.join(root,'server/worker.py'),'utf8'),
  readFile(path.join(root,'server/modules/mesh-109/native_seam.py'),'utf8'),
  readFile(path.join(root,'docs/tasks/mesh-109-native-seam.md'),'utf8')
 ]);
 assert.match(index,/'edge_seam_native'/); assert.match(index,/原生 UV 接缝/);
 assert.match(worker,/from native_seam import apply_seam_native/);
 assert.match(worker,/op == 'edge_seam_native'/);
 assert.match(mod,/bpy\.ops\.mesh\.mark_seam/); assert.match(mod,/clear/);
 assert.match(card,/edge_seam/); assert.match(card,/MARK\/CLEAR Seam/); assert.match(card,/edge_seam_native/);
});
