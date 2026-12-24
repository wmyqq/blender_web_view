"""Explicit manual oracle runner. No Blender invocation by default discovery.

Usage: python run-native.py /absolute/blender /new/evidence/dir [positive|negative|diagnostic|all]
One sequential Blender process at a time; all native exceptions nonzero.
"""
import hashlib
import json
import subprocess
import sys
from pathlib import Path

ROOT=Path(__file__).resolve().parent
bin=Path(sys.argv[1]).resolve()
out=Path(sys.argv[2]).resolve()
mode=sys.argv[3] if len(sys.argv)>3 else 'all'
assert bin.is_file() and mode in ('positive','negative','diagnostic','all')
out.mkdir(parents=True,exist_ok=False)
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def call(label,args):
    args=list(map(str,args));i=args.index('--')
    cmd=['nice','-n','8',str(bin),'-t','2','-b',*args[:i],
         '--python-exit-code','30','--python',str(ROOT/'native-fixture.py'),*args[i:]]
    with (out/(label+'.log')).open('w') as log:
        subprocess.run(cmd,stdout=log,stderr=subprocess.STDOUT,check=True,timeout=90)

def create(v):
    p=out/(v+'-base.blend')
    if not p.exists():call(v+'-create',['--factory-startup','--','create',v,p])
    return p

def read(label,p):
    q=out/(label+'.json');call(label+'-read',[p,'--','read',q]);return q

def compare(label,b,n,l,variant):
    with (out/(label+'-compare.log')).open('w') as log:
        subprocess.run([sys.executable,str(ROOT/'compare-native.py'),str(b),str(n),str(l),variant],
                       check=True,stdout=log,stderr=subprocess.STDOUT)

def rejection(variant,source):
    p=create(source);old=sha(p)
    call(variant+'-reject',[p,'--','reject',variant])
    assert sha(p)==old,('Rejected source bytes changed',variant)
    print('PASS refusal',variant,old,flush=True)

if mode in ('positive','all'):
    for v in ('basic','pivot-MEDIAN_POINT','pivot-BOUNDING_BOX_CENTER','pivot-INDIVIDUAL_ORIGINS',
              'pivot-ACTIVE_ELEMENT','pivot-CURSOR','fractional','mixed','64','saved-selection'):
        p=create(v);sourcehash=sha(p)
        oracle=create('basic') if v=='saved-selection' else p
        n=out/(v+'-native.blend');l=out/(v+'-leaf.blend')
        call(v+'-native',[oracle,'--','native',n])
        call(v+'-leaf',[p,'--','leaf',l,'64' if v=='64' else 'reverse'])
        b=read(v+'-base',p);nj=read(v+'-native',n);lj=read(v+'-leaf',l)
        compare(v,b,nj,lj,v)
        assert sha(p)==sourcehash
        print('PASS actual oracle',v,flush=True)
    # Native valid unselected active, bounded service refusal.
    p=create('anchor-unselected');old=sha(p)
    n=out/'anchor-unselected-native.blend'
    call('anchor-unselected-native',[p,'--','native',n])
    call('anchor-unselected-reject',[p,'--','reject','anchor-unselected'])
    assert sha(p)==old
    b=read('anchor-unselected-base',p);nj=read('anchor-unselected-native',n)
    compare('anchor-unselected',b,nj,b,'anchor-unselected')
    print('PASS native unselected anchor + exact service refusal',flush=True)
    # Native returns FINISHED even when every selected origin is the active
    # anchor. Service rejects whole no-op without writing a new archive.
    p=create('noop');old=sha(p);n=out/'noop-native.blend'
    call('noop-native',[p,'--','native',n])
    call('noop-native-refusal',[p,'--','reject','noop'])
    assert sha(p)==old
    b=read('noop-base',p);nj=read('noop-native',n)
    compare('noop',b,nj,b,'noop')
    print('PASS native all-noop FINISHED exact unchanged + service refusal',flush=True)
if mode in ('negative','all'):
    cases=('lock','parent','child','constraint','incoming','driver','hidden','unselectable',
           'shared','camera','instance','modifier','custom-normals','unknown-int2','delta',
           'negative-scale','singular','shape-key','animation','multi-collection','another-scene',
           'noop','use_transform_data_origin','use_transform_skip_children','use_keyframe_insert_auto')
    for v in cases:rejection(v,v)
    for v in ('one','duplicates','missing','outside','extra','disabled'):rejection(v,'basic')
    rejection('65-real','65')
if mode in ('diagnostic','all'):
    # Real source normalization can legally make signed-zero/subnormal
    # preservation unprovable; these are diagnostics not claimed positives.
    for v in ('signed-zero-anchor','signed-zero-member','subnormal'):
        p=create(v);base=read(v+'-base',p);old=sha(p)
        n=out/(v+'-native.blend')
        call(v+'-native',[p,'--','native',n]);nj=read(v+'-native',n)
        info={'variant':v,'base':str(base),'native':str(nj),'sourceSha256':old}
        source=json.loads(base.read_text())
        observed=json.loads(nj.read_text())
        obj='B' if v=='signed-zero-member' else 'C'
        info['sourceLocationBits']=source['objects'][obj]['locationBits']
        info['sourceWorldBits']=source['objects'][obj]['worldPositionBits']
        info['nativeLocationBits']=observed['objects'][obj]['locationBits']
        info['nativeWorldBits']=observed['objects'][obj]['worldPositionBits']
        if v=='signed-zero-anchor' and source['objects']['C']['locationBits'][0]!='00000080':
            info['status']='BLOCKED: actual archive normalized signed-zero anchor'
        elif v=='signed-zero-member':
            # Mixed raw signed zero is source-modeled but actual graph may
            # normalize before plan. Do not claim success until direct proof.
            if source['objects']['B']['locationBits'][0]=='00000080' and source['objects']['B']['worldPositionBits'][0]=='00000080':
                l=out/(v+'-leaf.blend');call(v+'-leaf',[p,'--','leaf',l,'reverse'])
                lj=read(v+'-leaf',l);compare(v,base,nj,lj,v);info['status']='PASS direct native/source-modeled mixed signed zero'
            elif source['objects']['B']['locationBits'][0]=='00000080':
                rejection(v,v); info['status']='PASS fail-closed: local negative zero differs from world origin bits'
            else:info['status']='BLOCKED: archive normalized source signed zero before test'
        elif v=='subnormal' and source['objects']['C']['location'][0]==0:
            info['status']='BLOCKED: actual archive normalized subnormal'
        else:
            rejection(v,v);info['status']='PASS exact service refusal'
        assert sha(p)==old
        (out/(v+'-diagnostic.json')).write_text(json.dumps(info,indent=2),encoding='utf-8')
        print(info['status'],v,flush=True)
print('Runner completed requested scope',mode,flush=True)
