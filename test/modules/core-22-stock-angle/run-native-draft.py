"""Future isolated native test runner. NOT executed during source-only gate."""
import argparse
import hashlib
import json
import subprocess
from pathlib import Path

P=argparse.ArgumentParser()
P.add_argument('--blender',required=True,type=Path)
P.add_argument('--out',required=True,type=Path)
P.add_argument('--blender43',type=Path)
args=P.parse_args()
out=args.out.resolve();out.mkdir(parents=True,exist_ok=False)
fixture=Path(__file__).with_name('native-oracle.py').resolve()


def run(label,archive,action,*params,exe=args.blender):
    cmd=[str(exe.resolve()),'-b','--factory-startup']
    if archive:cmd+=[str(archive)]
    cmd+=['--python-exit-code','23','--python',str(fixture),'--',action,*map(str,params)]
    log=subprocess.run(cmd,text=True,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=120)
    (out/(label+'.log')).write_text(log.stdout)
    assert log.returncode==0, label


def read(p):return json.loads(Path(p).read_text())
def same(a,b):return json.dumps(a,sort_keys=True,allow_nan=False)==json.dumps(b,sort_keys=True,allow_nan=False)


def fixed(report):
    # Everything except actual target Angle scalar and its derived output.
    v=json.loads(json.dumps(report))
    del v['evaluated']
    for row in v['modifier']:
        row.pop('angle');row.pop('angleBits')
    for k in ('value','bits'):del v['inputs']['Angle'][k]
    # Allow only the target raw VALUE storage; all key presence and other
    # native property metadata remain invariant. The native typed bits are
    # separately checked by direct/candidate fresh reports.
    if 'value' in v['inputs']['Angle']['storage']:
        v['inputs']['Angle']['storage']['value']='AUTHORIZED_TARGET'
    return v


def paired(label,base,deg):
    paths={}
    for action in ('direct','leaf'):
        blend=out/f'{label}-{action}.blend';data=out/f'{label}-{action}.json';reopen=out/f'{label}-{action}-reopen.json'
        run(f'{label}-{action}',base,action,deg,blend,data)
        run(f'{label}-{action}-reopen',blend,'inspect',reopen)
        rows=read(data);fresh=read(reopen)
        assert same(fixed(rows['before']),fixed(rows['after'])),(label,action,'protected source')
        assert same(rows['after'],fresh),(label,action,'fresh native reopen')
        src=rows['after']['source']['Auto smooth proof']
        assert all(not s or e for s,e in zip(src['sharp'],fresh['evaluated']['sharp']))
        paths[action]=(blend,rows,fresh)
    assert same(paths['direct'][2],paths['leaf'][2]),(label,'independent native oracle mismatch')
    return paths['leaf'][0],paths['leaf'][2]


all_results={}
for variant in ('rich','quaternion','axis-angle','mixed-slots','signed-zero','no-uv','absent'):
    raw=out/(variant+'-base.blend');stock=out/(variant+'-stock.blend')
    run(variant+'-create',None,'create',variant,raw)
    run(variant+'-stock',raw,'add-stock',stock)
    targets=(0,10,29.99,30.01,120,180) if variant=='rich' else (10,180)
    for deg in targets:
        label=f'{variant}-{deg}'
        result,report=paired(label,stock,deg)
        all_results[label]=report['evaluated']['cornerNormalsSha256']
        if variant=='rich' and deg==10:
            first10=result
        if variant=='rich' and deg==180:
            last180=result
    if variant=='rich':
        # Actual existing-parameter round trip and exact 30 boundary, based
        # on reopened existing modifier, not a repeated native add operator.
        back180,rep180=paired('rich-from10-to180',first10,180)
        back10,rep10=paired('rich-180-back10',back180,10)
        assert rep10['evaluated']['cornerNormalsSha256']==all_results['rich-10']
        assert rep180['evaluated']['cornerNormalsSha256']==all_results['rich-180']
        _,rep30=paired('rich-from180-to30',last180,30)
        all_results['rich-30']=rep30['evaluated']['cornerNormalsSha256']
        assert all_results['rich-10']!=all_results['rich-180']
        for case in ('disabled','noop','signed-zero','attribute-mode','latent-name','ignore','ignore-attribute','ignore-layer-mode','latent-layer',
                     'unpin','disabled-modifier','shared-owner','hidden-face','stack'):
            before=hashlib.sha256(stock.read_bytes()).hexdigest()
            run('reject-'+case,stock,'reject',case,out/f'reject-{case}.json')
            assert hashlib.sha256(stock.read_bytes()).hexdigest()==before
if args.blender43:
    path=out/'43-base.blend'
    run('43-create',None,'create','rich',path,exe=args.blender43)
    run('43-reject',path,'reject','unsupported43',out/'43-refusal.json',exe=args.blender43)
(out/'results.json').write_text(json.dumps(all_results,sort_keys=True))
