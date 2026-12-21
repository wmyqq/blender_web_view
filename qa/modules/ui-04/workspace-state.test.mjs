import assert from 'node:assert/strict';
import test from 'node:test';
import { createWorkspaceState, updateWorkspaceState } from '../../../src/modules/ui-04/workspace-state.mjs';

const freeze = value => {
  if (value && typeof value === 'object') {
    for (const item of Object.values(value)) freeze(item);
    Object.freeze(value);
  }
  return value;
};

test('fresh workspace state has independent branches and only Layout has a timeline', () => {
  const first = createWorkspaceState();
  const second = createWorkspaceState();
  assert.deepEqual(first, second);
  assert.notStrictEqual(first.Layout.outliner.collapsed, second.Layout.outliner.collapsed);
  assert.notStrictEqual(first.Layout.outliner.collapsed, first.Modeling.outliner.collapsed);
  assert.deepEqual(first.Layout.timeline, { frame: 1 });
  assert.equal(first.Modeling.timeline, null);
});

test('switching workspaces restores each filter, collapse set, and category independently', () => {
  let state = createWorkspaceState();
  const send = (workspace, ...actions) => {
    for (const action of actions) state = updateWorkspaceState(freeze(state), workspace, action);
    return state[workspace];
  };

  const layout = send('Layout', { type: 'outliner.filter', value: '杯' },
    { type: 'outliner.toggle', id: 'main' }, { type: 'properties.category', value: 'mods' },
    { type: 'timeline.frame', value: 42 });
  const modeling = send('Modeling', { type: 'outliner.filter', value: 'cube' },
    { type: 'outliner.toggle', id: 'extras' }, { type: 'properties.category', value: 'mesh' });

  assert.strictEqual(send('Layout'), layout);
  assert.deepEqual(layout, { outliner: { filter: '杯', collapsed: ['main'] },
    properties: { category: 'mods' }, timeline: { frame: 42 } });
  assert.strictEqual(send('Modeling'), modeling);
  assert.deepEqual(modeling, { outliner: { filter: 'cube', collapsed: ['extras'] },
    properties: { category: 'mesh' }, timeline: null });
});

test('updates share unchanged workspace/panel objects without mutating inputs', () => {
  const original = freeze(createWorkspaceState());
  const updated = updateWorkspaceState(original, 'Layout', { type: 'outliner.filter', value: '  A' });
  assert.notStrictEqual(updated, original);
  assert.notStrictEqual(updated.Layout.outliner, original.Layout.outliner);
  assert.strictEqual(updated.Layout.outliner.collapsed, original.Layout.outliner.collapsed);
  assert.strictEqual(updated.Layout.properties, original.Layout.properties);
  assert.strictEqual(updated.Layout.timeline, original.Layout.timeline);
  assert.strictEqual(updated.Modeling, original.Modeling);
  assert.equal(original.Layout.outliner.filter, '');
  assert.equal(updated.Layout.outliner.filter, '  A');
});

test('stable outliner IDs toggle both ways without mutating another collapsed group', () => {
  const toggle = (state, id) => updateWorkspaceState(freeze(state), 'Modeling', { type: 'outliner.toggle', id });
  const initial = toggle(toggle(createWorkspaceState(), 'root'), 'detail');
  assert.deepEqual(initial.Modeling.outliner.collapsed, ['root', 'detail']);
  assert.deepEqual(toggle(initial, 'root').Modeling.outliner.collapsed, ['detail']);
  assert.deepEqual(initial.Modeling.outliner.collapsed, ['root', 'detail']);
  assert.deepEqual(initial.Layout.outliner.collapsed, []);
});

test('invalid or redundant actions do not mutate or allocate state', () => {
  const original = freeze(createWorkspaceState());
  for (const [workspace, action] of [
    ['Modeling', { type: 'timeline.frame', value: 2 }],
    ['Layout', { type: 'timeline.frame', value: 1 }],
    ['Layout', { type: 'timeline.frame', value: NaN }],
    ['Layout', { type: 'timeline.frame', value: 1.5 }],
    ['Layout', { type: 'timeline.frame', value: '2' }],
    ['Layout', { type: 'timeline.frame', value: Number.MAX_SAFE_INTEGER + 1 }],
    ['Layout', { type: 'outliner.filter', value: '' }],
    ['Layout', { type: 'outliner.filter', value: false }],
    ['Layout', { type: 'outliner.toggle', id: ' ' }],
    ['Modeling', { type: 'properties.category', value: 'object' }],
    ['Modeling', { type: 'properties.category', value: ' ' }],
    ['Layout', { type: 'unknown', value: 42 }],
    ['Layout', null],
    ['Unknown', { type: 'outliner.filter', value: 'Cube' }],
  ]) {
    assert.strictEqual(updateWorkspaceState(original, workspace, action), original);
  }
});
