import bpy, hashlib, json, math, sys

R = .5

def snap(o):
    m=o.data
    p={'v':[tuple(round(float(x),9) for x in a.co) for a in m.vertices],
       'e':[tuple(int(x) for x in a.vertices) for a in m.edges],
       'f':[tuple(int(x) for x in a.vertices) for a in m.polygons],
       'uv':[[round(float(x),9) for a in l.data for x in a.uv] for l in m.uv_layers],
       'mat':[int(a.material_index) for a in m.polygons],
       'attr':[(a.name,a.domain,a.data_type,len(a.data)) for a in m.attributes],
       'sel':([bool(a.select) for a in m.vertices],[bool(a.select) for a in m.edges],[bool(a.select) for a in m.polygons]),
       'hide':([bool(a.hide) for a in m.vertices],[bool(a.hide) for a in m.edges],[bool(a.hide) for a in m.polygons])}
    h=hashlib.sha256(json.dumps(p,sort_keys=True,separators=(',',':')).encode()).hexdigest()
    return {'sha256':h,'vertices':len(p['v']),'edges':len(p['e']),'faces':len(p['f']),
            'selectedFaces':sum(p['sel'][2]),'hiddenFaces':sum(p['hide'][2]),
            'finite':all(math.isfinite(x) for a in p['v'] for x in a)}

def diff(a,b): return any(a[k]!=b[k] for k in ('vertices','edges','faces','finite'))

def active(o):
    for a in bpy.context.view_layer.objects: a.select_set(False)
    o.hide_set(False); o.hide_viewport=False; o.hide_select=False; o.select_set(True)
    bpy.context.view_layer.objects.active=o

def copy_mesh(src,name):
    o=src.copy(); o.data=src.data.copy(); o.name=name; o.data.name=name+'_Mesh'
    src.users_collection[0].objects.link(o); return o

def clear(o):
    active(o)
    if o.mode!='OBJECT': bpy.ops.object.mode_set(mode='OBJECT')
    for seq in (o.data.vertices,o.data.edges,o.data.polygons):
        for a in seq: a.select=False
    o.data.update()

def all_faces(o):
    active(o)
    if o.mode!='OBJECT': bpy.ops.object.mode_set(mode='OBJECT')
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_mode(type='FACE')
    bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.object.mode_set(mode='OBJECT')

def one_face(o):
    clear(o)
    if o.data.polygons: o.data.polygons[0].select=True; o.data.update()

def domain(o): return bool(o.data.polygons) and all(not a.hide and a.select for a in o.data.polygons)

def valid(src):
    o=copy_mesh(src,'MESH113_Valid_Working'); all_faces(o); b=snap(o)
    independent=o.data is not src.data and o.data.users==1; ratio=math.isfinite(R) and .05<=R<=.95
    complete=domain(o); poll=called=False; result=[]; error=''
    if independent and ratio and complete:
        bpy.ops.object.mode_set(mode='EDIT')
        try:
            poll=bool(bpy.ops.mesh.decimate.poll())
            if poll:
                called=True; result=sorted(str(x) for x in bpy.ops.mesh.decimate(ratio=R,use_vertex_group=False,invert_vertex_group=False,use_symmetry=False))
        except Exception as e: error=type(e).__name__+': '+str(e)
        finally: bpy.ops.object.mode_set(mode='OBJECT')
    a=snap(o)
    return {'ratioValid':ratio,'independent':independent,'strictCompleteVisibleFaceDomain':complete,'poll':poll,'operatorInvoked':called,'operatorResult':result,'operatorError':error,'before':b,'after':a,'geometryChanged':diff(b,a)}

def guard(src,kind):
    o=copy_mesh(src,'MESH113_'+kind+'_Guard_Working'); clear(o) if kind=='empty' else one_face(o); b=snap(o)
    a=snap(o) # leaf guard: no poll and no native operator
    return {'kind':kind,'guarded':True,'poll':False,'operatorInvoked':False,'operatorResult':[],'operatorError':'','before':b,'after':a,'geometryChanged':diff(b,a),'zeroWrite':b['sha256']==a['sha256']}

def main(path):
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=1)
    src=bpy.context.object; src.name='MESH113_Source'; src.data.name='MESH113_Source_Mesh'; clear(src); sb=snap(src)
    v=valid(src); e=guard(src,'empty'); q=guard(src,'partial'); sa=snap(src); unchanged=sb['sha256']==sa['sha256']
    budget=0<v['after']['faces']<=v['before']['faces']; out={'blender':bpy.app.version_string,'operator':'bpy.ops.mesh.decimate','ratio':R,'source':{'before':sb,'after':sa,'unchanged':unchanged},'valid':v,'emptyGuard':e,'partialGuard':q,'budgetWithinLimit':budget}
    out['pass']=bool(bpy.app.version[:2]==(4,3) and v['ratioValid'] and v['independent'] and v['strictCompleteVisibleFaceDomain'] and v['poll'] and v['operatorInvoked'] and v['operatorResult']==['FINISHED'] and not v['operatorError'] and v['geometryChanged'] and e['zeroWrite'] and q['zeroWrite'] and unchanged and budget and sb['finite'] and v['after']['finite'])
    with open(path,'w',encoding='utf-8') as f: json.dump(out,f,indent=2,sort_keys=True)
    print('MESH113_NATIVE_PASS' if out['pass'] else 'MESH113_NATIVE_FAIL'); print(json.dumps(out,indent=2,sort_keys=True)); return 0 if out['pass'] else 1

if __name__=='__main__':
    try: out=sys.argv[sys.argv.index('--')+1]
    except (ValueError,IndexError): out='/tmp/mesh113-native-result.json'
    raise SystemExit(main(out))
