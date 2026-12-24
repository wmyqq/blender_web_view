"""Independent exact archived witness; actual operator output is authority.

This comparator never imports the candidate or recomputes its geometry.
"""
from pathlib import Path
import json
import sys
import struct


def exact(a,b):
    return json.dumps(a,sort_keys=True,allow_nan=False)==json.dumps(b,sort_keys=True,allow_nan=False)


variant=sys.argv[4]
base,native=[json.loads(Path(p).read_text()) for p in sys.argv[1:3]]
leaf=None if sys.argv[3]=='NATIVE_ONLY' and variant=='signed-zero-mixed' else json.loads(Path(sys.argv[3]).read_text())
if leaf is None:
    assert variant=='signed-zero-mixed' and len(sys.argv)==7
    observation=json.loads(Path(sys.argv[5]).read_text())
    assert observation['sourceOriginBitsNormalized'] is True and set(observation['members'])=={'A','B','C'}
    assert any(m['loc']!=m['world'] or m['loc']!=m['evaluatedWorld'] for m in observation['members'].values())
    for n,m in observation['members'].items():
        assert m['loc']==base['objects'][n]['locationBits'] and m['world']==base['objects'][n]['worldPositionBits']
    refusal=Path(sys.argv[6]).read_text()
    assert 'DRAFT_REFUSED signed-zero-normalized Evaluated origin differs from ordinary root location' in refusal
selectors={'median':'MEDIAN_POINT','bounds':'BOUNDING_BOX_CENTER','active':'ACTIVE_ELEMENT',
           'individual':'INDIVIDUAL_ORIGINS','cursor-pivot':'CURSOR'}
if variant in selectors:
    assert base['pivot']==selectors[variant] and native['pivot']==base['pivot']
if variant=='64':
    names=[n for n,o in base['objects'].items() if o['selected']]
    assert len(names)==64
elif variant=='single':
    names=['A']
    assert base['active']=='A'
else:
    names=['A','B','C']
if variant.startswith('cancellation'):
    # Source-derived discriminator against direct cursor assignment, confirmed
    # ONLY from genuine native archive, not calculated candidate expectation.
    assert native['objects']['A']['locationBits'][0]=='00004039'
    assert native['objects']['B']['locationBits'][0]=='00004039'
    assert native['objects']['C']['locationBits'][0]=='62be3c39'
    assert native['objects']['A']['location'][0]!=native['cursor']['location'][0]
    order=[n for n in base['baseOrder'] if n in names]
    assert order==({'cancellation-abc':['A','B','C'],'cancellation-acb':['A','C','B']}[variant])
elif variant not in ('fractional','noop'):
    assert all(native['objects'][n]['location']==base['cursor']['location'] for n in names)
# For fractional case compare actual native output, not rounded cursor equality.
expected={**base,'objects':{n:{**o} for n,o in base['objects'].items()}}
changed=[]
for n in names:
    old=expected['objects'][n]
    actual=native['objects'][n]
    if old['location']!=actual['location']:
        changed.append(n)
    old['location']=actual['location']
    old['locationBits']=actual['locationBits']
    old['worldPositionBits']=actual['worldPositionBits']
    world=[actual['matrix'][i*4+3] for i in range(3)]
    assert actual['worldPositionBits']==[struct.pack('=f',x).hex() for x in world]
    assert actual['locationBits']==[struct.pack('=f',x).hex() for x in actual['location']]
    if leaf is None:
        # Only the already demonstrated unsupported native raw-normalization
        # case may witness separately measured local/world signed-zero bits.
        # Exact world numeric equality and pack consistency remain mandatory.
        assert world==actual['location']
        for x,y,local_bits,world_bits in zip(actual['location'],world,actual['locationBits'],actual['worldPositionBits']):
            assert local_bits==world_bits or (x==0. and y==0. and {local_bits,world_bits}=={'00000000','00000080'})
    else:
        assert actual['worldPositionBits']==actual['locationBits']
    old['matrix']=list(old['matrix'])
    for i in range(3):old['matrix'][i*4+3]=world[i]
if variant=='signed-zero-mixed':
    assert changed==['B']
    assert any('00000080' in base['objects'][n]['locationBits'] for n in names)
    assert any('00000000' in base['objects'][n]['locationBits'] for n in names)
    assert all(base['objects'][n]['location']==native['objects'][n]['location'] for n in ('A','C'))
    print('SIGNED_ZERO_ORACLE',{n:{'before':base['objects'][n]['locationBits'],
        'beforeWorld':base['objects'][n]['worldPositionBits'],
        'nativeAfter':native['objects'][n]['locationBits'],
        'nativeAfterWorld':native['objects'][n]['worldPositionBits']} for n in names})
elif variant=='mixed':
    assert changed==['A','B'] and base['objects']['C']['location']==native['objects']['C']['location']
elif variant=='noop':
    assert changed==[]
else:
    assert changed,variant
if variant=='saved-selection':
    assert base['active']=='D' and not base['objects']['A']['selected'] and base['objects']['D']['selected']
    assert native['active']=='C' and native['objects']['A']['selected'] and not native['objects']['D']['selected']
    adjusted={**native,'active':base['active'],'objects':{
        n:{**o,'selected':base['objects'][n]['selected']} for n,o in native['objects'].items()}}
    assert exact(adjusted,expected),'Native changed protected witness except staged selection'
else:
    assert exact(native,expected),'Native changed protected witness'
if leaf is None:
    # This is strictly the genuine native witness only; NOT candidate PASS.
    # Separately require observation and exact expected prewrite rejection.
    assert len({native['objects'][n]['mesh'] for n in native['objects']})==len(native['objects'])
    print('NATIVE_ONLY oracle protected witness; candidate not compared',variant,base['version'],'changed',changed)
else:
    assert exact(leaf,expected),'Candidate does not exactly match native/protected witness'
    assert len({leaf['objects'][n]['mesh'] for n in leaf['objects']})==len(leaf['objects']), 'Object data merged'
    print('PASS independent native no-offset exact archive witness',variant,base['version'],'changed',changed)
