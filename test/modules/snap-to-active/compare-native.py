"""Reopened real Blender operator output is oracle, never the leaf formula."""
import json
import sys
from pathlib import Path

base,native,leaf=[json.loads(Path(p).read_text()) for p in sys.argv[1:4]]
variant=sys.argv[4]
def exact(a,b):
    return json.dumps(a,sort_keys=True,allow_nan=False)==json.dumps(b,sort_keys=True,allow_nan=False)
if variant=='noop':
    assert exact(native,base) and exact(leaf,base), 'All-noop native FINISHED altered protected archive or refusal mutated source'
    assert all(base['objects'][n]['locationBits']==base['objects']['C']['locationBits'] for n in ('A','B','C'))
    print('PASS actual native all-noop FINISHED, unchanged archive witness, bounded service refusal',base['version'])
    sys.exit(0)
selected=[n for n,o in base['objects'].items() if o['selected']] if variant in ('64','65') else ['A','B','C']
if variant=='anchor-unselected':selected=['A','B']
if variant=='64':assert len(selected)==64
if variant=='65':assert len(selected)==65
anchor='C'
assert native['objects'][anchor]['locationBits']==base['objects'][anchor]['locationBits']
assert native['objects'][anchor]['matrixBits']==base['objects'][anchor]['matrixBits']
if variant in ('basic','mixed','saved-selection','anchor-unselected') or variant.startswith('pivot-'):
    assert all(native['objects'][n]['location']==[10,-2,5] for n in selected)
if variant=='fractional':
    # Distinguishes real f32 cancellation from direct assignment to anchor.
    assert base['objects']['C']['locationBits'][0]=='62be3c39'
    assert native['objects']['A']['locationBits'][0]=='00004039'
    assert native['objects']['B']['locationBits'][0]=='00004039'
    assert native['objects']['A']['locationBits'][0]!=native['objects']['C']['locationBits'][0]
if variant=='mixed':
    assert native['objects']['B']['locationBits']==base['objects']['B']['locationBits']
    assert native['objects']['A']['locationBits']!=base['objects']['A']['locationBits']
if variant=='anchor-unselected':
    assert base['active']=='C' and not base['objects']['C']['selected']
    assert native['active']=='C' and not native['objects']['C']['selected']

expected={**base,'objects':{k:{**o} for k,o in base['objects'].items()}}
changed=[]
for name in selected:
    old=expected['objects'][name]
    actual=native['objects'][name]
    assert actual['worldPositionBits']==actual['locationBits']
    if old['location']!=actual['location']:changed.append(name)
    old['location']=actual['location']
    old['locationBits']=actual['locationBits']
    old['worldPositionBits']=actual['worldPositionBits']
    old['matrix']=list(old['matrix']);old['matrixBits']=list(old['matrixBits'])
    for i in range(3):
        old['matrix'][i*4+3]=actual['location'][i]
        old['matrixBits'][i*4+3]=actual['locationBits'][i]
assert changed and anchor not in changed
if variant=='saved-selection':
    assert base['active']=='D' and not base['objects']['A']['selected'] and base['objects']['D']['selected']
    assert native['active']=='C' and native['objects']['A']['selected'] and not native['objects']['D']['selected']
    native={**native,'active':base['active'],
            'objects':{n:{**o,'selected':base['objects'][n]['selected']} for n,o in native['objects'].items()}}
assert exact(native,expected),'Genuine native snap changed a protected field'
# For the unselected anchor, native may be valid but v1 leaf must refuse.
# Caller supplies original base as leaf witness in that explicit native-only case.
if variant=='anchor-unselected':
    assert exact(leaf,base)
    print('PASS actual unselected-anchor native oracle; bounded v1 leaf source unchanged after refusal',base['version'])
else:
    assert exact(leaf,expected),'Draft diverged from actual native/protected archive witness'
    print('PASS actual VIEW_3D native vs bounded leaf, exact reopened archive',variant,base['version'],changed)
