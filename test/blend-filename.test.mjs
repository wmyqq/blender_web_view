import {test} from 'node:test'
import assert from 'node:assert/strict'
import {blendDownloadName,blendDisposition} from '../src/blend-filename.mjs'
test('named download uses conventional .blend and safe UTF-8 disposition',()=>{
  assert.equal(blendDownloadName('  双孔安装底座  '),'双孔安装底座.blend')
  assert.equal(blendDownloadName('Mount.v2.BLEND'),'Mount.v2.blend')
  assert.equal(blendDownloadName('re\u0301vision.blend'),'révision.blend')
  assert.match(blendDisposition("Twin's (R2).blend",6),/filename="model-r6\.blend"; filename\*=UTF-8''Twin%27s%20%28R2%29\.blend/)
  assert.equal(blendDisposition(null,2),'attachment; filename="model-r2.blend"')
})
test('named download rejects path traversal, device names, ambiguity and injection',()=>{
  for(const x of ['a\\b','../a.blend','C:a','x\ry','x\u202E','x\0','x/y','file.obj','file.', 'x .blend',
    '.hidden.blend','CON','NUL.project.blend','COM9.blend','LPT¹','CONIN$','AUX ','','.','..','a.blend.blend*','中'.repeat(61),'\uD800'])
    assert.equal(blendDownloadName(x),null,x)
})
