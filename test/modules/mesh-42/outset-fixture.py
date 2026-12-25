import bpy,bmesh,json,sys,math
from mathutils import Euler,Vector
mode,out,*args=sys.argv[sys.argv.index('--')+1:]
SHARED={'.uv_select_vert':('CORNER','BOOLEAN'),
        '.uv_select_edge':('CORNER','BOOLEAN'),
        '.uv_select_face':('FACE','BOOLEAN')}
def clear_shared(m):
 for name in SHARED:
  if a:=m.attributes.get(name):m.attributes.remove(a)
def share(m,kind):
 clear_shared(m)
 for name,(domain,typ) in SHARED.items():
  if kind=='partial' and name=='.uv_select_edge':continue
  a=m.attributes.new(name,typ,domain)
  if kind=='authored':
   for i in (m.polygons[4].loop_indices if domain=='CORNER' else [4]):a.data[i].value=True
def clone_of(o,label):
 clone=bpy.data.objects.new(label,o.data.copy());bpy.context.collection.objects.link(clone);return clone
def grid(w,h,irregular=True,extra=False):
    co=[]
    for y in range(h+1):
        for x in range(w+1):
            co.append((x+(.13*math.sin(x*.9+y*1.17) if irregular else 0),
                       y+(.12*math.cos(x*1.13-y*.85) if irregular else 0),0))
    faces=[]
    for y in range(h):
        for x in range(w):
            a=y*(w+1)+x;faces.append((a,a+1,a+w+2,a+w+1))
    if extra:
        n=len(co);co.extend([(10,0,0),(11,0,0),(10,1,0)])
        faces.append((n,n+1,n+2))
    return co,[],faces

def pentaband():
    co=[(r*math.cos(i*2*math.pi/5),r*math.sin(i*2*math.pi/5),0)for r in (1,2.5)for i in range(5)]
    return co,[],[tuple(range(5))]+[(i,5+i,5+(i+1)%5,(i+1)%5)for i in range(5)]

def create(name,g):
    co,edges,faces=g
    m=bpy.data.meshes.new(name);m.from_pydata(co,edges,faces);m.update()
    o=bpy.data.objects.new(name,m);bpy.context.collection.objects.link(o)
    for domain,count in [('POINT',len(m.vertices)),('EDGE',len(m.edges)),('FACE',len(m.polygons)),('CORNER',len(m.loops))]:
        a=m.attributes.new('Origin '+domain,'INT',domain)
        if count:a.data.foreach_set('value',range(1,count+1))
        a=m.attributes.new('Authored '+domain,'FLOAT',domain)
        if count:a.data.foreach_set('value',[i*.125+1 for i in range(count)])
    for i in range(3):m.materials.append(bpy.data.materials.new(name+'Material'+str(i)))
    for f in m.polygons:f.material_index=f.index%3;f.use_smooth=f.index%2==1
    for i,e in enumerate(m.edges):
        e.use_seam=i%3==0;e.use_edge_sharp=i%5==0
    uv=m.uv_layers.new(name='UV')
    # Per-face discontinuous, deliberately non-affine authored values.
    for i,l in enumerate(m.loops):uv.uv[i].vector=(i*.01+math.sin(i)*.1,i*.03+math.cos(i)*.07)
    if len(m.loops):
        pin=m.attributes.get('.pn.UV') or m.attributes.new('.pn.UV','BOOLEAN','CORNER')
        for i,p in enumerate(pin.data):p.value=i%5==0
    m.attributes.active=m.attributes['Authored POINT']
    return o


if mode=='create':
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
 xs=[-2,-.5,2,3];ys=[-3,0,1,2.5]
 r=Euler((.5,.25,.7)).to_matrix()
 m=bpy.data.meshes.new('Grid');m.from_pydata([tuple(r@Vector((x,y,0))+Vector((1,2,3))) for y in ys for x in xs],[],
  [(4*y+x,4*y+x+1,4*(y+1)+x+1,4*(y+1)+x)for y in range(3)for x in range(3)]);m.update()
 o=bpy.data.objects.new('Outset Grid',m);bpy.context.collection.objects.link(o);bpy.context.view_layer.objects.active=o;o.select_set(True)
 for i in range(9):m.materials.append(bpy.data.materials.new(str(i)))
 uv=m.uv_layers.new(name='UV')
 for p in m.polygons:
  p.material_index=p.index
  for k in p.loop_indices:
   idx=m.loops[k].vertex_index;m.attributes[uv.name].data[k].vector=(xs[idx%4]+p.index*10,ys[idx//4]+p.index*10)
 for e in m.edges:
  if e.index%2==0:e.use_seam=True
  if e.index%3==0:e.use_edge_sharp=True
 for label in ('Non-affine UV','Nonrectangular patch','Hidden patch','Custom attribute'):
  clone=bpy.data.objects.new(label,m.copy());bpy.context.collection.objects.link(clone)
  if label=='Non-affine UV':clone.data.attributes['UV'].data[2].vector[0]+=.5
  if label=='Nonrectangular patch':clone.data.vertices[0].co.x+=.2;clone.data.update()
  if label=='Hidden patch':clone.data.vertices[0].hide=True
  if label=='Custom attribute':clone.data.attributes.new('id-test','INT','POINT')
 if bpy.app.version==(5,3,1):
  clear_shared(m)
  for label,variant in [('Outset allfalse','allfalse'),('Outset authored','authored'),
                       ('Outset partial','partial'),('Outset no UV','no_uv'),
                       ('Outset two UVs','two_uv'),('Outset wrong seam','wrong_seam'),
                       ('Outset pinned UV','pinned')]:
   cm=clone_of(o,label).data
   if variant in ('allfalse','authored','partial'):share(cm,variant)
   elif variant=='no_uv':
    cm.uv_layers.remove(cm.uv_layers[0]);clear_shared(cm)
   elif variant=='two_uv':
    layer=cm.uv_layers.new(name='Second UV')
    for k,item in enumerate(cm.attributes['UV'].data):
     x,y=item.vector;cm.attributes[layer.name].data[k].vector=(2*x+1,3*y-2)
    cm.uv_layers.active_index=1;clear_shared(cm)
   elif variant=='wrong_seam':
    cm.attributes.remove(cm.attributes['uv_seam']);cm.attributes.new('uv_seam','BOOLEAN','POINT')
   elif variant=='pinned':
    cm.attributes.new('.pn.UV','BOOLEAN','CORNER').data[0].value=True
 create('Larger mesh',grid(5,5,extra=True));create('Pentagon band',pentaband())
 print('OUTSET_VERSION '+'.'.join(map(str,bpy.app.version)))
 # Unselected isolated quad must not be mistaken for an outset target.
 m2=bpy.data.meshes.new('Isolated');m2.from_pydata([(0,0,4),(1,0,4),(1,1,4),(0,1,4)],[],[(0,1,2,3)]);m2.update()
 isolated=bpy.data.objects.new('Isolated',m2);bpy.context.collection.objects.link(isolated)
 bpy.ops.wm.save_as_mainfile(filepath=out)
elif mode=='oracle':
 even,outer,t,target,selection=args
 o=bpy.data.objects[target];m=o.data
 for ob in bpy.context.selected_objects:ob.select_set(False)
 o.select_set(True);bpy.context.view_layer.objects.active=o
 bpy.context.scene.tool_settings.mesh_select_mode=(False,False,True);bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='DESELECT')
 bm=bmesh.from_edit_mesh(m);bm.faces.ensure_lookup_table()
 for i in json.loads(selection):bm.faces[i].select_set(True)
 bm.select_flush_mode();bm.select_history.clear();bmesh.update_edit_mesh(m,loop_triangles=False,destructive=False)
 assert bpy.ops.mesh.inset(thickness=float(t),depth=0,use_outset=True,use_even_offset=even=='true',use_relative_offset=False,use_select_inset=outer=='true',
    use_boundary=False,use_edge_rail=False,use_individual=False,use_interpolate=True)=={'FINISHED'}
 bpy.ops.object.mode_set(mode='OBJECT');bpy.ops.wm.save_as_mainfile(filepath=out)
elif mode=='inspect':
 m=bpy.data.objects[args[0]if args else 'Outset Grid'].data
 def key(p):return tuple(round(v,6) for v in p)
 verts=[key(v.co)for v in m.vertices]
 shared={}
 for name in SHARED:
  a=m.attributes.get(name)
  if a is not None:
   shared[name]=dict(domain=a.domain,kind=a.data_type,size=len(a.data),trueCount=sum(bool(row.value)for row in a.data))
 uvrows={u.name:sorted((sorted(verts[i]for i in p.vertices),
             sorted((verts[m.loops[k].vertex_index],key(m.attributes[u.name].data[k].vector))for k in p.loop_indices))
             for p in m.polygons)for u in m.uv_layers}
 generic={a.name:(a.domain,a.data_type,[r.value for r in a.data])for a in m.attributes if a.name.startswith(('Origin ','Authored ','id-test','.pn.'))}
 data={'generic':generic,'nativeTopology':[[list(v.co)for v in m.vertices],[list(e.vertices)for e in m.edges],[list(p.vertices)for p in m.polygons]],'activeAttribute':m.attributes.active.name if m.attributes.active else None,'shared':shared,'uvrows':uvrows,'uvRoles':[m.uv_layers.active_index,[(u.name,u.active_render,u.active_clone)for u in m.uv_layers]],
       'attrs':sorted((a.name,a.domain,a.data_type,len(a.data))for a in m.attributes if a.name in SHARED or a.name=='uv_seam' or a.name=='.uv_seam' or a.name.startswith('.pn.')),
       'verts':sorted(verts),'edges':sorted((sorted(verts[i]for i in e.vertices),e.use_seam,e.use_edge_sharp,e.select)for e in m.edges),
       'faces':sorted((sorted(verts[i]for i in p.vertices),p.material_index,p.use_smooth,p.select,
         sorted((verts[m.loops[k].vertex_index],key(m.attributes[m.uv_layers[0].name].data[k].vector))for k in p.loop_indices)if m.uv_layers else [])for p in m.polygons),
       'count':[len(m.vertices),len(m.edges),len(m.polygons)],'uv':[u.name for u in m.uv_layers],
       'areas':round(sum(p.area for p in m.polygons),4),'selected':sum(p.select for p in m.polygons)}
 with open(out,'w')as f:json.dump(data,f)
