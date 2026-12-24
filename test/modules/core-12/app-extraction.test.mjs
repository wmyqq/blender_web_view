import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {parseVueApp,appDeclarations,appRange,runAppExtraction,appOrRefGuard} from './app-extraction.mjs'
const wrap=source=>parseVueApp('<script setup>\n'+source+'\n</script><template><div/></template>','Harness.vue')
test('AST selects actual multi-name declaration once in original source order and requested real watch',()=>{
 const app=wrap('const first=5, second=first+2\nconst third=second*2\nwatch(third,()=>{})')
 const x=appDeclarations(app,['third','second','first','second'],{watchTargets:['third']})
 assert.equal(x.nodes.length,3)
 assert.equal(x.code.match(/const first/g).length,1)
 assert.ok(x.code.indexOf('const first')<x.code.indexOf('const third'))
 let watches=0
 const r=runAppExtraction(x,{watch:()=>watches++},['first','second','third'])
 assert.deepEqual(r,{first:5,second:7,third:14});assert.equal(watches,1)
 assert.throws(()=>appDeclarations(app,['missing']),/exactly one App declaration missing/)
 assert.throws(()=>appDeclarations(app,['first'],{watchTargets:['absent']}),/expected exactly one App watch absent/)
})
test('missing direct source refs fail before a short-circuit branch could hide them; optional/computed/watch refs covered',()=>{
 const app=wrap('function gate(){return blocker.value && missing?.value && second["value"]}\nwatch([gateRef],()=>{})')
 const x=appRange(app,0,app.source.length)
 assert.throws(()=>runAppExtraction(x,{blocker:{value:false},watch(){}},['gate']),/gate missing explicit mocked refs: missing, second/)
 assert.throws(()=>runAppExtraction(x,{blocker:{value:false},missing:{value:true},second:{value:true},watch(){}},['gate']),/watch missing explicit mocked refs: gateRef/)
 assert.throws(()=>runAppExtraction(x,{blocker:false,missing:{value:true},second:{value:true},gateRef:{value:false},watch(){}},['gate']),/gate non-ref mock bindings: blocker/)
 assert.equal(runAppExtraction(x,{blocker:{value:false},missing:{value:true},second:{value:true},gateRef:{value:false},watch(){}},['gate']).gate(),false)
})
test('lexical refs are not mistaken for injected mocks; scope shadows do not hide an external direct ref',()=>{
 const app=wrap('function fn(a){const local={value:7}; {const b={value:9}; if(a.value)return b.value+local.value} return external.value}')
 const x=appDeclarations(app,['fn'])
 assert.throws(()=>runAppExtraction(x,{},['fn']),/external/)
 const result=runAppExtraction(x,{external:{value:2}},['fn'])
 assert.equal(result.fn({value:true}),16)
 assert.equal(result.fn({value:false}),2)
})
test('App range rejects partial statements and explicit audit controls unrelated edit branches',()=>{
 const app=wrap('function gate(){return actual.value}\nfunction unrelated(){return branchOnly.value}')
 assert.throws(()=>appRange(app,5,app.source.length),/cuts a top-level statement/)
 const x=appDeclarations(app,['gate','unrelated'])
 assert.throws(()=>runAppExtraction(x,{actual:{value:true}},['gate']),/branchOnly/)
 assert.equal(runAppExtraction(x,{actual:{value:true}},['gate'],{auditNames:['gate']}).gate(),true)
 assert.throws(()=>runAppExtraction(x,{},['gate'],{auditNames:['nonexistent']}),/audit target absent/)
 // Direct positive OR terms and exact early-return behavior, not positional regexes.
 const ref=['shade','solid']
 const make=body=>wrap('function keyboard(){'+body+'}')
 const proof=appOrRefGuard(make('if(solid.value||other.value||shade.value)return;search()'),'keyboard',ref,{beforeCall:'search'})
 assert.deepEqual(proof.names,['solid','other','shade'])
 assert.equal(proof.condition,'solid.value||other.value||shade.value')
 assert.ok(appOrRefGuard(make('if(shade.value||solid.value)return false;send()'),'keyboard',ref,{returnFalse:true,first:true}))
 for(const body of ['if(shade.value&&solid.value)return;search()','if(!shade.value||solid.value)return;search()',
  'if(shade.value||solid.value)return true;search()','if(shade.value||solid.value)send();search()',
  'if(shade.value||solid.value){send();return}search()','if(shade.value||solid.value)return;else send();search()',
  'search();if(shade.value||solid.value)return','if(other.value){if(shade.value||solid.value)return}search()']){
   assert.throws(()=>appOrRefGuard(make(body),'keyboard',ref,{beforeCall:'search'}),/direct independent guard|precede/)
 }
 assert.throws(()=>appOrRefGuard(make('send();if(shade.value||solid.value)return false'),'keyboard',ref,{returnFalse:true,first:true}),/first statement/)

})
test('extracting real Vue App scope works and omission is reported without executing real App startup',async()=>{
 const app=parseVueApp(await readFile(new URL('../../../src/App.vue',import.meta.url),'utf8'))
 const x=appDeclarations(app,['circleSelectionState'])
 assert.throws(()=>runAppExtraction(x,{},['circleSelectionState']),/circleSelectionState missing explicit mocked refs:.*writable/)
})
