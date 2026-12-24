import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {objectShadingEnabled,validObjectShadingRequest,validObjectShadingReceipt} from '../../../server/modules/core-16/object-shading-contract.mjs'
const raw={op:'object_shading',object:'Cube',revision:2,data:{mode:'OBJECT',selected:['Cube'],smooth:true,keepSharpEdges:true}}
const native={mesh:{name:'Cube',count:[8,12,6],objectShade:{block:null,smoothCount:6,faceCount:6}},objectShading:{kind:'OBJECT_SHADING',object:'Cube',smooth:true,keepSharpEdges:true,faceCount:6,smoothBefore:2,smoothAfter:6}}
test('CORE16 opt-in only, kill switch overrides, exact object-only request and native receipt before commit',()=>{
 for(const env of [{},{MODELER_ENABLE_DRAFT_OBJECT_SHADING:'0'},{MODELER_ENABLE_DRAFT_OBJECT_SHADING:'true'},{MODELER_ENABLE_DRAFT_OBJECT_SHADING:'1',MODELER_DISABLE_OBJECT_SHADING:'1'}])assert.equal(objectShadingEnabled(env),false)
 assert.equal(objectShadingEnabled({MODELER_ENABLE_DRAFT_OBJECT_SHADING:'1'}),true)
 assert.equal(validObjectShadingRequest(raw),true);assert.equal(validObjectShadingReceipt(native,raw),true)
 for(const change of [{object:'\0'},{object:'a'.repeat(64)},{object:'\ud800'},{revision:-1},{revision:0.5},{unknown:true},...['smooth','keepSharpEdges','selected','mode'].map(key=>({data:{...raw.data,[key]:key==='smooth'?null:false}})),{data:{...raw.data,selected:['Cube','Other']}},{data:{...raw.data,extra:1}}])assert.equal(validObjectShadingRequest({...raw,...change}),false)
 for(const change of [{kind:'EDIT'},{object:'Other'},{keepSharpEdges:false},{faceCount:0},{faceCount:7},{smoothBefore:6},{smoothBefore:7},{smoothAfter:0},{extra:1}])assert.equal(validObjectShadingReceipt({...native,objectShading:{...native.objectShading,...change}},raw),false)
 assert.equal(validObjectShadingReceipt({...native,mesh:{...native.mesh,objectShade:{block:'bad',smoothCount:null,faceCount:null}}},raw),false)
 assert.equal(validObjectShadingReceipt({...native,mesh:{...native.mesh,name:'Other'}},raw),false)
})
test('CORE16 synthetic typed schema/planarity guard tests (not Blender)',()=>{
 const script=fileURLToPath(new URL('object-shading-static.py',import.meta.url));const out=execFileSync('python3',['-B',script],{encoding:'utf8',stdio:'pipe'});assert.equal(typeof out,'string')
})
test('CORE16 native-only gate in backend, actual object operator and independent selection restoration; Auto Smooth remains distinct',async()=>{
 const [server,worker,source,menu]=await Promise.all(['server/index.mjs','server/worker.py','server/modules/core-16/object_shading.py','src/modules/ui-object-context/object-context.mjs'].map(p=>readFile(new URL('../../../'+p,import.meta.url),'utf8')))
 assert.match(server,/objectShadingEnabled\(process\.env\)/);assert.match(server,/raw\.op==='object_shading'&&\(!objectShadeEnabled\|\|!validObjectShadingRequest\(raw\)\)/)
 assert.match(server,/raw\.op==='object_shading'&&!validObjectShadingReceipt\(r,raw\)/)
 assert.match(worker,/if op=='object_shading':\s*require\(os\.environ\.get\('MODELER_ENABLE_DRAFT_OBJECT_SHADING'\)=='1'/)
 assert.match(source,/bpy\.ops\.object\.shade_smooth if wanted else bpy\.ops\.object\.shade_flat/)
 assert.match(source,/operator\('EXEC_DEFAULT',keep_sharp_edges=True\)/);assert.match(source,/finally:\s*for other,selected in saved\[1\]:/)
 assert.doesNotMatch(source,/bmesh\.ops\.|\.use_smooth\s*=\s*(True|False|wanted|smooth)|bpy\.ops\.object\.mode_set/)
 assert.match(menu,/row\('SHADE_SMOOTH','平滑着色','Shade Smooth'(?:,true)?\)/);assert.match(menu,/row\('SHADE_AUTO_SMOOTH','自动平滑着色','Shade Auto Smooth',true\)/)
 assert.match(menu,/const shadeSupported=Object\.freeze\(\['SHADE_SMOOTH','SHADE_FLAT'\]\)/)
 assert.match(menu,/const autoSmooth=allowed\?\.SHADE_AUTO_SMOOTH===true&&safeSingle&&typeof autoSmoothKey==='string'&&autoSmoothKey\.length>0\?autoSmoothKey:null/)
})
