import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
test('actual App integration preserves independent ordinary extrusion, pointer Alt+E and stale/modal guards',async()=>{
 const s=await readFile(new URL('../../../src/App.vue',import.meta.url),'utf8')
 assert.match(s,/add\('extrude-normals'.*openExtrudeNormals/)
 assert.match(s,/add\('extrude'.*openExtrude/)
 assert.match(s,/if\(e.code==='KeyE'&&e.altKey[\s\S]{0,490}openMeshContext\(\[snapPointer.*true\)/)
 assert.match(s,/if\(op==='extrude_along_normals'\)\{[\s\S]{0,1100}validExtrudeNormalsReceipt/)
 assert.match(s,/watch\(extrudeNormalsEligible.*sameExtrudeNormalsScope/)
 const dlg=await readFile(new URL('../../../src/modules/mesh-35/ExtrudeNormalsDialog.vue',import.meta.url),'utf8')
 assert.match(dlg,/均匀厚度 Even Thickness/);assert.match(dlg,/:disabled="!valid"/)
 assert.match(dlg,/DialogClose as-child/)
})

import {createRequire} from 'node:module'
import * as logic from '../../../src/modules/mesh-35/extrude-normals-ui.mjs'
const require=createRequire(new URL('../../../package.json',import.meta.url))
const Vue=require('vue'),{parse,babelParse}=require('@vue/compiler-sfc')
const appFile=await readFile(new URL('../../../src/App.vue',import.meta.url),'utf8')
const script=parse(appFile).descriptor.scriptSetup.content
const ast=babelParse(script,{sourceType:'module'}).program.body
test('actual App normal extrusion modal: competing tool guards, cancel/stale no write, exactly once revision POST',async t=>{
 const names=['desc','edit','extrudeNormalsOpen','extrudeNormalsReceiptGeneration','extrudeNormalsLiveState','extrudeNormalsEligible','openExtrudeNormals','closeExtrudeNormals','applyExtrudeNormals']
 const body=ast.filter(n=>names.includes(n.id?.name)||n.declarations?.some(d=>names.includes(d.id?.name))||
 n.expression?.callee?.name==='watch'&&(n.expression.arguments[0]?.name==='extrudeNormalsEligible'||script.slice(n.start,n.end).includes('extrudeNormalsReceiptGeneration++')))
 const faces=[[0,1,3,2],[2,3,7,6],[6,7,5,4],[4,5,1,0],[2,6,4,0],[7,3,1,5]]
 const edges=[...new Set(faces.flatMap(f=>f.map((a,i)=>[a,f[(i+1)%4]].sort().join(','))))].map(x=>x.split(',').map(Number))
 const mesh={name:'Cube',count:[8,12,6],extrudeNormalsBlock:null,extrudeNormalsDistance:{min:-3.4028234663852886e38,max:3.4028234663852886e38,default:0},vertices:[[-1,-1,-1],[-1,-1,1],[-1,1,-1],[-1,1,1],[1,-1,-1],[1,-1,1],[1,1,-1],[1,1,1]],edges,faces}
 for(const ids of [[0],[0,2],[0,1,2,3,4,5]]){const live={enabled:true,mode:'f',object:'Cube',workspace:'layout',epoch:1,revision:1,mesh,ids};const scope=logic.extrudeNormalsEligibility(live).scope;assert.ok(scope);assert.deepEqual(logic.extrudeNormalsCommand(scope,live,{distance:'-.25',even:true}).data,{mode:'f',ids,distance:-.25,even:true})}
 const {ref,computed,watch,shallowRef}=Vue,state=ref({revision:6,mesh}),calls=[],accepts=[],verified=[]
 const args={vertexCreaseOpen:ref(false),objectDeleteOpen:ref(false),...logic,validExtrudeNormalsReceipt:(...args)=>{verified.push(args);return logic.validExtrudeNormalsReceipt(...args)},ref,computed,watch,shallowRef,state,mesh:computed(()=>state.value.mesh),mode:ref('f'),sel:ref([5,1]),name:ref(mesh.name),
 vertexGroupDocumentEpoch:ref(2),workspace:ref('layout'),canTopologyPreview:ref(true),tool:ref('select'),localTarget:ref(null),insetActive:ref(false),
 extrudeActive:ref(false),slideVertexActive:ref(false),duplicateElementsActive:ref(false),duplicatePlacement:ref(null),regionPending:ref(false),knifeScope:ref(null),
 proportionalSession:ref(null),gridFillOpen:ref(false),vertexBevelOpen:ref(false),individualExtrudeOpen:ref(false),individualInsetOpen:ref(false),checkerOpen:ref(false),shrinkFattenOpen:ref(false),bisectOpen:ref(false),sphereOpen:ref(false),splitNonplanarOpen:ref(false),deleteLooseOpen:ref(false),degenerateDissolveOpen:ref(false),solidifyFacesOpen:ref(false),spinWireOpen:ref(false),outsetOpen:ref(false),pendingFrame:ref(null),
 meshContextOpen:ref(false),modelingMenu:ref(''),opSearchOpen:ref(false),knifeModalPresent:()=>false,vp:{isCircleSelecting:()=>false,isLassoSelecting:()=>false},
 numericTransform:ref(null),previewing:ref(false),inCamera:ref(false),online:ref(true),busy:ref(false),readOnlyObject:ref(null),modelLocked:ref(false),
 objectPicked:ref(true),display:ref('edit'),err:ref(''),status:ref(''),meshPickHistory:ref([]),auth:'fixture',
 api(url,init){return new Promise(resolve=>calls.push({url,wire:JSON.parse(init.body),resolve}))},accept(...v){accepts.push(v)}}
 const effect=Vue.effectScope();t.after(()=>effect.stop())
 const expose=names.filter(n=>n!=='extrudeNormalsReceiptGeneration').concat(['extrudeNormalsSession','extrudeNormalsDraft'])
 const a={...args,...effect.run(()=>new Function(...Object.keys(args),body.map(n=>script.slice(n.start,n.end)).join('\n')+'\nreturn {'+expose.join(',')+'}')(...Object.values(args)))}
 for(const flag of ['individualExtrudeOpen','individualInsetOpen','checkerOpen','shrinkFattenOpen','bisectOpen','sphereOpen','splitNonplanarOpen','deleteLooseOpen','degenerateDissolveOpen','solidifyFacesOpen','spinWireOpen','outsetOpen','vertexBevelOpen','gridFillOpen','knifeScope','proportionalSession','regionPending','pendingFrame']){
  const prev=a[flag].value;a[flag].value=true;assert.equal(a.openExtrudeNormals(),false);a[flag].value=prev
  assert.ok(a.openExtrudeNormals());a[flag].value=true;assert.equal(a.extrudeNormalsOpen.value,false);a[flag].value=prev
 }
 assert.ok(a.openExtrudeNormals());a.closeExtrudeNormals();assert.equal(calls.length,0)
 assert.ok(a.openExtrudeNormals());const stale=a.extrudeNormalsSession.value
 a.workspace.value='modeling';a.workspace.value='layout';assert.equal(a.extrudeNormalsOpen.value,false)
 assert.ok(a.openExtrudeNormals());a.extrudeNormalsDraft.value={distance:'.2'}
 await a.applyExtrudeNormals({scope:stale,draft:a.extrudeNormalsDraft.value});assert.equal(calls.length,0)
 const captured={scope:a.extrudeNormalsSession.value,draft:a.extrudeNormalsDraft.value}
 const pending=a.applyExtrudeNormals(captured);await a.applyExtrudeNormals(captured)
 assert.equal(calls.length,1);assert.deepEqual(calls[0].wire,{op:'extrude_along_normals',revision:6,object:'Cube',data:{mode:'f',ids:[1,5],distance:.2,even:false}})
 calls[0].resolve({revision:7,mesh});await pending
 assert.equal(accepts.length,0);assert.match(a.err.value,/不要重复提交/);assert.equal(verified.length,1)
 for(const flag of ['individualInsetOpen','checkerOpen','shrinkFattenOpen','bisectOpen','sphereOpen']){
   assert.ok(a.openExtrudeNormals())
   a.extrudeNormalsDraft.value={distance:'.2'}
   const pending=a.applyExtrudeNormals({scope:a.extrudeNormalsSession.value,draft:a.extrudeNormalsDraft.value})
   a[flag].value=true;a[flag].value=false
   calls.at(-1).resolve({revision:7,mesh});await pending
   assert.equal(verified.length,1,'stale modal ABA should not reach receipt validator: '+flag)
   assert.equal(accepts.length,0);assert.match(a.err.value,/不要重复提交/)
 }
})
test('actual keyboard dispatch: Alt+E uses pointer and distinct extrude menu, E legacy, blocked with modal',()=>{
 const start=script.indexOf('function keyboard(e){'),end=script.indexOf("  if(k==='j'&&!e.shiftKey&&!e.repeat",start)
 assert(start>=0&&end>start)
 const code=script.slice(start,end)+'\n}\nreturn keyboard',events=[]
 const canvas={matches:x=>x==='canvas',closest:()=>null,getBoundingClientRect:()=>({left:20,top:40,width:600,height:400})}
 const args=Object.fromEntries([...new Set([...code.matchAll(/\b([A-Za-z_]\w*)\.value\b/g)].map(x=>x[1]))].map(n=>[n,Vue.ref(false)]))
 Object.assign(args,{tool:Vue.ref('select'),display:Vue.ref('edit'),mode:Vue.ref('f'),host:Vue.ref({querySelector:()=>canvas}),pointerAddMenu:Vue.ref(null),
 getKeyboardContext:()=>({region:'viewport',focus:'viewport'}),blendOpenKey:()=>false,blendSaveKey:()=>null,numericTransformKey:()=>false,
 snapPointer:{x:110,y:150},openMeshContext:(point,filter)=>{events.push(['popup',point,filter]);return true},openExtrude:p=>{events.push(['ordinary',p]);return true},
 vp:{isLassoSelecting:()=>false,isCircleSelecting:()=>false,grabKey:()=>false,checkProportionalViewGuard:()=>false}})
 const kb=new Function(...Object.keys(args),code)(...Object.values(args))
 const key=altKey=>{const e={code:'KeyE',key:'e',ctrlKey:false,shiftKey:false,altKey,metaKey:false,target:canvas,preventDefault(){this.defaultPrevented=true}};kb(e);return e}
 assert.ok(key(true).defaultPrevented);assert.deepEqual(events,[['popup',[90,110],true]])
 assert.ok(key(false).defaultPrevented);assert.deepEqual(events.at(-1),['ordinary',true])
 args.extrudeNormalsOpen.value=true;key(true);key(false);assert.equal(events.length,2)
})
