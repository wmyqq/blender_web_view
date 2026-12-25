"""Pure adapter contract and native postflight order mocks only; no Blender."""
import copy,sys,types,unittest,inspect
from pathlib import Path
from unittest.mock import patch,Mock
from test_origin_to_volume_native import witness,object_for,F,REQUEST,V,leaf
import origin_to_volume_worker_adapter as a
ENV={'MODELER_ENABLE_DRAFT_ORIGIN_TO_VOLUME':'1'}

class Backend(unittest.TestCase):
    def test_gate_runtime_and_independent_actual_shell(self):
        self.assertFalse(a.enabled({}));self.assertTrue(a.enabled(ENV));self.assertFalse(a.enabled({**ENV,'MODELER_DISABLE_ORIGIN_TO_VOLUME':'1'}))
        for version,build in (((4,3,2),b'Unknown'),((5,3,1),b'6dba84d904e6')):
            with patch.object(a.identity,'runtime'),patch.dict(sys.modules,{'bpy':types.SimpleNamespace(app=types.SimpleNamespace(build_hash=build))}):
                a.runtime(None,None,version)
            with patch.object(a.identity,'runtime'),patch.dict(sys.modules,{'bpy':types.SimpleNamespace(app=types.SimpleNamespace(build_hash=b'unverified'))}):
                with self.assertRaisesRegex(ValueError,'Unsupported certified'):a.runtime(None,None,version)
        old=witness();center,new=a.local_plan(old,V)
        self.assertEqual(center,(20.,20.,6.25));self.assertEqual(a.shell_from_capture(old).family,'SQUARE_PYRAMID')
        self.assertEqual(a.shell_from_capture(new).family,'SQUARE_PYRAMID');self.assertEqual(new['world'],old['world'])
        self.assertEqual(a.math_guard.mathematical_center(a.shell_from_capture(new))[1],(0,0,0))
        self.assertEqual(a.action_block(new,V),'Volume final multiply-add rounding disagreement')
        self.assertIsNone(a.action_block(old,V))
        for mode in ('MEDIAN','BOUNDS'):
            original={'centerMode':mode,'pivot':'MEDIAN_POINT'}
            self.assertEqual(a.volume_public(original),{'centerSource':'VOLUME','pivot':'MEDIAN_POINT'})
            self.assertIn('centerMode',original)

    def test_metadata_passes_actual_version_and_healthy_centered_capture(self):
        ctx=types.SimpleNamespace(mode='OBJECT',scene=object());api=object();ob=object_for();old=witness();_,new=a.local_plan(old,V)
        for version,build in (((4,3,2),None),((5,3,1),'6dba84d904e6')):
            def strict(c,d,cmd,v):
                self.assertIs(c,ctx);self.assertIs(d,api);self.assertEqual(cmd,REQUEST);self.assertIs(v,version);return ob
            def desc(c,d,o,captured,v):
                self.assertIs(v,version);return {'native':captured,'mesh':'AMesh','count':[5,9,6],'cells':50,'protectedDigest':'a'*64,'ownershipDigest':'b'*64,'shellFamily':a.shell_from_capture(captured).family}
            p={'nativeVersion':list(version),'centerMode':'MEDIAN','pivot':'MEDIAN_POINT','flags':{},'cursor':{}}
            with patch.object(a.identity.cert,'local_id',return_value=True),patch.object(a,'runtime'),patch.object(a.typed,'scene_public',return_value=p),patch.object(a,'public_build',return_value=build),patch.object(a.leaf,'strict_context',side_effect=strict)as call,patch.object(a,'capture',side_effect=[old,new]),patch.object(a,'describe',side_effect=desc):
                t,m=a.metadata(ctx,api,ob,version);self.assertIsNone(t['block']);self.assertEqual(t['centerSource'],'VOLUME');self.assertIsNone(m['actionBlock']);self.assertEqual(m['shellFamily'],'SQUARE_PYRAMID')
                t,m=a.metadata(ctx,api,ob,version);self.assertIsNone(m['block']);self.assertEqual(m['actionBlock'],'Volume final multiply-add rounding disagreement');self.assertEqual(m['shellFamily'],'SQUARE_PYRAMID');self.assertEqual(call.call_count,2)

    def test_independent_actual_receipt_and_private_preflight_retirement(self):
        plan={'center':[20.,20.,6.25],'centerBits':F((20.,20.,6.25)),'stockTopology':None};before={**witness(),'stockTopologyPrivate':None};expected={'expected':True};ob=object();receipt={'native':{'center':[20.,20.,6.25],'actual':'native'}};state={'read':True};calls=[]
        def cb(name,value):
            def f(*args,**kwargs):calls.append(name);return copy.deepcopy(value)
            return f
        def run(data,pending=True,verify=None,save=None,env=ENV):
            context=object();api=object();snapshot=cb('snapshot',state)
            # Exact arity and real call-path ownership. A varargs mock would
            # conceal a missing env/snapshot at the native commit boundary.
            def build(c,d,name,command,version,actual_env,actual_snapshot):
                self.assertIs(c,context);self.assertIs(d,api);self.assertEqual(name,'A');self.assertEqual(command,REQUEST)
                self.assertIs(version,V);self.assertIs(actual_env,env);self.assertIs(actual_snapshot,snapshot)
                calls.append('plan');return plan,ob,before,expected
            with patch.object(a,'build_plan',autospec=True,side_effect=build),patch.object(a.leaf,'apply',side_effect=cb('native',receipt['native'])),patch.object(a,'verify_change',side_effect=verify or cb('verify',(receipt,state))),patch.object(a,'verify_snapshot',side_effect=cb('snapshot-check',None)),patch.object(a,'_pending',(plan,before,expected)if pending is True else pending):
                result=a.commit(context,api,'A',data,V,env,snapshot,save or cb('save',None),'unpublished.blend')
                self.assertIsNone(a._pending);return result
        d={'command':REQUEST,'expected':plan};self.assertEqual(run(d),{**state,'objectOriginToVolume':receipt});self.assertEqual(calls,['plan','native','snapshot','verify','snapshot-check','save','snapshot','verify','snapshot-check'])
        for pending in (None,(plan,{**before,'catalog':('replaced pointer',)},expected)):
            calls.clear()
            with self.assertRaisesRegex(ValueError,'private preflight identity'):run(d,pending=pending)
            self.assertEqual(calls,['plan'])
        for env in ({},{**ENV,'MODELER_DISABLE_ORIGIN_TO_VOLUME':'1'}):
            calls.clear()
            with self.assertRaisesRegex(ValueError,'draft disabled'):run(d,env=env)
            self.assertEqual(calls,[])
        calls.clear()
        with self.assertRaisesRegex(ValueError,'plan expired'):run({'command':REQUEST,'expected':{**plan,'center':[0.,0.,0.]}})
        self.assertEqual(calls,['plan'])
        calls.clear()
        with self.assertRaisesRegex(OSError,'save failed'):run(d,save=Mock(side_effect=OSError('save failed')))
        self.assertEqual(calls,['plan','native','snapshot','verify','snapshot-check'])
        with self.assertRaisesRegex(ValueError,'save changed'):run(d,verify=Mock(side_effect=[(receipt,state),(receipt,{'drift':True})]))

    def test_preflight_reissues_exact_env_snapshot_private_capsule_and_gateoff(self):
        context=object();api=object();snapshot=Mock();ob=object();plan={'stockTopology':None};read={'private':(b'exact',)};expected={'raw':(1,2,3)}
        def build(c,d,name,command,version,env,actual_snapshot):
            self.assertIs(c,context);self.assertIs(d,api);self.assertEqual(name,'A');self.assertEqual(command,REQUEST)
            self.assertIs(version,V);self.assertIs(env,ENV);self.assertIs(actual_snapshot,snapshot)
            return plan,ob,read,expected
        with patch.object(a,'build_plan',autospec=True,side_effect=build)as mock,patch.object(a.leaf,'apply',side_effect=AssertionError('preflight cannot dispatch')),patch.object(a,'_pending',('old',)):
            self.assertIs(a.preflight(context,api,'A',REQUEST,V,ENV,snapshot),plan)
            self.assertEqual(a._pending,(plan,read,expected));mock.assert_called_once()
            for env in ({},{**ENV,'MODELER_DISABLE_ORIGIN_TO_VOLUME':'1'}):
                with self.assertRaisesRegex(ValueError,'draft disabled'):a.preflight(context,api,'A',REQUEST,V,env,snapshot)
                self.assertIsNone(a._pending)
            self.assertEqual(mock.call_count,1)

class ActualStockProjection(unittest.TestCase):
    @staticmethod
    def fixture():
        import json
        return json.loads((Path(__file__).with_name('actual-stock-topology-replay.json')).read_text())

    @staticmethod
    def decode(raw):
        # Exact typed witness encoding of the independently captured stock
        # source, decoded only for this pure replay (never a production codec).
        import struct
        i=0
        def get():
            nonlocal i
            tag=raw[i:i+1];n=struct.unpack_from('<Q',raw,i+1)[0];i+=9
            payload=raw[i:i+n];i+=n
            if tag in (b'T',b'L',b'M'):
                count=struct.unpack('<Q',payload)[0]
                if tag==b'M':return {get():get()for _ in range(count)}
                values=[get()for _ in range(count)]
                return tuple(values) if tag==b'T'else values
            if tag==b'N':return None
            if tag==b'B':return payload==b'1'
            if tag==b'I':return int(payload)
            if tag==b'F':return struct.unpack('<f',payload)[0]
            if tag==b'D':return struct.unpack('<d',payload)[0]
            if tag==b'S':return payload.decode('utf8')
            if tag==b'Y':return payload
            raise AssertionError(tag)
        value=get();assert i==len(raw);return value

    def test_actual_stock_expected_projection_matches_native_typed_bytes_exact(self):
        import hashlib,struct
        sys.path.insert(0,str(Path(__file__).resolve().parents[3]/'server/modules/core-21-auto-smooth'))
        import auto_smooth_worker_adapter as stock
        replay=self.fixture();old=bytes.fromhex(replay['nativeTypedProjection']['before'])
        expected_raw=bytes.fromhex(replay['nativeTypedProjection']['expected'])
        actual=bytes.fromhex(replay['nativeTypedProjection']['after'])
        captured=self.decode(old)
        self.assertEqual(a.typed.typed_bytes(captured),old)
        p=replay['originalPlan']
        bits=lambda rows:tuple(tuple(struct.unpack('<f',bytes.fromhex(x))[0]for x in row)for row in rows)
        # Numeric JSON can coerce integral values or signed zero; read
        # exact native raw matrix bit strings, never Python JSON int aliases.
        pose=lambda v:{**v,'matrix':[struct.unpack('<f',bytes.fromhex(x))[0]for x in v['matrixBits']]}
        before={'positions':bits(p['positionsBeforeBits']),'transform':pose(p['transformBefore'])}
        expected={'positions':bits(p['positionsAfterBits']),'transform':pose(p['transformAfterExpected'])}
        got,digest=a.projected_stock_topology(stock,captured,before,expected)
        cert=replay['provenance']['derivedStockTopology']
        self.assertEqual(hashlib.sha256(old).hexdigest(),cert['before'])
        self.assertEqual(got,expected_raw);self.assertEqual(got,actual)
        self.assertEqual(digest,cert['afterExpected'])
        # A forged old source witness cannot silently substitute plan values.
        wrong=copy.deepcopy(before);wrong['positions']=tuple((r[0]+1.,*r[1:])for r in before['positions'])
        with self.assertRaisesRegex(ValueError,'source pose mismatch'):
            a.projected_stock_topology(stock,captured,wrong,expected)
        bad=list(captured);bad[-1]={**captured[-1],'position':('POINT','FLOAT_VECTOR',wrong['positions'])}
        with self.assertRaisesRegex(ValueError,'position attribute mismatch'):
            a.projected_stock_topology(stock,tuple(bad),before,expected)
        # Native plan derives its digest from actual typed source, no client
        # hash authority; each actual post snapshot must match private bytes.
        result={'mesh':{'objectAutoSmooth':replay['rawAfter']['mesh']['objectAutoSmooth']}}
        ob=object();plan={'stockTopology':cert};private=(old,got)
        with patch.object(a,'stock_enabled',return_value=True),patch.object(a,'stock_capture',return_value=(stock,None,actual,digest)):
            a.verify_stock_topology(result,ob,plan,private,V,ENV)
        for raw,hash_ in ((old,digest),(actual,cert['before'])):
            with patch.object(a,'stock_enabled',return_value=True),patch.object(a,'stock_capture',return_value=(stock,None,raw,hash_)):
                with self.assertRaisesRegex(ValueError,'expected raw projection'):
                    a.verify_stock_topology(result,ob,plan,private,V,ENV)
        with patch.object(a,'stock_enabled',return_value=True),patch.object(a,'stock_capture',side_effect=AssertionError('blocked source cannot capture')):
            blocked={'mesh':{'objectAutoSmooth':{'block':'Unsupported stock source','canAdd':False}}}
            a.verify_stock_topology(blocked,ob,{'stockTopology':None},None,V,ENV)
            with self.assertRaisesRegex(ValueError,'Missing issued'):
                a.verify_stock_topology(blocked,ob,plan,private,V,ENV)
        with patch.object(a,'stock_enabled',return_value=True):
            with self.assertRaisesRegex(ValueError,'Unissued healthy'):
                a.verify_stock_topology(result,ob,{'stockTopology':None},None,V,ENV)

if __name__=='__main__':unittest.main()
