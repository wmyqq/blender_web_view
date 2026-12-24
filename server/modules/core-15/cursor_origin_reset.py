"""Bounded native RNA cursor transform reset (CORE-15, opt-in draft).

Exact Blender 5.3.1 source 6dba84d904e6:
view3d_snap.cc:1095–1121, rna_scene.cc:2481–2493, scene.cc:3808–3841/3883–3887.
4.3.2 source view3d_snap.cc:966–991 and rna_scene.cc:2251–2257 likewise.
Only the native RNA setter writes; no Python rotation reconstruction.
"""
import math

TARGET = 'ORIGIN_MATRIX'
EULER_MODES = frozenset(('XYZ', 'XZY', 'YXZ', 'YZX', 'ZXY', 'ZYX'))
CANONICAL = {
    'rotation_euler': (0., 0., 0.),
    'rotation_quaternion': (1., 0., 0., 0.),
    'rotation_axis_angle': (0., 0., 1., 0.),
}
IDENTITY = tuple(float(i == j) for i in range(4) for j in range(4))
KEYS = tuple(CANONICAL)
MAX_SCENES = 32
MAX_OBJECTS = 4096


def require(ok, message):
    if not ok:
        raise ValueError(message)


def active_field(mode):
    if mode in EULER_MODES:
        return 'rotation_euler'
    if mode == 'QUATERNION':
        return 'rotation_quaternion'
    if mode == 'AXIS_ANGLE':
        return 'rotation_axis_angle'
    raise ValueError('不支持的 3D 游标旋转模式')


def finite_tuple(value, size, limit):
    items = tuple(value)
    require(len(items) == size and all(type(v) in (float, int) and math.isfinite(v)
                                      and abs(v) <= limit for v in items),
            '3D 游标含不支持的坐标或旋转数据')
    return items


def flatten(matrix):
    require(len(matrix) == 4 and all(len(row) == 4 for row in matrix), '无效的游标矩阵')
    return tuple(x for row in matrix for x in row)


def pose(cursor):
    mode = cursor.rotation_mode
    field = active_field(mode)
    loc = finite_tuple(cursor.location, 3, 10000)
    raw = {k: finite_tuple(getattr(cursor, k), len(CANONICAL[k]), 1000000) for k in KEYS}
    # Fail closed rather than repair malformed quaternion/axis-angle input.
    if field == 'rotation_quaternion':
        require(abs(sum(x*x for x in raw[field])-1.) <= 1e-5, '游标四元数未归一化')
    if field == 'rotation_axis_angle':
        require(abs(sum(x*x for x in raw[field][1:])-1.) <= 1e-5, '游标旋转轴未归一化')
    mat = finite_tuple(flatten(cursor.matrix), 16, 10000)
    require(tuple(mat[i*4+3] for i in range(3)) == loc and mat[12:] == (0., 0., 0., 1.),
            '游标矩阵与位置属性不一致')
    # Rigid right-handed rotation, only to bound the accepted native pose.
    # This is not used to construct the reset result.
    columns = tuple(tuple(mat[r*4+c] for r in range(3)) for c in range(3))
    require(all(abs(sum(x*y for x,y in zip(columns[i], columns[j]))-float(i==j)) <= 2e-5
                for i in range(3) for j in range(3)), '游标矩阵旋转不正交')
    a,b,c=columns
    det=a[0]*(b[1]*c[2]-b[2]*c[1])-a[1]*(b[0]*c[2]-b[2]*c[0])+a[2]*(b[0]*c[1]-b[1]*c[0])
    require(abs(det-1.)<=2e-5, '游标矩阵旋转不是普通右手坐标')
    return {'mode': mode, 'field': field, 'location': loc, 'raw': raw, 'matrix': mat}


def needed(p):
    return p['location'] != (0.,0.,0.) or p['raw'][p['field']] != CANONICAL[p['field']] or p['matrix'] != IDENTITY


def scene_pose(context):
    scene = context.scene
    require(scene is not None and scene.library is None and scene.override_library is None
            and scene.is_editable is True and context.mode == 'OBJECT', '当前场景不可重置游标')
    return pose(scene.cursor)


def reset_state(context, scenes):
    """Read-only opt-in snapshot metadata, never mutating a live cursor."""
    try:
        p = scene_pose(context)
        require(1 <= len(scenes) <= MAX_SCENES and len(context.view_layer.objects) <= MAX_OBJECTS,
                '场景数量或对象数量超过游标重置验证范围')
        return {'rotationMode':p['mode'], 'location':list(p['location']),
                'activeRotation':list(p['raw'][p['field']]), 'matrix':list(p['matrix']),
                'needed':needed(p)}
    except (ValueError, AttributeError, TypeError, RuntimeError):
        return None


def witness_context(context, scenes):
    """Bounded raw context witness; other scene cursors and native owners unchanged."""
    scene=context.scene
    layer=context.view_layer
    require(1 <= len(scenes) <= MAX_SCENES and len(layer.objects) <= MAX_OBJECTS,
            '场景数量或对象数量超过游标重置验证范围')
    require(any(s == scene for s in scenes), '当前场景不可验证')
    other=tuple(sorted((s.name_full,s.as_pointer(),pose(s.cursor)) for s in scenes if s != scene))
    objects=tuple(sorted((o.name_full,o.as_pointer(),o.data.as_pointer() if o.data is not None else None,
                           o.select_get(view_layer=layer),o.mode,o.hide_get(view_layer=layer),
                           flatten(o.matrix_world)) for o in layer.objects))
    return (scene.as_pointer(), layer.as_pointer(), scene.frame_current, scene.frame_subframe,
            scene.tool_settings.transform_pivot_point,context.mode,
            layer.objects.active.as_pointer() if layer.objects.active else None,other,objects)


def apply_reset(context, scenes, identity_matrix, data):
    require(type(data) is dict and data == {'target': TARGET}, '完整游标重置参数无效')
    before=scene_pose(context)
    require(needed(before), '3D 游标已在世界原点且旋转已重置')
    original=witness_context(context, scenes)
    cursor=context.scene.cursor
    # Exact native RNA entry to View3DCursor::set_matrix(..., false).
    cursor.matrix=identity_matrix
    after=scene_pose(context)
    require(after['mode']==before['mode'] and after['field']==before['field'] and not needed(after),
            '原生游标矩阵重置未通过验证，未保存')
    require(all(after['raw'][k]==before['raw'][k] for k in KEYS if k!=before['field']),
            '原生游标重置更改了非活动旋转存储，未保存')
    require(witness_context(context, scenes)==original, '原生游标重置影响了其他场景或对象状态，未保存')
    # The owning transaction restores the old checkpoint on any error.
    return reset_state(context, scenes), original
