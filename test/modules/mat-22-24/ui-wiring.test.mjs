import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../..')
const app=fs.readFileSync(path.join(root,'src/App.vue'),'utf8')
const server=fs.readFileSync(path.join(root,'server/index.mjs'),'utf8')
const worker=fs.readFileSync(path.join(root,'server/worker.py'),'utf8')

test('MAT22-24 panels, capabilities, routes and worker ops stay wired together',()=>{
  for(const panel of ['ImageInterpolationPanel','ImageExtensionPanel','ImageColorSpacePanel'])
    assert.match(app,new RegExp(panel))
  for(const capability of ['imageInterpolationEnabled','imageExtensionEnabled','imageColorSpaceEnabled'])
    assert.match(app,new RegExp(capability))
  for(const route of ['/api/image-interpolation','/api/image-extension','/api/image-color-space'])
    assert.match(server,new RegExp(route.replaceAll('/','\\/')))
  for(const op of ['material_image_interpolation','material_image_extension','material_image_color_space']) {
    assert.match(server,new RegExp(op))
    assert.match(worker,new RegExp(op))
  }
})
