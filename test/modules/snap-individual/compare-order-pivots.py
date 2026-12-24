"""Cross-run native proof: no-offset independent of pivots and Base order.
Run after all required genuine native/leaf fixtures; no synthetic fallback.
"""
from pathlib import Path
import subprocess,sys,json
root=Path(sys.argv[1])
comp=Path(__file__).with_name('compare-native.py')
results={}
for v in ('median','bounds','active','individual','cursor-pivot','cancellation-abc','cancellation-acb'):
    case=root/v
    log=(case/'native.log').read_text()
    assert 'NATIVE_ORACLE' in log and 'VIEW_3D/WINDOW FINISHED' in log and "'use_offset': False" in log
    subprocess.run([sys.executable,str(comp),*[str(case/f'{k}.json') for k in ('base','native','leaf')],v],check=True)
    actual=json.loads((case/'native.json').read_text())
    results[v]=(actual['version'],actual['pivot'],[n for n in actual['baseOrder'] if n in ('A','B','C')],
                {n:actual['objects'][n]['locationBits'] for n in ('A','B','C')})
assert len({tuple(x[0]) for x in results.values()})==1
for v in ('bounds','active','individual','cursor-pivot'):assert results[v][3]==results['median'][3]
assert len({results[v][1] for v in ('median','bounds','active','individual','cursor-pivot')})==5
a,b=results['cancellation-abc'],results['cancellation-acb']
assert a[2]==['A','B','C'] and b[2]==['A','C','B'] and a[3]==b[3]
print('PASS native all five pivots and distinct Base order same per-object output',results)
