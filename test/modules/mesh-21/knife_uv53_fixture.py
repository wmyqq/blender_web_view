"""Portable exact-version fixture helpers, no production imports."""
import bpy
IS_53=bpy.app.version==(5,3,1)
SHARED={'.uv_select_vert':'CORNER','.uv_select_edge':'CORNER','.uv_select_face':'FACE'}
VARIANTS=('shared authored','shared partial','shared malformed','no UV with shared')
def pin(mesh,name):
    key='.pn.'+name
    a=mesh.attributes.get(key)
    if a is None:a=mesh.attributes.new(key,'BOOLEAN','CORNER')
    assert (a.name,a.domain,a.data_type)==(key,'CORNER','BOOLEAN')and len(a.data)==len(mesh.loops)
    return a
def clear(mesh):
    for name in SHARED:
        if a:=mesh.attributes.get(name):mesh.attributes.remove(a)
def shared(mesh,kind):
    clear(mesh)
    for name,domain in SHARED.items():
        if kind=='partial' and name=='.uv_select_edge':continue
        dtype='INT'if kind=='malformed'and name=='.uv_select_edge'else 'BOOLEAN'
        a=mesh.attributes.new(name,dtype,domain)
        if kind in ('authored','partial')and len(a.data):a.data[-1].value=True
def rows(mesh):
    return {n:[a.domain,a.data_type,[x.value for x in a.data]]for n in SHARED if(a:=mesh.attributes.get(n))is not None}
def clone_variants(source,prefix):
    for variant in VARIANTS:
        ob=bpy.data.objects.new(prefix+variant,source.data.copy());bpy.context.collection.objects.link(ob)
        if variant=='no UV with shared':
            while ob.data.uv_layers:ob.data.uv_layers.remove(ob.data.uv_layers[0])
            shared(ob.data,'empty')
        else:shared(ob.data,variant.split()[-1])
        assert_variant(ob.data,variant)
def assert_variant(m,kind):
    r=rows(m)
    if kind=='no UV with shared':assert not m.uv_layers
    if kind=='shared partial':
        assert set(r)==set(SHARED)-{'.uv_select_edge'} and all(any(x[2])for x in r.values())
    else:
        assert set(r)==set(SHARED)
        for name,(domain,dtype,bits)in r.items():
            assert domain==SHARED[name] and len(bits)==(len(m.loops)if domain=='CORNER'else len(m.polygons))
            assert dtype==('INT'if kind=='shared malformed'and name=='.uv_select_edge'else 'BOOLEAN')
            assert bool(any(bits))==(kind=='shared authored')
def assert_output(m):
    if not IS_53:return
    r=rows(m)
    if not m.uv_layers:assert not r;return
    assert set(r)==set(SHARED)
    for name,(domain,dtype,bits)in r.items():
        assert domain==SHARED[name] and dtype=='BOOLEAN'
        assert len(bits)==(len(m.loops)if domain=='CORNER'else len(m.polygons))
        assert all(x is False for x in bits)
def assert_refusals(prefix,source_counts):
    if not IS_53:return
    for variant in VARIANTS:
        m=bpy.data.objects[prefix+variant].data
        assert tuple(map(len,(m.vertices,m.edges,m.polygons,m.loops)))==source_counts
        assert_variant(m,variant)
