import math,bpy
def check(name,counts,points,source_faces,original_verts):
    m=bpy.data.objects[name].data
    assert tuple(map(len,(m.vertices,m.edges,m.polygons,m.loops)))==counts
    ticks=[]
    for p in points:
        viable=[v.index for v in m.vertices if math.dist(v.co,p)<1e-6]
        assert len(viable)==1
        ticks.append(viable[0])
    ids=[]
    tag=m.attributes["path_face_source"].data
    for fi,(a,b) in zip(source_faces,zip(ticks,ticks[1:])):
        live=[e.index for e in m.edges if set(e.vertices)=={a,b}]
        assert len(live)==1
        ids.append(live[0])
        parents=[p for p in m.polygons if any(m.loops[i].edge_index==live[0] for i in p.loop_indices)]
        assert len(parents)==2 and all(p.material_index==fi%3 and tag[p.index].value==fi+478 for p in parents)
        assert not any(p.use_smooth for p in parents)
        assert all(math.dist(p.normal,(0,0,1))<1e-7 for p in parents)
    assert {e.index for e in m.edges if e.select}==set(ids)
    assert {v.index for v in m.vertices if v.select}==set(ticks)
    assert not any(p.select for p in m.polygons)
    assert m.attributes.active.name=="Path focus"
    c=m.color_attributes
    assert c.active_color.name=="Path Corner"
    assert c[c.render_color_index].name=="Path Point"
    assert c.default_color_name=="Path Point"
    assert [u.name for u in m.uv_layers]==["Path main UV","Path seam UV"]
    assert m.uv_layers.active_index==1 and m.uv_layers[0].active_render
    for p in m.polygons:
        src=tag[p.index].value-478
        for i in p.loop_indices:
            vertex=m.loops[i].vertex_index;x,y,z=m.vertices[vertex].co
            assert math.dist(c["Path Corner"].data[i].color_srgb,(.12+(.15*src)%0.75,.3,.16,.84))<4/255
            for li,u in enumerate(m.uv_layers):
                off=4*src+2*li
                assert math.dist(u.uv[i].vector,(.23*x+.11*y+off,.27*y-.04*x-off))<3e-6
                if vertex<original_verts:assert u.pin[i].value==(vertex%3==2)
    for v,record in zip(m.vertices,c["Path Point"].data,strict=True):
        x,y,z=v.co
        assert math.dist(record.color,(.35+x*.025,.13+y*.11,.2,.8))<2e-6
    if name=="Path · 三面与邻面":
        outside=[p for p in m.polygons if tag[p.index].value in {478,482}]
        assert len(outside)==2 and all(len(p.vertices)==5 for p in outside)
        for p in outside:
            assert math.isclose(p.area,2*math.hypot(2,.8),abs_tol=1e-6)

check("Path · 两面",(9,12,4,16),[(0,.4,0),(2,.8,0),(4,1.2,0)],[0,1],6)
check("Path · 三面与邻面",(16,23,8,34),[(0,.7,0),(2,.9,0),(4,1.1,0),(6,1.3,0)],[1,2,3],12)
check("Path · 八面",(27,42,16,64),[(i,.4+i*.1,0) for i in range(8,-1,-1)],list(range(7,-1,-1)),18)
assert tuple(bpy.context.scene.tool_settings.mesh_select_mode)==(False,True,False)
assert bpy.data.objects["Path · 非法材质"].data.attributes["material_index"].data[2].value==65536
assert bpy.data.objects["Path · 自定义角法线"].data.has_custom_normals
assert len(bpy.data.objects["Path · 自定义角法线"].data.polygons)==2
print("MESH22 NATIVE ARCHIVE PASS",bpy.app.version_string)
