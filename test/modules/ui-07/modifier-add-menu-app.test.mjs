import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import * as logic from '../../../src/modules/ui-07/modifier-add-menu.mjs'
const require=createRequire(new URL('../../../package.json',import.meta.url))
const Vue=require('vue'),{parse}=require('@vue/compiler-sfc')
test('actual App bridge invokes the existing named add commands and never Boolean or stale scopes',async()=>{
 const source=await readFile(new URL('../../../src/App.vue',import.meta.url),'utf8')
 const {descriptor}=parse(source),code=descriptor.scriptSetup.content
 const {babelParse}=require('@vue/compiler-sfc')
 const names=['modifierAddLiveState','acceptModifierAdd']
 const program=babelParse(code,{sourceType:'module'}).program.body
 const picked=names.map(name=>{const n=program.find(n=>n.id?.name===name);assert.ok(n,name);return code.slice(n.start,n.end)}).join('\n')
 const calls=[],ref=Vue.ref,args={...logic,name:ref('Cube'),vertexGroupDocumentEpoch:ref(1),state:ref({revision:4}),
  canSolidify:ref(true),modelLocked:ref(false),mesh:ref({modifierInfo:[],count:[8,12,6],objectHidden:false}),
  vp:{hasGrab:()=>false},propTab:ref('mods'),tool:ref('select'),insetActive:ref(false),extrudeActive:ref(false),
  slideVertexActive:ref(false),duplicateElementsActive:ref(false),duplicatePlacement:ref(null),regionPending:ref(false),
  meshContextOpen:ref(false),opSearchOpen:ref(false),globalThis:{document:{querySelector(){return null}}},
  writeArray:()=>calls.push('ARRAY'),writeBevel:()=>calls.push('BEVEL'),writePlanarDecimate:()=>calls.push('DECIMATE'),
  writeEdgeSplit:()=>calls.push('EDGE_SPLIT'),edit:(op,data)=>calls.push([op,data]),addSolidify:()=>calls.push('SOLIDIFY'),
  writeSubdivision:()=>calls.push('SUBSURF'),writeTriangulate:()=>calls.push('TRIANGULATE'),writeWeldModifier:()=>calls.push('WELD'),writeScrewModifier:()=>calls.push('SCREW')}
 const a=new Function(...Object.keys(args),picked+'\nreturn {modifierAddLiveState,acceptModifierAdd}')(...Object.values(args))
 const snapshot=a.modifierAddLiveState(),key=logic.snapshotKey(snapshot)
 for(const row of logic.visibleModifierRows('','generate',snapshot).filter(r=>!r.reason)){
  a.acceptModifierAdd(logic.modifierIntent(row,snapshot,key))
 }
 assert.deepEqual(calls,['ARRAY','BEVEL','DECIMATE','EDGE_SPLIT',['mirror',{enabled:true}],'SCREW','SOLIDIFY','SUBSURF','TRIANGULATE','WELD'])
 a.acceptModifierAdd({kind:'BOOLEAN',key,object:'Cube',revision:4,epoch:1})
 args.state.value={revision:5};a.acceptModifierAdd({kind:'ARRAY',key,object:'Cube',revision:4,epoch:1})
 assert.equal(calls.length,10)
})
