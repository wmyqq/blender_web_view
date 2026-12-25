import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import * as T from 'three'
const source=await readFile(new URL('../../../src/viewport.js',import.meta.url),'utf8')
const block=source.slice(source.indexOf('  const beautifyOverlay=new T.Group()'),source.indexOf('  const insetOverlay=new T.Group()'))
function mount(){
 const g=new T.Group(),source={name:'A',vertices:[[0,0,0],[6,0,0],[8,5,0],[1,2,0]],objectHidden:false},calls=[]
 const geo=p=>new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(p,3))
 const convert=p=>new T.Vector3(p[0],p[2],-p[1])
 const make=new Function('T','g','meshBase','mesh','geo','convert','frame',block+'\nreturn {beautifyOverlay,showBeautifyPreview,clearBeautifyPreview,disposeBeautifyPreview}')
 return {...make(T,g,source,source,geo,convert,()=>calls.push('frame')),source,g,calls}
}
test('actual viewport independent guide reads exact source endpoint IDs only, red/cyan no picker, exclusive disposal',()=>{
 const h=mount(),owner={},other={},before=structuredClone(h.source),pairs=[{removed:[0,2],added:[1,3]}]
 assert.equal(h.showBeautifyPreview(owner,h.source,h.source,pairs),true)
 assert.equal(h.beautifyOverlay.children.length,2)
 const [a,b]=h.beautifyOverlay.children,disposed=[]
 for(const o of [a,b]){o.geometry.addEventListener('dispose',()=>disposed.push('geo'));o.material.addEventListener('dispose',()=>disposed.push('mat'));assert.equal(o.raycast(),undefined)}
 assert.equal(a.material.color.getHex(),0xff5050);assert.equal(b.material.color.getHex(),0x43e8e1)
 assert.deepEqual([...a.geometry.attributes.position.array],[0,0,-0,8,0,-5])
 assert.deepEqual([...b.geometry.attributes.position.array],[6,0,-0,1,0,-2])
 assert.equal(h.clearBeautifyPreview(other),false);assert.equal(h.showBeautifyPreview(other,h.source,h.source,pairs),false);assert.equal(h.beautifyOverlay.children.length,2)
 assert.equal(h.clearBeautifyPreview(owner),true);assert.equal(h.beautifyOverlay.children.length,0);assert.equal(disposed.length,4);assert.deepEqual(h.source,before)
 assert.equal(h.showBeautifyPreview(other,h.source,h.source,pairs),true);h.disposeBeautifyPreview();assert.equal(h.beautifyOverlay.children.length,0)
 assert.match(source,/function setMesh[\s\S]*?disposeBeautifyPreview\(\);clearInsetPreview/);assert.match(source,/close\(\)\{[\s\S]*?disposeBeautifyPreview\(\);clearInsetPreview/)
})
test('actual viewport refuses wrong source/forged or missing pairs/owner; never clears legacy previews',()=>{
 for(const pairs of [[],[{removed:[0,2],added:[0,1]}],[{removed:[0,9],added:[1,3]}],[{removed:[0,2],added:[1,3]},{}]]){
  const h=mount();assert.equal(h.showBeautifyPreview({},h.source,h.source,pairs),false);assert.equal(h.beautifyOverlay.children.length,0)
 }
 const h=mount();assert.equal(h.showBeautifyPreview({},structuredClone(h.source),null,[{removed:[0,2],added:[1,3]}]),false)
 assert.ok(!block.includes('clearInsetPreview')&&!block.includes('weldPreview'))
})
