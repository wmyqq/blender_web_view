"""Native Blender mathutils axis/projection oracle; does not invoke GUI quad op.
4.3.2 sources: screen/area.cc RGN_ALIGN_QSPLIT; view3d_utils.cc
ED_view3d_lock_view_from_index and axis rotations; view3d_boxview_sync.
"""
import bpy,math,json
from mathutils import Quaternion,Vector
a=math.sqrt(.5)
axes={'top':(1,0,0,0),'front':(a,a,0,0),'side':(.5,.5,.5,.5)}
samples=[(1.2,-2.3,3.4),(-.2,.5,-.7),(2,0,-1)]
target=Vector((.2,.4,.6));span=8
def convert(v):return (v.x,v.z,-v.y)
out={}
for key,values in axes.items():
 q=Quaternion(values);q.normalize()
 right=q@Vector((1,0,0));up=q@Vector((0,1,0));back=q@Vector((0,0,1))
 projected={}
 for w,h in [(480,360),(320,511)]:
  scale=span/max(w,h)
  projected[f'{w}x{h}']=[[2*(Vector(p)-target).dot(right)/(w*scale),2*(Vector(p)-target).dot(up)/(h*scale)] for p in samples]
 out[key]={'back':convert(back),'up':convert(up),'right':convert(right),'projection':projected}
print('UI29_NATIVE_AXES '+json.dumps({'version':bpy.app.version_string,'target':convert(target),'samples':[convert(Vector(p)) for p in samples],'span':span,'axes':out}))
