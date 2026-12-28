import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
const root=process.cwd();
test('MESH-107 native Flip Normals stays within existing normals API',async()=>{
 const [worker,mod,card]=await Promise.all([
  readFile(path.join(root,'server/worker.py'),'utf8'),
  readFile(path.join(root,'server/modules/mesh-107/native_flip_normals.py'),'utf8'),
  readFile(path.join(root,'docs/tasks/mesh-107-native-flip-normals.md'),'utf8')
 ]);
 assert.match(worker,/from native_flip_normals import apply_flip_normals/);
 assert.match(worker,/op == 'normals' and data\.get\('method'\) == 'FLIP'/);
 assert.match(mod,/bpy\.ops\.mesh\.flip_normals/);
 assert.match(card,/OUTSIDE/); assert.match(card,/不修改 `src\/App\.vue`/);
});
