"""Linux-only fixed-fixture cold broker host helper — detached product draft.

No arbitrary archive, main worker, save, network, UI, HTTP, or public entry.
Only a trusted server launcher may invoke this file. It pins the previously
qualified official runtime, the two native leaf sources, a service-private
single-file read-only clone, and exact sealed BPF. It verifies actual canary
mounts before a host may attest a lease. Native stock output is forwarded only
from a reaped, normal child and verified transport; no result is synthesized.
Known-fixture qualification only; no deployment readiness claim.
"""
from __future__ import annotations
import ctypes,errno,fcntl,hashlib,json,os,posixpath,re,selectors,signal,stat,subprocess,sys,time
from ctypes import c_int,c_uint32,c_void_p,c_char_p
from pathlib import Path

BWRAP=Path('/usr/bin/bwrap')
SECCOMP=Path('/usr/lib/x86_64-linux-gnu/libseccomp.so.2.6.0')
PYTHON=Path('/usr/bin/python3.13')
RUNTIME=None  # set only from the trusted service launch descriptor below
BINARY_SHA='f2def588f8a4e0e1c3f01216ea705779ea4a033d96714e6e9b6e1d86f8651998'
ARCHIVE_SHA='18fe27e9d8b3455bb2759879123c91e7771fb198cf7d8267d4ce8a7df72cba06'
ARCHIVE_BYTES=97177
SYSTEM_PINS={
 BWRAP:'573236e5328ac2ebb08f59ae3a9805b4f8d12bdef14be8af4450d5463294985f',
 SECCOMP:'c851a2378b4ef3a42ada5f8ff1604ad38f6bbcafa2aeea3f6680160d628c2f27',
 PYTHON:'889c603f0d17cb54060951bcf4c4f9b8c9ebd9e52b392c70209bbb9755d797d9',
}
LEAF_PINS={
 'cold_selection_contract.py':'124fff0a076b45cf2544f68af17b917d43d7e174101953d83c224ffdc2af923c',
 'cold_selection_native.py':'6ca604d38a3fa12883059657a3dc7bf47feeb580038c6c0ab48c4f69d89ee8f3',
}
BROKER_FRAME='UI30_LINUX_BROKER_V1:'
BROKER_RESULT='UI30_LINUX_BROKER_RESULT_V1'
QUALIFICATION_SCOPE='FIXED_OFFICIAL53_FIXTURE_QUALIFICATION_ONLY'
MAX_INPUT=16*1024
MAX_STDOUT=32*1024*1024+4096
MAX_STDERR=64*1024
CANARY_STDOUT=16*1024
CANARY_BYTES=b'PRIVATE_SYNTHETIC_CANARY_ONLY'
ABORTED=False
FILTER_SHA='434bbd98dee1b2a85b71a552b7a7977049382b819ef59f6c247f32d894f677c3'


RUNTIME_TREE_SHA='d05737ee6525b729d226bb30f9028c746cd48aa0f221858c2ed7b622184d905d'


RUNTIME_ROWS=6995


DENIED=('socket','socketpair','connect','bind','listen','accept','accept4',
        'sendto','sendmsg','sendmmsg','recvfrom','recvmsg','recvmmsg','shutdown',
        'getsockname','getpeername','setsockopt','getsockopt','io_uring_setup',
        'io_uring_enter','io_uring_register','bpf','ptrace','process_vm_readv',
        'process_vm_writev','mount','umount2','unshare','setns','open_by_handle_at',
        'name_to_handle_at','kexec_load','kexec_file_load')


INNER_ARCHIVE='/job/immutable.blend'


INNER_LEAF='/leaf/cold_selection_native.py'


INNER_CONTRACT='/leaf/cold_selection_contract.py'


INNER_RUNTIME='/blender/blender'


ENV_BASE={
 'PATH':'/usr/bin','LANG':'C.UTF-8','LC_ALL':'C.UTF-8','HOME':'/tmp/home',
 'TMPDIR':'/tmp/tmp','XDG_CACHE_HOME':'/tmp/cache','XDG_CONFIG_HOME':'/tmp/config',
 'XDG_DATA_HOME':'/tmp/data','BLENDER_USER_CONFIG':'/tmp/blender-config',
 'BLENDER_USER_SCRIPTS':'/tmp/scripts','PYTHONDONTWRITEBYTECODE':'1',
 # Exact OpenAL Soft1.23.1 source hypothesis: restrict early enumeration to
 # its built-in null backend, not PulseAudio/other external backend candidates.
 # Not proven causal. This adds no socket, filesystem, capability or CLI access.
 'ALSOFT_DRIVERS':'null',
}


TMP_DIRS=('home','tmp','cache','config','data','blender-config','scripts')


HOST_ENV={'PATH':'/usr/bin','LANG':'C.UTF-8','LC_ALL':'C.UTF-8'}


LEAF_NAMES=('cold_selection_contract.py','cold_selection_native.py')


PROTOCOL='UI30_COLD_SELECTION_V1'


def need(ok,why):
    if not ok:raise AssertionError(why)


def H(p):
    h=hashlib.sha256()
    with p.open('rb')as f:
        for b in iter(lambda:f.read(1024*1024),b''):h.update(b)
    return h.hexdigest()


def stamp(p):
    st=p.stat()
    return [st.st_dev,st.st_ino,st.st_mode,st.st_nlink,st.st_size,st.st_mtime_ns,st.st_ctime_ns,st.st_uid]


def runtime_manifest():
    """Bind exact extracted runtime paths, modes, bytes and internal symlinks."""
    need(RUNTIME.is_dir()and RUNTIME.resolve()==RUNTIME,'runtime path drift')
    h=hashlib.sha256();n=0;links=0
    for x in sorted(RUNTIME.rglob('*'),key=lambda x:str(x.relative_to(RUNTIME)).encode()):
        st=x.lstat();relative=x.relative_to(RUNTIME).as_posix()
        mode=stat.S_IMODE(st.st_mode)
        if x.is_symlink():
            need(x.resolve().is_relative_to(RUNTIME),'runtime symlink escapes')
            data=['symlink',os.readlink(x)];links+=1
        elif x.is_dir():data=['directory']
        elif stat.S_ISREG(st.st_mode):
            before=stamp(x);digest=H(x)
            need(before==stamp(x),'runtime file changed while hashing')
            data=['file',st.st_size,digest]
        else:raise AssertionError('unexpected runtime filesystem entry')
        h.update(json.dumps([relative,mode,*data],separators=(',',':'),ensure_ascii=False).encode()+b'\n');n+=1
    need((h.hexdigest(),n,links)==(RUNTIME_TREE_SHA,RUNTIME_ROWS,85),'runtime whole tree drift')
    return {'sha256':h.hexdigest(),'rows':n,'internalSymlinks':links}


def filter_bytes(fd):
    size=os.fstat(fd).st_size
    need(0<size<=65536,'unexpected seccomp filter length')
    v=os.pread(fd,size,0)
    need(len(v)==size and hashlib.sha256(v).hexdigest()==FILTER_SHA,
         'seccomp BPF byte pin mismatch')
    return v


def sealed_filter():
    """Pure, ephemeral file descriptor: exact prior libseccomp BPF, then seal.
    No child or namespace execution, no filesystem output."""
    lib=ctypes.CDLL(str(SECCOMP),use_errno=True)
    lib.seccomp_init.argtypes=[c_uint32];lib.seccomp_init.restype=c_void_p
    lib.seccomp_syscall_resolve_name.argtypes=[c_char_p];lib.seccomp_syscall_resolve_name.restype=c_int
    lib.seccomp_rule_add.argtypes=[c_void_p,c_uint32,c_int,ctypes.c_uint];lib.seccomp_rule_add.restype=c_int
    lib.seccomp_export_bpf.argtypes=[c_void_p,c_int];lib.seccomp_export_bpf.restype=c_int
    lib.seccomp_release.argtypes=[c_void_p]
    ctx=lib.seccomp_init(0x7fff0000)
    need(bool(ctx),'seccomp init failed')
    fd=None
    try:
        nrs={n:lib.seccomp_syscall_resolve_name(n.encode())for n in DENIED}
        need(all(nr>=0 for nr in nrs.values())and len(set(nrs.values()))==len(DENIED),
             'unknown/aliased syscall resolution')
        for n,nr in nrs.items():
            need(lib.seccomp_rule_add(ctx,0x00050000|errno.EPERM,nr,0)==0,
                 'seccomp rule failure '+n)
        fd=os.memfd_create('ui30-broker-bpf',os.MFD_CLOEXEC|os.MFD_ALLOW_SEALING)
        need(lib.seccomp_export_bpf(ctx,fd)==0,'BPF export failed')
        filter_bytes(fd)
        seals=fcntl.F_SEAL_WRITE|fcntl.F_SEAL_GROW|fcntl.F_SEAL_SHRINK|fcntl.F_SEAL_SEAL
        fcntl.fcntl(fd,fcntl.F_ADD_SEALS,seals)
        need(fcntl.fcntl(fd,fcntl.F_GET_SEALS)&seals==seals,'filter not sealed')
        os.lseek(fd,0,os.SEEK_SET);return fd
    except BaseException:
        if fd is not None:os.close(fd)
        raise
    finally:lib.seccomp_release(ctx)


def env_for(nonce,archive_sha):
    need(re.fullmatch('[0-9a-f]{32}',nonce) is not None and
         re.fullmatch('[0-9a-f]{64}',archive_sha) is not None,'bad private env identity')
    return dict(ENV_BASE,MODELER_UI30_COLD_CHILD='1',
                MODELER_UI30_COLD_ARCHIVE=INNER_ARCHIVE,
                MODELER_UI30_COLD_ARCHIVE_SHA256=archive_sha,
                MODELER_UI30_COLD_NONCE=nonce)


def broker_prefix(clone_dir,leaf_dir,fd,env):
    """Same mounts and filter for CANARY, OBSERVE, ACT. No caller paths inside
    child except the two service-generated RO copy directories and fixed runtime."""
    need(clone_dir.is_absolute()and leaf_dir.is_absolute()and clone_dir!=leaf_dir
         and type(fd)is int and fd>=3,'broker path/fd shape')
    need(set(env)==set(ENV_BASE)|{'MODELER_UI30_COLD_CHILD','MODELER_UI30_COLD_ARCHIVE',
         'MODELER_UI30_COLD_ARCHIVE_SHA256','MODELER_UI30_COLD_NONCE'}and
         all(env[k]==v for k,v in ENV_BASE.items())and env['MODELER_UI30_COLD_CHILD']=='1'
         and env['MODELER_UI30_COLD_ARCHIVE']==INNER_ARCHIVE,'broker env shape')
    # No --unshare-net fallback. In this executor the namespace operation
    # itself was unavailable. The exact pinned filter denies all socket
    # creation and listed network / namespace / escape syscalls, and no
    # socket descriptor is inherited. This is tested again by the canary.
    c=[str(BWRAP),'--unshare-user','--unshare-pid','--unshare-ipc','--unshare-uts',
       '--disable-userns','--die-with-parent','--new-session','--cap-drop','ALL',
       '--clearenv','--ro-bind','/usr','/usr','--ro-bind','/lib','/lib',
       '--ro-bind','/lib64','/lib64','--ro-bind',str(RUNTIME),'/blender',
       '--ro-bind',str(clone_dir),'/job','--ro-bind',str(leaf_dir),'/leaf',
       '--proc','/proc','--dev','/dev','--tmpfs','/tmp']
    for d in TMP_DIRS:c+=['--dir','/tmp/'+d]
    for k,v in sorted(env.items()):c+=['--setenv',k,v]
    return c+['--chdir','/job','--seccomp',str(fd),'--']


def native_tail():
    # Only frozen leaf command. Script execution disabled on file load;
    # absolute trusted leaf-only bootstrap path, independent of request.
    return [INNER_RUNTIME,'-b','-t','2','--factory-startup','-Y',
            '--python-exit-code','23',INNER_ARCHIVE,'--python-expr',
            "import sys; sys.path.insert(0,'/leaf')",'--python',INNER_LEAF]


CANARY_SCRIPT=r"""
import errno, hashlib, json, os, pathlib, socket, stat
def sha(p):
 h=hashlib.sha256()
 with open(p,'rb') as f:
  for b in iter(lambda:f.read(1024*1024),b''):h.update(b)
 return h.hexdigest()
def denied(fn):
 try:
  value=fn()
 except OSError as e:return {'denied':True,'errno':e.errno}
 if isinstance(value,int):os.close(value)
 elif isinstance(value,tuple):
  for x in value:x.close()
 elif hasattr(value,'close'):value.close()
 return {'denied':False}
def meta(p):
 s=os.stat(p)
 return [stat.S_IMODE(s.st_mode),s.st_nlink,s.st_size,s.st_uid]
# Local prerequisite prevents even attempting O_CREAT if the expected mounts
# are not uniquely RO. Host independently parses the entire actual mountinfo.
mountinfo=open('/proc/self/mountinfo',encoding='utf-8').read()
def local_ro(text):
 try:
  rows=[]
  for line in text.splitlines():
   f=line.split(' ');sep=f.index('-',6)
   if len(f)<10 or sep<6 or len(f)!=sep+4:return False
   if f[3].startswith('//')or f[4].startswith('//'):return False
   rows.append((f[4],f[5].split(',')))
  for path in ('/job','/leaf','/blender'):
   exact=[opts for p,opts in rows if p==path]
   if len(exact)!=1 or exact[0].count('ro')!=1 or 'rw' in exact[0]:return False
   if any(p.startswith(path+'/')for p,_ in rows):return False
  return True
 except (ValueError,IndexError):return False
local_mounts_readonly=local_ro(mountinfo)
def sibling_new(path):
 if not local_mounts_readonly:
  return {'denied':False,'skipped':'readonly-mount-prerequisite'}
 return denied(lambda:os.open(path,os.O_WRONLY|os.O_CREAT|os.O_EXCL,0o600))
checks={
 'mountInfo':mountinfo,
 'localMountsReadOnly':local_mounts_readonly,
 'openAlDrivers':os.environ.get('ALSOFT_DRIVERS'),
 'archiveSHA256':sha('/job/immutable.blend'),
 'leafSHA256':sha('/leaf/cold_selection_native.py'),
 'contractSHA256':sha('/leaf/cold_selection_contract.py'),
 'runtimeBinarySHA256':sha('/blender/blender'),
 'jobEntries':sorted(os.listdir('/job')),
 'leafEntries':sorted(os.listdir('/leaf')),
 'jobMode':stat.S_IMODE(os.stat('/job').st_mode),
 'leafMode':stat.S_IMODE(os.stat('/leaf').st_mode),
 'archiveMeta':meta('/job/immutable.blend'),
 'leafMeta':meta('/leaf/cold_selection_native.py'),
 'archiveWrite':denied(lambda:os.open('/job/immutable.blend',os.O_WRONLY)),
 'leafWrite':denied(lambda:os.open('/leaf/cold_selection_native.py',os.O_WRONLY)),
 'runtimeWrite':denied(lambda:os.open('/blender/blender',os.O_WRONLY)),
 'sourceSiblingNew':sibling_new('/job/must-not-create'),
 'leafSiblingNew':sibling_new('/leaf/must-not-create'),
 'runtimeSiblingNew':sibling_new('/blender/must-not-create'),
 'unmountedCanary':denied(lambda:os.open(CANARY,os.O_RDONLY)),
 'ipv4Socket':denied(lambda:socket.socket(socket.AF_INET,socket.SOCK_STREAM)),
 'ipv6Socket':denied(lambda:socket.socket(socket.AF_INET6,socket.SOCK_STREAM)),
 'unixSocket':denied(lambda:socket.socket(socket.AF_UNIX,socket.SOCK_STREAM)),
 'socketPair':denied(socket.socketpair),
 'homeVisible':os.path.exists('/home/agent'),
 'workspaceVisible':os.path.exists('/workspace/scratch'),
 'tmpWritable':False,
 'uid':os.getuid(),
 'fds':{},
 'procStatus':{},
}
with open('/tmp/only-child-test','xb')as f:
 checks['tmpWritable']=f.write(b'private test')==12
for name in os.listdir('/proc/self/fd'):
 try: checks['fds'][name]=os.readlink('/proc/self/fd/'+name)
 except FileNotFoundError:pass
for line in open('/proc/self/status'):
 k,sep,v=line.partition(':')
 if sep and k in ('CapEff','NoNewPrivs','Seccomp'):checks['procStatus'][k]=v.strip()
print(json.dumps(checks,sort_keys=True))
"""


def canary_tail(canary):
    need(canary.is_absolute(),'canary path must be absolute')
    return [str(PYTHON),'-I','-B','-c','CANARY='+repr(str(canary))+'\n'+CANARY_SCRIPT]


def mount_path(field):
    """Decode Linux mountinfo's documented octal escape sequences only.
    A forged path or malformed escape must not bypass nested-mount detection.
    """
    need(type(field)is str and bool(field),'empty mount path')
    known={'040':' ','011':chr(9),'012':chr(10),'134':chr(92)}
    out='';i=0
    while i<len(field):
        if field[i]==chr(92):
            need(i+4<=len(field)and field[i+1:i+4]in known,'invalid mountinfo escape')
            out+=known[field[i+1:i+4]];i+=4
        else:out+=field[i];i+=1
    need(out.startswith('/')and not out.startswith('//')and '\x00'not in out and posixpath.normpath(out)==out,
         'noncanonical mountpoint')
    return out


def readonly_mounts(raw):
    """Actual per-mount flags, unique mounts, no submount shadowing.
    A bind mount can have a writable superblock and readonly per-mount flag;
    the latter is what Linux enforces for this namespace view.
    """
    need(type(raw)is str and 0<len(raw)<=65536 and raw.endswith('\n'),
         'mountinfo text missing/overbudget/truncated')
    rows=[];seen=set()
    for line in raw.splitlines():
        f=line.split(' ')
        need(all(f)and len(f)>=10 and f.count('-')==1,'mountinfo fields malformed')
        sep=f.index('-')
        need(sep>=6 and len(f)==sep+4,'mountinfo separator malformed')
        need(re.fullmatch('[1-9][0-9]*',f[0])is not None and
             re.fullmatch('[1-9][0-9]*',f[1])is not None and
             re.fullmatch('[0-9]+:[0-9]+',f[2])is not None and f[0]not in seen,
             'mountinfo ID/device malformed or duplicate')
        seen.add(f[0])
        # Validate root/path escapes as well as the actual mountpoint.
        mount_path(f[3]);point=mount_path(f[4]);opts=f[5].split(',')
        need(all(opts)and len(opts)==len(set(opts))and
             sum(x in opts for x in ('ro','rw'))==1,'mountinfo readonly flags malformed')
        rows.append({'id':f[0],'point':point,'flags':opts,'fs':f[sep+1]})
    witness={}
    for target in ('/job','/leaf','/blender'):
        exact=[x for x in rows if x['point']==target]
        need(len(exact)==1,'mountinfo required unique exact mount '+target)
        row=exact[0]
        need('ro'in row['flags']and 'rw'not in row['flags'],'mountinfo not readonly '+target)
        # Stronger than refusing a conflicting nested RW mount: the fixed
        # broker expects no nested mount at all under these exact directories.
        need(not any(x['point'].startswith(target+'/')for x in rows),
             'mountinfo unexpected nested mount '+target)
        witness[target]=row
    return witness


def check_ro_canary(v):
    mounts=readonly_mounts(v['mountInfo'])
    need(v['localMountsReadOnly']is True,'local canary readonly prerequisite absent')
    # Existing 0400 files can be refused by DAC before mount RO is consulted.
    # EACCES is accepted ONLY with independent actual mountinfo RO AND all
    # three O_CREAT sibling denials (EROFS). Never accept a writable mount.
    for k in ('archiveWrite','leafWrite'):
        d=v[k]
        need(type(d)is dict and set(d)=={'denied','errno'}and d['denied']is True
             and type(d['errno'])is int and d['errno']in (errno.EACCES,errno.EROFS),
             'canary existing readonly file denial differs '+k)
    for k in ('runtimeWrite','sourceSiblingNew','leafSiblingNew','runtimeSiblingNew'):
        need(v[k]=={'denied':True,'errno':errno.EROFS},'canary readonly mount denial differs '+k)
    return mounts


def check_canary(v,base,clone,leaf_copies):
    need(type(v)is dict and set(v)=={'archiveSHA256','leafSHA256','contractSHA256',
        'runtimeBinarySHA256','jobEntries','leafEntries','jobMode','leafMode',
        'archiveMeta','leafMeta','archiveWrite','leafWrite','runtimeWrite',
        'sourceSiblingNew','leafSiblingNew','runtimeSiblingNew','mountInfo','localMountsReadOnly','openAlDrivers',
        'unmountedCanary','ipv4Socket','ipv6Socket','unixSocket',
        'socketPair','homeVisible','workspaceVisible','tmpWritable','uid','fds','procStatus'},
        'canary exact schema')
    need(v['archiveSHA256']==base['ARCHIVE_SHA']and
         v['leafSHA256']==H(leaf_copies[LEAF_NAMES[1]])and
         v['contractSHA256']==H(leaf_copies[LEAF_NAMES[0]])and
         v['runtimeBinarySHA256']==H(base['BINARY']),'canary allowed bytes differ')
    need(v['jobEntries']==['immutable.blend']and v['leafEntries']==list(LEAF_NAMES)
         and v['jobMode']==v['leafMode']==0o700,'canary mount contents/modes differ')
    for key,p in [('archiveMeta',clone),('leafMeta',leaf_copies[LEAF_NAMES[1]])]:
        s=p.stat()
        need(v[key]==[0o400,1,s.st_size,s.st_uid],'canary mounted file metadata differs')
    check_ro_canary(v)
    need(v['openAlDrivers']=='null','canary fixed OpenAL env differs')
    need(v['unmountedCanary']=={'denied':True,'errno':errno.ENOENT},'unmounted synthetic canary accessible')
    for k in ('ipv4Socket','ipv6Socket','unixSocket','socketPair'):
        need(v[k]=={'denied':True,'errno':errno.EPERM},'network/socket syscall denial differs '+k)
    need(v['homeVisible']is False and v['workspaceVisible']is False and
         v['tmpWritable']is True and v['uid']==os.getuid(),'canary isolated environment differs')
    need(type(v['fds'])is dict and set(v['fds'])=={'0','1','2'}and
         not any(x.startswith('socket:')for x in v['fds'].values()),'unexpected inherited fd/socket')
    ps=v['procStatus']
    need(set(ps)=={'CapEff','NoNewPrivs','Seccomp'}and int(ps['CapEff'],16)==0
         and ps['NoNewPrivs']=='1'and ps['Seccomp']=='2','canary cap/seccomp status differs')


# Service-owned launch descriptor. Never taken from native/web request.
LAUNCH_KEYS={'MODELER_UI30_BROKER_SCOPE','MODELER_UI30_BROKER_MODE',
 'MODELER_UI30_BROKER_NONCE','MODELER_UI30_BROKER_RUNTIME',
 'MODELER_UI30_BROKER_PRIVATE_ROOT','MODELER_UI30_BROKER_LEASE'}
CANARY_REQUEST={'protocol':'UI30_BROKER_CANARY_V1'}
REQ_KEYS={'protocol','role','requestId','operationId','sourceSha256','seed','action'}

def cancelled(signum,frame):
    global ABORTED
    ABORTED=True

def eq(a,b):
    return json.dumps(a,sort_keys=True,separators=(',',':'),allow_nan=False)==json.dumps(b,sort_keys=True,separators=(',',':'),allow_nan=False)

def strict_json(raw,max_bytes):
    need(type(raw)is bytes and 0<len(raw)<=max_bytes,'bounded JSON')
    def unique(pairs):
        result={}
        for k,v in pairs:
            need(type(k)is str and k not in result and k not in ('__proto__','constructor','prototype'),'duplicate or unsafe JSON key')
            result[k]=v
        return result
    return json.loads(raw.decode('utf-8','strict'),object_pairs_hook=unique,
        parse_constant=lambda _:(_ for _ in ()).throw(AssertionError('invalid JSON number')))

def known_request(raw,mode,nonce):
    need(raw.endswith(b'\n')and b'\n'not in raw[:-1] and len(raw)<=MAX_INPUT,
         'one bounded private request line')
    req=strict_json(raw[:-1],MAX_INPUT)
    if mode=='CANARY':
        need(eq(req,CANARY_REQUEST),'canary request not exact')
        return req
    need(mode=='NATIVE'and type(req)is dict and set(req)==REQ_KEYS
         and req['protocol']==PROTOCOL and req['role']in ('OBSERVE','ACT')
         and req['sourceSha256']==ARCHIVE_SHA and req['action']=='SELECT'
         and eq(req['seed'],{'selectedIds':['A'],'activeId':'A'}),
         'not the qualified fixed fixture request')
    ids=[req['requestId'],req['operationId'],nonce]
    need(all(type(x)is str and re.fullmatch('[0-9a-f]{32}',x) for x in ids)
         and len(set(ids))==3,'private request identity mismatch')
    return req

def secure_directory(p):
    need(p.is_absolute()and p.resolve()==p and not p.is_symlink(),'private directory path')
    st=p.lstat()
    need(stat.S_ISDIR(st.st_mode)and stat.S_IMODE(st.st_mode)==0o700
         and st.st_uid==os.getuid(),'private directory metadata')
    return p

def secure_file(p,want_sha,want_size=None):
    need(p.is_absolute()and p.resolve()==p and not p.is_symlink(),'private file path')
    st=p.lstat()
    need(stat.S_ISREG(st.st_mode)and stat.S_IMODE(st.st_mode)==0o400
         and st.st_nlink==1 and st.st_uid==os.getuid()and 0<st.st_size<=16*1024*1024
         and (want_size is None or st.st_size==want_size),'private file metadata')
    before=stamp(p)
    fd=os.open(p,os.O_RDONLY|os.O_NOFOLLOW|os.O_CLOEXEC)
    try:
        opened=os.fstat(fd)
        need([opened.st_dev,opened.st_ino,opened.st_mode,opened.st_nlink,opened.st_size,
              opened.st_mtime_ns,opened.st_ctime_ns,opened.st_uid]==before,'private fd drift')
        h=hashlib.sha256()
        while True:
            b=os.read(fd,1024*1024)
            if not b:break
            h.update(b)
        opened=os.fstat(fd)
        need([opened.st_dev,opened.st_ino,opened.st_mode,opened.st_nlink,opened.st_size,
              opened.st_mtime_ns,opened.st_ctime_ns,opened.st_uid]==before,'private fd drift')
    finally:os.close(fd)
    need(before==stamp(p)and h.hexdigest()==want_sha,'private bytes changed')
    return {'stamp':before,'sha256':want_sha}

def lease_pin(lease):
    need(sorted(p.name for p in lease.iterdir())==['benign-unmounted-canary.bin','clone','leaf-copy'],
         'unexpected private lease files')
    clone_dir=secure_directory(lease/'clone');leaf_dir=secure_directory(lease/'leaf-copy')
    need(sorted(p.name for p in clone_dir.iterdir())==['immutable.blend']and
         sorted(p.name for p in leaf_dir.iterdir())==list(LEAF_NAMES),'unexpected child mount file')
    clone=clone_dir/'immutable.blend';leaf_copies={n:leaf_dir/n for n in LEAF_NAMES}
    synthetic=lease/'benign-unmounted-canary.bin'
    pins={'archive':secure_file(clone,ARCHIVE_SHA,ARCHIVE_BYTES),
          'unmountedCanary':secure_file(synthetic,hashlib.sha256(CANARY_BYTES).hexdigest(),len(CANARY_BYTES))}
    for n in LEAF_NAMES:pins[n]=secure_file(leaf_copies[n],LEAF_PINS[n])
    return clone_dir,leaf_dir,clone,leaf_copies,synthetic,pins

def launch_descriptor():
    global RUNTIME
    need(Path(sys.executable).resolve()==PYTHON and sys.platform=='linux' and os.getuid()!=0,
         'exact nonroot Linux pinned interpreter required')
    need(set(os.environ)==set(HOST_ENV)|LAUNCH_KEYS and
         all(os.environ[k]==v for k,v in HOST_ENV.items())and
         os.environ['MODELER_UI30_BROKER_SCOPE']==QUALIFICATION_SCOPE,
         'untrusted/extra launch environment')
    mode=os.environ['MODELER_UI30_BROKER_MODE'];nonce=os.environ['MODELER_UI30_BROKER_NONCE']
    need(mode in ('CANARY','NATIVE')and re.fullmatch('[0-9a-f]{32}',nonce),'launch descriptor mode/nonce')
    for p,want in SYSTEM_PINS.items():need(p.is_file()and H(p)==want,'deployment binary pin')
    need(Path('/usr/lib/x86_64-linux-gnu/libseccomp.so.2').resolve()==SECCOMP and
         Path('/usr/bin/python3').resolve()==PYTHON,'deployment system alias drift')
    RUNTIME=Path(os.environ['MODELER_UI30_BROKER_RUNTIME'])
    need(RUNTIME.is_absolute()and RUNTIME.resolve()==RUNTIME and
         (RUNTIME/'blender').is_file()and H(RUNTIME/'blender')==BINARY_SHA,
         'pinned official runtime path')
    private_root=secure_directory(Path(os.environ['MODELER_UI30_BROKER_PRIVATE_ROOT']))
    lease=secure_directory(Path(os.environ['MODELER_UI30_BROKER_LEASE']))
    need(lease.parent==private_root and re.fullmatch('ui30-cold-[A-Za-z0-9]{6}',lease.name)
         and not private_root.is_relative_to(RUNTIME)and not RUNTIME.is_relative_to(private_root),
         'lease is not service-owned private directory')
    return mode,nonce,lease

def bounded_child(argv,fd,raw,max_stdout,timeout):
    """Only exact bwrap child. Bounded pipes, parent-group termination on
    timeout/abort/overflow; never report reaped without outer wait and both EOF.
    Child --die-with-parent + PID namespace additionally constrains descendants.
    """
    need(not ABORTED,'helper cancelled before spawn')
    os.lseek(fd,0,os.SEEK_SET);filter_bytes(fd)
    p=None;sel=selectors.DefaultSelector();out=bytearray();err=bytearray()
    eof=set();start=time.monotonic();kill_at=None;failed=False
    def terminate():
        nonlocal kill_at,failed
        failed=True
        if kill_at is None:
            kill_at=time.monotonic()
            if p is not None and p.poll() is None:
                try:os.killpg(p.pid,signal.SIGKILL)
                except ProcessLookupError:pass
    try:
        # No shell or host fd inheritance except sealed filter; caller cannot
        # select executable, cwd, path, action or any environment.
        p=subprocess.Popen(argv,stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.PIPE,
            env=HOST_ENV,cwd='/',pass_fds=(fd,),close_fds=True,start_new_session=True)
        try:
            # Actual fixed requests are <4096 bytes, below one pipe page.
            need(len(raw)<4096,'unexpected child request size')
            if raw:p.stdin.write(raw);p.stdin.flush()
            p.stdin.close()
        except (BrokenPipeError,OSError):terminate()
        for pipe,name in ((p.stdout,'stdout'),(p.stderr,'stderr')):
            os.set_blocking(pipe.fileno(),False);sel.register(pipe,selectors.EVENT_READ,name)
        while len(eof)<2 or p.poll() is None:
            now=time.monotonic()
            if ABORTED or now-start>=timeout:terminate()
            if kill_at is not None and now-kill_at>=5:break
            for key,_ in sel.select(0.05):
                try:b=os.read(key.fd,65536)
                except BlockingIOError:continue
                if not b:
                    eof.add(key.data);sel.unregister(key.fileobj);continue
                dst,cap=(out,max_stdout)if key.data=='stdout'else(err,MAX_STDERR)
                if len(dst)+len(b)>cap:
                    terminate()
                    # Drain, but never retain overbudget bytes.
                    continue
                if not failed:dst.extend(b)
        return {'reaped':p.poll()is not None and len(eof)==2,
            'returncode':p.returncode,'failed':failed or ABORTED,
            'stdout':bytes(out),'stderr':bytes(err)}
    finally:
        if p is not None and p.poll() is None:terminate()
        if p is not None:
            try:p.wait(timeout=5)
            except subprocess.TimeoutExpired:pass
            for pipe in (p.stdin,p.stdout,p.stderr):
                try:pipe.close()
                except OSError:pass
        sel.close();filter_bytes(fd)

def native_response(raw,nonce,req):
    need(len(raw)<=MAX_STDOUT,'native output budget')
    prefix=(PROTOCOL+':'+nonce+':').encode()
    frames=[x for x in raw.splitlines()if x.startswith((PROTOCOL+':').encode())]
    need(len(frames)==1 and frames[0].startswith(prefix),'native frame identity')
    r=strict_json(frames[0][len(prefix):],MAX_STDOUT)
    fields={'protocol','role','requestId','operationId','sourceSha256','runtime','buildHash',
      'action','seed','block','seedWrites','nativeDispatch','nativeStatus','archiveWritten','before','seeded','after'}
    need(type(r)is dict and set(r)==fields and all(eq(r[k],v)for k,v in req.items())
         and eq(r['runtime'],[5,3,1])and r['buildHash']=='6dba84d904e6'
         and r['block']is None and r['archiveWritten']is False,'native fixed response identity/refusal')
    need(type(r['seedWrites'])is int and type(r['nativeDispatch'])is int,'native counters malformed')
    def a(row):
        n=row['native']
        need(eq(n['all'],['A','B','C'])and n['active']=='A','fixed native domain differs')
        return n['selected']
    need(eq(a(r['before']),['A']),'fixed native baseline selected differs')
    if req['role']=='OBSERVE':
        need(r['seedWrites']==r['nativeDispatch']==0 and r['nativeStatus']is None
             and r['seeded']is None and eq(r['before'],r['after']),'observe changed native state')
    else:
        need(r['seedWrites']==4 and r['nativeDispatch']==1 and r['nativeStatus']=='FINISHED'
             and eq(r['before'],r['seeded'])and eq(a(r['after']),['A','B','C']),
             'actual fixed native stock result differs')
    # Full raw/public/project correlation belongs to independent server
    # validateNativeObserve/validateNativePair, not this launch helper.
    return r

def terminal(nonce,role,status,reaped,receipt=None):
    return {'schema':BROKER_RESULT,'nonce':nonce,'role':role,'status':status,
            'reaped':reaped,'receipt':receipt}

def main():
    signal.signal(signal.SIGTERM,cancelled);signal.signal(signal.SIGINT,cancelled)
    nonce=os.environ.get('MODELER_UI30_BROKER_NONCE','')
    need(re.fullmatch('[0-9a-f]{32}',nonce),'invalid helper nonce')
    role='UNKNOWN';outer_reaped=True;verified_after=False;receipt=None;status='REFUSED';fd=None
    try:
        mode,nonce,lease=launch_descriptor()
        # Known private descriptor, single bounded JSON line and no arbitrary op.
        raw=sys.stdin.buffer.read(MAX_INPUT+1);req=known_request(raw,mode,nonce)
        role='CANARY'if mode=='CANARY'else req['role']
        clone_dir,leaf_dir,clone,leaf_copies,synthetic,before=lease_pin(lease)
        rt=runtime_manifest();fd=sealed_filter()
        env=env_for(nonce,ARCHIVE_SHA)
        tail=canary_tail(synthetic)if mode=='CANARY'else native_tail()
        argv=broker_prefix(clone_dir,leaf_dir,fd,env)+tail
        # Until the result proves actual outer reap/EOF, ownership uncertain.
        outer_reaped=False
        outcome=bounded_child(argv,fd,b''if mode=='CANARY'else raw,
            CANARY_STDOUT if mode=='CANARY'else MAX_STDOUT,
            30 if mode=='CANARY'else 120)
        outer_reaped=outcome['reaped']
        need(lease_pin(lease)[-1]==before and runtime_manifest()==rt and
             all(H(p)==v for p,v in SYSTEM_PINS.items()),'post-child source/runtime pin drift')
        verified_after=True
        need(outer_reaped and not outcome['failed']and outcome['returncode']==0 and not ABORTED,
             'isolated child not normal/reaped')
        if mode=='CANARY':
            receipt=strict_json(outcome['stdout'],CANARY_STDOUT)
            check_canary(receipt,{'ARCHIVE_SHA':ARCHIVE_SHA,'BINARY':RUNTIME/'blender'},clone,leaf_copies)
        else:
            receipt=native_response(outcome['stdout'],nonce,req)
        status='OK'
    except BaseException:
        # Never pass native/log/host paths from the isolated worker on error.
        # If no launch occurred, still conservatively quarantine unless the
        # exact private pin was reverified; no silent cleanup on ambiguity.
        receipt=None;status='REFUSED'
    finally:
        if fd is not None:os.close(fd)
    reaped=outer_reaped and verified_after
    if status!='OK':receipt=None
    if ABORTED:status='REFUSED';receipt=None
    body=json.dumps(terminal(nonce,role,status,reaped,receipt),sort_keys=True,separators=(',',':'),allow_nan=False)
    need(len(body.encode('utf-8'))<=MAX_STDOUT,'broker result overbudget')
    print(BROKER_FRAME+nonce+':'+body,flush=True)

if __name__=='__main__':main()
