"""Private isolated native selection transport and exact typed read-only guard.
No bpy, no public DTO, no mutation, no inferred operation result.
"""
import hashlib
import json
import re
import stat
import os
from pathlib import Path
from cold_selection_quads_geometry import geometry_records, GeometryRefused

PROTOCOL = 'UI30_COLD_SELECTION_V2_QUADS'
FRAME = PROTOCOL + ':'
BUILD = '6dba84d904e6'
MAX_REQUEST = 16 * 1024
MAX_ARCHIVE = 16 * 1024 * 1024
MAX_RECEIPT = 32 * 1024 * 1024
MAX_OBJECTS = 24
KEYS = {'protocol','role','requestId','operationId','sourceSha256','seed','action'}
HEX32 = re.compile(r'[a-f0-9]{32}\Z')
HEX64 = re.compile(r'[a-f0-9]{64}\Z')
ACTIONS = ('SELECT','DESELECT','INVERT')
NATIVE_KEYS={'S','V','active','all','layer','masks','nativeArea','nativeRegion','owners','scene','screen','selectable','selected','types','visible','workspace'}
OWNER_KEYS={'activeOverlay','activeRegionData','activeSpace','area','areaMember','noLocal','objectMode','overlayOwner',
            'region','regionMember','region_data','rvOwner','scene','screen','spaceOwner','space_data','view_layer','window',
            'windowLayer','windowScene','windowScreen','workspace','workspaceOwner'}

class Refused(ValueError):
    """A bounded preflight failure, never an alternate dispatch."""

def need(ok, why):
    if not ok: raise Refused(why)

def typed_same(a,b):
    if type(a) is not type(b): return False
    if type(a) is dict:
        return a.keys()==b.keys() and all(type(k)is str and typed_same(a[k],b[k])for k in a)
    if type(a) is list:
        return len(a)==len(b) and all(typed_same(x,y) for x,y in zip(a,b))
    return a==b

def name_ok(v):
    return type(v)is str and 1<=len(v.encode('utf-8'))<=255 and all(32<=ord(c) and not 127<=ord(c)<=159 for c in v)

def request(v):
    need(type(v)is dict and set(v)==KEYS,'invalid-request')
    need(v['protocol']==PROTOCOL and v['role'] in ('ACT','OBSERVE') and type(v['role'])is str and
         type(v['action'])is str and v['action']in ACTIONS,'invalid-request')
    need(all(type(v[k])is str and HEX32.fullmatch(v[k])for k in ('requestId','operationId')) and
         type(v['sourceSha256'])is str and HEX64.fullmatch(v['sourceSha256']) and v['requestId']!=v['operationId'],'invalid-request')
    seed=v['seed']
    need(type(seed)is dict and set(seed)=={'selectedIds','activeId'},'invalid-request')
    ids=seed['selectedIds'];active=seed['activeId']
    need(type(ids)is list and len(ids)<=MAX_OBJECTS and all(name_ok(x)for x in ids) and len(set(ids))==len(ids) and
         (active is None or name_ok(active)),'invalid-seed')
    return v

def parse_request(data):
    need(type(data)is bytes and 1<=len(data)<=MAX_REQUEST and data.endswith(b'\n') and b'\n'not in data[:-1],
         'invalid-request-frame')
    def unique(pairs):
        result={}
        for k,v in pairs:
            need(k not in result,'duplicate-request-key');result[k]=v
        return result
    try:
        return request(json.loads(data[:-1].decode('utf-8'),object_pairs_hook=unique,
            parse_constant=lambda _: (_ for _ in ()).throw(Refused('invalid-json-number'))))
    except (UnicodeDecodeError,json.JSONDecodeError,UnicodeEncodeError,TypeError,KeyError) as exc:
        raise Refused('invalid-request') from exc

def archive_pin(path,sha):
    need(type(path)is str and type(sha)is str and HEX64.fullmatch(sha),'archive-pin')
    p=Path(path)
    need(p.is_absolute() and not p.is_symlink() and p.resolve()==p and p.parent.resolve()==p.parent,
         'archive-path')
    directory=p.parent.stat();r=p.stat()
    need(stat.S_ISDIR(directory.st_mode) and stat.S_IMODE(directory.st_mode)==0o700 and
         stat.S_ISREG(r.st_mode)and stat.S_IMODE(r.st_mode)==0o400 and r.st_nlink==1 and 0<r.st_size<=MAX_ARCHIVE and
         p.suffix.lower()=='.blend' and directory.st_uid==r.st_uid,'archive-file')
    h=hashlib.sha256()
    def stamp(x):return (x.st_dev,x.st_ino,x.st_size,x.st_mode,x.st_mtime_ns,x.st_ctime_ns,x.st_nlink,x.st_uid)
    before=stamp(r)
    # Service-controlled private directory; refuse symlink replacement and
    # compare open descriptor identity before/after reading exact bytes.
    fd=os.open(p,os.O_RDONLY|os.O_NOFOLLOW|os.O_CLOEXEC)
    with os.fdopen(fd,'rb') as f:
        need(stamp(os.fstat(f.fileno()))==before,'archive-pin-drift')
        for b in iter(lambda:f.read(1024*1024),b''):h.update(b)
        need(stamp(os.fstat(f.fileno()))==before,'archive-pin-drift')
    need(before==stamp(p.stat()) and h.hexdigest()==sha,'archive-digest')
    return before

def expected_images():
    def row(name,kind,slots):
        return {'name':name,'nameFull':name,'rna':'Image','type':kind,'source':'VIEWER','filepath':'','filepathRaw':'',
                'packedPointerPresent':False,'packedFiles':[],'library':None,'override':False,'fakeUser':False,'users':1,
                'userMap':[],'useViewAsRender':True,'renderSlots':slots,'customKeys':[],'weakReference':None,
                'sourceSchemaInternalViewerCandidate':True}
    return [row('Render Result','RENDER_RESULT',[f'Slot {i}'for i in range(1,9)]),row('Viewer Node','COMPOSITING',[])]

def stock_images(rows): return typed_same(rows,expected_images())

def validate_domain(n,seed):
    need(type(n)is dict and set(n)==NATIVE_KEYS and all(name_ok(n[k])for k in ('scene','layer','workspace','screen')),'native-domain-schema')
    ids=n['all']
    need(type(ids)is list and 1<=len(ids)<=MAX_OBJECTS and ids==sorted(set(ids)) and all(name_ok(x)for x in ids),
         'unsupported-owner-or-count')
    need(n['workspace']==n['screen']=='Layout' and n['nativeArea']=='VIEW_3D' and n['nativeRegion']=='WINDOW' and
         type(n['owners'])is dict and set(n['owners'])==OWNER_KEYS and all(x is True for x in n['owners'].values()),'unsupported-owner-or-count')
    need(typed_same(n['masks'],{'MESH':{'visible':True,'select':True}}) and
         n['types']=={x:'MESH'for x in ids},'unsupported-domain')
    need(all(type(n[k])is list and n[k]==ids for k in ('V','S','visible','selectable')),
         'native-domain-not-uniform')
    need(type(n['selected'])is list and n['selected']==sorted(set(n['selected'])) and set(n['selected'])<=set(ids) and
         (n['active'] is None or n['active'] in ids),'invalid-native-selection')
    need(set(seed['selectedIds'])<=set(ids) and (seed['activeId']is None or seed['activeId']in ids),'invalid-seed')

def raw_correlates(row):
    # Each actual normal row must prove BOTH directions independently of
    # the protected-state masking. A final reported native selected set
    # cannot be manufactured from unrelated/stale raw selection flags.
    need(type(row)is dict and set(row)=={'native','legacy','raw','images'},'native-readback-schema')
    n=row['native'];raw=row['raw']
    need(type(n)is dict and set(n)==NATIVE_KEYS,'native-domain-schema')
    validate_domain(n,{'selectedIds':n['selected'],'activeId':n['active']})
    need(type(raw)is dict and raw.get('scene')==n['scene'] and raw.get('layer')==n['layer'] and
         raw.get('mode')=='OBJECT' and typed_same(raw.get('runtime'),[5,3,1]) and raw.get('build')==BUILD,
         'raw-native-owner-mismatch')
    scenes=raw.get('scenes');objects=raw.get('objects')
    need(type(scenes)is dict and type(objects)is dict and n['scene']in scenes and set(n['all'])<=set(objects),
         'raw-native-owner-mismatch')
    scene=scenes[n['scene']]
    need(type(scene)is dict and typed_same(scene.get('sceneMembers'),n['all']) and type(scene.get('layers'))is dict and
         n['layer']in scene['layers'],'raw-native-owner-mismatch')
    layer=scene['layers'][n['layer']]
    need(type(layer)is dict and set(layer)=={'active','members'} and typed_same(layer['active'],n['active']) and
         type(layer['members'])is list and len(layer['members'])==len(n['all']),'raw-native-active-mismatch')
    members=layer['members']
    for x in members:
        need(type(x)is list and len(x)==3 and name_ok(x[0]) and x[1]is False and type(x[2])is bool and
             x[0]in objects and type(objects[x[0]])is dict and objects[x[0]].get('type')=='MESH','raw-native-member-mismatch')
    need([x[0]for x in members]==n['all'] and [x[0]for x in members if x[2]]==n['selected'],
         'raw-native-selected-mismatch')
    try:geometry_records(raw)
    except GeometryRefused as exc:raise Refused(str(exc)) from exc
    return row

def protect(row,allow_active=False):
    # Actual current layer alone: no other scene/layer, image, resource,
    # mesh, geometry, owner, selection eligibility or context field masked.
    from copy import deepcopy
    raw_correlates(row)
    x=deepcopy(row);n=x['native'];n['selected']='selection-only'
    layer=x['raw']['scenes'][n['scene']]['layers'][n['layer']]
    for item in layer['members']:item[2]='selection-only'
    if allow_active:n['active']='seed-active-only';layer['active']='seed-active-only'
    return x

def expected(action,seed,domain):
    # Independent rejection-only set/status oracle. No returned result is
    # manufactured from this; successful result is actual native RNA only.
    old=set(seed);ids=set(domain)
    if action=='SELECT':out=old|ids
    elif action=='DESELECT':out=old-ids
    elif action=='INVERT':out=ids-old
    else:raise Refused('invalid-request')
    return sorted(out),'FINISHED' if out!=old else 'CANCELLED'

def verify_stock(req,seeded,after,status):
    raw_correlates(seeded);raw_correlates(after)
    seed=req['seed'];before=seeded['native'];actual=after['native']
    need(before['selected']==sorted(seed['selectedIds'])and before['active']==seed['activeId'],'seed-readback')
    need(typed_same(protect(seeded),protect(after)) and actual['active']==before['active'],'stock-protected-drift')
    target,want=expected(req['action'],before['selected'],before['all'])
    need(type(status)is set and status=={want} and actual['selected']==target,'stock-result-mismatch')
    return want
