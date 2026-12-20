import assert from 'node:assert/strict'
import {test} from 'node:test'
import {OrthographicCamera,PerspectiveCamera,Vector3} from 'three'
import {axesFromNative,convertPoint,presetAxes,fullSpan,shortSideRatio,verticalFov,orthographicRange,gizmoEndpoints,gizmoProjection} from '../src/view-camera.js'

// Independent signed world expectations, based on Blender's 0° view-axis convention.
const expected={
  front:{back:[0,-1,0],up:[0,0,1],right:[1,0,0]},
  back:{back:[0,1,0],up:[0,0,1],right:[-1,0,0]},
  side:{back:[1,0,0],up:[0,0,1],right:[0,1,0]},
  left:{back:[-1,0,0],up:[0,0,1],right:[0,-1,0]},
  top:{back:[0,0,1],up:[0,1,0],right:[1,0,0]},
  bottom:{back:[0,0,-1],up:[0,-1,0],right:[1,0,0]},
}
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8, a+' != '+b)
const same=(a,b)=>close(a.distanceTo(b),0)
const t=new Vector3(1,2,3);
test('six Blender axis presets: asymmetric markers project to the expected sides and depth',()=>{
  for(const [key,e] of Object.entries(expected)){
    const {back,up}=presetAxes(key)
    same(back,convertPoint(e.back));same(up,convertPoint(e.up))
    const camera=new OrthographicCamera(-4,4,3,-3,.1,20)
    camera.up.copy(up);camera.position.copy(t).addScaledVector(back,10);camera.lookAt(t);camera.updateMatrixWorld()
    const p=t.clone().addScaledVector(convertPoint(e.right),2).addScaledVector(convertPoint(e.up),.75)
    const q=p.clone().addScaledVector(back,1.2)
    const u=p.project(camera),v=q.project(camera)
    close(u.x,.5);close(u.y,.25);close(v.x,u.x);close(v.y,u.y);assert.ok(v.z<u.z,key)
  }
})
test('Blender viewport quaternions preserve native roll',()=>{
  const a=Math.SQRT1_2, q=axesFromNative([a,0,0,a])
  same(q.back,convertPoint([0,0,1]))
  same(q.up,convertPoint([-1,0,0]))
})
test('lens and common target plane preserve screen scale for portrait and landscape',()=>{
  const d=8.25, lens=58, {back,up}=presetAxes('front')
  for(const [w,h] of [[1600,900],[900,1600],[1000,1000]]){
    const p=new PerspectiveCamera(verticalFov(lens,w,h),w/h,.2,440)
    const hSpan=fullSpan(lens,d)*shortSideRatio(w,h), wSpan=hSpan*w/h
    const r=orthographicRange(440,d)
    const o=new OrthographicCamera(-wSpan/2,wSpan/2,hSpan/2,-hSpan/2,r.near,r.far)
    for(const [cam,dist] of [[p,d],[o,r.eye]]){
      cam.up.copy(up);cam.position.copy(t).addScaledVector(back,dist);cam.lookAt(t);cam.updateMatrixWorld()
    }
    const marker=t.clone().add(new Vector3(.83,1.12,0))
    const sc=marker.clone().project(p), oc=marker.clone().project(o)
    close(sc.x,oc.x);close(sc.y,oc.y)
    close(t.clone().project(o).z,0)
    const behind=t.clone().addScaledVector(back,-221)
    assert.ok(behind.project(o).z>1)
  }
})


test('signed gizmo labels select the corresponding outward viewpoint, with the nearest hit in front',()=>{
  const c=new PerspectiveCamera()
  for(const e of gizmoEndpoints){
    const axes=presetAxes(e.view)
    same(axes.back,convertPoint(['x','y','z'].map(k=>k===e.axis?e.sign:0)))
    c.position.copy(axes.back);c.up.copy(axes.up);c.lookAt(0,0,0)
    const p=gizmoProjection(c.quaternion),opposite=gizmoEndpoints.find(f=>f.axis===e.axis&&f.sign!==e.sign)
    assert.deepEqual(p[e.id].slice(0,2),[40,36])
    assert.deepEqual(p[opposite.id].slice(0,2),[40,36])
    assert.ok(p[e.id][2]>p[opposite.id][2],e.id)
  }
})

test('film frame preserves camera render aspect within the CSS viewport',async()=>{
  const {cameraFrame}=await import('../src/view-camera.js')
  for(const [w,h,a] of [[1600,900,16/9],[900,1600,16/9],[1101,780,.9]]){
    const f=cameraFrame(w,h,a)
    // Raster edges are rounded independently: worst-case frame center is half a CSS pixel off.
    assert.ok(Math.abs(f.x+f.w/2-w/2)<=.5);assert.ok(Math.abs(f.y+f.h/2-h/2)<=.5)
    assert.ok(Math.abs(f.w/f.h-a)<.004)
    assert.ok(f.x>0&&f.y>0)
  }
})


test('pan and zoom transform only CSS frame placement; clip intersects the browser viewport',async()=>{
  const {cameraFrame,filmPan,filmZoom,filmScissor}=await import('../src/view-camera.js');
  const w=1200,h=800,d={zoom:1,x:0,y:0};
  const r=cameraFrame(w,h,1.5,d);
  const p=cameraFrame(w,h,1.5,filmPan(d,100,50,w,h));
  close(p.x-r.x,100);close(p.y-r.y,50);close(p.w,r.w);
  // CSS anchor relative to content stays fixed under unclamped zoom.
  const anchor=[.73,.35], q=cameraFrame(w,h,1.5,filmZoom(d,1.2,anchor));
  assert.ok(Math.abs((anchor[0]*w-r.x)/r.w-(anchor[0]*w-q.x)/q.w)<.002);
  assert.ok(Math.abs((anchor[1]*h-r.y)/r.h-(anchor[1]*h-q.y)/q.h)<.002);
  assert.deepEqual(filmScissor({x:-20,y:100,w:500,h:300},400,350),{x:0,y:0,w:400,h:250});
});
