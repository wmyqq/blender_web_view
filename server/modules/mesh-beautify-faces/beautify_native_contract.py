"""Pure source and actual stock-result validator; NO geometry operation or bpy.
Initial ABI is the actual typed fresh v6 diagnostic shape, two qualified Linux reads.
No operation can be authorized by this leaf alone. Production capture,
source ID witness and native/HTTP/browser gates remain separate.
"""
from collections import defaultdict
from fractions import Fraction
import hashlib
import json
import math
import struct

MAX_PAIRS = 16
MAX_VEF = 30000
MAX_LOOPS = 120000
MAX_SOURCE_ROWS = 120000
RUNTIMES = (([4,3,2], 'Unknown'),([5,3,1], '6dba84d904e6'))
ANGLE = 'DEFAULT_180'
HEX = frozenset('0123456789abcdef')
SOURCE_KEYS = frozenset(('active','build','frame','materials','meshes','mode','objects','pivot','scene','sceneCursors','selectMode','targetOwnership','version'))
MESH_KEYS = frozenset(('name','users','fake','library','vertices','edges','faces','loops','triangles','attributes','activeAttribute','UV','materials','shapeKeys','customNormals'))
OBJECT_KEYS = frozenset(('axis','collections','delta','euler','hidden','hideRender','hideSelect','hideViewport','location','locks','matrix','mesh','mode','modifiers','parent','quat','scale','selected','slots','type','vertexGroups','worldVerts'))
EDIT_KEYS = frozenset(('activeFace','cornerUV','edges','faces','loops','selectHistory','selectMode','triangles','verts'))
CONTEXT_KEYS = frozenset(('mode','editObject','activeObject','selectedObjects','objectsInMode','uniqueMeshObjects','targetMesh','sameLiveMesh','nativeSelectMode','targetOwnership'))

class Refused(ValueError):
    """Unsupported or contradictory native evidence; no write allowed."""

def need(ok, reason):
    if not ok:
        raise Refused(reason)

def keys(x, expected):
    return type(x) is dict and set(x) == set(expected)

def int_(x):
    return type(x) is int

def string(x):
    return type(x) is str and 0 < len(x) <= 256 and '\0' not in x

def boolean(x):
    return type(x) is bool

def canon(x):
    try:
        return json.dumps(x, sort_keys=True, allow_nan=False, separators=(',', ':'), ensure_ascii=True)
    except (TypeError, ValueError, OverflowError, RecursionError) as exc:
        raise Refused('invalid canonical witness') from exc

def same(x, y):
    return canon(x) == canon(y)

def digest(x):
    return hashlib.sha256(canon(x).encode()).hexdigest()

def raw(x):
    need(keys(x, ('f32','f64')), 'scalar shape')
    f, d = x['f32'], x['f64']
    need(type(f) is str and len(f)==8 and set(f)<=HEX and type(d) is str and len(d)==16 and set(d)<=HEX, 'scalar hex')
    a = struct.unpack('<f', bytes.fromhex(f))[0]
    need(math.isfinite(a) and struct.pack('<d',a).hex()==d, 'nonfinite/nonexact float32 promotion')
    return a

def bits(x):
    a = struct.unpack('<f', struct.pack('<f',x))[0]
    return {'f32':struct.pack('<f',a).hex(),'f64':struct.pack('<d',a).hex()}

def vector(v,n):
    need(type(v) is list and len(v)==n, 'vector shape')
    return tuple(raw(x) for x in v)

def index(v,n):
    return int_(v) and 0<=v<n

def indices(v,n,k=None):
    return type(v) is list and (k is None or len(v)==k) and all(index(x,n) for x in v) and len(set(v))==len(v)

def edge(v):
    return tuple(sorted(v))

def cycle(v):
    return min(tuple(v[i:]+v[:i]) for i in range(len(v)))

def normz(row):
    a=vector(row,3)
    need(a[0]==a[1]==0.0 and abs(a[2])==1.0, 'non-XY unit face normal')
    return 1 if a[2]>0 else -1

def _bools(d,names):
    need(all(boolean(d[k]) for k in names), 'nonboolean native flags')

def _rows(mesh):
    for k in ('vertices','edges','faces','loops','triangles'):
        need(type(mesh[k]) is list and 0<len(mesh[k])<=(MAX_LOOPS if k in ('loops','triangles') else MAX_VEF), 'geometry row budget')
    need(sum(len(mesh[k]) for k in ('vertices','edges','faces','loops','triangles'))<=MAX_SOURCE_ROWS,'geometry aggregate budget')

def _mesh(mesh, *, peer=False):
    need(keys(mesh,MESH_KEYS), 'unknown mesh schema')
    _rows(mesh)
    need(string(mesh['name']) and int_(mesh['users']) and mesh['users']==1 and mesh['fake'] is False and mesh['library'] is None and
         mesh['shapeKeys'] is None and mesh['customNormals'] is False, 'unsupported mesh ownership/custom normals')
    need(type(mesh['materials']) is list and len(mesh['materials'])<=32 and all(x is None or string(x) for x in mesh['materials']), 'material slots')
    uv_attrs={}
    uv=mesh['UV']
    if not peer or same(uv,{'active':-1,'layers':[]}):
        need(same(uv,{'active':-1,'layers':[]}), 'UV withheld')
    else:
        # Diagnostic Control peer has one read-only UV layer; never permit
        # on the target, and never normalize peer storage in comparison.
        need(keys(uv,('active','layers')) and int_(uv['active']) and uv['active']==0 and type(uv['layers']) is list and len(uv['layers'])==1,'unsupported peer UV')
        l=uv['layers'][0]
        need(type(l) is list and len(l)==5 and string(l[0]) and boolean(l[1]) and boolean(l[2]) and
             type(l[3]) is list and type(l[4]) is list and len(l[3])==len(l[4])==len(mesh['loops']),'peer UV schema')
        for point,flags in zip(l[3],l[4]):
            vector(point,2)
            need(keys(flags,('pin','select','selectEdge')) and all(x is None or boolean(x) for x in flags.values()),'peer UV flags')
        uv_attrs[l[0]]=('CORNER','FLOAT2',l[3])
    need(mesh['activeAttribute'] is None or mesh['activeAttribute']=='position','unknown active attribute')
    vs,es,fs,ls=mesh['vertices'],mesh['edges'],mesh['faces'],mesh['loops']
    n=len(vs); em={}; fm={}; fsets=set(); vi=defaultdict(set); ef=defaultdict(list); vf=defaultdict(set)
    positions=[]
    for v in vs:
        need(keys(v,('co','select','hide','weights')) and v['weights']==[], 'unsupported vertex data')
        _bools(v,('select','hide')); need(v['hide'] is False, 'hidden vertex')
        p=vector(v['co'],3)
        need(all(abs(x)<=10000 and (x==0.0 or abs(x)>=2**-126) for x in p), 'position outside finite supported range')
        need(all(x['f32']!='00000080' for x in v['co']),'signed-zero coordinate withheld')
        positions.append(p)
    need(len(set(positions))==n,'duplicate vertex position withheld')
    for i,e in enumerate(es):
        need(keys(e,('v','select','hide','seam','sharp')) and indices(e['v'],n,2),'edge schema')
        _bools(e,('select','hide','seam','sharp'))
        need(not(e['hide'] or e['seam'] or e['sharp']),'hidden/marked edge withheld')
        k=edge(e['v']);need(k not in em,'duplicate edge')
        em[k]=i
        for v in k:vi[v].add(k)
    offset=0
    for i,f in enumerate(fs):
        need(keys(f,('v','select','hide','smooth','material','normal','loopStart','loopTotal')) and indices(f['v'],n) and
             3<=len(f['v'])<=4, 'face schema/unsupported polygon')
        _bools(f,('select','hide','smooth'));need(not f['hide'],'hidden face')
        need(int_(f['material']) and 0<=f['material']<max(1,len(mesh['materials'])),'bad material slot')
        vector(f['normal'],3)
        need(int_(f['loopStart']) and f['loopStart']==offset and int_(f['loopTotal']) and f['loopTotal']==len(f['v']),'loop range')
        fskey=tuple(sorted(f['v']));need(fskey not in fsets,'duplicate face including reverse');fsets.add(fskey)
        k=cycle(f['v']);fm[k]=i
        need(offset+len(f['v'])<=len(ls),'missing corners')
        for j,v in enumerate(f['v']):
            w=f['v'][(j+1)%len(f['v'])]
            row=ls[offset+j];ee=edge([v,w])
            need(type(row) is list and len(row)==2 and index(row[0],n) and row[0]==v and index(row[1],len(es)) and
                 em.get(ee)==row[1],'corner incidence')
            ef[ee].append((i,v,w));vf[v].add(i)
        offset+=len(f['v'])
    need(offset==len(ls),'orphan corner')
    need(all(len(f)<=2 for f in ef.values()),'nonmanifold edge')
    _triangles(mesh['triangles'],fs,n)
    attrs=mesh['attributes'];need(type(attrs) is dict and len(attrs)<=12,'attribute inventory')
    req={'position':('POINT','FLOAT_VECTOR',[v['co'] for v in vs]),
         '.edge_verts':('EDGE','INT32_2D',[e['v'] for e in es]),
         '.corner_vert':('CORNER','INT',[x[0] for x in ls]),
         '.corner_edge':('CORNER','INT',[x[1] for x in ls])}
    opt={'.select_vert':('POINT','BOOLEAN',[v['select'] for v in vs]),
         '.select_edge':('EDGE','BOOLEAN',[e['select'] for e in es]),
         '.select_poly':('FACE','BOOLEAN',[f['select'] for f in fs]),
         '.hide_vert':('POINT','BOOLEAN',[v['hide'] for v in vs]),
         '.hide_edge':('EDGE','BOOLEAN',[e['hide'] for e in es]),
         '.hide_poly':('FACE','BOOLEAN',[f['hide'] for f in fs]),
         'sharp_face':('FACE','BOOLEAN',[not f['smooth'] for f in fs]),
         'sharp_edge':('EDGE','BOOLEAN',[e['sharp'] for e in es])}
    need(not set(uv_attrs).intersection(set(req)|set(opt)), 'peer UV name collides with structural attr')
    req.update(uv_attrs)
    need(set(req)<=set(attrs)<=set(req)|set(opt), 'unknown/nonstructural attribute withheld')
    for k,(_,_,flags) in opt.items():
        need(k in attrs or not any(flags), 'actual nondefault typed attribute missing '+k)
    for k,v in attrs.items():
        d,t,r=(req|opt)[k]
        need(same(v,{'domain':d,'type':t,'rows':r}),'typed structural attr mismatch '+k)
    return positions,em,fm,vi,ef,vf

def _triangles(rows,faces,n):
    need(type(rows) is list and len(rows)==sum(len(f['v'])-2 for f in faces),'native triangle count')
    groups=defaultdict(list)
    for t in rows:
        need(type(t) is list and len(t)==4 and index(t[3],len(faces)) and indices(t[:3],n,3) and set(t[:3])<=set(faces[t[3]]['v']),'native tessellation incidence')
        groups[t[3]].append(t[:3])
    for i,f in enumerate(faces):
        v=f['v'];ts=groups[i]
        need(len(ts)==len(v)-2 and len({tuple(sorted(t)) for t in ts})==len(ts),'duplicate/missing tessellation')
        directed=defaultdict(list)
        for t in ts:
            for j,x in enumerate(t):
                y=t[(j+1)%3];directed[edge([x,y])].append((x,y))
        bound={edge([x,v[(j+1)%len(v)]]):(x,v[(j+1)%len(v)]) for j,x in enumerate(v)}
        need(all(directed[e]==[x] for e,x in bound.items()),'native tessellation boundary winding')
        need(all(len(r)==2 and r[0]==tuple(reversed(r[1])) for e,r in directed.items() if e not in bound),'native tessellation interior winding')

def _object(ob,mesh):
    need(keys(ob,OBJECT_KEYS) and ob['type']=='MESH' and ob['mesh']==mesh['name'],'object schema')
    _bools(ob,('hidden','hideRender','hideSelect','hideViewport','selected'))
    need(not(ob['hidden'] or ob['hideSelect'] or ob['hideViewport']) and ob['modifiers']==[] and ob['vertexGroups']==[] and ob['parent'] is None,
         'unsupported target object')
    need(type(ob['collections']) is list and len(ob['collections'])==1 and string(ob['collections'][0]),'ambiguous object collection')
    need(ob['mode']=='XYZ' and vector(ob['euler'],3)==(0,0,0) and vector(ob['quat'],4)==(1,0,0,0) and vector(ob['axis'],4)==(0,0,1,0)
         and vector(ob['scale'],3)==(1,1,1),'unsupported target basis')
    need(type(ob['delta']) is list and len(ob['delta'])==4 and [vector(r,len(x)) for r,x in zip(ob['delta'],[(0,0,0),(0,0,0),(1,0,0,0),(1,1,1)])]==[(0,0,0),(0,0,0),(1,0,0,0),(1,1,1)],'nonidentity delta')
    need(same(ob['locks'],[[False]*3,[False]*3,[False]*3,False,True]),'target lock state')
    loc=vector(ob['location'],3);need(all(abs(x)<=10000 for x in loc),'location range')
    need(type(ob['matrix']) is list and len(ob['matrix'])==4,'matrix shape')
    want=[(1.,0.,0.,loc[0]),(0.,1.,0.,loc[1]),(0.,0.,1.,loc[2]),(0.,0.,0.,1.)]
    need([vector(row,4) for row in ob['matrix']]==want,'target matrix not identity translation')
    need(type(ob['worldVerts']) is list and len(ob['worldVerts'])==len(mesh['vertices']),'world vertex count')
    for i,v in enumerate(mesh['vertices']):
        xyz=vector(v['co'],3)
        w=ob['worldVerts'][i];vector(w,3)
        need(same(w,[bits(x+y) for x,y in zip(xyz,loc)]),'actual raw world vertex mismatch')
    need(same(ob['slots'],[['DATA',x] for x in mesh['materials']]),'slot link/identity differs')

def _ownership(s,object_name,mesh):
    o=s['objects'][object_name];_object(o,mesh)
    local={'library':None,'override':False,'indirect':False,'editable':True,'fake':False,'animation':False}
    root=o['collections'][0]
    expected={'meshID':local,'objectID':local,'meshUsers':1,'meshShapeKeys':False,
       'meshOwners':[['Object',object_name]],'objectDataOwners':[object_name],'objectExternalUsers':[],
       'objectScenes':[s['scene']],'rootCollection':root,'rootCollectionOnly':True,'collectionIDs':[local],
       'constraints':[],'children':[],'particleSystems':0,'rigidBody':False,'instanceType':'NONE','instanceCollection':None}
    need(same(s['targetOwnership'],expected),'unknown/shared/dependent actual ownership')
    need([n for n,r in s['objects'].items() if type(r) is dict and r.get('mesh')==mesh['name']]==[object_name],'other object owns mesh')

def _source(s,object_name):
    _snapshot_bounds(s)
    need(keys(s,SOURCE_KEYS) and any(same([s['version'],s['build']],list(rt)) for rt in RUNTIMES) and s['mode']=='OBJECT','unsupported runtime/source mode')
    need(string(object_name) and string(s['scene']) and type(s['meshes']) is dict and type(s['objects']) is dict and
         1<=len(s['meshes'])<=32 and 1<=len(s['objects'])<=32 and object_name in s['objects'],'source owner/inventory budget')
    need(type(s['materials']) is dict and len(s['materials'])<=64 and type(s['sceneCursors']) is dict and len(s['sceneCursors'])<=16,
         'project metadata budget')
    need(type(s['frame']) is list and len(s['frame'])==2 and int_(s['frame'][0]),'frame shape');raw(s['frame'][1])
    need(type(s['selectMode']) is list and len(s['selectMode'])==3 and all(boolean(x) for x in s['selectMode']) and sum(s['selectMode'])==1,'native selection mode')
    need(s['active'] is None or s['active'] in s['objects'],'native active outside layer evidence')
    need(s['pivot'] in ('MEDIAN_POINT','BOUNDING_BOX_CENTER','CURSOR','ACTIVE_ELEMENT','INDIVIDUAL_ORIGINS'),'unknown pivot mode')
    for mat,x in s['materials'].items():
        need(string(mat) and keys(x,('users','fake','color')) and int_(x['users']) and x['users']>=0 and boolean(x['fake']),'material witness schema')
        vector(x['color'],4)
    need(s['scene'] in s['sceneCursors'],'current scene cursor absent')
    for scene,x in s['sceneCursors'].items():
        need(string(scene) and keys(x,('mode','location','euler','quat','axis','matrix')) and
             x['mode'] in ('XYZ','XZY','YZX','YXZ','ZXY','ZYX','QUATERNION','AXIS_ANGLE'),'scene cursor schema')
        vector(x['location'],3);vector(x['euler'],3);vector(x['quat'],4);vector(x['axis'],4)
        need(type(x['matrix']) is list and len(x['matrix'])==4,'cursor matrix shape')
        for row in x['matrix']:vector(row,4)
    # Diagnostic schema does not exhaust future project ownership. Require
    # ordinary bounded peer mesh rows and bind all exactly; no edits to peer.
    name=s['objects'][object_name].get('mesh') if type(s['objects'][object_name]) is dict else None
    need(string(name) and name in s['meshes'],'target mesh missing')
    mesh=s['meshes'][name];need(type(mesh) is dict and mesh.get('name')==name,'mesh ID mismatch')
    topo=_mesh(mesh);_ownership(s,object_name,mesh)
    mesh_names=[]
    for oname,o in s['objects'].items():
        need(string(oname) and keys(o,OBJECT_KEYS) and string(o['mesh']) and o['mesh'] in s['meshes'],'unknown peer object row')
        mesh_names.append(o['mesh'])
        if oname!=object_name:
            peer=s['meshes'][o['mesh']]
            need(type(peer)is dict and peer.get('name')==o['mesh'],'unknown peer mesh ID')
            _mesh(peer,peer=True);_object(o,peer)
        need(all(x is None or x in s['materials'] for x in s['meshes'][o['mesh']]['materials']),'unobserved material ID')
    need(len(mesh_names)==len(set(mesh_names)) and set(mesh_names)==set(s['meshes']),'unsupported project mesh inventory')
    return name,mesh,topo

def _orient(p,q,r):
    # Exact dyadic geometry checks only. Not the Blender AREA metric.
    ax,ay=map(Fraction,p[:2]);bx,by=map(Fraction,q[:2]);cx,cy=map(Fraction,r[:2])
    return (bx-ax)*(cy-ay)-(by-ay)*(cx-ax)

def _quad(mesh,topo,i,j):
    ps,em,fm,vi,ef,vf=topo
    a,b=mesh['faces'][i],mesh['faces'][j]
    need(len(a['v'])==len(b['v'])==3,'must select two triangles')
    A,B=set(a['v']),set(b['v']);verts=A|B;shared=A&B
    need(len(verts)==4 and len(shared)==2,'triangles do not share exactly one edge')
    old=edge(shared);need(old in em,'missing source diagonal')
    r=ef[old];need(len(r)==2 and {x[0] for x in r}=={i,j} and r[0][1:]==tuple(reversed(r[1][1:])), 'shared edge winding/manifold')
    need(a['material']==b['material'] and a['smooth']==b['smooth'] and normz(a['normal'])==normz(b['normal']),'face material/smooth/winding differs')
    sign=normz(a['normal'])
    pts=[ps[v] for v in verts];need(len({p[2] for p in pts})==1,'noncoplanar XY pair')
    bound={}
    for f in (a,b):
        for k,v in enumerate(f['v']):
            w=f['v'][(k+1)%3];e=edge([v,w])
            if e==old:continue
            need(v not in bound and len(ef[e])==1,'non-simple directed boundary')
            bound[v]=w
    start=min(verts);ring=[start]
    for _ in range(3):
        need(ring[-1] in bound and bound[ring[-1]] not in ring,'broken oriented ring')
        ring.append(bound[ring[-1]])
    need(len(bound)==4 and bound.get(ring[-1])==start,'open ring')
    turns=[_orient(ps[ring[k]],ps[ring[(k+1)%4]],ps[ring[(k+2)%4]]) for k in range(4)]
    need(all(x*sign>0 for x in turns),'nonconvex/degenerate/wrong winding quad')
    borders={edge([v,ring[(k+1)%4]]) for k,v in enumerate(ring)}
    es=borders|{old}
    need(all(vi[v]<={e for e in es if v in e} and vf[v]<={i,j} for v in verts),'outside incident geometry')
    need(all(vi[v]=={e for e in es if v in e} for v in verts),'missing expected incident edge')
    other=edge(verts-shared);need(other not in em,'alternate diagonal already exists')
    return {'sourceFaces':[i,j],'vertices':ring,'boundary':[list(e) for e in sorted(borders)],'oldDiagonal':list(old),
            'otherDiagonal':list(other),'normalSign':sign,'material':a['material'],'smooth':a['smooth']}

def _selection_domains(mesh,selected):
    fs=mesh['faces'];ls=mesh['loops']
    vv={v for i in selected for v in fs[i]['v']}
    ee={ls[j][1] for i in selected for j in range(fs[i]['loopStart'],fs[i]['loopStart']+fs[i]['loopTotal'])}
    return {'v':sorted(vv),'e':sorted(ee),'f':sorted(selected)}

def _flags(m):
    return {'v':[i for i,x in enumerate(m['vertices']) if x['select']],
            'e':[i for i,x in enumerate(m['edges']) if x['select']],
            'f':[i for i,x in enumerate(m['faces']) if x['select']]}

def preflight(before,object_name,request):
    """Validate source and derive permissible local envelope; never score diagonals.
    This is not an actual stock preview or an authorization.
    """
    name,m,t=_source(before,object_name)
    need(keys(request,('mode','ids','activeFace','angle')) and request['mode']=='f' and request['angle']==ANGLE,
         'unsupported request schema/angle')
    ids=request['ids'];need(indices(ids,len(m['faces'])) and 2<=len(ids)<=2*MAX_PAIRS and len(ids)%2==0 and
         int_(request['activeFace']) and request['activeFace'] in ids and request['activeFace']==ids[-1], 'invalid ordered selected faces / active history')
    selected=set(ids);em,ef=t[1],t[4];neighbors=defaultdict(set)
    for i in ids:
        f=m['faces'][i];need(len(f['v'])==3,'nontriangle selected')
        for j,v in enumerate(f['v']):
            e=edge([v,f['v'][(j+1)%3]])
            neighbors[i].update(x[0] for x in ef[e] if x[0] in selected and x[0]!=i)
    need(all(len(neighbors[i])==1 for i in ids),'selected faces must pair independently')
    pairs=[];seen=set();verts=set()
    for i in ids:
        if i in seen:continue
        j=next(iter(neighbors[i]));need(i in neighbors[j] and j not in seen,'asymmetric pair')
        q=_quad(m,t,i,j)
        need(not verts.intersection(q['vertices']),'selected pairs share vertex')
        seen.update((i,j));verts.update(q['vertices']);pairs.append(q)
    need(seen==selected and len(pairs)==len(ids)//2,'pair coverage')
    # Conservative separated bounding boxes: reject an overlapping
    # independent island rather than infer 3D intersection/quality.
    positions=t[0]
    def bbox(vs):
        return tuple((min(positions[v][axis] for v in vs),max(positions[v][axis] for v in vs)) for axis in range(3))
    def apart(a,b):
        return any(x[1]<y[0] or y[1]<x[0] for x,y in zip(a,b))
    boxes=[bbox(q['vertices']) for q in pairs]
    for i,x in enumerate(boxes):
        need(all(apart(x,y) for y in boxes[i+1:]),'selected pair boxes overlap')
        for v in set(range(len(positions)))-verts:
            need(apart(x,bbox([v])),'unselected point overlaps pair box')
        for e in m['edges']:
            if not set(e['v'])&verts:need(apart(x,bbox(e['v'])),'unselected edge overlaps pair box')
        for face in m['faces']:
            if not set(face['v'])&verts:need(apart(x,bbox(face['v'])),'unselected face overlaps pair box')
    dom=_selection_domains(m,ids)
    need(all(set(values)<=set(dom[k]) for k,values in _flags(m).items()),'archived selection outside authorized target')
    return {'schema':'BEAUTIFY_SOURCE_V1','object':object_name,'mesh':name,'sourceDigest':digest(before),
            'request':json.loads(canon(request)),'pairs':pairs,'counts':[len(m[k]) for k in ('vertices','edges','faces','loops')],
            'seedDomains':dom}

def _sha(s):
    return type(s) is str and len(s)==64 and set(s)<=HEX

def _angle(row, zero=False):
    need(keys(row,('angleMode','effectiveInput','explicitAngle','rnaDefaultAngle','rnaHardMax','rnaHardMin')) and
         row['angleMode']==('zero' if zero else 'default') and (same(row['explicitAngle'],bits(0.0)) if zero else row['explicitAngle'] is None),'stock angle mode differs')
    for k in ('effectiveInput','rnaDefaultAngle','rnaHardMax','rnaHardMin'):raw(row[k])
    p=bits(math.pi)
    need(same(row['effectiveInput'],bits(0.0) if zero else p) and same(row['rnaDefaultAngle'],p) and same(row['rnaHardMax'],p) and same(row['rnaHardMin'],bits(0.0)),
         'native RNA default angle/bounds mismatch')

def _context(row,source,p):
    expected={'mode':'EDIT_MESH','editObject':p['object'],'activeObject':p['object'],
              'selectedObjects':[p['object']],'objectsInMode':[p['object']],'uniqueMeshObjects':[p['object']],
              'targetMesh':p['mesh'],'sameLiveMesh':True,'nativeSelectMode':[False,False,True],'targetOwnership':source['targetOwnership']}
    need(same(row,expected),'native singleton Edit ownership differs')

def _edit_view(e,m,selection,before):
    """Independently validate real BMesh indices and actual persisted Mesh rows.
    Native edit order may reindex on exit; source input cannot.
    """
    need(keys(e,EDIT_KEYS) and same(e['selectMode'],['FACE']) and e['cornerUV']=={},'unsupported native edit view')
    vv,ee,ff,ls=e['verts'],e['edges'],e['faces'],e['loops']
    need(all(type(x) is list for x in (vv,ee,ff,ls)) and [len(x) for x in (vv,ee,ff,ls)]==
         [len(m[k]) for k in ('vertices','edges','faces','loops')],'edit topology counts')
    for i,(v,w) in enumerate(zip(vv,m['vertices'])):
        need(keys(v,('id','co','hide','select')) and int_(v['id']) and v['id']==i and boolean(v['select']) and
             same(v['co'],w['co']) and same(v['hide'],w['hide']),'edit raw vertex mismatch')
        if not before:
            need(v['select'] is w['select'],'edit/reopen vertex selection mismatch')
    source_edges={edge(x['v']):x for x in m['edges']}
    edit_edges={};inc=defaultdict(list)
    for i,x in enumerate(ee):
        need(keys(x,('id','v','linkedFaces','hide','select','seam','smooth')) and int_(x['id']) and x['id']==i and
             indices(x['v'],len(vv),2) and indices(x['linkedFaces'],len(ff)), 'edit edge schema')
        _bools(x,('hide','select','seam','smooth'))
        k=edge(x['v']);need(k not in edit_edges and k in source_edges,'edit duplicate/missing edge')
        edit_edges[k]=i;w=source_edges[k]
        need(x['hide'] is w['hide'] and x['seam'] is w['seam'] and x['smooth'] is (not w['sharp']),'edit/reopen edge flags')
        if not before:
            need(x['select'] is w['select'],'edit/reopen edge selection mismatch')
    need(set(edit_edges)==set(source_edges),'edit edge cover')
    if before:
        need([edge(x['v']) for x in ee]==[edge(x['v']) for x in m['edges']],'original native edge indices differ')
    source_faces={cycle(f['v']):f for f in m['faces']};edit_faces=set();loops=[];offset=0
    for i,x in enumerate(ff):
        need(keys(x,('id','v','loops','hide','select','smooth','material','normal')) and int_(x['id']) and x['id']==i and
             indices(x['v'],len(vv)) and 3<=len(x['v'])<=4 and int_(x['material']), 'edit face schema')
        _bools(x,('hide','select','smooth'))
        k=cycle(x['v']);need(k not in edit_faces and k in source_faces,'edit duplicate/missing/reversed face')
        edit_faces.add(k);w=source_faces[k]
        need(x['hide'] is w['hide'] and x['smooth'] is w['smooth'] and x['material']==w['material'] and
             vector(x['normal'],3)==vector(w['normal'],3),'edit/reopen face metadata')
        if not before:
            need(x['select'] is w['select'],'edit/reopen face selection mismatch')
        need(type(x['loops']) is list and len(x['loops'])==len(x['v']),'edit corner count')
        for j,v in enumerate(x['v']):
            z=x['loops'][j];ee_key=edge([v,x['v'][(j+1)%len(x['v'])]])
            need(type(z) is list and len(z)==2 and index(z[0],len(vv)) and z[0]==v and index(z[1],len(ee)) and
                 edit_edges.get(ee_key)==z[1],'edit corner incidence')
            inc[z[1]].append(i);loops.append(z)
        offset+=len(x['loops'])
    need(edit_faces==set(source_faces) and same(loops,ls) and offset==len(ls),'edit face/loop coverage')
    for i,x in enumerate(ee):
        need(sorted(x['linkedFaces'])==sorted(inc[i]),'edit radial incidence mismatch')
    if before:
        need([x['v'] for x in ff]==[x['v'] for x in m['faces']] and same(ls,m['loops']),'original native face/corner indices differ')
    _triangles(e['triangles'],ff,len(vv))
    need(_tessellation_by_face(ff,e['triangles'])==_tessellation_by_face(m['faces'],m['triangles']),
         'native edit/mesh tessellation changed')
    flags={'v':[i for i,x in enumerate(vv) if x['select']],'e':[i for i,x in enumerate(ee) if x['select']],
           'f':[i for i,x in enumerate(ff) if x['select']]}
    if before:
        need(same(flags,selection),'actual seed domains differ')
    else:
        # Match persisted flags semantically as above. Actual BMesh and
        # Mesh may have different face and edge order; no guessed mapping.
        want_faces={cycle(m['faces'][i]['v']) for i in selection['f']}
        want_edges={edge(m['edges'][i]['v']) for i in selection['e']}
        need(set(flags['v'])==set(selection['v']) and {cycle(ff[i]['v']) for i in flags['f']}==want_faces and
             {edge(ee[i]['v']) for i in flags['e']}==want_edges,'actual output domains differ')
    active=e['activeFace'];need(active is None or index(active,len(ff)) and active in flags['f'],'invalid native active face')
    history=e['selectHistory'];need(type(history) is list and len(history)<=len(ff),'native history shape')
    found=set()
    for h in history:
        need(type(h) is list and len(h)==2 and h[0]=='f' and index(h[1],len(ff)) and h[1] in flags['f'] and h[1] not in found,
             'invalid native face history')
        found.add(h[1])
    return {'domains':flags,'activeFace':active,'history':json.loads(canon(history))}

def _tessellation_by_face(faces,triangles):
    out=defaultdict(list)
    for row in triangles:
        out[cycle(faces[row[3]]['v'])].append(cycle(row[:3]))
    return {k:sorted(v) for k,v in out.items()}

def _stable_edge(x):
    return {k:v for k,v in x.items() if k!='v'}  # flags and marks included

def _stable_face(x):
    return {k:v for k,v in x.items() if k not in ('v','loopStart')}  # select+normal raw included

def _expected_faces(ring,diagonal):
    a,b,c,d=ring
    # Enumerate legal connectivity under the observed diagonal. This does
    # not select a diagonal, score it, or modify any geometry.
    if edge(diagonal)==edge([a,c]):
        rows=[[a,b,c],[a,c,d]]
    elif edge(diagonal)==edge([b,d]):
        rows=[[a,b,d],[b,c,d]]
    else:raise Refused('not a legal opposite-vertex diagonal')
    return {cycle(v) for v in rows}

def _compare_result(a,b,p):
    name=p['mesh'];ma,mb=a['meshes'][name],b['meshes'][name]
    # Exact complete observed source outside target mesh. This is not a claim
    # that diagnostic summary exhausts the future production project witness.
    need(same({k:v for k,v in a.items() if k!='meshes'},{k:v for k,v in b.items() if k!='meshes'}),'unrelated project raw state changed')
    need(set(a['meshes'])==set(b['meshes']) and all(same(x,b['meshes'][k]) for k,x in a['meshes'].items() if k!=name),'unrelated mesh changed')
    need([len(mb[k]) for k in ('vertices','edges','faces','loops')]==p['counts'],'V/E/F/loop count differs')
    special={'vertices','edges','faces','loops','triangles','attributes'}
    need(same({k:v for k,v in ma.items() if k not in special},{k:v for k,v in mb.items() if k not in special}),'target mesh fields changed')
    need(set(ma['attributes'])==set(mb['attributes']),'attribute storage inventory changed')
    for x,y in zip(ma['vertices'],mb['vertices']):
        need(same({k:v for k,v in x.items() if k!='select'},{k:v for k,v in y.items() if k!='select'}),'raw local vertex or weights changed')
    ea={edge(x['v']):x for x in ma['edges']};eb={edge(x['v']):x for x in mb['edges']}
    fa={cycle(x['v']):x for x in ma['faces']};fb={cycle(x['v']):x for x in mb['faces']}
    ea_keep=set(ea);eb_keep=set(eb);fa_keep=set(fa);fb_keep=set(fb)
    selected=set();changes=[]
    for q in p['pairs']:
        verts=set(q['vertices']);ring=q['vertices'];bd={tuple(x) for x in q['boundary']};old=tuple(q['oldDiagonal']);other=tuple(q['otherDiagonal'])
        ae={k for k in ea if set(k)<=verts};be={k for k in eb if set(k)<=verts}
        need(ae==bd|{old} and (be==bd|{old} or be==bd|{other}),'output pair edges outside legal envelope')
        observed=next(iter(be-bd))  # Actual resulting edge, not a score.
        aa={k for k in fa if set(k)<=verts};bb={k for k in fb if set(k)<=verts}
        need(aa==_expected_faces(ring,old) and bb==_expected_faces(ring,observed),'output face coverage/winding differs')
        for e in bd:
            # Preserve all boundary nonselection flags; selected output
            # domains separately verified below (can seed original flags).
            need(same({k:v for k,v in ea[e].items() if k not in ('v','select')},
                      {k:v for k,v in eb[e].items() if k not in ('v','select')}),'boundary mark changed')
        need(all(normz(fb[k]['normal'])==q['normalSign'] and fb[k]['smooth'] is q['smooth'] and fb[k]['material']==q['material'] and
                 fb[k]['hide'] is False for k in bb),'pair native face metadata/normal changed')
        # No extra incident rows anywhere, not just internal edge count.
        need(all(e in be for e in eb if set(e)&verts) and all(f in bb for f in fb if set(f)&verts),
             'output added external incidence')
        ea_keep-=ae;eb_keep-=be;fa_keep-=aa;fb_keep-=bb
        selected.update(bb)
        changes.append({'sourceFaces':list(q['sourceFaces']),'vertices':ring,'oldDiagonal':list(old),'actualDiagonal':list(observed),'changed':observed!=old,
                        'oldFaceKeys':[list(k) for k in sorted(aa)],'newFaceKeys':[list(k) for k in sorted(bb)]})
    need(ea_keep==eb_keep and fa_keep==fb_keep,'unselected topology changed')
    need(all(same(_stable_edge(ea[k]),_stable_edge(eb[k])) for k in ea_keep),'unselected raw edge data changed')
    need(all(same(_stable_face(fa[k]),_stable_face(fb[k])) for k in fa_keep),'unselected raw face data changed')
    ta,tb=_tessellation_by_face(ma['faces'],ma['triangles']),_tessellation_by_face(mb['faces'],mb['triangles'])
    need(all(ta[k]==tb[k] for k in fa_keep),'unselected actual tessellation changed')
    touched={v for q in p['pairs'] for v in q['vertices']}
    need(all(x['select'] is y['select'] for i,(x,y) in enumerate(zip(ma['vertices'],mb['vertices'])) if i not in touched),'unselected vertex flags changed')
    out_ids=[i for i,x in enumerate(mb['faces']) if cycle(x['v']) in selected]
    dom=_selection_domains(mb,out_ids)
    need(same(_flags(mb),dom),'actual persisted selection domains differ')
    changed=sum(1 for q in changes if q['changed'])
    need(changed in (0,len(p['pairs'])),'mixed changed/no-op pairs not yet supported')
    return changes,dom,changed

RECORD_KEYS=frozenset(('after','angle','before','case','contextAfter','contextBefore','dispatched','editAfter','editBefore','expectedArchiveSha256','independentBaseMatched','inputSha256','nativeError','nativeResult','operator','poll','postvalidated','prevalidated'))

def _verify(before,object_name,request,plan,native,reopened,source_sha,zero=False,in_memory=False):
    """Validate independent trusted actual stock capture, not client fields.
    Output is structural native evidence, never publication permission.
    Actual no-change FINISHED yields wouldWrite=False.
    """
    _snapshot_bounds(native)
    if not in_memory:_snapshot_bounds(reopened)
    fresh=preflight(before,object_name,request)
    need(same(plan,fresh),'stale/forged source plan')
    need(_sha(source_sha) and keys(native,RECORD_KEYS) and native['inputSha256']==source_sha and native['expectedArchiveSha256']==source_sha and
         string(native['case']) and native['operator']=='mesh.beautify_fill' and same(native['nativeResult'],['FINISHED']) and native['nativeError'] is None and
         all(native[k] is True for k in ('poll','dispatched','prevalidated','postvalidated','independentBaseMatched')),'malformed/non-stock native evidence')
    need(same(native['before'],before),'actual native before differs')
    _angle(native['angle'],zero);_context(native['contextBefore'],before,plan);_context(native['contextAfter'],before,plan)
    a=before;b=native['after'];name=plan['mesh']
    _source(b,object_name)
    if not in_memory:need(same(b,reopened),'independent archive reopen differs')
    e0=_edit_view(native['editBefore'],a['meshes'][name],plan['seedDomains'],True)
    need(e0['activeFace']==request['activeFace'] and same(e0['history'],[['f',request['activeFace']]]),'actual seeded active/history differs')
    changes,dom,count=_compare_result(a,b,plan)
    e1=_edit_view(native['editAfter'],b['meshes'][name],dom,False)
    if zero:
        need(count==0,'zero diagnostic unexpectedly changed topology')
        return {'schema':'BEAUTIFY_ZERO_DIAGNOSTIC_ONLY','angleMode':'zero','changedPairs':0,'wouldWrite':False,
                'nativeStatus':['FINISHED'],'nativeEditAfter':e1,'publicationAuthorized':False}
    return {'schema':'BEAUTIFY_IN_MEMORY_ONLY_V1' if in_memory else 'BEAUTIFY_STOCK_CERT_V1','object':object_name,'mesh':name,'sourceDigest':plan['sourceDigest'],'sourceArchiveSha256':source_sha,
            'runtime':'.'.join(str(x) for x in before['version'])+'/'+before['build'],'request':json.loads(canon(request)),'counts':list(plan['counts']),'pairs':changes,
            'changedPairs':count,'wouldWrite':count>0,'nativeStatus':['FINISHED'],'selectedDomains':dom,
            'nativeEditAfter':e1,'afterDigest':digest(b),'publicationAuthorized':False}

def _snapshot_bounds(s):
    # Bound recursive untrusted data before whole-document canonicalization.
    stack=[(s,0)];seen=0
    while stack:
        x,d=stack.pop();seen+=1
        need(d<=16 and seen<=2000000,'typed witness budget')
        if type(x) is dict:
            need(len(x)<=100000 and all(type(k)is str and 0<len(k)<=256 for k in x),'witness key budget')
            stack.extend((v,d+1) for v in x.values())
        elif type(x) is list:
            need(len(x)<=MAX_LOOPS,'witness list budget')
            stack.extend((v,d+1) for v in x)
        elif type(x) is str:
            need(len(x)<=4096,'witness string budget')
        elif type(x) is int:
            need(abs(x)<=2**53-1,'witness int range')
        elif type(x) is float:
            need(math.isfinite(x),'witness nonfinite')
        else:need(type(x) is bool or x is None,'unknown witness leaf')

def verify_stock(before,object_name,request,plan,native,reopened,source_sha):
    return _verify(before,object_name,request,plan,native,reopened,source_sha)

def verify_zero_diagnostic(before,object_name,request,plan,native,reopened,source_sha):
    # Independent actual v6 zero-angle smoke replay only. It can never
    # return a product certificate or authorize a product angle parameter.
    return _verify(before,object_name,request,plan,native,reopened,source_sha,True)

def verify_in_memory_stock(before,object_name,request,plan,native,source_sha):
    # Pre-save actual raw validation; CANNOT constitute independent reopen
    # evidence and is intentionally a different schema from the product cert.
    return _verify(before,object_name,request,plan,native,None,source_sha,in_memory=True)
