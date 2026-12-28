import bpy,sys,json
from pathlib import Path
ROOT=Path(sys.argv[-1]);sys.path[:0]=[str(ROOT/'server/modules/mesh-106')]
from native_fill_grid import apply_fill_grid

def sig(o):
 m=o.data;return {'c':[len(m.vertices),len(m.edges),len(m.polygons),len(m.loops)],'f':[tuple(p.vertices) for p in m.polygons]}

def make():
 bpy.ops.wm.read_factory_settings(use_empty=True);N=6;verts=[(i,j,0) for j in range(N) for i in range(N)];faces=[]
 for j in range(N-1):
  for i in range(N-1):
   if i in (2,3) and j in (2,3):continue
   a=j*N+i;faces.append((a,a+1,a+1+N,a+N))
 me=bpy.data.meshes.new('Grid Hole');me.from_pydata(verts,[],faces);me.update();o=bpy.data.objects.new('Grid Hole',me);bpy.context.collection.objects.link(o);o.select_set(True);bpy.context.view_layer.objects.active=o;return o

o=make();ids=[]
for e in o.data.edges:
 pts=[o.data.vertices[v].co for v in e.vertices]
 if all(1.9<=p.x<=4.1 and 1.9<=p.y<=4.1 for p in pts) and (abs(pts[0].x-2)<.1 or abs(pts[0].x-4)<.1 or abs(pts[0].y-2)<.1 or abs(pts[0].y-4)<.1):ids.append(e.index)
before=sig(o);r=apply_fill_grid(o,{'mode':'e','ids':ids,'span':2,'offset':0,'use_interp_simple':False},editable=lambda _:True,selectable=True);after=sig(o)
assert r['before']==before['c'] and r['after']==after['c'] and after['c']==[37,60,25,100] and r['added']==[1,4,4,16] and all(len(p.vertices)<=4 for p in o.data.polygons)
try:apply_fill_grid(o,{'mode':'e','ids':ids[:-1],'span':2,'offset':0,'use_interp_simple':False},editable=lambda _:True)
except ValueError:pass
else:raise AssertionError('invalid boundary accepted')
out=str(ROOT/'test/modules/mesh-106/native-fill-grid.blend');bpy.ops.wm.save_as_mainfile(filepath=out,compress=True);print('MESH106_NATIVE_PASS',bpy.app.version_string,json.dumps(r))
