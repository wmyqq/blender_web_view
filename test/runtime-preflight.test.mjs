import {test} from 'node:test'
import assert from 'node:assert/strict'
import {supportedNode,readBlenderVersion,blenderMatch} from '../server/runtime-preflight.mjs'
test('runtime preflight reports only real stable version banners and distinguishes verified Blender',()=>{
 for(const v of ['v23.1.1','v22.12.0','v25.0.0','v22.20.0+custom'])assert.equal(supportedNode(v),true)
 for(const v of ['v22.11.9','v21.99.3','v22.12.0-rc.0','unrecognized'])assert.equal(supportedNode(v),false)
 assert.equal(readBlenderVersion('warning\r\nBlender 4.3.2\r\n build date 2024'), '4.3.2')
 assert.equal(readBlenderVersion('Blender 5.3.0 Alpha'), '5.3.0')
 assert.equal(readBlenderVersion('not Blender 4.3.2'),null)
 assert.equal(blenderMatch('4.3.2'),'matched')
 assert.equal(blenderMatch('5.3.0'),'unverified')
})
