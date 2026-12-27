import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
const require=createRequire(import.meta.url)
const {parse}=require('@babel/parser')
const {VISITOR_KEYS}=require('@babel/types')
const peers={
 collapseProof:{op:'collapse_wire',preview:'/api/preview-collapse',cancel:'/api/cancel-collapse'},
 deleteLoopProof:{op:'delete_edge_loop',preview:'/api/preview-edge-loop',cancel:'/api/cancel-edge-loop'},
 subdivideWireProof:{op:'subdivide_wire',preview:'/api/preview-subdivide-wire',cancel:'/api/cancel-subdivide-wire'},
 subdivideMeshProof:{op:'subdivide_mesh',preview:'/api/preview-subdivide-mesh',cancel:'/api/cancel-subdivide-mesh'},
 bridgeEdgeLoopsProof:{op:'bridge_edge_loops_native',preview:'/api/preview-bridge-edge-loops',cancel:'/api/cancel-bridge-edge-loops'},
 trisProof:{op:'tris_to_quads',preview:'/api/preview-tris-to-quads',cancel:'/api/cancel-tris-to-quads'},
 extrudeVertexProof:{op:'extrude_vertex_wire',preview:'/api/preview-extrude-vertex',cancel:'/api/cancel-extrude-vertex'},
 materialPreserveProof:{op:'delete_mesh_object_preserve_material',preview:'/api/preflight-material-preserve-delete',cancel:'/api/cancel-material-preserve-delete'}
}
function* walk(n){if(!n?.type)return;yield n;for(const key of VISITOR_KEYS[n.type]??[]){const v=n[key];if(Array.isArray(v)){for(const a of v)yield*walk(a)}else yield*walk(v)}}
const nodes=n=>[...walk(n)]
const calls=(n,method,contracts)=>nodes(n).filter(v=>v.type==='CallExpression'&&v.callee?.type==='MemberExpression'&&v.callee.property?.name===method&&contracts.includes(v.callee.object?.name))
const named=(body,name)=>body.find(n=>n.type==='FunctionDeclaration'&&n.id?.name===name)
function sorted(a){return [...a].sort()}
function expect(n,method,contracts,label){
 const actual=calls(n,method,Object.keys(peers)).map(v=>v.callee.object.name)
 assert.deepEqual(sorted(actual),sorted(contracts),label)
 return actual
}
function run(path,contracts){
 const source=readFileSync(path,'utf8'),body=parse(source,{sourceType:'module'}).program.body
 const get=n=>source.slice(n.start,n.end)
 const route=path=>named(body,'handle').body.body.find(n=>n.type==='IfStatement'&&nodes(n.test).some(x=>x.type==='StringLiteral'&&x.value===path))
 const checks=[]
 for(const f of ['journal','importBlend']){expect(named(body,f),'invalidate',contracts,f);checks.push(f)}
 const op=named(body,'op')
 for(const manager of contracts){
  const branch=op.body.body.find(n=>n.type==='IfStatement'&&get(n.test).replace(/\s/g,'')==="raw?.op!=='"+peers[manager].op+"'")
  assert.ok(branch,manager+' peer-mismatch guard absent');expect(branch,'invalidate',[manager],manager+' peer-mismatch');checks.push(manager+' mismatch')
 }
 for(const [label,needle] of [['malformed','!raw||'],['stale','raw.revision!==info.revision']]){
  const n=op.body.body.find(n=>n.type==='IfStatement'&&get(n.test).replace(/\s/g,'').includes(needle))
  assert.ok(n,label);expect(n,'invalidate',contracts,label);checks.push(label)
 }
 expect(route('/api/state'),'observeObject',contracts,'explicit object route');checks.push('explicit object')
 // Check every schema-valid intentional preview/preflight route, including
 // plain CORE13 (no token), while retaining prior per-proof issue/cancel checks.
 const registered=nodes(named(body,'handle')).filter(n=>n.type==='IfStatement').map(n=>nodes(n.test).find(v=>v.type==='StringLiteral'&&/^\/api\/(?:preview-|proportional-preview$|preflight-)/.test(v.value))?.value).filter(Boolean)
 assert.ok(registered.includes('/api/preflight-object-delete'))
 assert.ok(registered.includes('/api/preview-frame'))
 for(const path of registered){
  if(contracts.some(c=>peers[c].preview===path))continue
  const n=route(path)
  expect(n,'invalidate',contracts,path+' intent retires every proof')
  checks.push(path)
 }
 // Passive reads cannot kill a valid same-context token.
 for(const path of ['/api/download','/api/uv']){
  const n=route(path);if(n)expect(n,'invalidate',[],path+' passive')
 }
 for(const manager of contracts){
  const prev=route(peers[manager].preview);assert.ok(prev,manager+' preview')
  expect(prev,'invalidate',contracts,manager+' preview invalidates all exactly once')
  const issue=calls(prev,'issue',Object.keys(peers));assert.equal(issue.length,1);assert.equal(issue[0].callee.object.name,manager)
  assert.ok(calls(prev,'invalidate',contracts).every(n=>n.start<issue[0].start),manager+' retirement before issue')
  const cancel=route(peers[manager].cancel);assert.ok(cancel,manager+' cancel')
  expect(cancel,'cancel',[manager],manager+' only own cancellation');expect(cancel,'invalidate',[],manager+' no cross-cancel invalidation')
  checks.push(manager+' preview all-before-issue',manager+' exact own cancel')
 }
 return {path,contracts,checks,pass:true}
}

const server=new URL('../../../server/index.mjs',import.meta.url)
const worker=new URL('../../../server/worker.py',import.meta.url)
const app=new URL('../../../src/App.vue',import.meta.url)
test('actual eight-proof server AST: all retire before issue, edit mismatch and scope lifecycle, cancel solely exact own peer',()=>{
 const result=run(server,Object.keys(peers))
 assert.equal(result.pass,true)
 assert.ok(result.checks.length>=45)
})
test('eight independent proof stores, both wire operators and CORE14 default-on with independent explicit kill switches and capability gates',()=>{
 const code=readFileSync(server,'utf8'),py=readFileSync(worker,'utf8'),front=readFileSync(app,'utf8')
 for(const [flag,cap,key] of [['MODELER_DISABLE_SUBDIVIDE_WIRE','subdivideWireEnabled','subdivideWireBlock'],['MODELER_DISABLE_EXTRUDE_VERTEX','extrudeVertexEnabled','extrudeVertexBlock']]){
  assert.ok(code.includes('process.env.'+flag+"!=='1'"))
  assert.ok(code.includes('...('+cap+'?{'+cap+':true}:{})'))
  assert.ok(py.includes('os.environ.get("'+flag+'")!="1"')&&py.includes(key))
  assert.equal(py.split("os.environ.get('"+flag+"')!='1'").length-1,2)
  assert.ok(!code.includes(flag.replace('DISABLE_','ENABLE_DRAFT_'))&&!py.includes(flag.replace('DISABLE_','ENABLE_DRAFT_')))
  assert.ok(front.includes(cap))
  const ui=readFileSync(new URL('../../../src/modules/mesh-45-46/wire-proof-ui.mjs',import.meta.url),'utf8');assert.ok(ui.includes(key))
 }
 assert.ok(code.includes("process.env.MODELER_DISABLE_MATERIAL_PRESERVE!=='1'&&process.env.MODELER_DISABLE_OBJECT_DELETE!=='1'"))
 assert.equal(py.split("os.environ.get('MODELER_DISABLE_MATERIAL_PRESERVE')!='1' and os.environ.get('MODELER_DISABLE_OBJECT_DELETE')!='1'").length-1,2)
 assert.ok(!code.includes('MODELER_ENABLE_DRAFT_MATERIAL_PRESERVE')&&!py.includes('MODELER_ENABLE_DRAFT_MATERIAL_PRESERVE'))
 assert.ok(code.includes('...(materialPreserveEnabled?{materialPreserveEnabled:true}:{})'))
 assert.ok(front.includes('materialPreserveEnabled')&&front.includes('/api/preflight-material-preserve-delete'))
 assert.match(front,/state.value\?\.\[extrude\?'extrudeVertexEnabled':'subdivideWireEnabled'\]===true/)
 assert.match(front,/if\(kind==='SUBDIVIDE'\)return subdivideMeshMenuAvailable.value\?openSubdivideMesh\(\):openSubdivideWire\(\)/)
 assert.match(front,/if\(kind==='EXTRUDE'\)return openExtrudeVertex\(\)/)
 const edge=readFileSync(new URL('../../../src/modules/ui-edge-menu/edge-menu.mjs',import.meta.url),'utf8')
 const vertex=readFileSync(new URL('../../../src/modules/ui-vertex-menu/vertex-menu.mjs',import.meta.url),'utf8')
 assert.match(edge,/\['SUBDIVIDE','细分','Subdivide',true,true\]/)
 assert.ok(vertex.includes("['EXTRUDE','挤出顶点','Extrude Vertices',true]"))
})

test('CORE14 normal-discovery native tests retain six real leaves with no draft skip or enable dependency',()=>{
 const cases=[['material-preserve-http.test.mjs',3],['fresh-local-transaction-http.test.mjs',1],
  ['material-preserve-rebind-http.test.mjs',1],['five-peer-http.test.mjs',1]]
 for(const [file,count] of cases){
  const source=readFileSync(new URL('../core-14/'+file,import.meta.url),'utf8'),tree=parse(source,{sourceType:'module'})
  const declarations=nodes(tree)
  const top=tree.program.body.filter(n=>n.type==='ExpressionStatement'&&n.expression?.type==='CallExpression'&&n.expression.callee?.name==='test')
  assert.equal(top.length,count,file+' actual test leaves')
  assert.ok(!declarations.some(n=>['ObjectProperty','ObjectMethod'].includes(n.type)&&['skip','todo','only'].includes(n.key?.name??n.key?.value)),file+' no skipped options')
  assert.ok(!declarations.some(n=>n.type==='CallExpression'&&['skip','todo','only'].includes(n.callee?.property?.name)),file+' no runtime skip call')
  assert.doesNotMatch(source,/MODELER_RUN_DRAFT_|MODELER_ENABLE_DRAFT_MATERIAL_PRESERVE/)
 }
})
