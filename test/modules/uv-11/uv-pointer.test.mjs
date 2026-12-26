import test from 'node:test'
import assert from 'node:assert/strict'
import {uvPointerRows,uvMenuLeafIds,uvMenuAllowed,uvMenuRowEnabled,uvMenuStep,canOpenUvMenu} from '../../../src/modules/uv-11/uv-pointer-menu.mjs'
test('native ordered root/unwrap, no extension or foreign command injection',()=>{
 assert.deepEqual(uvPointerRows.map(x=>x.id),['uv-unwrap-menu','uv-project-sep','uv-project-view','uv-project-view-bounds','uv-seam-sep','mark-seam','clear-seam','uv-reset-sep','uv-reset'])
 assert.deepEqual(uvMenuLeafIds(uvPointerRows[0].children),['uv-unwrap-ANGLE_BASED','uv-unwrap-CONFORMAL','uv-unwrap-minimum-stretch','uv-smart-project','uv-lightmap-pack','uv-follow-active-quads','uv-cube-project','uv-cylinder-project','uv-sphere-project'])
 const ok=id=>({id,enabled:true,run(){}})
 const live=[{children:[ok('uv-smart-project'),ok('uv-unwrap-CONFORMAL'),{id:'uv-cube-project',enabled:true},ok('bogus')]},ok('uv-pack'),ok('mark-seam')]
 const allowed=uvMenuAllowed(live)
 assert.deepEqual(allowed,['uv-unwrap-CONFORMAL','uv-smart-project','mark-seam'])
 const sub=uvPointerRows[0].children
 assert.equal(uvMenuStep(sub,allowed,null,1),'uv-unwrap-CONFORMAL')
 assert.equal(uvMenuStep(sub,allowed,'uv-unwrap-CONFORMAL',1),'uv-smart-project')
 assert.equal(uvMenuStep(sub,allowed,'uv-unwrap-CONFORMAL',-1),'uv-smart-project')
 assert.equal(uvMenuStep(sub,[],null,1),null)
 assert.ok(uvMenuRowEnabled(uvPointerRows[0],[]))
 assert.ok(!uvMenuRowEnabled(sub[5],allowed))
})
test('U belongs only to focused mesh edit canvas and unmodified, non-repeating input',()=>{
 const doc={};const canvas={ownerDocument:doc};doc.activeElement=canvas
 const event={target:canvas,code:'KeyU'}
 assert.ok(canOpenUvMenu(event,canvas,'edit'))
 for(const options of [{ctrlKey:true},{shiftKey:true},{altKey:true},{metaKey:true},{repeat:true},{defaultPrevented:true},{isComposing:true},{keyCode:229},{target:{}},{code:'KeyT'}])
   assert.equal(canOpenUvMenu({...event,...options},canvas,'edit'),false)
 assert.ok(!canOpenUvMenu(event,canvas,'object'))
 assert.ok(!canOpenUvMenu(event,canvas,'edit',true))
 doc.activeElement={};assert.ok(!canOpenUvMenu(event,canvas,'edit'))
})
