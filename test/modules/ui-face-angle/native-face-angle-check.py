"""Actual native Blender check; run with blender -b --python-exit-code 1 --python this file."""
import os,sys,math,bpy,bmesh
from mathutils import Matrix,Vector
sys.path.insert(0,os.path.join(os.path.dirname(__file__),'../../../server/modules/ui-edge-measure'))
from native_face_angle import native_face_angles,read_face_angle_measurement
from native_edge_angle import format_edge_angle
m=bpy.data.meshes.new('NativeCornersCheck')
# Concave nonplanar pentagon and separate hidden triangle, plus a
# coincident-neighbor degenerate triangle for safe corner withholding.
m.from_pydata([(-2,0,-1),(2,0,-1),(2,.2,1),(0,0,.1),(-2,0,1),
    (3,0,0),(4,0,0),(3,0,1),(5,0,0),(5,0,0),(6,0,1)],[],[(0,1,2,3,4),(5,6,7),(8,9,10)])
m.update()
m.polygons[1].hide=True
for i in (5,6,7):m.vertices[i].hide=True
matrix=Matrix.Rotation(.3,4,'Z')@Matrix.Diagonal((2,.75,1.5,1))
before=[tuple(v.co) for v in m.vertices], [tuple(p.vertices) for p in m.polygons]
records=native_face_angles(m,matrix)
assert len(records)==3 and len(records[0])==5 and records[1] is None
assert records[2][0] is None and records[2][1] is None and records[2][2] is not None
assert before==([tuple(v.co) for v in m.vertices],[tuple(p.vertices) for p in m.polygons])
# Native direct BMLoop calls are the same angle_v3v3v3 source path.
bm=bmesh.new();bm.from_mesh(m);bm.faces.ensure_lookup_table()
face=bm.faces[0];center=face.calc_center_bounds()
assert list(center)!=list(face.calc_center_median())
for i,l in enumerate(face.loops):
    r=records[0][i]
    assert r[0]==l.calc_angle() and r[2]==list(center.lerp(l.vert.co,.8))
    assert r[3:]==[m.polygons[0].loop_start+i,l.vert.index]
for v in bm.verts:v.co=matrix.to_3x3()@v.co
for i,l in enumerate(face.loops):
    assert records[0][i][1]==l.calc_angle()
bm.free()
assert all(r[0]<=math.pi+1e-7 and r[1]<=math.pi+1e-7 for r in records[0])
assert any(abs(r[0]-r[1])>.05 for r in records[0])
for rotation in ('DEGREES','RADIANS'):
    u=bpy.context.scene.unit_settings;u.system_rotation=rotation
    result=read_face_angle_measurement(m,matrix,u)
    assert result['block'] is None and result['faces'][1] is None
    for local,world,a,b,anchor,loop,v in result['faces'][0]:
        assert a==format_edge_angle(local,rotation) and b==format_edge_angle(world,rotation)
        assert a.endswith('°' if rotation=='DEGREES' else 'r')
print('NATIVE FACE ANGLE PASS concave unsigned corner, nonplanar 5-gon, actual bounds anchor/loop identity, hidden face, coincident edge filtering, Global 3x3, both units, no mesh mutation', records)
