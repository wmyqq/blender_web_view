import bpy
import sys

def state(layer):
    return ([o.name for o in layer.objects if o.hide_get(view_layer=layer)],
            sorted(o.name for o in layer.objects if o.visible_get(view_layer=layer)),
            sorted(o.name for o in layer.objects if o.select_get(view_layer=layer)))
def check(stage):
    scene = bpy.context.scene
    work, review = (scene.view_layers[n] for n in ('Work', 'Review'))
    assert bpy.context.view_layer == work
    expected = {
        'before': (['C'], ['A','B'], ['A']),
        'hide': (['B','C'], ['A'], ['A']),
        'reveal': ([], ['A','B','C'], ['A','B'])
    }[stage]
    hidden, visible, selected = state(work)
    assert (sorted(hidden), visible, selected) == expected, state(work)
    assert state(review) == ([],['A','B','C'],['B']), state(review)
    assert work.objects.active.name == 'A' and review.objects.active.name == 'B'
    assert [o.name for o in scene.objects if o.hide_render] == ['B']
    assert [o.name for o in scene.objects if o.hide_viewport] == ['D']
    assert [o.name for o in scene.objects if o.hide_select] == ['C']
    assert all(len(o.data.vertices) == 8 for o in scene.objects)
    print('LAYER_EYES_OK',stage)

arg = sys.argv[sys.argv.index('--')+1]
if arg.endswith('.blend'):
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete(use_global=False)
    scene = bpy.context.scene
    work = bpy.context.view_layer
    work.name = 'Work'
    for index, name in enumerate(('A','B','C','D')):
        bpy.ops.mesh.primitive_cube_add(location=(index*3,0,0))
        bpy.context.object.name = name
    review = scene.view_layers.new('Review')
    for layer, active in ((work,'A'),(review,'B')):
        layer.update()
        for obj in layer.objects:
            obj.select_set(obj.name==active,view_layer=layer)
        layer.objects.active = layer.objects[active]
    scene.objects['B'].hide_render = True
    scene.objects['C'].hide_set(True,view_layer=work)
    scene.objects['C'].hide_select = True
    scene.objects['D'].hide_viewport = True
    work.update()
    review.update()
    check('before')
    bpy.ops.wm.save_as_mainfile(filepath=arg)
elif arg == 'native':
    area = next(a for a in bpy.context.screen.areas if a.type == 'VIEW_3D')
    region = next(r for r in area.regions if r.type == 'WINDOW')
    with bpy.context.temp_override(area=area, region=region):
        assert bpy.ops.object.hide_view_set(unselected=True) == {'FINISHED'}
        check('hide')
        assert bpy.ops.object.hide_view_clear(select=True) == {'FINISHED'}
        check('reveal')
else:
    check(arg)
