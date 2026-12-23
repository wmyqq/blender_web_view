import bpy,sys,json
from pathlib import Path
root=Path(__file__).resolve().parents[3]
sys.path.insert(0,str(root/'server/modules/mesh-27'))
from individual_extrude import individual_extrude_block,apply_individual_extrude
fixture=Path(sys.argv[sys.argv.index('--')+1]).resolve()
for sign in (1,-1):
    bpy.ops.wm.open_mainfile(filepath=str(fixture))
    o=bpy.context.view_layer.objects.active
    def editable(ob):return ob.data.users==1 and ob.data.library is None and ob.library is None
    print('BLOCK',individual_extrude_block(o,editable=editable,selectable=True,limit=8000),flush=True)
    r=apply_individual_extrude(o,{'mode':'f','ids':[0,1],'distance':.4*sign},editable=editable,selectable=True,limit=8000)
    print('PRODUCT_RECEIPT',json.dumps(r),flush=True)
