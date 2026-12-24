"""Cross-run exact genuine native center default/explicit proof."""
import json,sys,subprocess
from pathlib import Path
root=Path(sys.argv[1])
comp=Path(__file__).with_name('compare-native.py')
results={}
for v in ('median','bounds','active','individual','cursor-pivot'):
    d=root/v
    log=(d/'native.log').read_text()
    exp=(d/'explicit.log').read_text()
    assert 'NATIVE_ORACLE' in log and 'OBJECT/scene editable FINISHED' in log and "'center'" not in log
    assert 'NATIVE_ORACLE' in exp and 'OBJECT/scene editable FINISHED' in exp
    expected='BOUNDS' if v=='bounds' else 'MEDIAN'
    assert f"'center': '{expected}'" in exp
    subprocess.run([sys.executable,str(comp),str(d/'base.json'),str(d/'native.json'),
                    str(d/'leaf.json'),v,str(d/'explicit.json')],check=True)
    n=json.loads((d/'native.json').read_text())
    results[v]=(n['version'],n['pivot'],n['mesh']['AMesh']['vertexBits'])
assert len({tuple(v[0]) for v in results.values()})==1
assert len({v[1] for v in results.values()})==5
assert results['bounds'][2]!=results['median'][2]
assert all(results[v][2]==results['median'][2] for v in ('active','individual','cursor-pivot'))
print('PASS genuine native default center follows raw BOUNDS only; other four MEDIAN')
