"""Detached fixed-phase child entrypoint for future *trusted* server launcher.
Never imports bpy until exact native certification is separately enabled.
No shell, generic script eval, network, source/main path, or arbitrary op.
"""
from pathlib import Path
import hashlib
import json
import os
import stat
import sys
_MODULE_DIR=Path(__file__).resolve().parent
# Blender --python need not add the script directory to sys.path.
sys.path.insert(0,str(_MODULE_DIR))
from beautify_native_contract import need, keys, Refused, canon
from beautify_stock_wrapper import CERTIFIED_SCOPES
from beautify_measured_protection53 import private_reference_available
for _n in ('beautify_native_contract','beautify_stock_wrapper','beautify_measured_protection53'):
    need(Path(sys.modules[_n].__file__).resolve()==_MODULE_DIR/(_n+'.py'),'foreign child module import')

MAX_RECEIPT=32*1024*1024
PHASES={'inspect':('inspect-request.json',None,'prepared.json'),
        'stage':('stage-request.json','prepared.json','staged.json'),
        'reopen':('reopen-request.json','staged.json','reopened.json')}

def _sha(s):
    return type(s)is str and len(s)==64 and all(c in '0123456789abcdef' for c in s)

def _root(path):
    root=Path(path);need(root.is_absolute() and root.resolve(strict=True)==root and root.name.startswith('beautify-job-'),'not a private job dir')
    s=root.lstat();need(stat.S_ISDIR(s.st_mode) and s.st_uid==os.getuid() and not s.st_mode&0o077,'nonprivate job dir')
    return root

def _parse(raw):
    def unique(pairs):
        out={}
        for k,v in pairs:
            need(k not in out,'duplicate JSON key')
            out[k]=v
        return out
    def invalid(v):raise Refused('nonfinite child header JSON')
    try:return json.loads(raw,object_pairs_hook=unique,parse_constant=invalid)
    except (ValueError,TypeError,UnicodeError,RecursionError) as e:raise Refused('invalid child header JSON') from e

def _read(path,sha=None):
    st=path.lstat()
    need(stat.S_ISREG(st.st_mode) and st.st_nlink==1 and st.st_uid==os.getuid() and not st.st_mode&0o077 and 0<st.st_size<=MAX_RECEIPT,'nonprivate/bad child receipt file')
    fd=os.open(path,os.O_RDONLY|getattr(os,'O_NOFOLLOW',0))
    try:
        a=os.fstat(fd);raw=bytearray()
        need((a.st_dev,a.st_ino,a.st_size)==(st.st_dev,st.st_ino,st.st_size),'receipt identity changed')
        while x:=os.read(fd,1024*1024):
            raw.extend(x);need(len(raw)<=MAX_RECEIPT,'child receipt budget')
        b=os.fstat(fd);c=path.lstat()
        fields=lambda x:(x.st_dev,x.st_ino,x.st_size,x.st_mtime_ns,x.st_ctime_ns)
        need(fields(st)==fields(a)==fields(b)==fields(c) and len(raw)==st.st_size,'child receipt changed during read')
        if sha is not None:need(_sha(sha) and hashlib.sha256(raw).hexdigest()==sha,'source receipt SHA mismatch')
        return _parse(raw)
    finally:os.close(fd)

def _write(path,value):
    raw=canon(value).encode('utf-8')
    need(0<len(raw)<=MAX_RECEIPT,'bounded child reply budget')
    fd=os.open(path,os.O_WRONLY|os.O_CREAT|os.O_EXCL|getattr(os,'O_NOFOLLOW',0),0o600)
    try:
        remaining=memoryview(raw)
        while remaining:
            n=os.write(fd,remaining);need(n>0,'child receipt incomplete write');remaining=remaining[n:]
        os.fsync(fd)
    finally:os.close(fd)
    return hashlib.sha256(raw).hexdigest()

def _request(root,phase,nonce):
    need(phase in PHASES and _sha(nonce),'invalid fixed child phase/nonce')
    source,previous,result=PHASES[phase]
    h=_read(root/source)
    need(keys(h,('phase','lease','object','request','history','processNonce','previousReceiptSha256')) and h['phase']==phase and
         h['processNonce']==nonce and type(h['lease'])is dict and h['lease'].get('jobDir')==str(root),'wrong trusted child phase receipt')
    need(not (root/result).exists() and not (root/result).is_symlink(),'result path reused')
    if previous is None:
        need(h['previousReceiptSha256'] is None,'inspect must not reuse earlier receipt');p=None
    else:
        need(_sha(h['previousReceiptSha256']),'missing prior receipt SHA')
        p=_read(root/previous,h['previousReceiptSha256'])
    return h,p,root/result

def run(phase,job_dir,nonce):
    # No file access or bpy import in unqualified production source.
    if not private_reference_available() or not CERTIFIED_SCOPES:raise Refused('detached child disabled; private source qualification unavailable; no native access')
    root=_root(job_dir);h,previous,out=_request(root,phase,nonce)
    # Explicit sibling module path only, from the actual isolated source.
    # No recovery scripts; this is a fixed trusted server command.
    import bpy
    import bmesh
    from beautify_archive_adapter import inspect_source,stage_candidate,verify_candidate_reopen
    for n in ('beautify_archive_adapter','beautify_archive_capture'):
        need(Path(sys.modules[n].__file__).resolve()==_MODULE_DIR/(n+'.py'),'foreign native adapter import')
    kwargs={'lease':h['lease'],'object_name':h['object'],'request':h['request'],'history':h['history'],'process_nonce':nonce,'enabled':True}
    if phase=='inspect':value=inspect_source(bpy,**kwargs)
    elif phase=='stage':value=stage_candidate(bpy,bmesh,prepared=previous,**kwargs)
    else:value=verify_candidate_reopen(bpy,staged=previous,**kwargs)
    return _write(out,value)

if __name__=='__main__':
    # Blender --python-exit-code must be set by the supervisor. No broad op.
    if not CERTIFIED_SCOPES:raise Refused('detached child disabled')
    args=sys.argv[sys.argv.index('--')+1:]
    need(len(args)==3,'expected fixed phase/job-dir/nonce')
    phase,job,nonce=args
    digest=run(phase,job,nonce)
    print('BEAUTIFY_CHILD_RECEIPT_SHA256',digest,flush=True)
