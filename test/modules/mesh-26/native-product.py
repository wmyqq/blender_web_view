import bpy,sys,json
from pathlib import Path
root=Path(__file__).resolve().parents[3]
sys.path.insert(0,str(root/'server/modules/mesh-26'))
from vertex_bevel import vertex_bevel_block,apply_vertex_bevel
fixture=Path(sys.argv[sys.argv.index('--')+1]).resolve()
for seg in (1,2):
    bpy.ops.wm.open_mainfile(filepath=str(fixture))
    o=bpy.context.view_layer.objects.active
    def editable(ob):return ob.data.users==1 and ob.data.library is None and ob.library is None
    print('BLOCK',vertex_bevel_block(o,editable=editable,selectable=True,limit=8000),flush=True)
    r=apply_vertex_bevel(o,{'mode':'v','ids':[0],'offset':.25,'segments':seg},editable=editable,selectable=True,limit=8000)
    print('PRODUCT_RECEIPT',json.dumps(r),flush=True)
