"""Independent direct native operator/reopened archive oracle, no production import."""
import copy,json,math,struct,sys
from pathlib import Path

RICH='Auto smooth proof'
def read(p):return json.loads(Path(p).read_text())
def exact(a,b):return json.dumps(a,sort_keys=True,allow_nan=False)==json.dumps(b,sort_keys=True,allow_nan=False)
def bits(x):return struct.pack('<f',x).hex()

# Native selected object source witness: only sharp_face removal and all smooth;
# native modifier and computed normals change separately. Verify independent
# direct operator itself before accepting any candidate equivalence.
def check_source(base,out):
    assert out['sourceSelection']==base['sourceSelection']
    assert set(out['source'])==set(base['source'])
    for n,old in base['source'].items():
        now=out['source'][n]
        if n!=RICH:
            assert exact(now,old),('Unrelated original source changed',n)
            continue
        want=copy.deepcopy(old)
        want['smooth']=[True]*len(old['smooth']);want['attrs'].pop('sharp_face',None)
        want['normals']=now['normals'];want['cornerNormalsSha256']=now['cornerNormalsSha256'];want['modifiers']=now['modifiers']
        assert exact(now,want),'Native changed protected original geometry/roles/attributes'
    assert out['source'][RICH]['sharp']==base['source'][RICH]['sharp']

def check_stock(out,deg):
    assert out['runtime']==[5,3,1] and out['build']=='6dba84d904e6'
    assert len(out['modifier'])==1
    m=out['modifier'][0]
    assert m['kind']=='NODES'and m['pinned'] is True and m['showViewport'] is True and m['showRender']is True
    assert m['group']=='Smooth by Angle'and m['tree']=='GeometryNodeTree'and m['missing'] is False
    assert m['angleBits']==bits(math.radians(deg))and m['ignoreType']=='bool'and m['ignore'] is False
    assert len(out['groups'])==1 and out['groups'][0][3] is False
    assert m['linkedPacked'] is True and m['editable'] is False and m['runtimeData'] is False and m['evaluated'] is False and m['embedded'] is False and m['groupUsers']==1
    assert m['weak'] is None and m['structureSha256']=='3bf6edb6a9b3acddac9f5c1e8fb97bfcf1c7624bc0ab336c069a862ad3284497'
    assert m['graphSha256']=='2fccdeb8e6103213253638e334250a5887274c808f47d4f89ff934954e911916'
    assert m['angleHasAttribute'] is False and m['ignoreHasAttribute'] is False
    assert len(out['libraries'])==2
    parents=[x for x in out['libraries']if not x['archive']];children=[x for x in out['libraries']if x['archive']]
    assert len(parents)==len(children)==1
    parent,child=parents[0],children[0]
    assert child['name']==m['library'] and child['archiveParent']==parent['name'] and parent['archives']==[child['name']]
    assert not child['archives'] and parent['archiveParent'] is None and parent['parent'] is None and child['parent'] is None
    assert parent['resolved']==child['resolved'] and parent['packed'] is None and child['packed'] is None
    assert not parent['missing'] and not child['missing'] and parent['users']==child['users']==1
    ids=[(d,i,t) for d,i,t,_name in m['sockets']]
    assert [x[:2] for x in ids if x[0]=='INPUT']==[('INPUT','Input_0'),('INPUT','Input_1'),('INPUT','Socket_1')]
    assert [x[:2] for x in ids if x[0]=='OUTPUT']==[('OUTPUT','Output_2')]
    assert any(i=='Input_1'and t in ('NodeSocketFloat','NodeSocketFloatAngle')for _,i,t in ids)
    assert any(i=='Socket_1'and t=='NodeSocketBool'for _,i,t in ids)
    ev=out['evaluated'];src=out['source'][RICH]
    for k in ('coords','edges','faces','loops','materials','slots','tri'):
        assert exact(ev[k],src[k]),('Native evaluated topology/material changed',k)
    ids=out['evaluatedMaterialIdentity']
    assert ids['sourceCount']==ids['evaluatedCount']==len(ids['slots'])
    for slot in ids['slots']:
        assert slot=={'bothNull':True} or slot=={'sourceOrdinary':True,'evaluated':True,'sameOriginalPointer':True,
                                               'differentPointer':True,'evaluatedLocal':True}
    assert all(ev['smooth'])and all(not a or b for a,b in zip(src['sharp'],ev['sharp']))
    assert len(ev['normals'])==len(ev['tri'])
    assert all(abs(sum(x*x for x in n)-1.)<2e-5 for tri in ev['normals']for n in tri)

mode=sys.argv[1]
if mode=='native-only':
    base,native=map(read,sys.argv[2:4]);deg=float(sys.argv[4])
    check_source(base,native);check_stock(native,deg)
    print('PASS genuine native-only stock probe and protected source witness; no candidate claim',deg)
elif mode=='positive':
    base,native,leaf=map(read,sys.argv[2:5]);deg=float(sys.argv[5])
    check_source(base,native);check_source(base,leaf);check_stock(native,deg);check_stock(leaf,deg)
    # Preserve strict native/candidate witness, including actual pack identity.
    # If native itself later demonstrates nondeterministic archive bytes, only
    # measured test-only normalization may be considered; not pre-waived.
    assert exact(native,leaf),'Candidate diverged from direct native archive witness'
    if len(sys.argv)>6:
        line=next(x for x in Path(sys.argv[6]).read_text().splitlines()if x.startswith('LEAF_RECEIPT '))
        receipt=json.loads(line[len('LEAF_RECEIPT '):]);m=native['modifier'][0];ev=native['evaluated'];src=base['source'][RICH]
        assert receipt['kind']=='OBJECT_AUTO_SMOOTH' and receipt['object']==RICH
        assert receipt['angleBits']==m['angleBits']and receipt['ignoreSharpness'] is False
        assert receipt['stock']=={'assetSha256':'4271f315f5703d26ab412888a4212303ce3fb667b87c48538c1c0960e391611c',
                                  'kind':'NATIVE_ARCHIVE_LINKED_ID','linkedPacked':True,
                                  'structureSha256':m['structureSha256'],'graphSha256':m['graphSha256']}
        assert receipt['faceCount']==len(src['faces']) and receipt['smoothBefore']==sum(src['smooth']) and receipt['smoothAfter']==len(src['faces'])
        assert receipt['evaluated']=={'count':[len(ev['coords']),len(ev['edges']),len(ev['faces'])],
                                      'sharpEdgeCount':sum(ev['sharp']),'cornerNormalsSha256':ev['cornerNormalsSha256']}
    print('PASS actual native stock operator and candidate exact reopened witness',deg)
elif mode=='thresholds':
    lo,hi=map(read,sys.argv[2:4])
    check_stock(lo,float(sys.argv[4]));check_stock(hi,float(sys.argv[5]))
    assert lo['source'][RICH]['sharp']==hi['source'][RICH]['sharp']
    assert lo['evaluated']['sharp']!=hi['evaluated']['sharp'],'No observed evaluated angle threshold change'
    assert lo['evaluated']['normals']!=hi['evaluated']['normals']
    print('PASS actual stock angle differentiates evaluated sharp-edge/normal result')
elif mode=='portable':
    old,new=map(read,sys.argv[2:4]);deg=float(sys.argv[4])
    check_stock(old,deg);check_stock(new,deg)
    assert exact(old,new),'Portable native reopen changed stock archive/readback'
    print('PASS packed stock native reopen without original source asset')
elif mode=='duplicate-remove':
    first,reused,removed=map(read,sys.argv[2:5]);a,b=map(float,sys.argv[5:7])
    check_stock(first,a);check_stock(reused,b)
    assert first['modifier'][0]['name']==reused['modifier'][0]['name']
    assert first['modifier'][0]['group']==reused['modifier'][0]['group']
    assert reused['source'][RICH]['smooth']==removed['source'][RICH]['smooth']
    assert all(removed['source'][RICH]['smooth'])and not removed['modifier']
    print('PASS actual native reuses stock modifier and disable does not restore original face flags; v1 separate refusal')
else:raise AssertionError(mode)
