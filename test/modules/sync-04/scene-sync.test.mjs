import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createCommandState} from '../../../server/modules/sync-01/command-state.mjs';
import {encodeMeshBuffers,decodeMeshBuffers} from '../../../src/modules/sync-03/mesh-buffer.mjs';
import {createSceneSync} from '../../../src/modules/sync-04/scene-sync.mjs';

const session='scene-session';
const transport=(rev, generation=3) => ({session,generation,rev});

function meshPacket(meshId, topologyRev, positionRev, x, quad) {
  return encodeMeshBuffers({
    meshId,topologyRev,positionRev,
    positions:quad?[x,0,0,x+1,0,0,x+1,1,0,x,1,0]:[x,0,0,x+1,0,0,x,1,0],
    edges:quad?[0,1,1,2,2,3,3,0]:[0,1,1,2,2,0],
    polygonIndices:quad?[0,1,2,3]:[0,1,2],
    polygonOffsets:quad?[0,4]:[0,3]
  });
}

function frame(rev,{generation=3,quad=false,kind='snapshot',fromRev}={}) {
  const descriptors=[
    {id:'blob-a',meshId:'mesh-a',topologyRev:quad?10:9,positionRev:rev},
    {id:'blob-b',meshId:'mesh-b',topologyRev:quad?22:21,positionRev:rev}
  ];
  const x=[rev/4,-rev/4-1];
  const manifest={...transport(rev,generation),kind,resources:descriptors};
  if (kind==='patch') manifest.fromRev=fromRev;
  const chunks=descriptors.map(({id,meshId,topologyRev,positionRev},i)=>({
    ...transport(rev,generation),id,value:meshPacket(meshId,topologyRev,positionRev,x[i],quad)
  }));
  return {
    manifest,chunks,
    scene:descriptors.map(({meshId,topologyRev,positionRev},i)=>({
      meshId,topologyRev,positionRev,x:x[i],polygon:quad?[0,1,2,3]:[0,1,2]
    }))
  };
}
function setup({beforeBuild,...options}={}) {
  const builds=[];
  const sync=createSceneSync({
    session,
    validateResource:(value,descriptor)=>decodeMeshBuffers(value,{expected:descriptor}),
    buildScene:({manifest,resources,previous})=>{
      beforeBuild?.({manifest,resources,previous});
      const scene=manifest.resources.map(({id})=>{
        assert.ok(resources.has(id),`missing resource at publication: ${id}`);
        const {meshId,topologyRev,positionRev,positions,polygonIndices}=resources.get(id);
        return {meshId,topologyRev,positionRev,x:positions[0],polygon:[...polygonIndices]};
      });
      builds.push([manifest.generation,manifest.rev,scene]);
      return scene;
    },
    ...options
  });
  return {sync,builds};
}
function publish(sync,connection,frame) {
  assert.equal(sync.stage(connection,frame.manifest).status,'awaiting-resources');
  assert.equal(sync.receive(connection,frame.chunks[0]).status,'awaiting-resources');
  assert.equal(sync.receive(connection,frame.chunks[1]).status,'swapped');
  assertActive(sync,frame);
}
function assertActive(sync,frame) {
  const {session,generation,rev}=frame.manifest;
  assert.deepEqual(sync.getActive(),{session,generation,rev,scene:frame.scene});
}
function assertNoSwap(result) {
  assert.notEqual(result.status,'swapped');
}

test('dropped authoritative ACK is reconciled on reconnect without a second apply, then swaps both resources together',async()=>{
  const {sync,builds}=setup();
  const initial=frame(40);
  const first=sync.connect(transport(40));
  assert.equal(first.status,'resync');
  publish(sync,first.connection,initial);

  let applied=0;
  const authoritative=createCommandState({
    session,generation:3,rev:40,topologyRev:()=>9,preview:()=>null,
    commit:()=>{
      applied++;
      return {meshId:'mesh-a',operations:applied};
    }
  });
  const command={v:2,kind:'command',session,generation:3,id:'one-commit',baseRev:40,phase:'commit',
    op:'mesh.extrude',target:{mesh:'mesh-a',topologyRev:9},args:{selection:[0,1,2],amount:1}};
  assert.equal(sync.rememberCommit(first.connection,command),true);
  const dropped=await authoritative.dispatch(command);
  assert.equal(dropped.kind,'ack');
  assert.equal(dropped.rev,41);
  assert.equal(applied,1);
  sync.disconnect(first.connection);
  assertActive(sync,initial);

  const resumed=sync.connect(transport(authoritative.revision));
  assert.equal(resumed.status,'resume');
  assert.deepEqual(resumed.pendingIds,[command.id]);
  assert.notEqual(first.connection,resumed.connection);
  assert.equal(sync.confirmReceipt(first.connection,dropped),false);
  // The simulated server returns the exact first receipt from its own ledger.
  // Calling dispatch again only verifies SYNC-01's duplicate delivery defense;
  // the reconnect module itself never sends or reconstructs a write.
  assert.deepEqual(await authoritative.dispatch(command),dropped);
  assert.equal(applied,1);
  assert.equal(sync.confirmReceipt(resumed.connection,dropped),true);
  assert.equal(sync.confirmReceipt(resumed.connection,dropped),false);
  assertActive(sync,initial);

  const current=frame(41,{quad:true});
  assert.equal(sync.stage(resumed.connection,current.manifest).status,'awaiting-resources');
  assert.equal(sync.receive(resumed.connection,current.chunks[1]).status,'awaiting-resources');
  assertNoSwap(sync.receive(resumed.connection,current.chunks[1]));
  assertActive(sync,initial);
  assert.equal(builds.length,1);
  assert.equal(sync.receive(resumed.connection,current.chunks[0]).status,'swapped');
  assertActive(sync,current);
  assert.deepEqual(builds.map(([gen,rev])=>[gen,rev]),[[3,40],[3,41]]);
});

test('newer full snapshot stops late chunks from completing the superseded revision',()=>{
  const {sync,builds}=setup();
  const initial=frame(40), old=frame(41), newest=frame(42,{quad:true});
  const {connection}=sync.connect(transport(40));
  publish(sync,connection,initial);
  assert.equal(sync.stage(connection,old.manifest).status,'awaiting-resources');
  assert.equal(sync.receive(connection,old.chunks[0]).status,'awaiting-resources');
  assert.equal(sync.stage(connection,newest.manifest).status,'awaiting-resources');
  assertNoSwap(sync.receive(connection,old.chunks[1]));
  assert.equal(sync.receive(connection,newest.chunks[1]).status,'awaiting-resources');
  assertActive(sync,initial);
  assert.equal(sync.receive(connection,newest.chunks[0]).status,'swapped');
  assertActive(sync,newest);
  assertNoSwap(sync.receive(connection,newest.chunks[0]));
  assertNoSwap(sync.stage(connection,old.manifest));
  assert.equal(builds.length,2);
});

test('a packet with valid bytes from the wrong mesh or mesh revision cannot fill a manifest slot',()=>{
  for (const mismatch of ['wrong-mesh','old-topology','old-position']) {
    const {sync,builds}=setup();
    const first=frame(40), update=frame(41,{quad:true});
    const {connection}=sync.connect(transport(40));
    publish(sync,connection,first);
    assert.equal(sync.stage(connection,update.manifest).status,'awaiting-resources');
    assert.equal(sync.receive(connection,update.chunks[0]).status,'awaiting-resources');
    const base=update.manifest.resources[1];
    const value=meshPacket(
      mismatch==='wrong-mesh'?'mesh-c':base.meshId,
      mismatch==='old-topology'?base.topologyRev-1:base.topologyRev,
      mismatch==='old-position'?base.positionRev-1:base.positionRev,
      -11.25,true);
    assert.equal(sync.receive(connection,{...update.chunks[1],value}).status,'resync',mismatch);
    assertActive(sync,first);
    assert.equal(builds.length,1,mismatch);
    publish(sync,connection,update);
    assert.equal(builds.length,2,mismatch);
  }
});

test('connection replacement discards in-flight chunks even if the new transport is in the same generation',()=>{
  const {sync,builds}=setup();
  const first=frame(40), update=frame(41,{quad:true});
  const old=sync.connect(transport(40));
  publish(sync,old.connection,first);
  assert.equal(sync.stage(old.connection,update.manifest).status,'awaiting-resources');
  assert.equal(sync.receive(old.connection,update.chunks[0]).status,'awaiting-resources');
  sync.disconnect(old.connection);
  const next=sync.connect(transport(41));
  assert.notEqual(next.connection,old.connection);
  assertNoSwap(sync.receive(old.connection,update.chunks[1]));
  assert.equal(sync.stage(next.connection,update.manifest).status,'awaiting-resources');
  assert.equal(sync.receive(next.connection,update.chunks[1]).status,'awaiting-resources');
  assertActive(sync,first);
  assert.equal(sync.receive(next.connection,update.chunks[0]).status,'swapped');
  assertActive(sync,update);
  assert.equal(builds.length,2);
});

test('new generation abandons old pending IDs and keeps the prior display until the new snapshot is complete',()=>{
  const {sync,builds}=setup();
  const first=frame(40), nextFrame=frame(0,{generation:4,quad:true});
  const firstConnection=sync.connect(transport(40)).connection;
  publish(sync,firstConnection,first);
  const oldId={session,generation:3,id:'old-work'};
  assert.equal(sync.rememberCommit(firstConnection,oldId),true);
  sync.disconnect(firstConnection);
  const next=sync.connect(transport(0,4));
  assert.equal(next.status,'resync');
  assert.deepEqual(next.pendingIds,[]);
  assert.equal(sync.confirmReceipt(next.connection,{...oldId,kind:'ack'}),false);
  assertNoSwap(sync.stage(firstConnection,first.manifest));
  assert.equal(sync.stage(next.connection,nextFrame.manifest).status,'awaiting-resources');
  assert.equal(sync.receive(next.connection,nextFrame.chunks[0]).status,'awaiting-resources');
  assertNoSwap(sync.receive(next.connection,{...nextFrame.chunks[1],generation:3}));
  assertActive(sync,first);
  assert.equal(sync.receive(next.connection,nextFrame.chunks[1]).status,'swapped');
  assertActive(sync,nextFrame);
  assert.deepEqual(builds.map(([gen,rev])=>[gen,rev]),[[3,40],[4,0]]);
});

test('a delta missing its predecessor needs a snapshot; a contiguous delta swaps only after it is complete',()=>{
  const {sync,builds}=setup();
  const initial=frame(40), gap=frame(42,{kind:'patch',fromRev:41,quad:true});
  const {connection}=sync.connect(transport(40));
  publish(sync,connection,initial);
  assert.equal(sync.stage(connection,gap.manifest).status,'resync');
  assertNoSwap(sync.receive(connection,gap.chunks[0]));
  assertNoSwap(sync.receive(connection,gap.chunks[1]));
  assertActive(sync,initial);
  const repaired=frame(42,{quad:true});
  publish(sync,connection,repaired);
  publish(sync,connection,frame(43,{kind:'patch',fromRev:42,quad:true}));
  assert.deepEqual(builds.map(([,rev])=>rev),[40,42,43]);
});

test('complete resources do not publish if scene construction fails; the previous revision remains visible',()=>{
  let shouldFail=true;
  const initial=frame(40), update=frame(41,{kind:'patch',fromRev:40,quad:true});
  const {sync,builds}=setup({beforeBuild:({manifest,resources,previous})=>{
    if (manifest.rev!==41 || !shouldFail) return;
    assert.equal(resources.size,2);
    assert.equal(previous.rev,40);
    assertActive(sync,initial);
    shouldFail=false;
    throw new Error('injected scene construction rejection');
  }});
  const {connection}=sync.connect(transport(40));
  publish(sync,connection,initial);
  assert.equal(sync.stage(connection,update.manifest).status,'awaiting-resources');
  assert.equal(sync.receive(connection,update.chunks[0]).status,'awaiting-resources');
  assert.equal(sync.receive(connection,update.chunks[1]).status,'resync');
  assert.equal(shouldFail,false);
  assertActive(sync,initial);
  assert.equal(builds.length,1);
  publish(sync,connection,frame(41,{quad:true}));
  assert.equal(builds.length,2);
});
