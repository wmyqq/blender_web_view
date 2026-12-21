import test from 'node:test';
import assert from 'node:assert/strict';
import {createCommandState} from '../../../server/modules/sync-01/command-state.mjs';

const msg = (overrides={}) => ({
  v:2,kind:'command',session:'s1',generation:3,id:'m1',baseRev:40,phase:'commit',
  op:'mesh.translate',target:{mesh:'mesh1',topologyRev:9},args:{space:'LOCAL',delta:[1,0,0]},
  ...overrides
});
const setup = (options={}) => {
  const effects = {commits:0,previews:0};
  const machine = createCommandState({session:'s1',generation:3,rev:40,topologyRev:()=>9,
    commit:async c => (effects.commits++, {delta:c.args.delta}),
    preview:async () => (effects.previews++, {temporary:true}), ...options});
  return {machine,effects};
};

test('concurrent and lost-ack retries are canonical; retained ack is immutable to callers', async () => {
  const {machine,effects} = setup();
  const [a,b] = await Promise.all([machine.dispatch(msg()), machine.dispatch(msg({args:{delta:[1,0,0],space:'LOCAL'}}))]);
  assert.equal(a.kind,'ack'); assert.equal(a.fromRev,40); assert.equal(a.rev,41);
  assert.deepEqual(a,b);
  a.patch.delta[0]=999;
  const retry = await machine.dispatch(msg());
  assert.deepEqual(retry.patch.delta,[1,0,0]);
  assert.equal(effects.commits,1);
});

test('same ID with altered request is forbidden even after revision advances', async () => {
  const {machine,effects} = setup();
  await machine.dispatch(msg());
  const reused = await machine.dispatch(msg({args:{delta:[2,0,0]}}));
  assert.equal(reused.code,'ID_REUSE'); assert.equal(reused.recoverable,false);
  assert.equal(effects.commits,1);
});

test('wrong session, old generation, stale version and stale topology never reach commit', async () => {
  const {machine,effects} = setup();
  for (const [patch,code] of [
    [{session:'unknown'},'SESSION_MISMATCH'], [{generation:2},'STALE_GENERATION'],
    [{baseRev:39},'REV_CONFLICT'], [{target:{mesh:'mesh1',topologyRev:8}},'STALE_TOPOLOGY']
  ]) assert.equal((await machine.dispatch(msg(patch))).code,code);
  assert.equal(effects.commits,0); assert.equal(machine.revision,40);
});

test('preview is sequenced, cannot commit, and final command carries independent arguments', async () => {
  const {machine,effects}=setup();
  const pv=(seq)=>msg({phase:'preview',gestureId:'g1',seq});
  assert.equal((await machine.dispatch(pv(3))).kind,'preview');
  assert.equal((await machine.dispatch(pv(2))).code,'STALE_PREVIEW');
  assert.equal((await machine.dispatch(pv(3))).code,'STALE_PREVIEW');
  assert.deepEqual(effects,{commits:0,previews:1}); assert.equal(machine.revision,40);
  const ack=await machine.dispatch(msg({args:{delta:[7,0,0]}}));
  assert.deepEqual(ack.patch.delta,[7,0,0]); assert.equal(machine.revision,41);
});

test('competing distinct commits cannot both write against one base revision', async () => {
  const {machine,effects}=setup();
  const r=await Promise.all([machine.dispatch(msg()),machine.dispatch(msg({id:'m2'}))]);
  assert.deepEqual(r.map(x=>x.kind==='ack'?'ack':x.code),['ack','REV_CONFLICT']);
  assert.equal(effects.commits,1);
});

test('capture freezes queued args; malformed and oversize input never reach the adapter', async () => {
  const {machine,effects}=setup();
  const req=msg(); const result=machine.dispatch(req); req.args.delta[0]=99;
  assert.deepEqual((await result).patch.delta,[1,0,0]);
  for (const raw of [null,msg({baseRev:-1}),msg({args:{x:NaN}}),msg({unexpected:true}),
    msg({phase:'preview',seq:1}),msg({args:{x:'x'.repeat(270000)}})]) {
    assert.equal((await machine.dispatch(raw)).code,'INVALID_COMMAND');
  }
  assert.equal(effects.commits,1);
});

test('transactional commit rejection is sticky and cannot increment revision', async () => {
  let attempts=0;
  const {machine}=setup({commit:()=>{attempts++;throw Error('injected failure');}});
  const a=await machine.dispatch(msg()); const b=await machine.dispatch(msg());
  assert.equal(a.code,'APPLY_FAILED');assert.deepEqual(a,b);
  assert.equal(machine.revision,40);assert.equal(attempts,1);
});

test('full session refuses new IDs without losing saved receipts', async () => {
  const {machine}=setup({maxIds:1});
  const a=await machine.dispatch(msg());
  assert.equal((await machine.dispatch(msg({id:'m2',baseRev:41}))).code,'COMMAND_LIMIT');
  assert.deepEqual(await machine.dispatch(msg()),a);
});

test('queue saturation refuses new work without consuming its ID or executing early', async () => {
  let release;
  const hold=new Promise(resolve => { release=resolve; });
  const calls=[];
  const {machine}=setup({maxPending:1, commit:async c=>{calls.push(c.id); await hold; return {};}});
  const first=machine.dispatch(msg());
  assert.equal((await machine.dispatch(msg({id:'m2',baseRev:41}))).code,'QUEUE_FULL');
  release();
  assert.equal((await first).rev,41);
  assert.equal((await machine.dispatch(msg({id:'m2',baseRev:41}))).rev,42);
  assert.deepEqual(calls,['m1','m2']);
});

test('an already committed edit with an invalid patch acks and instructs resync, never reapplies', async () => {
  for (const patch of [{bad:()=>1}, {text:'x'.repeat(66000)}]) {
    let writes=0;
    const {machine}=setup({commit:()=>{writes++;return patch;}});
    const initial=await machine.dispatch(msg());
    const replay=await machine.dispatch(msg());
    assert.equal(initial.kind,'ack'); assert.equal(initial.rev,41);
    assert.equal(initial.patch,null); assert.equal(initial.resyncRequired,true);
    assert.equal(machine.revision,41); assert.equal(writes,1);
    assert.deepEqual(initial,replay);
  }
});

test('an unencodable preview does not advance its gesture sequence or the revision', async () => {
  for (const unusable of [new Map([['temporary',true]]), {text:'x'.repeat(66000)}]) {
    let attempts=0;
    const valid={positions:[[1,2,3]]};
    const {machine,effects}=setup({preview:()=>++attempts===1 ? unusable : valid});
    const request=msg({phase:'preview',gestureId:'g1',seq:1});
    assert.equal((await machine.dispatch(request)).code,'APPLY_FAILED');
    assert.equal(machine.revision,40);
    const retry=await machine.dispatch(request);
    assert.equal(retry.kind,'preview');
    assert.deepEqual(retry.result,{positions:[[1,2,3]]});
    valid.positions[0][0]=9;
    assert.deepEqual(retry.result,{positions:[[1,2,3]]});
    assert.equal((await machine.dispatch(request)).code,'STALE_PREVIEW');
    assert.equal(attempts,2);
    assert.equal(effects.commits,0);
    assert.equal(machine.revision,40);
  }
});
