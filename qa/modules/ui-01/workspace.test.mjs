import {test} from 'node:test';
import assert from 'node:assert/strict';
import {arrange,minimum,minArea,workspaces} from '../../../src/modules/ui-01/workspace-layout.mjs';

for(const name of ['Layout','Modeling'])for(const [w,h] of [[1920,1026],[1366,714],minimum(workspaces[name])]){
  test(`${name} covers ${w}x${h} without overlaps or clipped minimums`,()=>{
    const {areas,seams}=arrange(workspaces[name],w,h);
    assert.deepEqual(areas.map(x=>x.id),name==='Layout'?['viewport','timeline','outliner','properties']:['viewport','outliner','properties']);
    for(const area of areas){
      assert.ok(area.w>=minArea[area.id][0]&&area.h>=minArea[area.id][1]);
    }
    const rects=[...areas,...seams];
    const overlap=(a,b)=>Math.min(a.x+a.w,b.x+b.w)>Math.max(a.x,b.x)&&Math.min(a.y+a.h,b.y+b.h)>Math.max(a.y,b.y);
    for(const [i,a] of rects.entries()){
      assert.ok(a.x>=0&&a.y>=0&&a.x+a.w<=w&&a.y+a.h<=h);
      for(const b of rects.slice(i+1))assert.ok(!overlap(a,b));
    }
    assert.equal(rects.reduce((s,r)=>s+r.w*r.h,0),w*h);
    const o=areas.find(r=>r.id==='outliner'),p=areas.find(r=>r.id==='properties');
    assert.equal(o.x,p.x);assert.equal(o.w,p.w);assert.equal(o.y+o.h+1,p.y);
  });
}
test('too-small client areas are rejected without producing negative rectangles',()=>{
  const [w,h]=minimum(workspaces.Layout);
  assert.throws(()=>arrange(workspaces.Layout,w-1,h),RangeError);
  assert.throws(()=>arrange(workspaces.Layout,w,h-1),RangeError);
});

import {resizeSplit,joinPair} from '../../../src/modules/ui-01/workspace-layout.mjs';
test('seam drag updates both sides, clamps under stress and retains divider coverage',()=>{
  const root=workspaces.Layout;
  const before=arrange(root,1366,714);
  const seam=before.seams.find(x=>x.path==='');
  const moved=arrange(resizeSplit(root,seam,seam.firstSize-140),1366,714);
  assert.equal(moved.seams[0].x,seam.x-140);
  const min=arrange(resizeSplit(root,seam,-800),1366,714);
  const max=arrange(resizeSplit(root,seam,5000),1366,714);
  assert.equal(min.seams[0].x,300);
  assert.equal(max.seams[0].x,1366-181);
  assert.equal(arrange(root,1366,714).seams[0].x,seam.x);
});
test('joining sibling panels gives their combined area to the survivor',()=>{
  const root=joinPair(workspaces.Layout,'0','viewport');
  const model=arrange(root,1366,714);
  assert.equal(model.areas.find(x=>x.id==='viewport').h,714);
  assert.equal(model.areas.some(x=>x.id==='timeline'),false);
  assert.throws(()=>joinPair(workspaces.Layout,'','viewport'),RangeError);
});
