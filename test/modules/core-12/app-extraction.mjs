// Test-only extraction of actual App.vue script. Never supplies guessed refs.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
const req=createRequire(import.meta.url)
const {parse,babelParse}=req('@vue/compiler-sfc')
const {VISITOR_KEYS,getBindingIdentifiers}=req('@babel/types')
const bindings=node=>Object.keys(getBindingIdentifiers(node??{},false,true))
function declared(node){
 if(node.type==='VariableDeclaration')return node.declarations.flatMap(d=>bindings(d.id))
 if(['FunctionDeclaration','ClassDeclaration'].includes(node.type))return node.id?[node.id.name]:[]
 if(node.type==='ImportDeclaration')return node.specifiers.map(s=>s.local.name)
 return []
}
function label(node){return declared(node).join(',')||node.expression?.callee?.name||node.type}
function isWatch(node){return node.type==='ExpressionStatement'&&node.expression?.callee?.name==='watch'}

export function parseVueApp(sfc,filename='App.vue'){
 const {descriptor,errors}=parse(sfc,{filename})
 assert.deepEqual(errors,[],filename+' Vue SFC parse failed')
 assert.ok(descriptor.scriptSetup,filename+' lacks script setup')
 const source=descriptor.scriptSetup.content
 const body=babelParse(source,{sourceType:'module'}).program.body
 return {filename,source,body}
}
function selection(app,nodes){
 assert.ok(nodes.length,app.filename+' empty extraction')
 const chosen=new Set(nodes),ordered=app.body.filter(node=>chosen.has(node))
 // Store original offsets; no rewritten functions, fake prologues or sorting by requested name.
 return {app,nodes:ordered,code:ordered.map(n=>app.source.slice(n.start,n.end)).join('\n')}
}
export function appDeclarations(app,names,{watchTargets=[]}={}){
 assert.ok(Array.isArray(names)&&names.length,app.filename+' no named declarations')
 const selected=[]
 for(const name of new Set(names)){
  const found=app.body.filter(node=>declared(node).includes(name)&&node.type!=='ImportDeclaration')
  assert.equal(found.length,1,app.filename+' expected exactly one App declaration '+name)
  selected.push(found[0])
 }
 for(const name of new Set(watchTargets)){
  const found=app.body.filter(node=>isWatch(node)&&node.expression.arguments[0]?.name===name)
  assert.equal(found.length,1,app.filename+' expected exactly one App watch '+name)
  selected.push(found[0])
 }
 return selection(app,selected)
}
export function appRange(app,start,end){
 assert.ok(Number.isInteger(start)&&Number.isInteger(end)&&start>=0&&end>start&&end<=app.source.length,app.filename+' invalid App statement range')
 const nodes=app.body.filter(node=>node.start<end&&node.end>start)
 assert.ok(nodes.every(node=>node.start>=start&&node.end<=end),app.filename+' extraction range cuts a top-level statement')
 return selection(app,nodes)
}
function directBindings(body){
 // Functions, parameters and direct lexical declarations are lexical bindings.
 // Unknown refs remain errors (even if an unrelated branch is short-circuited).
 return (body??[]).flatMap(declared)
}
function memberRef(node){
 if(!['MemberExpression','OptionalMemberExpression'].includes(node.type)||node.object?.type!=='Identifier')return null
 if(node.computed?node.property?.type==='StringLiteral'&&node.property.value==='value':node.property?.name==='value')return node.object.name
 return null
}
function requiredRefs(node,available,provided,declaredNames){
 const missing=new Set(),invalid=new Set()
 function walk(n,scopes){
  if(!n||typeof n.type!=='string')return
  let nested=scopes
  if(['FunctionDeclaration','FunctionExpression','ArrowFunctionExpression','ObjectMethod','ClassMethod'].includes(n.type)){
   nested=[...nested,new Set([...(n.params??[]).flatMap(bindings),...(n.id?[n.id.name]:[])])]
  }else if(n.type==='BlockStatement'){
   nested=[...nested,new Set(directBindings(n.body))]
  }else if(n.type==='CatchClause'){
   nested=[...nested,new Set(bindings(n.param))]
  }else if(['ForStatement','ForInStatement','ForOfStatement'].includes(n.type)){
   const d=n.init??n.left
   if(d?.type==='VariableDeclaration')nested=[...nested,new Set(declared(d))]
  }
  const exists=name=>available.has(name)||nested.some(s=>s.has(name))
  const ref=memberRef(n)
  if(ref&&!exists(ref))missing.add(ref)
  else if(ref&&!nested.some(s=>s.has(ref))&&!declaredNames.has(ref)&&Object.hasOwn(provided,ref)){
   const mocked=provided[ref]
   if(!mocked||!['object','function'].includes(typeof mocked)||!('value' in mocked))invalid.add(ref)
  }
  // Vue's watch([refA, refB],...) also directly accesses refs without .value.
  if(n.type==='CallExpression'&&n.callee?.name==='watch'){
   const dep=n.arguments[0]
   for(const item of dep?.type==='ArrayExpression'?dep.elements:[dep])
    if(item?.type==='Identifier'&&!exists(item.name))missing.add(item.name)
  }
  for(const key of VISITOR_KEYS[n.type]??[]){
   const child=n[key]
   if(Array.isArray(child))child.forEach(v=>walk(v,nested))
   else if(child)walk(child,nested)
  }
 }
 walk(node,[])
 return {missing:[...missing].sort(),invalid:[...invalid].sort()}
}
/**
 * Direct .value and direct watch sources in all selected nodes are audited by default.
 * If auditNames narrows this to a tested branch, it must be explicit: e.g. shared edit()
 * handles other features, whose unrelated mock dependencies are intentionally not part
 * of a Knife or Grid fixture. Existing per-feature integration assertions still run.
 */
export function runAppExtraction(extraction,provided,expose,{auditNames}={}){
 assert.ok(provided&&typeof provided==='object','explicit App test bindings required')
 assert.ok(Array.isArray(expose)&&expose.length,'explicit App exposure names required')
 const names=Object.keys(provided),selectedNames=extraction.nodes.flatMap(declared)
 const all=new Set([...names,...selectedNames])
 for(const name of expose)assert.ok(all.has(name),'App exposure is unavailable: '+name)
 const audit=auditNames===undefined?extraction.nodes:extraction.nodes.filter(node=>
   isWatch(node)||declared(node).some(name=>auditNames.includes(name)))
 if(auditNames!==undefined)for(const name of auditNames)
  assert.ok(audit.some(node=>declared(node).includes(name)),'App audit target absent: '+name)
 for(const node of audit){
  const {missing,invalid}=requiredRefs(node,all,provided,new Set(selectedNames))
  assert.equal(missing.length,0,extraction.app.filename+' '+label(node)+' missing explicit mocked refs: '+missing.join(', '))
  assert.equal(invalid.length,0,extraction.app.filename+' '+label(node)+' non-ref mock bindings: '+invalid.join(', '))
 }
 // No generated dependencies; the selected real source executes with caller-supplied values.
 return new Function(...names,extraction.code+'\nreturn {'+expose.join(',')+'}')(...Object.values(provided))
}

/** Assert an actual top-level early return on independent positive ref OR terms.
 * Never accepts an occurrence inside AND/NOT/callback/string or the wrong return.
 * Optional first/beforeCall constrain guard placement before actual operations.
 */
export function appOrRefGuard(app,functionName,required,{returnFalse=false,first=false,beforeCall}={}){
 assert.ok(required.length&&new Set(required).size===required.length,'expected unique positive guard refs')
 const {nodes:[fn]}=appDeclarations(app,[functionName])
 assert.equal(fn.type,'FunctionDeclaration','guard target must be a real App function')
 const flatten=node=>node.type==='LogicalExpression'&&node.operator==='||'
   ?[...flatten(node.left),...flatten(node.right)]:[node]
 const termName=node=>node.type==='MemberExpression'&&!node.computed&&
   node.object?.type==='Identifier'&&node.property?.type==='Identifier'&&node.property.name==='value'
   ?node.object.name:null
 const bareReturn=node=>{
  const r=node.type==='BlockStatement'&&node.body.length===1?node.body[0]:node
  return r.type==='ReturnStatement'&&(returnFalse
   ?r.argument?.type==='BooleanLiteral'&&r.argument.value===false
   :!r.argument)
 }
 const stmts=fn.body.body
 const matches=stmts.filter(n=>n.type==='IfStatement'&&!n.alternate&&bareReturn(n.consequent)&&
   required.every(ref=>flatten(n.test).some(term=>termName(term)===ref)))
 assert.equal(matches.length,1,app.filename+' '+functionName+' needs one direct independent guard returning '+(returnFalse?'false':'void')+': '+required.join(', '))
 const guard=matches[0],index=stmts.indexOf(guard)
 if(first)assert.equal(index,0,app.filename+' '+functionName+' blocker must be first statement')
 if(beforeCall){
  function hasCall(node){
   if(!node||typeof node.type!=='string')return false
   if(node.type==='CallExpression'&&node.callee?.type==='Identifier'&&node.callee.name===beforeCall)return true
   return (VISITOR_KEYS[node.type]??[]).some(k=>Array.isArray(node[k])?node[k].some(hasCall):hasCall(node[k]))
  }
  const operation=stmts.findIndex(hasCall)
  assert.ok(operation>=0&&index<operation,app.filename+' '+functionName+' blocker must precede '+beforeCall)
 }
 return {node:guard,terms:flatten(guard.test),names:flatten(guard.test).map(termName),condition:app.source.slice(guard.test.start,guard.test.end)}
}
