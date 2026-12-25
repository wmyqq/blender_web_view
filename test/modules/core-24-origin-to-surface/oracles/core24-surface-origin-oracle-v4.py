"""Additive independent CORE24 fixture revision; no product imports.

The pinned v1 definitions remain intact.  Extra checks use direct Blender RNA
and independently derived topology, not a product guard or response.  No
claim of deliberately constructed signed-zero preservation is made.
"""
import ast
import hashlib
import json
import sys
from pathlib import Path

HERE=Path(__file__).resolve().parent
V1=HERE/'core24-surface-origin-oracle.py'
V1_SHA='0b93ae9170fe20bc88e173776a02857fc0b17a4cdefb4f57102f2f968d70cd6b'
assert hashlib.sha256(V1.read_bytes()).hexdigest()==V1_SHA
tree=ast.parse(V1.read_text(),filename=str(V1))
cut=next(i for i,n in enumerate(tree.body)if isinstance(n,ast.Assign)
         and any(isinstance(t,ast.Name)and t.id=='args'for t in n.targets))
v1={'__file__':str(V1),'__name__':'core24_direct_oracle_v1'}
exec(compile(ast.Module(body=tree.body[:cut],type_ignores=[]),str(V1),'exec'),v1)
bpy=v1['bpy'];exact=v1['exact'];bits=v1['bits']
old_shape=v1['shape'];old_snapshot=v1['snapshot'];old_check_base=v1['check_base']
DIAG_CENTER={'no-faces':(0.,0.,0.),'centered-surface':(0.,0.,0.),
             'degenerate':(6.,0.,0.),'mixed-degenerate':(10.,2.,.5)}


def shape(case):
    # Nonzero-area triangle (area 18) has a true surface centroid at origin.
    if case=='centered-surface':return [(-2,-2,0),(4,-2,0),(-2,4,0)],[],[(0,1,2)]
    return old_shape(case)


def expected_edges(es,fs):
    result={tuple(sorted(e))for e in es}
    for f in fs:
        result.update(tuple(sorted((f[j-1],f[j])))for j in range(len(f)))
    return sorted(result)


def native_membership():
    s=bpy.context.scene;l=bpy.context.view_layer
    return {'scene':sorted(o.name_full for o in s.objects),
            'viewLayer':sorted(o.name_full for o in l.objects),
            'rootCollection':sorted(o.name_full for o in s.collection.objects),
            'owner':{m.name_full:{'objects':sorted(o.name_full for o in bpy.data.objects if o.data==m),
                                 'users':m.users,'fake':m.use_fake_user,
                                 'library':m.library is not None,'override':m.override_library is not None}
                     for m in bpy.data.meshes}}


def snapshot():
    r=old_snapshot();r['directMembership']=native_membership();return r


def check_witness(case,r):
    vs,es,fs=shape(case);m=r['mesh']['AMesh'];a=r['objects']['A'];d=r['objects']['D']
    edges=[tuple(sorted(e))for e in m['edges']]
    assert len(edges)==len(set(edges)) and sorted(edges)==expected_edges(es,fs)
    assert a['mesh']=='AMesh'and d['mesh']=='DMesh'
    assert r['flags']==[False,False,False]and r['active']=='D'
    assert not a['selected']and d['selected'] and not a['hidden']and not d['hidden']
    # V2 official 5.3.1 actual base reopen: explicit loose edge (3,4) is
    # unselected; generated polygon boundaries are selected.  V3 retains
    # exact flags, deriving each edge expectation by its fixture identity.
    # Both installed from_pydata versions call calc_edges=bool(faces_len).
    # Without faces, edges.add selection remains set (no mesh_calc_edges).
    # This no-face case is source-predicted, not an actual native pass yet.
    loose=(set(map(lambda e:tuple(sorted(e)),es))-set(expected_edges([],fs))) if fs else set()
    assert m['flags']==[[[True,False]for _ in vs],
                        [[e not in loose,False]for e in edges],[[True,False]for _ in fs]]
    assert m['sharp']==[i==2 for i in range(len(edges))]
    assert m['seam']==[i==1 for i in range(len(edges))]
    assert m['smooth']==[i==0 for i in range(len(fs))]
    assert m['mats']==['AMaterial'] and m['materialIndex']==[0]*len(fs)
    membership=r['directMembership']
    assert set(membership)=={'scene','viewLayer','rootCollection','owner'}
    assert membership['scene']==membership['viewLayer']==membership['rootCollection']==['A','D']
    assert membership['owner']=={mesh:{'objects':[obj],'users':1,'fake':False,
                                         'library':False,'override':False}for mesh,obj in [('AMesh','A'),('DMesh','D')]}


def check_base(case,pivot,r):
    old_check_base(case,pivot,r);check_witness(case,r)


v1['shape']=shape;v1['snapshot']=snapshot;v1['check_base']=check_base
v1['DIAG'].add('centered-surface')


def apply(case,pivot,center,archive,report):
    v1['apply'](case,pivot,center,archive,report)
    row=json.loads(Path(report).read_text());check_witness(case,row['after'])
    # Source-prediction envelope only. Fallback may FINISH; diagnostics must
    # retain actual status and displacement, never manufacture guard refusal.
    predicted=DIAG_CENTER.get(case)
    row['sourceDiagnosticCenterBits']=[bits(x)for x in predicted]if predicted is not None else None
    row['signedZeroProof']='no explicit negative-zero fixture'
    v1['dump'](report,row)


args=sys.argv[sys.argv.index('--')+1:];action=args.pop(0)
if action=='create':v1['create'](*args)
elif action=='apply':apply(*args)
elif action=='inspect':v1['dump'](args[0],snapshot())
else:raise AssertionError(action)
