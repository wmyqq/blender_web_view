import bpy,sys
def snap(p):
    bpy.ops.wm.open_mainfile(filepath=p,use_scripts=False)
    me=bpy.data.objects['Quad Trials'].data
    layer=me.uv_layers['Pair UV'].data
    out=[]
    for f in me.polygons:
        uv={me.loops[i].vertex_index:tuple(layer[i].uv) for i in f.loop_indices}
        out.append((tuple(f.vertices),f.material_index,uv,f.normal.copy()))
    return out
a,b,idx=sys.argv[sys.argv.index('--')+1:]
left,right=snap(a),snap(b)
assert len(left)==len(right)
for i,((va,ma,ua,na),(vb,mb,ub,nb)) in enumerate(zip(left,right)):
    assert ma==mb and ua==ub
    if i==int(idx):
        assert set(zip(va,va[1:]+va[:1]))==set(zip(vb[1:]+vb[:1],vb))
        assert na.dot(nb)<-0.9999
    else:
        assert va==vb and na.dot(nb)>0.9999
print("FLIP_SELECTED_ONLY_NATIVE_OK")
