import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'

test('MESH-54 native dissolve-faces route is explicitly wired', async()=>{
 const worker=await fs.readFile('server/worker.py','utf8'),server=await fs.readFile('server/index.mjs','utf8')
 assert.match(worker,/elif op == 'dissolve_faces':[\s\S]*dissolve_faces_from_request\(ob,bm,data\)/)
 assert.match(worker,/bmesh\.ops\.dissolve_faces\(bm,faces=faces,use_verts=False\)/)
 assert.match(server,/'dissolve_edge','dissolve_faces','connect_vertex_path'/)
})
