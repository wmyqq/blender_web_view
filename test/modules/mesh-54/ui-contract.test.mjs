import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const app=await readFile(new URL('../../../src/App.vue',import.meta.url),'utf8')
const menu=await readFile(new URL('../../../src/modules/ui-delete-menu/delete-menu.mjs',import.meta.url),'utf8')
const server=await readFile(new URL('../../../server/index.mjs',import.meta.url),'utf8')
test('MESH-54 face dissolve has guarded UI preview and native delete-menu route',()=>{
 assert.match(app,/const canDissolveFaces=computed\(\(\)=>[^\n]*mode\.value==='f'/)
 assert.match(app,/api\('\/api\/preview-dissolve-faces'/)
 assert.match(app,/edit\('dissolve_faces',\{mode:'f',ids:d\.ids\}/)
 assert.match(app,/dissolveFacesDialog/)
 assert.match(app,/kind==='dissolve-faces'\)return openDissolveFaces\(\)/)
 assert.match(menu,/\['dissolve-faces','溶解面','Dissolve Faces','f','dissolve'\]/)
 assert.match(menu,/dissolveFaces=false/)
 assert.match(server,/p==='\/api\/preview-dissolve-faces'/)
 assert.match(server,/op:'preview_dissolve_faces'/)
})
