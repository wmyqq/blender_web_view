"""Independent archive oracle. No implementation imports/formula substitute."""
import json,sys,struct
from pathlib import Path

def exact(a,b):return json.dumps(a,sort_keys=True,allow_nan=False)==json.dumps(b,sort_keys=True,allow_nan=False)
def read(p):return json.loads(Path(p).read_text())
base,native,leaf=[read(p) for p in sys.argv[1:4]]
variant=sys.argv[4]
explicit=read(sys.argv[5]) if len(sys.argv)>5 else None
if explicit is not None:
    assert exact(native,explicit),'Native default center differs from explicit native expected default'
pivots={'median':'MEDIAN_POINT','bounds':'BOUNDING_BOX_CENTER','active':'ACTIVE_ELEMENT',
        'individual':'INDIVIDUAL_ORIGINS','cursor-pivot':'CURSOR'}
if variant in pivots:
    assert base['pivot']==pivots[variant] and native['pivot']==base['pivot']
# Exact raw local vertices are the only permitted mesh mutation.
before=base['mesh']['AMesh']
actual=native['mesh']['AMesh']
assert len(before['vertices'])==len(actual['vertices'])
assert actual['vertexBits']==[[struct.pack('=f',x).hex() for x in v] for v in actual['vertices']]
assert exact(actual['generic']['position']['values'],actual['vertices'])
if variant=='noop':
    assert exact(before['vertices'],actual['vertices'])
else:
    assert before['vertices']!=actual['vertices'],'Native action made no numeric change'
if variant in pivots:
    c=(4,2,1) if variant=='bounds' else (3,1,.5)
    expected_vertices=[[x-d for x,d in zip(row,c)] for row in before['vertices']]
    assert actual['vertices']==expected_vertices
if variant=='loose-hidden':
    assert len(actual['vertices'])==5 and actual['hidden'][0][4] is True
    assert actual['vertices'][4]!=before['vertices'][4]
expected={**base,'mesh':{k:{**m} for k,m in base['mesh'].items()}}
target=expected['mesh']['AMesh']
target['vertices']=actual['vertices']
target['vertexBits']=actual['vertexBits']
target['generic']={**target['generic'],'position':{**target['generic']['position'],'values':actual['vertices']}}
if variant=='saved-selection':
    assert base['active']=='D' and not base['objects']['A']['selected'] and base['objects']['D']['selected']
    assert native['active']=='A' and native['objects']['A']['selected'] and not native['objects']['D']['selected']
    adjusted={**native,'active':base['active'],'objects':{n:{**o,'selected':base['objects'][n]['selected']}
                for n,o in native['objects'].items()}}
    assert exact(adjusted,expected),'Native operator changed protected data except staged selection'
else:
    assert exact(native,expected),'Native operator changed protected origin/matrix/raw mesh context'
assert exact(leaf,expected),'Candidate differs from actual native/protected archive witness'
print('PASS genuine native Geometry to Origin exact archive',variant,base['version'])
