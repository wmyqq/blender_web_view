import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {dragNumber,dragPixelDelta,parseNumberText} from '../../../src/modules/ui-02/number-math.mjs'

const root=resolve(import.meta.dirname,'../../..')
const read=name=>readFile(resolve(root,'src/modules/ui-02',name),'utf8')

test('numeric parser accepts native decimal forms and rejects malformed/range input',()=>{
  for(const [raw,value] of [['0',0],[' 40 ',40],['.125',.125],['1e2',100],['-0',0]])
    assert.deepEqual(parseNumberText(raw),{ok:true,value})
  for(const raw of ['', ' ', '1,0', '0x10', 'Infinity', '1e999', null, false])
    assert.equal(parseNumberText(raw)?.ok,false,String(raw))
  assert.deepEqual(parseNumberText('4',{min:5}),{ok:false,reason:'range'})
  assert.deepEqual(parseNumberText('4.5',{integer:true}),{ok:false,reason:'integer'})
  assert.deepEqual(parseNumberText('4',{min:0,max:4,integer:true}),{ok:true,value:4})
})

test('drag math preserves decimal precision and clamps only at explicit bounds',()=>{
  assert.equal(dragPixelDelta(8,.1),.1)
  assert.equal(dragPixelDelta(1,.125),.015625)
  assert.equal(dragPixelDelta(-16,.25),-.5)
  assert.equal(dragNumber(.3,.1),.4)
  assert.equal(dragNumber(.3,-.1),.2)
  assert.equal(dragNumber(5,99,{min:0,max:10}),10)
  assert.equal(dragNumber(5,-99,{min:0,max:10}),0)
  assert.equal(dragNumber(4.4,.4,{integer:true}),5)
  assert.equal(dragNumber(4.4,-.4,{integer:true}),4)
})

test('number field contract covers composition, Escape, Enter/F2, arrows and labelled validation',async()=>{
  const source=await read('NumberField.vue')
  for(const token of ['compositionStart','compositionEnd','allowComposition','Escape','Enter','F2','ArrowUp','ArrowDown','aria-invalid','aria-describedby'])
    assert.match(source,new RegExp(token.replace(/[.*+?^${}()|[\\]\\]/g,'\\$&')),token)
  assert.match(source,/error\.value\s*=\s*errors\[parsed\.reason\]/)
  assert.match(source,/watch\(\s*\(\) => \[props\.contextKey, props\.disabled, props\.modelValue/)
})

test('choice controls isolate modeling shortcuts and honor disabled options',async()=>{
  const select=await read('FieldSelect.vue')
  const segmented=await read('SegmentedChoice.vue')
  assert.match(select,/@keydown\.stop/)
  assert.match(select,/:disabled="disabled"/)
  assert.match(select,/!props\.disabled/)
  assert.match(select,/option\.disabled/)
  assert.match(segmented,/@keydown\.stop/)
  assert.match(segmented,/:disabled="disabled"/)
  assert.match(segmented,/props\.disabled \|\| typeof value !== 'string'/)
  assert.match(segmented,/option\.disabled/)
})
