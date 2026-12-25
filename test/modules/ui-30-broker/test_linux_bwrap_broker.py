"""Pure source, framing, exact fixture and mount validation; no child launch."""
import ast,copy,hashlib,json,os,runpy,unittest
from pathlib import Path

SRC=Path(__file__).resolve().parents[3]/'server/modules/ui-30-broker/linux_bwrap_broker.py'
R=runpy.run_path(str(SRC));NONCE='1'*32
def request(role='OBSERVE'):
    return {'protocol':R['PROTOCOL'],'role':role,'requestId':'2'*32,'operationId':'3'*32,
        'sourceSha256':R['ARCHIVE_SHA'],'seed':{'selectedIds':['A'],'activeId':'A'},'action':'SELECT'}
def raw(v):return (json.dumps(v,sort_keys=True)+'\n').encode()
def fixture_row(selected):
    return {'native':{'all':['A','B','C'],'selected':selected,'active':'A'}}
def receipt(role):
    req=request(role)
    return {**req,'runtime':[5,3,1],'buildHash':'6dba84d904e6','block':None,
        'seedWrites':0 if role=='OBSERVE'else 4,'nativeDispatch':0 if role=='OBSERVE'else 1,
        'nativeStatus':None if role=='OBSERVE'else 'FINISHED','archiveWritten':False,
        'before':fixture_row(['A']),'seeded':None if role=='OBSERVE'else fixture_row(['A']),
        'after':fixture_row(['A']if role=='OBSERVE'else ['A','B','C'])}
def frame(v,nonce=NONCE):return (R['PROTOCOL']+':'+nonce+':').encode()+raw(v)
class BrokerPureTests(unittest.TestCase):
    def test_fixed_request_and_canary(self):
        for role in ('OBSERVE','ACT'):
            self.assertEqual(R['known_request'](raw(request(role)),'NATIVE',NONCE),request(role))
        self.assertEqual(R['known_request'](raw(R['CANARY_REQUEST']),'CANARY',NONCE),R['CANARY_REQUEST'])
    def test_not_arbitrary_archive_or_seed_action(self):
        cases=[]
        for field,value in [('sourceSha256','0'*64),('action','INVERT'),('role','SAVE'),('requestId',NONCE),('seed',{'selectedIds':['B'],'activeId':'A'}),('seed',{'selectedIds':['A','B'],'activeId':'A'})]:
            x=request();x[field]=value;cases.append(x)
        for x in cases:
            with self.subTest(x=x),self.assertRaises(AssertionError):R['known_request'](raw(x),'NATIVE',NONCE)
        with self.assertRaises(AssertionError):R['known_request'](raw({'protocol':'UI30_BROKER_CANARY_V1','path':'/outside'}),'CANARY',NONCE)
    def test_framing_and_json_duplicate(self):
        for x in (raw(request())+b'\n',b'{"protocol":"a","protocol":"b"}\n',b'{"__proto__":1}\n',b'{"x":NaN}\n',b'\xff\n'):
            with self.subTest(x=x),self.assertRaises((ValueError,AssertionError)):R['known_request'](x,'NATIVE',NONCE)
    def test_fixture_actual_frame_shape_not_product_proof(self):
        for role in ('OBSERVE','ACT'):
            r=receipt(role);self.assertEqual(R['native_response'](frame(r),NONCE,request(role)),r)
    def test_bad_native_frame_cannot_publish(self):
        good=receipt('ACT')
        mutations=[]
        for k,v in [('nativeDispatch',0),('seedWrites',True),('nativeStatus','CANCELLED'),('archiveWritten',True),('block','NO'),('after',fixture_row(['A']))]:
            x=copy.deepcopy(good);x[k]=v;mutations.append(frame(x))
        mutations.extend([frame(good,'4'*32),frame(good)+frame(good),b'',frame(good).replace(b'"role": "ACT"',b'"role": "ACT", "role": "ACT"')])
        for x in mutations:
            with self.subTest(x=x[:60]),self.assertRaises(AssertionError):R['native_response'](x,NONCE,request('ACT'))
    def test_readonly_mount_shadowing_and_denial(self):
        rows=['101 1 0:1 / /job ro,relatime - tmpfs tmpfs rw','102 1 0:2 / /leaf ro,relatime - tmpfs tmpfs rw','103 1 0:3 / /blender ro,relatime - tmpfs tmpfs rw']
        good='\n'.join(rows)+'\n'
        self.assertEqual(set(R['readonly_mounts'](good)),{'/job','/leaf','/blender'})
        for text in (good+'104 1 0:4 / /leaf/sub rw - tmpfs tmpfs rw\n',good+'104 1 0:4 / //job/sub rw - tmpfs tmpfs rw\n',good+'104 1 0:4 / /job ro - tmpfs tmpfs rw\n',good.replace('/leaf ro,','/leaf rw,'),'\n'.join(rows[1:])+'\n'):
            with self.subTest(text=text),self.assertRaises(AssertionError):R['readonly_mounts'](text)
    def test_exact_env_and_broker_shape_without_execution(self):
        g=R['broker_prefix'].__globals__;g['RUNTIME']=Path('/trusted/runtime')
        try:
            e=R['env_for'](NONCE,R['ARCHIVE_SHA']);self.assertEqual(e['ALSOFT_DRIVERS'],'null')
            prefix=R['broker_prefix'](Path('/private/clone'),Path('/private/leaf'),11,e)
            mounts=[prefix[i+1:i+3]for i,x in enumerate(prefix)if x=='--ro-bind']
            self.assertEqual(mounts,[['/usr','/usr'],['/lib','/lib'],['/lib64','/lib64'],['/trusted/runtime','/blender'],['/private/clone','/job'],['/private/leaf','/leaf']])
            self.assertEqual(prefix[prefix.index('ALSOFT_DRIVERS')-1:prefix.index('ALSOFT_DRIVERS')+2],['--setenv','ALSOFT_DRIVERS','null'])
            self.assertIn('--disable-userns',prefix);self.assertIn('--cap-drop',prefix);self.assertIn('--seccomp',prefix);self.assertNotIn('--share-net',prefix)
            for bad in ('pulse','null,',''):
                with self.assertRaises(AssertionError):R['broker_prefix'](Path('/private/clone'),Path('/private/leaf'),11,dict(e,ALSOFT_DRIVERS=bad))
            self.assertEqual(R['native_tail'](),['/blender/blender','-b','-t','2','--factory-startup','-Y','--python-exit-code','23','/job/immutable.blend','--python-expr',"import sys; sys.path.insert(0,'/leaf')",'--python','/leaf/cold_selection_native.py'])
        finally:g['RUNTIME']=None
    def test_no_recovery_or_main_dependency_and_no_shell(self):
        t=SRC.read_text();tree=ast.parse(t)
        self.assertNotIn('recovery/new-resume',t);self.assertNotIn('import bpy',t)
        self.assertEqual(sum(isinstance(n,ast.Attribute)and isinstance(n.value,ast.Name)and n.value.id=='subprocess'and n.attr=='Popen'for n in ast.walk(tree)),1)
        self.assertIn('pass_fds=(fd,),close_fds=True,start_new_session=True',t)
        self.assertIn("outer_reaped and verified_after",t)
        self.assertEqual(R['DENIED'],('socket','socketpair','connect','bind','listen','accept','accept4','sendto','sendmsg','sendmmsg','recvfrom','recvmsg','recvmmsg','shutdown','getsockname','getpeername','setsockopt','getsockopt','io_uring_setup','io_uring_enter','io_uring_register','bpf','ptrace','process_vm_readv','process_vm_writev','mount','umount2','unshare','setns','open_by_handle_at','name_to_handle_at','kexec_load','kexec_file_load'))
    def test_sealed_filter_only_no_child(self):
        fd=R['sealed_filter']()
        try:self.assertEqual(hashlib.sha256(R['filter_bytes'](fd)).hexdigest(),R['FILTER_SHA'])
        finally:os.close(fd)
if __name__=='__main__':unittest.main()
