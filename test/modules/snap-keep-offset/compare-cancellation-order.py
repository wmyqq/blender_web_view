"""Run only after BOTH actual ABC and ACB native/leaf/reopen fixture pairs.
Cross-run assertion is independent of candidate formula and forbids an
accidentally identical iterator order or a single shared result.
"""
import json
import sys
from pathlib import Path
import subprocess

root=Path(sys.argv[1])
compare=Path(__file__).with_name('compare-native.py')
results={}
for variant in ('cancellation-abc','cancellation-acb'):
    case=root/variant
    native_log=(case/'native.log').read_text()
    assert 'NATIVE_ORACLE' in native_log and 'VIEW_3D/WINDOW FINISHED' in native_log
    subprocess.run([sys.executable,str(compare),*[str(case/f'{k}.json') for k in ('base','native','leaf')],variant],check=True)
    actual=json.loads((case/'native.json').read_text())
    order=[n for n in actual['baseOrder'] if n in ('A','B','C')]
    pos=actual['objects']['C']
    results[variant]=(actual['version'],order,pos['location'][0],pos['locationBits'][0])
abc,acb=results.values()
assert abc[0]==acb[0]
assert abc[1]==['A','B','C'] and acb[1]==['A','C','B']
assert abc[2]!=acb[2] and abc[3]!=acb[3]
print('PASS independent native cross-run DISTINCT Base order and C float32 X',results)
