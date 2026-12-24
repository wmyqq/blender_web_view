"""Fail-closed schema injection on the actual production proof helper."""
from pathlib import Path
import sys
root=Path(__file__).resolve().parents[3]
sys.path[:0]=[str(root/'server/modules/mesh-27'),str(root/'server/modules/mesh-39')]
from degenerate_dissolve import verify_native_uv_selection_additions as verify
v={'.uv_select_vert':('CORNER','BOOLEAN',[False]*7),
   '.uv_select_edge':('CORNER','BOOLEAN',[False]*7),'.uv_select_face':('FACE','BOOLEAN',[False]*2)}
base={'UV':('CORNER','FLOAT2',[(0.,0.)]*7)}
args=({'UV'},7,2,(5,3,1))
verify(base,{**base,**v},*args)
verify(base,base,*args)
verify({**base,**v},{**base,**v},*args)
for before,after,context in [
    (base,{**base,**dict(list(v.items())[:2])},args),
    (base,{**base,**v,'unexpected':('FACE','BOOLEAN',[False]*2)},args),
    ({**base,'.uv_select_vert':v['.uv_select_vert']},{**base,**v},args),
    (base,{**v},args),
    (base,{**base,**v},(set(),7,2,(5,3,1))),
    (base,{**base,**v},({'UV'},7,2,(4,3,2))),
    (base,{**base,**v},({'UV'},7,2,(5,3,2))),
    (base,{**base,**v,'.uv_select_face':('CORNER','BOOLEAN',[False]*2)},args),
    (base,{**base,**v,'.uv_select_face':('FACE','BOOLEAN',[False])},args),
    (base,{**base,**v,'.uv_select_face':('FACE','INT',[0,0])},args),
    (base,{**base,**v,'.uv_select_face':('FACE','BOOLEAN',[False,True])},args),
]:
    try:verify(before,after,*context)
    except ValueError:pass
    else:raise AssertionError(f'accepted malformed addition: {before}, {after}, {context}')
print('MESH39_EXACT_UV_FLAG_GUARD_INJECTIONS_PASS',flush=True)
