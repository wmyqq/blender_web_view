import assert from 'node:assert/strict'
import fs from 'node:fs'
import {test} from 'node:test'
import {parse,compileScript,compileTemplate} from '@vue/compiler-sfc'

const app=fs.readFileSync(new URL('../../../src/App.vue',import.meta.url),'utf8')
test('accessible Solid color entry exists in its own header dialog, independent of the Z pie',()=>{
  const {descriptor,errors}=parse(app,{filename:'App.vue'})
  assert.deepEqual(errors,[])
  const script=compileScript(descriptor,{id:'mat05-ui'})
  const template=compileTemplate({source:descriptor.template.content,filename:'App.vue',id:'mat05-ui',
    compilerOptions:{bindingMetadata:script.bindings}})
  assert.deepEqual(template.errors,[])
  const body=descriptor.template.content
  const pie=body.match(/<DialogRoot v-model:open="shadeMenu">[\s\S]*?<\/DialogRoot>/u)?.[0]
  const dialog=body.match(/<DialogRoot :open="solidColorOpen"[\s\S]*?<\/DialogRoot>/u)?.[0]
  assert.ok(pie&&dialog)
  assert.match(pie,/shadePlacement/u)
  assert.doesNotMatch(pie,/实心颜色类型|solidColorType/u)
  assert.match(dialog,/<DialogTrigger[^>]*aria-label="实心颜色设置"/u)
  assert.match(dialog,/<select[^>]*aria-label="实心颜色类型"[\s\S]+value="MATERIAL"/u)
  assert.doesNotMatch(dialog,/shadePlacement/u)
  assert.match(dialog,/<DialogClose/u)
  assert.match(script.content,/shadeMenu\.value\|\|solidColorOpen\.value\)return/u)
})
