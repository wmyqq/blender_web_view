"""Exact existing-stock Angle workflow. Caller owns unpublished archive rollback.

No arbitrary NODES routing, no source shading re-add, no extra setter.
Native leaf is sole authority for actual Angle write and readback. Snapshot
is verified against a fresh native depsgraph before and after save.
"""
import stock_angle_worker_adapter as angle
import auto_smooth_worker_adapter as core
from geometry_origin_worker_adapter import same_wire

need=angle.need


def verify_snapshot(result,plan,after):
    stock=after['stock'];ctx=plan['context']
    # Reuse only CORE21's exact STOCK snapshot witness, not its first-add
    # plan/mutation or one allowed source-shading delta.
    display_plan={'object':plan['object'],'scene':ctx['scene'],'frame':ctx['frame'],
                  'subframe':ctx['subframe'],'archivedSelection':ctx['archivedSelection'],
                  'pivot':ctx['pivot'],'cursor':ctx['cursor'],'buildHash':plan['buildHash'],
                  'nativeVersion':plan['nativeVersion'],'stockExpected':core.stock_expected(),
                  'count':stock['count'],'transform':stock['transform'],'sharpEdgesBefore':stock['sharpEdges']}
    core.verify_snapshot(result,display_plan,after['state'],stock,after['ev'])
    need('objectAutoSmooth' not in result and 'objectAutoSmoothAngle' not in result and
         same_wire(result['mesh'].get('objectAutoSmoothAngleStock'),
                   {'block':None,'inputSchema':after['inputSchema'],'protectedDigest':after['protectedDigest']}),
         'Actual native Angle snapshot readback differs')


def commit(bpy,ob,name,data,env,snapshot,save,output,**kw):
    need(angle.enabled(env),'Stock Angle draft disabled')
    need(type(data)is dict and set(data)=={'command','expected'} and type(data['expected'])is dict,
         'Stock Angle requires server-owned plan')
    plan,before=angle.build_plan(bpy,ob,name,data['command'],**kw)
    need(same_wire(plan,data['expected']),'Native stock Angle plan expired; no write')
    # One and only one native typed RNA setter in the reviewed leaf.
    receipt=angle.commit_native(bpy,ob,name,data,env,**kw)
    result=snapshot(name)
    actual,after=angle.verify_change(bpy,ob,plan,before,**kw)
    need(same_wire(actual,receipt),'Native Angle snapshot altered the receipt')
    verify_snapshot(result,plan,after)
    save(output)
    # A save may rewrite relative library paths; require exact resolved
    # certified asset + original IDs/raw invariants again, before publish.
    result=snapshot(name)
    actual,after=angle.verify_change(bpy,ob,plan,before,**kw)
    need(same_wire(actual,receipt),'Native Angle save altered the receipt')
    verify_snapshot(result,plan,after)
    return {**result,'objectAutoSmoothAngle':actual}
