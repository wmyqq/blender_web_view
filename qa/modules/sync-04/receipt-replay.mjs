import assert from 'node:assert/strict';
import {createCommandState} from '../../../server/modules/sync-01/command-state.mjs';
import {encodeMeshBuffers, decodeMeshBuffers} from '../../../src/modules/sync-03/mesh-buffer.mjs';
import {createSceneSync} from '../../../src/modules/sync-04/scene-sync.mjs';

const session = 'sync04-qa';
const generation = 7;
const stamp = {session, generation};
const contacts = [];
const swaps = [];
let writes = 0;
let editableX = 1;

function asset(id, meshId, positionRev, x) {
  const authority = {meshId, topologyRev: 9, positionRev};
  const value = encodeMeshBuffers({
    ...authority, positions: [0, 0, 0, x, 0, 0, 0, 1, 0],
    edges: [0, 1, 1, 2, 2, 0], polygonIndices: [0, 1, 2], polygonOffsets: [0, 3],
  });
  return {descriptor: {id, ...authority}, value};
}

function manifest(kind, rev, assets, fromRev) {
  return {
    ...stamp, kind, rev, ...(kind === 'patch' ? {fromRev} : {}),
    resources: assets.map(a => a.descriptor), data: {ordered: assets.map(a => a.descriptor.id)},
  };
}

const model = createCommandState({
  ...stamp, rev: 40,
  topologyRev: mesh => mesh === 'editable' ? 9 : undefined,
  preview: () => { assert.fail('This committed edit must not use preview'); },
  commit(command) {
    writes++;
    editableX += command.args.delta;
    return {
      meshes: [{id: 'editable', topologyRev: 9, positionRev: 18, positions: 'edit-r41'}],
    };
  },
});
const receipts = new Map();
const mockTransport = {
  async send(command, {dropAck = false} = {}) {
    const reply = await model.dispatch(command);
    receipts.set(command.id, reply);
    return dropAck ? null : reply;
  },
  find(id) {
    contacts.push(id);
    return receipts.get(id);
  },
};

const sync = createSceneSync({
  session,
  validateResource(value, descriptor) {
    const {meshId, topologyRev, positionRev} = descriptor;
    return decodeMeshBuffers(value, {expected: {meshId, topologyRev, positionRev}});
  },
  buildScene({manifest, resources}) {
    const copies = manifest.data.ordered.map(id => {
      const mesh = resources.get(id);
      assert.ok(mesh, 'No scene build may see a missing blob');
      return {id: mesh.meshId, x: mesh.positions[3], topologyRev: mesh.topologyRev, positionRev: mesh.positionRev};
    });
    swaps.push(manifest.rev);
    return copies;
  },
});
const deliver = (connection, rev, {descriptor, value}) => sync.receive(connection, {
  ...stamp, rev, id: descriptor.id, value,
});

const ref40 = asset('ref-r40', 'reference', 11, 9);
const edit40 = asset('edit-r40', 'editable', 17, editableX);
const first = sync.connect({...stamp, rev: 40});
assert.equal(first.status, 'resync');
assert.equal(sync.stage(first.connection, manifest('snapshot', 40, [edit40, ref40])).status, 'awaiting-resources');
assert.equal(deliver(first.connection, 40, ref40).status, 'awaiting-resources');
assert.equal(sync.getActive(), null);
assert.equal(deliver(first.connection, 40, edit40).status, 'swapped');
assert.equal(sync.getActive().rev, 40);
assert.deepEqual(sync.getActive().scene.map(mesh => mesh.x), [1, 9]);

const command = {
  ...stamp, v: 2, kind: 'command', id: 'qa-edit-once', baseRev: 40, phase: 'commit',
  op: 'mesh.translate', target: {object: 'test-object', mesh: 'editable', topologyRev: 9},
  args: {delta: 0.5},
};
assert.equal(sync.rememberCommit(first.connection, command), true);
assert.equal(await mockTransport.send(command, {dropAck: true}), null);
assert.equal(model.revision, 41);
assert.equal(writes, 1);
sync.disconnect(first.connection);

const resumed = sync.connect({...stamp, rev: 41});
assert.equal(resumed.status, 'resume');
assert.deepEqual(resumed.pendingIds, [command.id]);
const receipt = mockTransport.find(resumed.pendingIds[0]);
assert.equal(receipt.kind, 'ack');
assert.equal(receipt.rev, 41);
assert.equal(sync.confirmReceipt(resumed.connection, receipt), true);
assert.equal(sync.confirmReceipt(resumed.connection, receipt), false);
assert.equal(sync.getActive().rev, 40, 'The receipt is not a completed scene');
assert.deepEqual(swaps, [40]);

const ref41 = asset('ref-r41', 'reference', 11, 9);
const edit41 = asset(receipt.patch.meshes[0].positions, 'editable', 18, editableX);
const next = manifest('patch', 41, [edit41, ref41], 40);
assert.equal(sync.stage(resumed.connection, next).status, 'awaiting-resources');
assert.equal(deliver(first.connection, 41, edit41).status, 'ignored', 'Old connection delivers after reconnect');
assert.equal(deliver(resumed.connection, 41, ref41).status, 'awaiting-resources');
// A duplicate must not replace the missing edit packet or produce an extra swap.
assert.equal(deliver(resumed.connection, 41, ref41).status, 'ignored');
assert.equal(sync.getActive().rev, 40);
assert.deepEqual(sync.getActive().scene.map(mesh => mesh.x), [1, 9]);
assert.deepEqual(swaps, [40]);
assert.equal(deliver(resumed.connection, 41, edit41).status, 'swapped');
assert.equal(sync.getActive().rev, 41);
assert.deepEqual(sync.getActive().scene.map(mesh => mesh.x), [1.5, 9]);
assert.deepEqual(sync.getActive().scene.map(mesh => mesh.positionRev), [18, 11]);
assert.equal(deliver(resumed.connection, 41, edit41).status, 'ignored');
assert.equal(sync.stage(resumed.connection, next).status, 'ignored');
assert.deepEqual(sync.stage(resumed.connection, manifest('patch', 43, [edit41, ref41], 42)), {
  status: 'resync', reason: 'revision-gap',
});
assert.equal(sync.getActive().rev, 41, 'A gap does not move the published scene');
assert.deepEqual(swaps, [40, 41]);
assert.deepEqual(contacts, [command.id]);
assert.equal(writes, 1);

console.log(JSON.stringify({status: 'PASS', adapterCommitCalls: writes,
  resolvedReceiptIds: contacts, scenePublications: swaps, editableX}, null, 2));
