import assert from 'node:assert/strict';
import {test} from 'node:test';
import {derivePanels,findWorkspace} from '../../../src/native-layout.js';
import {arrange,minimum,resizeSplit,treeFromPanels} from '../../../src/modules/ui-01/workspace-layout.mjs';

const area=(kind,x,y,w,h,ui=kind)=>({kind,ui,x,y,w,h});
const right=[area('OUTLINER',1579,865,339,189),area('PROPERTIES',1579,23,339,839)];
const layout={name:'Layout',areas:[...right,area('VIEW_3D',2,100,1574,954),area('DOPESHEET_EDITOR',2,23,1574,74,'TIMELINE')]};
const modeling={name:'Modeling',areas:[...right,area('VIEW_3D',2,23,1574,1031)]};
const seam=(result,path)=>result.seams.find(s=>s.path===path);
const panel=(result,id)=>result.areas.find(a=>a.id===id);

test('native Layout ratios drive live geometry instead of the QA preset',()=>{
  const native=derivePanels(layout);
  assert.equal(native.source,true);
  const result=arrange(treeFromPanels(native),1920,1026);
  assert.equal(panel(result,'viewport').w,1579);
  assert.equal(panel(result,'timeline').h,74);
  assert.equal(panel(result,'outliner').h,188);
});

test('Modeling suppresses the timeline even for native Layout and web fallbacks',()=>{
  const native=derivePanels(modeling),fallback=derivePanels(findWorkspace([layout],'Modeling'));
  assert.equal(native.timeline,null);
  assert.ok(fallback.timeline>0);
  for(const p of [native,fallback,derivePanels()]){
    const result=arrange(treeFromPanels(p,false),1366,714);
    assert.deepEqual(result.areas.map(a=>a.id),['viewport','outliner','properties']);
    assert.equal(panel(result,'viewport').h,714);
    assert.equal(panel(result,'outliner').h,Math.round(713*p.outliner/100));
  }
  const invalid=arrange(treeFromPanels({left:NaN,outliner:100,timeline:Infinity}),1920,1026);
  for(const [id,key,value] of [['viewport','w',1580],['timeline','h',74],['outliner','h',186]])
    assert.equal(panel(invalid,id)[key],value);
});

test('nested keyboard steps clamp without changing the other pane or workspace',()=>{
  const root=treeFromPanels(derivePanels(layout)), model=treeFromPanels(derivePanels(modeling),false);
  const [w,h]=[1366,714],before=arrange(root,w,h),modelBefore=arrange(model,w,h),outliner=seam(before,'1');
  const taller=resizeSplit(root,outliner,outliner.firstSize+8);
  assert.equal(seam(arrange(taller,w,h),'1').firstSize,outliner.firstSize+8);
  const compact=resizeSplit(root,outliner,outliner.firstSize-32),after=arrange(compact,w,h);
  assert.equal(panel(after,'outliner').h,100);
  assert.equal(panel(after,'properties').y,101);
  assert.equal(panel(after,'properties').h,h-101);
  for(const id of ['viewport','timeline'])assert.deepEqual(panel(after,id),panel(before,id));
  assert.deepEqual(arrange(root,w,h),before);
  assert.deepEqual(arrange(model,w,h),modelBefore);
  const bottom=seam(after,'0'),enlarged=resizeSplit(compact,bottom,bottom.firstSize-8),expanded=arrange(enlarged,w,h);
  assert.equal(panel(expanded,'timeline').h,60);
  assert.equal(panel(expanded,'viewport').h,h-61);
  const [mw,mh]=minimum(enlarged),minimumSize=arrange(enlarged,mw,mh);
  assert.deepEqual(minimumSize.areas.map(a=>[a.id,a.w,a.h]),[
    ['viewport',300,228],['timeline',300,52],['outliner',180,100],['properties',180,180],
  ]);
  for(const [result,width,height] of [[expanded,w,h],[minimumSize,mw,mh]]){
    const rects=[...result.areas,...result.seams];
    for(const [i,a] of rects.entries()){
      assert.ok(a.x>=0&&a.y>=0&&a.x+a.w<=width&&a.y+a.h<=height);
      for(const b of rects.slice(i+1))assert.ok(a.x+a.w<=b.x||b.x+b.w<=a.x||a.y+a.h<=b.y||b.y+b.h<=a.y);
    }
    assert.equal(rects.reduce((sum,a)=>sum+a.w*a.h,0),width*height);
  }
});
