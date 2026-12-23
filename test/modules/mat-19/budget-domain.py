import bpy, sys
from pathlib import Path
p=Path(__file__).resolve().parents[3]/'server'/'modules'
sys.path[:0]=[str(p/x) for x in ['mat-05','mat-12','mat-13']]
from evaluated_material_display import evaluated_material_object as eligible
from context_color_budget import ContextColorBudget,CAPS
from material_display import exact_mesh_material_colors
assert CAPS==(30000,120000,256,150000)
solid=bpy.data.objects['01 SOLIDIFY'];tri=bpy.data.objects['03 TRIANGULATE'];mixed=bpy.data.objects['06 MIXED']
dg=bpy.context.evaluated_depsgraph_get()
a=solid.evaluated_get(dg);b=tri.evaluated_get(dg);m=mixed.evaluated_get(dg)
assert eligible(solid,a,a.data)==a and eligible(tri,b,b.data)==b
assert eligible(solid,b,b.data) is None
assert eligible(solid,a,solid.data) is None
assert eligible(solid,a,a.data,preview=True) is None
assert eligible(mixed,m,m.data) is None
for name in ['07 DISABLED','08 GN REORDER','09 GN INSTANCE']:
    obj=bpy.data.objects[name];ev=obj.evaluated_get(dg)
    assert eligible(obj,ev,ev.data) is None
# Same collector + exact original vs evaluated, no palette if color cap
# consumed. Deliberately smaller test caps avoid synthetic massive geometry.
for bucket in range(4):
    ca=(len(a.data.polygons),len(a.data.loops),len(a.material_slots),len(a.data.vertices)+len(a.data.loops))
    cb=(len(b.data.polygons),len(b.data.loops),len(b.material_slots),len(b.data.vertices)+len(b.data.loops))
    bound=[x+y for x,y in zip(ca,cb)];bound[bucket]-=1
    budget=ContextColorBudget(caps=tuple(bound))
    colors,reason=budget.try_colors(a,a.data,source='EVALUATED',verified_evaluated=True,read=lambda o,face_limit: exact_mesh_material_colors(o,a.data,face_limit=face_limit))
    assert reason is None and colors['block'] is None and budget.used==ca
    before=budget.used
    colors,reason=budget.try_colors(b,b.data,source='EVALUATED',verified_evaluated=True,read=lambda *_a,**_k: (_ for _ in ()).throw(AssertionError('budget must reject before color collection')))
    assert colors is None and reason=='budget' and budget.used==before
    print('BUDGET',bucket,before,'blocked next',cb)
print('MAT19_NATIVE_DOMAIN_AND_BUDGET_PASS')
