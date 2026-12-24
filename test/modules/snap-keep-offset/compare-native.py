"""Reopened native archives; protected witness from source and real operator output.
For fractional/cancellation cases the native operator is the expected result,
NOT the implementation's f32 formula.
"""
import json
import sys
from pathlib import Path

base,native,leaf=[json.loads(Path(p).read_text()) for p in sys.argv[1:4]]
def exact(a,b):
    # Float values are exact round-trip JSON representations; canonical text
    # distinguishes signed zero where Python dict numeric equality would not.
    return json.dumps(a,sort_keys=True,allow_nan=False)==json.dumps(b,sort_keys=True,allow_nan=False)
variant=sys.argv[4] if len(sys.argv)>4 else 'median'
if variant=='64':
    selected=[n for n,o in base['objects'].items() if o['selected']]
    assert len(selected)==64
else:
    selected=['A','B','C']
if variant in ('median','saved-selection'):
    out={'A':(1,-3,2),'B':(7,0,3),'C':(16,-6,7),'D':(13,7,-3)}
    assert all(native['objects'][n]['location']==list(pos) for n,pos in out.items())
if variant=='fractional':
    assert any(native['objects'][n]['location'][0]!=base['objects'][n]['location'][0] for n in selected)
    # Independently distinguish former double arithmetic by bit outcome.
    # Native f32 sequence .1,.2,.3 -> ulps below the prior implementation.
    import struct
    f=lambda x:struct.unpack('=f',struct.pack('=f',x))[0]
    naive_delta=base['cursor']['location'][0]-sum(base['objects'][n]['location'][0] for n in selected)/3
    assert any(native['objects'][n]['location'][0]!=f(base['objects'][n]['location'][0]+naive_delta)
               for n in selected),'Fractional fixture failed to distinguish old double arithmetic'
if variant.startswith('cancellation'):
    print('Oracle observed base order',base['baseOrder'],'C X',native['objects']['C']['location'][0])
    selected_order=[n for n in base['baseOrder'] if n in selected]
    order,x={'cancellation-abc':(['A','B','C'],0.00019999999494757503),
             'cancellation-acb':(['A','C','B'],0.0002099999983329326)}[variant]
    assert selected_order==order,('Native Base ordering witness not distinct as intended',selected_order,order)
    assert native['objects']['C']['location'][0]==x,('Native cancellation output did not distinguish order',variant)

# Preserve every known baseline field except selected location and translation.
# Compare native path and RNA path exact, including independent binary32 bit fields.
expected={**base,'objects':{k:{**o} for k,o in base['objects'].items()}}
for name in selected:
    old=expected['objects'][name]
    actual=native['objects'][name]
    assert old['location']!=actual['location'],name
    old['location']=actual['location']
    old['locationBits']=actual['locationBits']
    old['worldPositionBits']=actual['worldPositionBits']
    assert actual['worldPositionBits']==actual['locationBits']
    old['matrix']=list(old['matrix'])
    for i in range(3):old['matrix'][i*4+3]=actual['location'][i]
if variant=='saved-selection':
    assert base['active']=='D' and not base['objects']['A']['selected'] and base['objects']['D']['selected']
    assert native['active']=='C' and native['objects']['A']['selected'] and not native['objects']['D']['selected']
    # This native oracle was run on median fixture with explicit intended selection.
    # For leaf compare against the separate saved-selection source, preserving
    # that source's actual saved selection/active even though Web scope differs.
    native_as_source={**native,'active':base['active'],
                      'objects':{n:{**o,'selected':base['objects'][n]['selected']} for n,o in native['objects'].items()}}
    assert exact(native_as_source,expected),'Native comparison changed other protected fields'
else:
    assert exact(native,expected),'Native itself changed a protected field'
assert exact(leaf,expected),'Draft diverges from real native operator/protected witness'
print('PASS actual VIEW_3D native and draft RNA archive witness match exactly',variant,base['version'])
