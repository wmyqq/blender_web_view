"""Independent Blender reopen; original-author snapshot is the native oracle."""
import bpy,sys,json,runpy,os
from pathlib import Path
args=sys.argv[sys.argv.index('--')+1:]
source=Path(args[0]).resolve()
oracle=json.load(open(args[1]))['after']['01_many_pairs']
browser=Path(args[2]).resolve()
selection=Path(args[3]).resolve()
snapshot=runpy.run_path(str(Path(__file__).resolve().parents[1]/'mesh-48'/'verify_native_tris_to_quads.py'))['snapshot']
def open_blend(path):
    assert bpy.ops.wm.open_mainfile(filepath=str(path))=={'FINISHED'}
    scene=bpy.context.scene
    layer=bpy.context.view_layer
    return (layer.objects.active.name,[o.name for o in bpy.context.selected_objects],list(scene.tool_settings.mesh_select_mode))
def native_data(path,expected_context):
    observed=open_blend(path)
    assert observed==expected_context,(str(path),observed,expected_context)
    obj=bpy.data.objects['01_many_pairs']
    actual=snapshot(obj)
    assert actual==oracle,[(k,actual[k],oracle[k]) for k in actual if actual[k]!=oracle[k]][:1]
    print('M48_ORIGINAL_NATIVE_REOPEN_PASS',json.dumps({'file':path.name,'selection':observed,'topology':[len(obj.data.vertices),len(obj.data.edges),len(obj.data.polygons)],'UVMaps':list(actual['uvLayers']),'color':actual['activeColor'],'modifier':actual['modifiers']}),flush=True)
context=open_blend(source)
assert context[0]=='01_many_pairs' and context[1]==['01_many_pairs']
entries=[os.environ['M48_ENTRY']] if os.environ.get('M48_ENTRY') else ['ALT_J','F3','CTRL_F']
assert all(entry in ['ALT_J','F3','CTRL_F'] for entry in entries)
for entry in entries:
    native_data(browser/(entry+'.blend'),context)
multi=open_blend(selection/'before.blend')
assert multi[0]=='SelectionSentinel' and sorted(multi[1])==['01_many_pairs','SelectionSentinel'] and multi[2]==[True,False,False]
sentinel_before=snapshot(bpy.data.objects['SelectionSentinel'])
native_data(selection/'after.blend',multi)
assert snapshot(bpy.data.objects['SelectionSentinel'])==sentinel_before
print('M48_ORIGINAL_NATIVE_SELECTION_AND_PEER_PASS',json.dumps({'browserArchives':len(entries),'multiArchive':1,'sentinelExact':True,'sourceContext':multi,'blender':bpy.app.version_string}))
