import test from 'node:test'
import assert from 'node:assert/strict'
import {arrange,joinPair,minimum,resizeSplit,treeFromPanels,workspaces} from '../../../src/modules/ui-01/workspace-layout.mjs'

function rects(layout){
  const out=layout.areas
  for(const r of out){
    assert.ok(r.x>=0&&r.y>=0&&r.w>0&&r.h>0)
    for(const s of out){
      if(r===s)continue
      const overlap=Math.max(0,Math.min(r.x+r.w,s.x+s.w)-Math.max(r.x,s.x))
        *Math.max(0,Math.min(r.y+r.h,s.y+s.h)-Math.max(r.y,s.y))
      assert.equal(overlap,0,`overlap ${r.id}/${s.id}`)
    }
  }
}

test('Layout and Modeling arrange all areas without overlap at wide and compact sizes',()=>{
  for(const [name,tree] of Object.entries(workspaces)){
    for(const [width,height] of [[1920,1080],[1366,768],[880,800]]){
      const [mw,mh]=minimum(tree)
      if(width<mw||height<mh)continue
      const layout=arrange(tree,width,height)
      rects(layout)
      assert.equal(new Set(layout.areas.map(x=>x.id)).size, name==='Layout'?4:3)
      assert.ok(layout.seams.length>=2)
      for(const seam of layout.seams){
        assert.ok(seam.x>=0&&seam.y>=0&&seam.x+seam.w<=width&&seam.y+seam.h<=height)
      }
    }
  }
})

test('treeFromPanels keeps each workspace model independent and honors timeline visibility',()=>{
  const baseline={left:82,outliner:19,timeline:64}
  const a=treeFromPanels(baseline,true)
  const b=treeFromPanels({...baseline,left:70},false)
  assert.notStrictEqual(a,b)
  assert.equal(arrange(a,1920,1080).areas.length,4)
  assert.equal(arrange(b,1920,1080).areas.length,3)
  assert.equal(b.second.first.id,'outliner')
})

test('resizeSplit clamps to both child minima and preserves unrelated branches',()=>{
  const root=treeFromPanels({left:82,outliner:19,timeline:64},true)
  const initial=arrange(root,1920,1080)
  const seam=initial.seams.find(x=>x.path==='')
  const minFirst=minimum(root.first)[0]
  const minSecond=minimum(root.second)[0]
  const low=resizeSplit(root,seam,-100)
  const lowRect=arrange(low,1920,1080)
  const lowSeam=lowRect.seams.find(x=>x.path==='')
  assert.equal(lowSeam.firstSize,minFirst)
  const high=resizeSplit(root,seam,99999)
  const highRect=arrange(high,1920,1080)
  const highSeam=highRect.seams.find(x=>x.path==='')
  assert.equal(highSeam.firstSize,highSeam.total-minSecond)
  assert.equal(low.second.first.id,'outliner')
  assert.equal(high.second.second.id,'properties')
})

test('nested keyboard-style nudges can be replayed from current seam geometry',()=>{
  let root=treeFromPanels({left:82,outliner:19,timeline:64},true)
  const move=(path,delta)=>{
    const seam=arrange(root,1366,768).seams.find(x=>x.path===path)
    root=resizeSplit(root,seam,seam.firstSize+delta)
  }
  move('',8); move('0',-16); move('1',8)
  const layout=arrange(root,1366,768)
  rects(layout)
  assert.ok(layout.areas.find(x=>x.id==='viewport').w>0)
  assert.ok(layout.areas.find(x=>x.id==='timeline').h>=52)
})

test('mergeTimeline only removes the adjacent timeline pair and rejects nested selections',()=>{
  const root=treeFromPanels({left:82,outliner:19,timeline:64},true)
  const merged=joinPair(root,'0','viewport')
  assert.equal(arrange(merged,1920,1080).areas.length,3)
  assert.throws(()=>joinPair(root,'','viewport'),/Select two adjacent panels/)
  assert.throws(()=>joinPair(root,'1','viewport'),/Unknown panel/)
})

test('minimum rejects too-small host before rendering instead of emitting invalid rectangles',()=>{
  const tree=workspaces.Layout
  const [mw,mh]=minimum(tree)
  assert.throws(()=>arrange(tree,mw-1,mh),/smaller than its panel minima/)
  assert.throws(()=>arrange(tree,mw,mh-1),/smaller than its panel minima/)
})
