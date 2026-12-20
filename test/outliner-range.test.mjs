import test from 'node:test'
import assert from 'node:assert/strict'
import {outlinerRange,rowKey,visibleObjectRows} from '../src/outliner-range.js'
const mesh=name=>({name,kind:'MESH'})
const groups=[['left',[mesh('A'),mesh('B'),{name:'Unimplemented',kind:'CURVE'}]],['middle',[mesh('D')]],['right',[mesh('B'),mesh('C'),{...mesh('Hidden'),hidden:true}]]]
const rows=visibleObjectRows(groups,new Set())
const key=rowKey
test('outliner replaces or extends through visible rows without promoting endpoint',()=>{
  const state={selected:['A','Z'],active:'A'}
  const pick=extend=>outlinerRange(state,rows,key('left','A'),key('right','C'),extend)
  assert.deepEqual(pick(false),{state:{selected:['A','B','D','C'],active:'A'},anchorKey:key('left','A')})
  assert.deepEqual(pick(true).state,{selected:['A','Z','B','D','C'],active:'A'})
  const reverse=outlinerRange({selected:['C'],active:'C'},rows,null,key('left','B'))
  assert.deepEqual(reverse.state,{selected:['B','D','C'],active:'C'})
})
test('folded groups and stale or unselected anchors do not pull invisible rows into range',()=>{
  const state={selected:['B'],active:'B'}
  const visible=visibleObjectRows(groups,new Set(['left','middle']))
  assert.deepEqual(visible.map(o=>o.name),['B','C'])
  const result=outlinerRange(state,visible,key('left','B'),key('right','C'))
  assert.deepEqual(result,{state:{selected:['C'],active:'C'},anchorKey:key('right','C')})
  assert.equal(outlinerRange(state,visible,null,key('left','A')).state,state)
  assert.deepEqual(outlinerRange({selected:['B'],active:'A'},rows,key('left','A'),key('right','C'),true).state,
    {selected:['B','C'],active:'C'})
})
test('outliner range excludes visible selection-restricted objects, including endpoints',()=>{
  const groups=[['left',[mesh('A'),{...mesh('Locked'),selectableInView:false},mesh('B')]]]
  const rows=visibleObjectRows(groups,new Set())
  const start={selected:['A'],active:'A'}
  assert.deepEqual(outlinerRange(start,rows,null,key('left','B')).state.selected,['A','B'])
  assert.equal(outlinerRange(start,rows,null,key('left','Locked')).state,start)
})
