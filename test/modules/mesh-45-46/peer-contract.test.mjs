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
 extrudeVertexProof:{op:'extrude_vertex_wire',preview:'/api/preview-extrude-vertex',cancel:'/api/cancel-extrude-vertex'}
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
 expect(route('/api/preview-frame'),'invalidate',contracts,'valid preview-frame route');checks.push('preview-frame')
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
test('actual four-proof server AST: all retire before issue, edit mismatch and scope lifecycle, cancel solely exact own peer',()=>{
 const result=run(server,Object.keys(peers))
 assert.equal(result.pass,true)
 assert.equal(result.checks.length,18)
})
test('four independent proof stores, both operators default-on with explicit kill switches and capability-gated App/menu routes',()=>{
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
 assert.match(front,/state.value\?\.\[extrude\?'extrudeVertexEnabled':'subdivideWireEnabled'\]===true/)
 assert.match(front,/if\(kind==='SUBDIVIDE'\)return openSubdivideWire\(\)/)
 assert.match(front,/if\(kind==='EXTRUDE'\)return openExtrudeVertex\(\)/)
 const edge=readFileSync(new URL('../../../src/modules/ui-edge-menu/edge-menu.mjs',import.meta.url),'utf8')
 const vertex=readFileSync(new URL('../../../src/modules/ui-vertex-menu/vertex-menu.mjs',import.meta.url),'utf8')
 assert.match(edge,/\['SUBDIVIDE','细分','Subdivide',true,true\]/)
 assert.ok(vertex.includes("['EXTRUDE','挤出顶点','Extrude Vertices',true]"))
})
