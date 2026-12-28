import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
const root=process.cwd();
test('MESH-110 native Sharp stays separate from legacy edge_sharp',async()=>{
 const [index,worker,mod,card]=await Promise.all([
  readFile(path.join(root,'server/index.mjs'),'utf8'),readFile(path.join(root,'server/worker.py'),'utf8'),
  readFile(path.join(root,'server/modules/mesh-110/native_sharp.py'),'utf8'),
  readFile(path.join(root,'docs/tasks/mesh-110-native-sharp.md'),'utf8')
 ]);
 assert.match(index,/'edge_sharp_native'/); assert.match(index,/原生锐边/);
 assert.match(worker,/from native_sharp import apply_sharp_native/);
 assert.match(worker,/op == 'edge_sharp_native'/);
 assert.match(mod,/bpy\.ops\.mesh\.mark_sharp/); assert.match(mod,/clear/);
 assert.match(card,/edge_sharp/); assert.match(card,/MARK\/CLEAR Sharp/); assert.match(card,/edge_sharp_native/);
});
