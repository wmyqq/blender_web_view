"""Independent fixture/native stock oracle only, no product adapter import.
Actual execution requires isolated explicit native test authorization.
"""
import ast,bpy,hashlib,sys
from pathlib import Path
S=Path(__file__).resolve().parent/'oracles/core25-volume-guarded-native-fixtures-v3.py'
assert hashlib.sha256(S.read_bytes()).hexdigest()=='bb3749dbe12aa4209b5a9315d9a893f0665645bc420e5936aececd4fc7c2c639'
tree=ast.parse(S.read_text(),filename=str(S))
cut=next(i for i,n in enumerate(tree.body)if isinstance(n,ast.Assign)and any(isinstance(t,ast.Name)and t.id=='args'for t in n.targets))
ns={'__file__':str(S),'__name__':'independent_volume_http'}
exec(compile(ast.Module(body=tree.body[:cut],type_ignores=[]),str(S),'exec'),ns)
direct=ns['direct'];snapshot=ns['snapshot'];dump=ns['dump'];save=ns['save'];POS=ns['POS']


def parts(label):
    if label.endswith(('-median','-bounds')):return label.rsplit('-',1)
    return label,'median'


def create(label,output):
    case,pivot=parts(label);out=Path(output);out.parent.mkdir(parents=True,exist_ok=True)
    assert not out.exists()
    ns['create'](case,pivot,str(out))


def peer(out):
    scene=bpy.context.scene
    for name,vertices,faces,loc in (
        ('Volume Peer',[(2,0,0),(6,0,0),(2,4,0),(2,0,4)],[(0,2,1),(0,1,3),(1,2,3),(2,0,3)],(10.,-5.,2.)),
        ('Surface Peer',[(2,0,0),(8,0,0),(2,6,0)],[(0,1,2)],(5.,-3.,1.))):
        m=bpy.data.meshes.new(name+' Mesh');m.from_pydata(vertices,[],faces);m.update()
        o=bpy.data.objects.new(name,m);scene.collection.objects.link(o);o.location=loc
    bpy.context.view_layer.update();save(out)


args=sys.argv[sys.argv.index('--')+1:];action=args.pop(0)
if action=='create':create(*args)
elif action=='inspect':
    label,out=args;r=snapshot();case,pivot=parts(label)
    if case not in POS:ns['check_original'](case,pivot,r)
    dump(out,r)
elif action=='direct':
    label,archive,report=args;case,pivot=parts(label);assert case in POS
    direct['apply'](case,pivot,'MEDIAN',archive,report)
elif action=='peer':peer(*args)
else:raise AssertionError(action)
