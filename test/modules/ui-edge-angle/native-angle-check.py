import bpy,sys,math,json
from pathlib import Path
from mathutils import Matrix,Euler
from types import SimpleNamespace
sys.path.insert(0,str(Path(__file__).resolve().parents[3]/"server/modules/ui-edge-measure"))
from native_edge_angle import read_edge_angle_measurement,format_edge_angle
from native_edge_measure import f32
def mesh_of(name,verts,faces,edges=()):
    m=bpy.data.meshes.new(name);m.from_pydata(verts,edges,faces);m.update();return m
base=[(0,0,-1),(0,0,1),(-1,-1,-1),(-1,-1,1),(1,-.25,-1),(1,-.25,1)]
faces=[(2,0,1,3),(0,4,5,1)]
u=SimpleNamespace(system_rotation="DEGREES")
m=mesh_of("nativeTwoFace",base,faces)
id=next(e.index for e in m.edges if set(e.vertices)=={0,1})
matrix=Euler((.18,-.25,.38)).to_matrix().to_4x4()@Matrix.Diagonal((2,.75,1.5,1))
result=read_edge_angle_measurement(m,matrix,u);a=result['edges'][id]
assert a is not None and a[4]==[0,1]
assert sum(v is not None for v in result['edges'])==1
u.system_rotation="RADIANS";r=read_edge_angle_measurement(m,matrix,u)['edges'][id]
assert r[:2]==a[:2] and r[2].endswith('r') and r[3].endswith('r')
assert format_edge_angle(f32(math.pi/2),'DEGREES')=='90.000°'
assert format_edge_angle(f32(math.pi/2),'RADIANS')=='1.571r'
assert format_edge_angle(.0,'DEGREES')=='0.000°'
assert format_edge_angle(f32(math.pi),'DEGREES')=='180.000°'
assert format_edge_angle(-1,'DEGREES') is None
# Source does not filter a hidden incident polygon if the shared edge and
# its vertices are themselves visible.
m.polygons[1].hide=True
hidden_neighbor=read_edge_angle_measurement(m,matrix,u)['edges'][id]
assert hidden_neighbor==r,hidden_neighbor
m.edges[id].hide=True
assert read_edge_angle_measurement(m,matrix,u)['edges'][id] is None
m.edges[id].hide=False;m.vertices[0].hide=True
assert read_edge_angle_measurement(m,matrix,u)['edges'][id] is None
# Native exactly-two-radial-loop eligibility; a third face must not yield
# an invented first-pair angle. Boundary and loose edges also have null.
m2=mesh_of("nativeThreeFace",base+[(0,-1,0),(2,0,0),(2,1,0)],faces+[(0,1,6)],[(7,8)])
other=next(e.index for e in m2.edges if set(e.vertices)=={0,1})
rows=read_edge_angle_measurement(m2,matrix,u)['edges']
assert rows[other] is None and all(x is None for x in rows)
assert read_edge_angle_measurement(m2,Matrix.Diagonal((1,0,1,1)),u)['block']
print("NATIVE_ANGLE_CHECK "+json.dumps({"degree":a,"radian":r,"hiddenNeighbor":hidden_neighbor,
    "threeFace":rows,"rotationScale":list(map(list,matrix))},ensure_ascii=False))
