"""CORE24 independent direct-native oracle. Draft; never run without slot grant.

Actual bpy.ops.object.origin_set(type='ORIGIN_CENTER_OF_MASS') is the
mutation; the arithmetic targets are only independent diagnostics/assertions.
No production guard, UI, JS, candidate adapter, or automatic asset origin.
"""
import ast
import bpy
import hashlib
import json
import math
import struct
import sys
from pathlib import Path

HERE=Path(__file__).resolve().parent
BASE=HERE/'origin-to-geometry-native-oracle-v2.py'
BASE_SHA='eb8ea72a83717783dee588c900f7499a8e2f9d14d714e02a57134a399a0d8fbc'
assert hashlib.sha256(BASE.read_bytes()).hexdigest()==BASE_SHA
tree=ast.parse(BASE.read_text(),filename=str(BASE))
cut=next(i for i,n in enumerate(tree.body)if isinstance(n,ast.Assign)
         and any(isinstance(t,ast.Name)and t.id=='args'for t in n.targets))
old={'__file__':str(BASE),'__name__':'core24_direct_oracle_base'}
exec(compile(ast.Module(body=tree.body[:cut],type_ignores=[]),str(BASE),'exec'),old)
bits=old['bits'];exact=old['exact'];save=old['save'];snapshot=old['snapshot'];dump=old['dump'];masked=old['masked']
TARGET='ORIGIN_CENTER_OF_MASS'
PIVOTS={'median':'MEDIAN_POINT','bounds':'BOUNDING_BOX_CENTER'}
TRI1=[(2,0,0),(8,0,0),(2,6,0)]
TRI2=[(10,6,0),(28,6,0),(10,12,0)]
POS={'loose-triangle':(4.,2.,0.),'unequal-area':(13.,6.5,0.),
     'unequal-reversed':(13.,6.5,0.),'disjoint-cubes':(22.,6.,6.)}
DIAG={'no-faces','degenerate','mixed-degenerate','nondyadic'}


def shape(case):
    if case=='loose-triangle':return TRI1+[(20,12,8),(23,15,10)],[(3,4)],[(0,1,2)]
    if case in ('unequal-area','unequal-reversed'):
        return TRI1+TRI2,[],[(0,1,2),(3,5,4) if case.endswith('reversed') else (3,4,5)]
    if case=='disjoint-cubes':
        vs=[];fs=[]
        for center,h in [((6,6,6),3),((26,6,6),6)]:
            offset=len(vs)
            vs.extend(tuple(c+j*h for c,j in zip(center,v))for v in
                      [(-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),
                       (-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)])
            for a,b,c,d in [(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]:
                fs.extend([(a+offset,b+offset,c+offset),(a+offset,c+offset,d+offset)])
        return vs,[],fs
    if case=='no-faces':return [(2,0,0),(8,0,0),(2,6,0)],[(0,1)],[]
    if case=='degenerate':return [(2,0,0),(5,0,0),(11,0,0)],[],[(0,1,2)]
    if case=='mixed-degenerate':
        return TRI1+[(12,2,1),(15,2,1),(21,2,1)],[],[(0,1,2),(3,4,5)]
    if case=='nondyadic':return [(0,0,0),(1,0,0),(0,1,0)],[],[(0,1,2)]
    raise AssertionError(case)


def sha(path):return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def f32(x):return struct.unpack('<f',struct.pack('<f',x))[0]


def create(case,pivot,output):
    assert case in set(POS)|DIAG and pivot in PIVOTS and not Path(output).exists()
    old['create']('identity-'+pivot,output)
    a=bpy.data.objects['A'];d=bpy.data.objects['D'];s=bpy.context.scene;l=bpy.context.view_layer
    source=a.data
    vs,es,fs=shape(case)
    m=bpy.data.meshes.new('Temporary surface oracle mesh');m.from_pydata(vs,es,fs);m.update()
    m.materials.append(source.materials[0]);a.data=m
    assert source.users==0;bpy.data.meshes.remove(source);m.name='AMesh'
    uv=m.uv_layers.new(name='ProofUV')
    for j,x in enumerate(uv.uv):x.vector=(j/64.,(j%3)/4.)
    at=m.attributes.new(name='ProofScalar',type='FLOAT',domain='POINT')
    for j,x in enumerate(at.data):x.value=j/8.
    for e in m.edges:e.use_seam=e.index==1;e.use_edge_sharp=e.index==2
    m.vertices[1].select=True
    if len(m.polygons):m.polygons[0].use_smooth=True
    m.update();l.update()
    assert l.objects.get('D')==d and s.tool_settings.transform_pivot_point==PIVOTS[pivot]
    for o in l.objects:o.select_set(o==d,view_layer=l)
    l.objects.active=d;l.update();save(output)


def check_base(case,pivot,r):
    vs,es,fs=shape(case);m=r['mesh']['AMesh'];a=r['objects']['A']
    assert r['pivot']==PIVOTS[pivot] and r['active']=='D'
    assert not a['selected'] and r['objects']['D']['selected']
    assert m['verts']==exact([list(map(float,v))for v in vs])
    assert m['faces']==[list(f)for f in fs]
    assert a['loc']==exact([10.,-5.,2.]) and a['euler']==exact([0.,0.,0.])
    assert a['scale']==exact([1.,1.,1.])


def apply(case,pivot,center,archive,report_path):
    assert center in ('AUTO','MEDIAN','BOUNDS')
    assert not Path(archive).exists() and not Path(report_path).exists()
    a=bpy.data.objects['A'];l=bpy.context.view_layer
    assert bpy.context.mode=='OBJECT'
    before=snapshot();check_base(case,pivot,before)
    raw_loc=tuple(a.location);old_world=[tuple(a.matrix_world@v.co)for v in a.data.vertices]
    raw_positions=[tuple(v.co)for v in a.data.vertices]
    saved=tuple((o,o.select_get(view_layer=l))for o in l.objects);active=l.objects.active
    try:
        for o,_ in saved:o.select_set(o==a,view_layer=l)
        l.objects.active=a
        assert tuple(bpy.context.selected_editable_objects)==(a,)and bpy.ops.object.origin_set.poll()
        kw={'type':TARGET}
        if center!='AUTO':kw['center']=center
        result=bpy.ops.object.origin_set(**kw)
    finally:
        for o,v in saved:o.select_set(v,view_layer=l)
        l.objects.active=active;l.update()
    after=snapshot();new_loc=tuple(a.location)
    assert masked(before)==masked(after),'Unexpected protected native witness change'
    assert after['mesh']['AMesh']['attributes']['position'][2]==after['mesh']['AMesh']['verts']
    assert tuple(a.matrix_world.translation)==new_loc
    # Record genuine native displacement and actual world drift. For the
    # dyadic positives separately compare exact mathematical center predictions.
    drift=[[x-y for x,y in zip(a.matrix_world@v.co,p)]for v,p in zip(a.data.vertices,old_world)]
    derived_center=tuple(x-y for x,y in zip(new_loc,raw_loc))
    if case in POS:
        chosen=POS[case]
        assert result=={'FINISHED'},(case,result)
        assert new_loc==tuple(f32(x+y)for x,y in zip(raw_loc,chosen))
        assert after['mesh']['AMesh']['verts']==exact([[f32(x-y)for x,y in zip(p,chosen)]for p in raw_positions])
        assert before['objects']['A']['worldVerts']==after['objects']['A']['worldVerts']
    # Diagnostics do not claim stock operator refusal or guard admission.
    # Zero/degenerate faces and nonexact compensation are outside draft scope.
    vmean=tuple(sum(p[i]for p in raw_positions)/len(raw_positions)for i in range(3))
    dump(report_path,{'case':case,'mode':'exact-positive' if case in POS else 'native-diagnostic-only',
                      'pivot':pivot,'requestedCenter':center,'operator':TARGET,'nativeResult':sorted(result),
                      'expectedSurfaceCenterBits':[bits(x)for x in POS[case]]if case in POS else None,
                      'observedLocationDeltaBits':[bits(x)for x in derived_center],
                      'vertexMeanDiagnostic':list(vmean),'worldFloat32Drift':drift,
                      'maxAbsWorldDrift':max(abs(x)for r in drift for x in r),
                      'before':before,'after':after})
    save(archive)


args=sys.argv[sys.argv.index('--')+1:];action=args.pop(0)
if action=='create':create(*args)
elif action=='apply':apply(*args)
elif action=='inspect':dump(args[0],snapshot())
else:raise AssertionError(action)
