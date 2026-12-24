import bpy,math,sys,json,pathlib,os
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1]/"mesh-21"))
import knife_uv53_fixture as compat
def verify_mesh(me,old_count,groups,receipt):
    native_edges,native_points=receipt
    tag=me.attributes["fold_source"].data
    for fi,cid in zip(groups,native_edges):
        edge=me.edges[cid]
        region=[p for p in me.polygons if any(me.loops[j].edge_index==cid for j in p.loop_indices)]
        assert len(region)==2 and all(tag[p.index].value==100+fi and p.material_index==fi%3 for p in region)
    for i,p in enumerate(native_points):
        vertex_ids=[v.index for v in me.vertices if math.dist(v.co,p)<2e-6]
        assert len(vertex_ids)==1
        a=vertex_ids[0]
        if i:assert a in me.edges[native_edges[i-1]].vertices
        if i<len(native_edges):assert a in me.edges[native_edges[i]].vertices
    uv_roles=(me.uv_layers.active_index,me.uv_layers[0].active_render)
    assert uv_roles==(1,True)
    assert me.attributes.active.name=="Fold focus"
    ca=me.color_attributes
    assert ca.active_color.name=="Fold Corner" and ca[ca.render_color_index].name=="Fold Point"
    assert ca.default_color_name=="Fold Point"
    for f in me.polygons:
        fi=tag[f.index].value-100
        assert f.material_index==fi%3
        for i in f.loop_indices:
            vi=me.loops[i].vertex_index;x,y,z=me.vertices[vi].co
            for li,uv in enumerate(me.uv_layers):
                off=3*fi+2*li
                coord=me.attributes[uv.name].data[i].vector if compat.IS_53 else uv.uv[i].vector
                assert math.dist(coord,(off+.23*x+.17*z+.11*y,-off+.27*y-.04*x+.07*z))<3e-6
                if vi<old_count:
                    pinned=me.attributes['.pn.'+uv.name].data[i].value if compat.IS_53 else uv.pin[i].value
                    assert pinned==(vi%3==2)
            assert math.dist(ca["Fold Corner"].data[i].color_srgb,(.10+.08*fi,.24,.45,.7))<4/255
    for v,c in zip(me.vertices,ca["Fold Point"].data,strict=True):
        x,y,z=v.co
        assert math.dist(c.color,(.23+.03*x,.11+.13*y,.29+.03*z,.8))<2e-6



oracle=json.loads(pathlib.Path(sys.argv[-1]).read_text())
for name,route in oracle.items():
    ob=bpy.data.objects[name];m=ob.data
    expected=(9,12,4,16) if len(route["faces"])==2 else (16,23,8,34)
    assert tuple(map(len,(m.vertices,m.edges,m.polygons,m.loops)))==expected
    tick_ids=[]
    for p in route["positions"]:
        ids=[v.index for v in m.vertices if math.dist(v.co,p)<2e-6]
        assert len(ids)==1;tick_ids.append(ids[0])
    edges=[]
    for a,b in zip(tick_ids,tick_ids[1:]):
        ids=[e.index for e in m.edges if set(e.vertices)=={a,b}]
        assert len(ids)==1;edges.append(ids[0])
    assert {e.index for e in m.edges if e.select}==set(edges)
    assert {v.index for v in m.vertices if v.select}==set(tick_ids)
    assert not any(f.select for f in m.polygons)
    verify_mesh(m,route["sourceCounts"][0],route["faces"],(edges,route["positions"]))
    compat.assert_output(m)
    # Native three-fold outside neighbors stay one face with one extra
    # boundary point and their tilted native area remains four.
    if len(route["faces"])==3:
        tag=m.attributes["fold_source"].data
        outside=[p for p in m.polygons if tag[p.index].value in (100,104)]
        assert len(outside)==2 and all(len(p.vertices)==5 and math.isclose(p.area,4,abs_tol=2e-6) for p in outside)
assert bpy.context.scene.tool_settings.mesh_select_mode[:]==(False,True,False)
if compat.IS_53:
    over=bpy.data.objects["Fold · 真实覆写 Object"]
    assert over.override_library and over.library is None and len(over.data.polygons)==2
    assert bpy.data.objects["Fold source library mesh"].library
else:
    override=bpy.data.objects["Fold · 真实覆写 Mesh"].data
    assert override.override_library is not None and len(override.polygons)==2
assert len(bpy.data.objects["Fold · 链接 Mesh"].data.polygons)==2
assert bpy.data.objects["Fold · 原始材质异常"].data.attributes["material_index"].data[2].value==65536
nm=bpy.data.objects["Fold · 自定义角法线"].data
assert nm.has_custom_normals and len(nm.polygons)==2
assert len(bpy.data.objects["Fold · 共面旧刀切"].data.polygons)==4
compat.assert_refusals("Fold53 · ",(6,7,2,8))
if compat.IS_53 and os.environ.get('KNIFE_FOLD_NO_UV53')=='1':
    m=bpy.data.objects['Fold53 · no UV'].data
    assert tuple(map(len,(m.vertices,m.edges,m.polygons,m.loops)))==(9,12,4,16)
    assert not m.uv_layers
    compat.assert_output(m)
    route=oracle["Fold · 两面"];ticks=[]
    for p in route["positions"]:
        ids=[v.index for v in m.vertices if math.dist(v.co,p)<2e-6]
        assert len(ids)==1;ticks.append(ids[0])
    assert {e.index for e in m.edges if e.select}=={e.index for a,b in zip(ticks,ticks[1:])for e in m.edges if set(e.vertices)=={a,b}}
print("MESH24 HTTP NATIVE REOPEN PASS",bpy.app.version_string)
