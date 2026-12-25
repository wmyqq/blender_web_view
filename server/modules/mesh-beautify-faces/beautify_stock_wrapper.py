"""Detached native call adapter draft; no import of bpy, no entry wiring.
The actual bpy object and trusted independently captured Edit context/rows
must come from the future separately validated native adapter. This module
does not enter Edit Mode, seed, save, or claim project completeness.
"""
from beautify_native_contract import (Refused, need, same, preflight, _angle, _context, _edit_view)

# Deliberately empty. Direct diagnostic success or a client flag can never
# qualify the guarded/product dispatch. Add exact runtime/max scope only
# after independent actual guard + archive/reopen acceptance and root grant.
CERTIFIED_SCOPES = frozenset()

def dispatch_certified(bpy, *, enabled=False, before, object_name, request, plan,
                       native_edit, native_context, angle_witness):
    if enabled is not True or not CERTIFIED_SCOPES:
        raise Refused('detached stock wrapper not certified; no native dispatch')
    need(bpy.app.background is True,'headless qualified runtime required')
    version=tuple(bpy.app.version)
    build=bpy.app.build_hash.decode('ascii',errors='strict')
    p=preflight(before,object_name,request)
    need(same(p,plan) and (version,build,len(plan['pairs'])) in CERTIFIED_SCOPES,
         'uncertified runtime/size or stale source')
    _angle(angle_witness);_context(native_context,before,plan)
    witness=_edit_view(native_edit,before['meshes'][p['mesh']],p['seedDomains'],True)
    need(witness['activeFace']==request['activeFace'] and same(witness['history'],[['f',request['activeFace']]]),'native edit seed changed')
    ctx=bpy.context;ob=ctx.edit_object
    need(ctx.mode=='EDIT_MESH' and ob is not None and ob.name_full==p['object'] and ob.data.name_full==p['mesh'] and
         ctx.view_layer.objects.active.as_pointer()==ob.as_pointer() and
         tuple(x.as_pointer() for x in ctx.objects_in_mode_unique_data)==(ob.as_pointer(),) and
         tuple(x.as_pointer() for x in ctx.selected_objects)==(ob.as_pointer(),) and
         tuple(ctx.scene.tool_settings.mesh_select_mode)==(False,False,True),
         'actual current native Edit singleton / mode changed')
    op=bpy.ops.mesh.beautify_fill
    prop=op.get_rna_type().properties['angle_limit']
    # Actual default must remain exact observed f32 pi. No numeric JS input.
    from beautify_native_contract import bits
    need(prop.type=='FLOAT' and same(bits(prop.default),angle_witness['rnaDefaultAngle']) and
         same(bits(prop.hard_min),angle_witness['rnaHardMin']) and same(bits(prop.hard_max),angle_witness['rnaHardMax']),
         'stock RNA angle property changed')
    need(op.poll(),'stock native poll failed')
    result=bpy.ops.mesh.beautify_fill('EXEC_DEFAULT')
    need(result=={'FINISHED'},'stock native status differs')
    # Actual after seed/readback, restoration and archive verification are
    # intentionally not fabricated here. FINISHED alone is NOT a commit.
    return {'nativeStatus':['FINISHED'],'publicationAuthorized':False}
