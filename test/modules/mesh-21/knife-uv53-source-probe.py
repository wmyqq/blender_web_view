"""Read the actual persisted 5.3.1 fixture; no mutation or write."""
import bpy,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
import knife_uv53_fixture as compat
assert compat.IS_53
mode=sys.argv[sys.argv.index('--')+1]
if mode=='21':
    objs=[('Knife · 主体','complete')]
    prefix,counts='Knife53 · ',(6,7,2,8)
elif mode=='22':
    objs=[('Path · 两面','absent'),('Path · 三面与邻面','complete'),('Path · 八面','absent'),('Path · 顶点路线','no UV')]
    prefix,counts='Path53 · ',(6,7,2,8)
elif mode=='24':
    objs=[('Fold · 两面','absent'),('Fold · 三面与邻面','complete'),('Fold53 · no UV','no UV')]
    prefix,counts='Fold53 · ',(6,7,2,8)
else:raise AssertionError(mode)
for name,case in objs:
    mesh=bpy.data.objects[name].data
    if case=='no UV':assert not mesh.uv_layers and not compat.rows(mesh)
    else:
        assert len(mesh.uv_layers)==2
        for u in mesh.uv_layers:
            pin=mesh.attributes.get('.pn.'+u.name)
            assert pin is not None and pin.domain=='CORNER' and pin.data_type=='BOOLEAN' and any(x.value for x in pin.data)
        if case=='absent':assert not compat.rows(mesh)
        else:compat.assert_output(mesh)
compat.assert_refusals(prefix,counts)
print('KNIFE_NATIVE_SOURCE53_PASS',mode)
