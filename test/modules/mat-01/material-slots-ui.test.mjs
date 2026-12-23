import test from 'node:test'
import assert from 'node:assert/strict'
import {MATERIAL_SLOT_UI_LIMIT,materialColorSample,materialLinkLabel,materialOriginLabel,readMaterialSlots} from '../../../src/modules/mat-01/material-slots-ui.mjs'

const mat=(name=' 粗石 #/é🌿 ',extra={})=>({name,useNodes:true,origin:'LOCAL',diffuseColor:[.25,.5,1,.4],...extra})
const shared=mat()
const raw={slots:[
  {index:0,link:'DATA',material:shared,dataMaterialName:shared.name},
  {index:1,link:'OBJECT',material:shared,dataMaterialName:'被对象覆盖的底层材质'},
  {index:2,link:'OBJECT',material:null,dataMaterialName:'底层仍然有材质'},
  {index:3,link:'DATA',material:null,dataMaterialName:null},
],activeIndex:2,block:null}

test('literal native active index, duplicate material and underlying data names are distinct slot properties',()=>{
  const output=readMaterialSlots(raw)
  assert.deepEqual(output,raw)
  assert.notEqual(output.slots[0].material,raw.slots[0].material)
  assert.notEqual(output.slots[0].material.diffuseColor,raw.slots[0].material.diffuseColor)
  assert.equal(output.slots[0].material.name,output.slots[1].material.name)
  assert.equal(output.slots[2].material,null)
  assert.notEqual(output.slots[2].dataMaterialName,null)
  assert.equal(output.activeIndex,2)
  assert.equal(materialLinkLabel(output.slots[0].link),'网格数据（DATA）')
  assert.equal(materialLinkLabel(output.slots[2].link),'对象（OBJECT）')
})
test('no slots, missing context, native block, unsupported count and malformed details stay distinguishable',()=>{
  assert.deepEqual(readMaterialSlots({slots:[],activeIndex:null,block:null}),{slots:[],activeIndex:null,block:null})
  assert.match(readMaterialSlots(null).block,/没有可读取/)
  assert.deepEqual(readMaterialSlots({...raw,block:'超过 Blender 原生索引上限'}),{slots:[],activeIndex:null,block:'超过 Blender 原生索引上限'})
  const full={slots:Array.from({length:MATERIAL_SLOT_UI_LIMIT},(_,index)=>({index,link:'DATA',material:null,dataMaterialName:null})),
    activeIndex:MATERIAL_SLOT_UI_LIMIT-1,block:null}
  assert.equal(readMaterialSlots(full).activeIndex,127)
  full.slots.push({index:128,link:'DATA',material:null,dataMaterialName:null})
  assert.match(readMaterialSlots(full).block,/上限/)
  for(const mutated of [
    {...raw,activeIndex:4},{...raw,activeIndex:'2'},{...raw,slots:[raw.slots[1],raw.slots[0]]},
    {...raw,slots:[raw.slots[0],{...raw.slots[1],link:'INVALID'},...raw.slots.slice(2)]},
    {...raw,slots:[{...raw.slots[0],dataMaterialName:'另一个'},...raw.slots.slice(1)]},
    {...raw,slots:[{...raw.slots[0],material:{...shared,useNodes:0}},...raw.slots.slice(1)]},
    {...raw,slots:[{...raw.slots[0],material:{...shared,origin:'/private/library.blend'}},...raw.slots.slice(1)]},
  ])assert.match(readMaterialSlots(mutated).block,/不一致/)
})
test('linear diffuse color sample gets sRGB RGB + unchanged legal alpha, and exact original raw source numbers',()=>{
  assert.deepEqual(materialColorSample([.25,.5,1,.4]),{css:'rgba(137, 188, 255, 0.4)',raw:'0.25, 0.5, 1, 0.4'})
  assert.deepEqual(materialColorSample([2,-.1,.003,1.4]),{css:'rgba(255, 0, 10, 1)',raw:'2, -0.1, 0.003, 1.4'})
  assert.deepEqual(materialColorSample([0,0,0,0]),{css:'rgba(0, 0, 0, 0)',raw:'0, 0, 0, 0'})
  for(const color of [null,[.2,.3,.4],[.2,.3,.4,'1'],[.2,.3,Infinity,1],[.2,.3,,1]])assert.equal(materialColorSample(color),null)
})
test('a true unknown color shows no swatch without losing effective material and safe origin enum',()=>{
  for(const [origin,label] of [['LOCAL','本地材质'],['LINKED','库链接材质'],['OVERRIDE','库覆盖材质']]){
    const material=mat('带节点材质',{origin,diffuseColor:null,useNodes:false})
    const row={index:0,link:'DATA',material,dataMaterialName:material.name}
    assert.deepEqual(readMaterialSlots({slots:[row],activeIndex:0,block:null}).slots[0].material,material)
    assert.equal(materialOriginLabel(origin),label)
    assert.equal(materialColorSample(material.diffuseColor),null)
  }
})
