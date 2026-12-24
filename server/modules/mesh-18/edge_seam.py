"""Change Blender's native UV seam flag on selected, visible BMesh edges."""


def set_edge_seam(edges, seam):
    if type(seam) is not bool:
        raise ValueError("无效的接缝标记状态")
    edges = tuple(edges)
    if not edges or any(edge.hide or any(v.hide for v in edge.verts) for edge in edges):
        raise ValueError("仅支持完全可见的选中边")
    changed = [edge for edge in edges if edge.seam != seam]
    for edge in changed:
        edge.seam = seam
    return len(changed)

# Blender 5.3.1 native typed seam and shared selection schema. The caller
# invokes these additional proofs ONLY on that exact runtime, before the
# BMesh roundtrip and again before archive save. 4.3.2 remains unchanged.
_SHARED_53={'.uv_select_vert':'CORNER','.uv_select_edge':'CORNER','.uv_select_face':'FACE'}


def _need(ok,message):
    if not ok:raise ValueError(message)


def _typed(mesh,name,domain,kind):
    attr=mesh.attributes.get(name)
    sizes={'POINT':len(mesh.vertices),'EDGE':len(mesh.edges),
           'FACE':len(mesh.polygons),'CORNER':len(mesh.loops)}
    _need(attr is None or (attr.name==name and attr.domain==domain and
          attr.data_type==kind and len(attr.data)==sizes[domain]),
          '原文件的接缝或 UV 属性类型、域或长度不匹配：'+name)
    return attr


def _topology(mesh):
    return (tuple(tuple(v.co)for v in mesh.vertices),
            tuple(tuple(sorted(e.vertices))for e in mesh.edges),
            tuple((tuple(p.vertices),p.loop_start,p.loop_total)for p in mesh.polygons),
            tuple((l.vertex_index,l.edge_index)for l in mesh.loops))


def capture_seam53(mesh):
    _need(mesh.attributes.get('.uv_seam') is None,
          '原文件包含旧版接缝属性名称，未修改')
    seam=_typed(mesh,'uv_seam','EDGE','BOOLEAN')
    marks=tuple(bool(e.use_seam)for e in mesh.edges)
    _need(marks==(tuple(a.value for a in seam.data)if seam is not None else (False,)*len(mesh.edges)),
          '原文件的接缝标记与原生属性不匹配')
    uv={}
    for layer in mesh.uv_layers:
        name=layer.name
        attr=_typed(mesh,name,'CORNER','FLOAT2')
        _need(attr is not None,'原文件的 UV 角点属性缺失')
        # Per-map pin and any surviving legacy selection-named generic
        # attributes are existing authored data, not the shared selection.
        flags=[]
        for prefix in ('.pn.','.vs.','.es.'):
            flag=_typed(mesh,prefix+name,'CORNER','BOOLEAN')
            flags.append(None if flag is None else tuple(row.value for row in flag.data))
        uv[name]=(tuple(tuple(item.vector)for item in attr.data),tuple(flags))
    shared={}
    for name,domain in _SHARED_53.items():
        attr=_typed(mesh,name,domain,'BOOLEAN')
        if attr is not None:shared[name]=tuple(item.value for item in attr.data)
    _need(set(shared)in (set(),set(_SHARED_53))and(not shared or bool(uv)),
          '原文件包含部分或无 UV 的共享选择属性，未修改')
    roles=(mesh.uv_layers.active_index,tuple((u.name,u.active_render,u.active_clone)for u in mesh.uv_layers))
    return _topology(mesh),marks,uv,shared,roles


def verify_seam53(mesh,before,ids,wanted):
    topo,marks,uv,shared,roles=before
    new_topo,actual,new_uv,new_shared,new_roles=capture_seam53(mesh)
    selected=set(ids)
    _need(new_topo==topo and actual==tuple(wanted if i in selected else value for i,value in enumerate(marks)),
          '原生接缝修改改变了无关拓扑或边标记，未保存')
    _need(new_uv==uv and new_roles==roles,'原生接缝修改改变了 UV 坐标、固定点、旧标记或图层角色，未保存')
    # An absent native shared group may be materialized as the complete
    # empty group on an existing UV mesh. Existing flags must stay exact.
    _need(new_shared==shared or (not shared and bool(uv) and
          set(new_shared)==set(_SHARED_53) and
          all(all(value is False for value in rows)for rows in new_shared.values())),
          '原生接缝修改改变了共享 UV 选区，未保存')
