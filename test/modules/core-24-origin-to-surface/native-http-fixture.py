"""Native test fixture only. Reuses exact prior independent creation/witness definitions.
No product adapter/guard access in create/direct/inspect/peer operations.
"""
import ast,bpy,hashlib,sys
from pathlib import Path
HERE=Path(__file__).resolve().parent/'oracles'
S=HERE/'core24-surface-leaf-native-fixtures-v2.py'
assert hashlib.sha256(S.read_bytes()).hexdigest()=='2f9165e2ebcdc0942d7e12074e45c9481cc95b45092c5dcd093fa466d010d9a9'
tree=ast.parse(S.read_text(),filename=str(S));cut=next(i for i,n in enumerate(tree.body)if isinstance(n,ast.Assign) and any(isinstance(t,ast.Name)and t.id=='args'for t in n.targets))
ns={'__file__':str(S),'__name__':'independent_native_surface'}
exec(compile(ast.Module(body=tree.body[:cut],type_ignores=[]),str(S),'exec'),ns)
v4=ns['v4'];prior=ns['prior'];snapshot=ns['snapshot'];dump=ns['dump'];save=ns['save'];masked=ns['masked']
POS=v4['v1']['POS'];DIAG=v4['v1']['DIAG'];EXTRA=ns['EXTRA_POS']

def parts(label):
    if label.endswith(('-median','-bounds')):return label.rsplit('-',1)
    return label,'median'


def create(label,output):
    case,pivot=parts(label);out=Path(output);out.parent.mkdir(parents=True,exist_ok=True)
    assert not out.exists()
    if case in POS or case in DIAG:
        v4['v1']['create'](case,pivot,str(out))
    else:
        base=out.with_name(out.stem+'-unmodified-loose-triangle.blend');v4['v1']['create']('loose-triangle',pivot,str(base))
        ns['create'](case,str(out))


def direct(label,archive,report):
    case,pivot=parts(label);assert case in POS or case in EXTRA
    old=snapshot();ns['discriminate'](case,old)
    if case in POS:v4['check_base'](case,pivot,v4['snapshot']())
    layer=bpy.context.view_layer;ob=bpy.data.objects['A'];selected=[(o,o.select_get(view_layer=layer))for o in layer.objects];active=layer.objects.active
    try:
        for o,_ in selected:o.select_set(o==ob,view_layer=layer)
        layer.objects.active=ob;assert tuple(bpy.context.selected_editable_objects)==(ob,)
        assert bpy.ops.object.origin_set(type='ORIGIN_CENTER_OF_MASS',center='MEDIAN')=={'FINISHED'}
    finally:
        for o,value in selected:o.select_set(value,view_layer=layer)
        layer.objects.active=active;layer.update()
    after=snapshot();assert masked(old)==masked(after) and old['objects']['A']['worldVerts']==after['objects']['A']['worldVerts']
    dump(report,{'before':old,'after':after,'nativeResult':['FINISHED']});save(archive)


def peer(out):
    m=bpy.data.meshes.new('Surface Peer Mesh');m.from_pydata([(2,0,0),(8,0,0),(2,6,0)],[],[(0,1,2)]);m.update()
    ob=bpy.data.objects.new('Surface Peer',m);bpy.context.scene.collection.objects.link(ob);ob.location=(5.,-3.,1.);bpy.context.view_layer.update();save(out)

args=sys.argv[sys.argv.index('--')+1:];action=args.pop(0)
if action=='create':create(*args)
elif action=='inspect':
    label,out=args;r=snapshot();case,_=parts(label);ns['discriminate'](case,r);dump(out,r)
elif action=='direct':direct(*args)
elif action=='peer':peer(*args)
else:raise AssertionError(action)
