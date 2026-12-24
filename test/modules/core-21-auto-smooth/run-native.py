"""Manual genuine native probe/fixture runner; never default discovery.

One nice8 Blender process at a time. Source archive files retained.
Modes: probe (native only), smoke (one candidate pair), positive, negative, portable, unsupported43.
"""
import hashlib,json,os,shutil,subprocess,sys
from pathlib import Path

ROOT=Path(__file__).resolve().parent
BIN=Path(sys.argv[1]).resolve()
OUT=Path(sys.argv[2]).resolve()
MODE=sys.argv[3]
assert MODE in ('probe','smoke','positive','negative','portable','unsupported43')
OUT.mkdir(parents=True,exist_ok=False)
BIN_ORIGINAL=BIN
STOCK=Path('5.3/datafiles/assets/nodes/geometry_nodes_essentials.blend')

def hashfile(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def run(label,mode,values,source=None):
    cmd=['nice','-n','8',str(BIN),'-b','-t','2','--factory-startup','-Y']
    if source is not None:cmd.append(str(source))
    cmd+=['--python-exit-code','30','--python',str(ROOT/'native-fixture.py'),'--',mode,*map(str,values)]
    env={**os.environ,'BLENDER_USER_CONFIG':str(OUT/'isolated-config')}
    if MODE=='portable':
        # Stock path must resolve to our isolated runtime copy. Original global
        # installed asset is never moved or modified.
        env['BLENDER_SYSTEM_DATAFILES']=str(BIN.parent/'5.3/datafiles')
    with (OUT/(label+'.log')).open('w') as log:subprocess.run(cmd,env=env,stdout=log,stderr=subprocess.STDOUT,timeout=120,check=True)

def create(v):
    p=OUT/(v+'-base.blend')
    if not p.exists():run(v+'-create','create',[v,p])
    return p

def inspect(label,p):
    q=OUT/(label+'.json');run(label+'-inspect','inspect',[q],p);return q

def compare(label,mode,values):
    with (OUT/(label+'-compare.log')).open('w')as log:
        subprocess.run([sys.executable,str(ROOT/'compare-native.py'),mode,*map(str,values)],stdout=log,stderr=subprocess.STDOUT,check=True)

def refuse(variant,source):
    before=hashfile(source);run(variant+'-reject','reject',[variant],source)
    assert hashfile(source)==before,'Refusal changed source bytes'
    print('PASS source exact refusal',variant,before,flush=True)

def pair(v,deg):
    base=create(v);before=hashfile(base);label=v+'-'+str(deg)
    b=inspect(label+'-base',base)
    n=OUT/(label+'-native.blend');l=OUT/(label+'-leaf.blend')
    run(label+'-native','native',[deg,n],base)
    run(label+'-leaf','leaf',[deg,l],base)
    nj=inspect(label+'-native',n);lj=inspect(label+'-leaf',l)
    compare(label,'positive',[b,nj,lj,deg,OUT/(label+'-leaf.log')]);assert hashfile(base)==before
    print('PASS actual candidate archive',label,flush=True);return n,l,nj,lj

if MODE=='probe':
    base=create('rich');before=hashfile(base);n=OUT/'native-probe.blend'
    run('real-native-oracle','native',[30,n],base)
    b=inspect('base',base);a=inspect('native',n)
    # Native alone compared against itself only for protected/stock assertions;
    # explicitly not counted as leaf/candidate pass.
    compare('native-only','native-only',[b,a,30])
    assert hashfile(base)==before
    print('Native-only probe succeeded; no candidate claim',flush=True)
elif MODE=='smoke':
    pair('rich',30)
elif MODE=='positive':
    results={}
    for deg in (0,10,30,60,90,180):results[deg]=pair('rich',deg)
    for v in ('all-smooth','no-uv','absent'):pair(v,30)
    compare('thresholds','thresholds',[results[10][2],results[60][2],10,60])
    src=results[30][0];refuse('existing-stock',src)
    reused=OUT/'native-reused.blend';removed=OUT/'native-removed.blend'
    run('native-reuse','native-duplicate',[60,reused],src)
    run('native-remove','native-remove',[removed],reused)
    compare('duplicate-remove','duplicate-remove',[results[30][2],inspect('native-reused',reused),inspect('native-removed',removed),30,60])
elif MODE=='negative':
    for v in ('default-off','bad-angle','extra','missing','wrong-selection'):refuse(v,create('rich'))
    for v in ('stack','fake-group','unrelated-group','custom','shared','hidden-face','hidden-object',
              'shape-key','parent','incoming','partial-shared','malformed-shared','role-drift'):refuse(v,create(v))
elif MODE=='unsupported43':
    refuse('unsupported43',create('rich'))
elif MODE=='portable':
    # Isolated actual executable copy: no production runtime data modified.
    runtime=OUT/'isolated-runtime';runtime.mkdir();BIN=runtime/'blender';shutil.copy2(BIN_ORIGINAL,BIN)
    for p in BIN_ORIGINAL.parent.iterdir():
        if p.name not in ('blender','5.3'):(runtime/p.name).symlink_to(p,target_is_directory=p.is_dir())
    version=runtime/'5.3';version.mkdir()
    for p in (BIN_ORIGINAL.parent/'5.3').iterdir():
        if p.name!='datafiles':(version/p.name).symlink_to(p,target_is_directory=p.is_dir())
    data=version/'datafiles';data.mkdir()
    for p in (BIN_ORIGINAL.parent/'5.3/datafiles').iterdir():
        if p.name!='assets':(data/p.name).symlink_to(p,target_is_directory=p.is_dir())
    assets=data/'assets';assets.mkdir()
    for p in (BIN_ORIGINAL.parent/'5.3/datafiles/assets').iterdir():
        if p.name!='nodes':(assets/p.name).symlink_to(p,target_is_directory=p.is_dir())
    nodes=assets/'nodes';nodes.mkdir()
    for p in (BIN_ORIGINAL.parent/'5.3/datafiles/assets/nodes').iterdir():
        if p.name!='geometry_nodes_essentials.blend':(nodes/p.name).symlink_to(p,target_is_directory=p.is_dir())
    local=runtime/STOCK;shutil.copy2(BIN_ORIGINAL.parent/STOCK,local)
    assert hashfile(local)==hashfile(BIN_ORIGINAL.parent/STOCK)
    n,l,nj,lj=pair('rich',30)
    before=hashfile(l)
    proof=json.loads(lj.read_text());assert any(str(local.resolve())==x['resolved'] for x in proof['libraries']), 'Native did not use isolated source path'
    # Delete only the disposable source asset copy, proving original packed
    # source path does not exist. Reopen exact candidate archive twice.
    local.unlink();assert not local.exists() and (BIN_ORIGINAL.parent/STOCK).is_file()
    for index in (1,2):
        current=inspect('portable-reopen-'+str(index),l)
        compare('portable-'+str(index),'portable',[lj,current,30])
        assert hashfile(l)==before
    print('PASS only disposable stock asset removed, exact candidate reopens',flush=True)
