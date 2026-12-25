"""Read-only fixture proof helpers; no bpy imports or native dispatch."""
import copy,hashlib,json,struct,stat
from pathlib import Path
from quad_draft_fixture_spec import shape
SOURCE_SHA='18fe27e9d8b3455bb2759879123c91e7771fb198cf7d8267d4ce8a7df72cba06'
PRIOR_SHA='d0e0d1f1208bac306a98835735db39a467907ceda07fb562b311372104736b8c'
WORKER_SHA='a7afd2074231ce839bd772110147d0b70e21cbc96e88820677884c3984d88bb4'
BUILD=b'6dba84d904e6'
def need(ok,reason):
    if not ok:raise AssertionError(reason)
def H(path):
    h=hashlib.sha256()
    with Path(path).open('rb')as f:
        for x in iter(lambda:f.read(1024*1024),b''):h.update(x)
    return h.hexdigest()
def eq(a,b):return json.dumps(a,sort_keys=True,allow_nan=False)==json.dumps(b,sort_keys=True,allow_nan=False)
def read(p):return json.loads(Path(p).read_text())
def dump(p,r):
    with Path(p).open('x')as f:json.dump(r,f,sort_keys=True,allow_nan=False,indent=2)
def f32(v):return ['f32',struct.pack('<f',v).hex()]
def strip_quad_fields(row):
    # Compare original source against already actual v2 raw, not generated source.
    x=copy.deepcopy(row)
    for m in x['raw']['meshes'].values():
        m.pop('faceLoops');m.pop('triangles')
    for m in x['raw']['resource']['meshes'].values():m.pop('triangleCount')
    return x
def authored(row,case,before):
    spec=shape(case);a=row['raw'];b=before['raw'];wanted={n+'Mesh'for n in spec}
    need(row['native']['selected']==['A']and row['native']['active']=='A'and eq(row['native'],before['native']) and
         eq(row['legacy'],before['legacy'])and eq(row['images'],before['images']),'fixture actual source selection/domain changed')
    for n,(vs,fs,counts)in spec.items():
        m=a['meshes'][n+'Mesh'];o=a['objects'][n];q=a['resource']['meshes'][n+'Mesh']
        need(m['verts']==[[f32(v)for v in x]for x in vs] and m['faces']==[list(x)for x in fs],'authored original vertex/face order differs')
        expected_edges={tuple(sorted((f[j],f[(j+1)%len(f)])))for f in fs for j in range(len(f))}
        need({tuple(sorted(e))for e in m['edges']}==expected_edges,'authored original edge set differs')
        need([q[k]for k in ('vertexCount','edgeCount','faceCount','loops','triangleCount')]==list(counts),
             'authored native tessellation count differs')
        need(m['mats']==b['meshes'][n+'Mesh']['mats'] and o['materialSlots']==b['objects'][n]['materialSlots'],'authored material IDs changed')
        # Authored proof UV/POINT scalar, exact dyadic values, not default guessed.
        uv=m['attributes']['ProofUV'];scalar=m['attributes']['ProofScalar']
        need(uv[:2]==['CORNER','FLOAT2']and uv[2]==[[f32((i%4)/4.),f32((i//4)/8.)]for i in range(counts[3])]and
             scalar[:2]==['POINT','FLOAT']and scalar[2]==[f32(i/8.)for i in range(counts[0])],'authored UV/scalar differs')
    # Everything other than deliberately authored geometry/world coordinates
    # and native mesh count witness must remain exact, including peer S.
    x,y=copy.deepcopy(a),copy.deepcopy(b)
    for n in spec:
        for item in (x,y):
            item['objects'][n].pop('worldVerts')
            item['meshes'].pop(n+'Mesh')
            item['resource']['meshes'].pop(n+'Mesh')
    need(eq(x,y),'unexpected protected project difference creating fixture')
    return row
def private_file(p):
    s=p.stat();need(p.is_file()and not p.is_symlink() and stat.S_IMODE(s.st_mode)==0o400 and s.st_nlink==1 and
                    stat.S_IMODE(p.parent.stat().st_mode)==0o700,'private source file prerequisite')
