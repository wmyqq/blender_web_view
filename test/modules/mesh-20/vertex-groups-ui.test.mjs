import test from 'node:test'
import assert from 'node:assert/strict'
import {VERTEX_GROUP_MAX_IDS, VERTEX_GROUP_MAX_MEMBERSHIPS, selectedMemberships, vertexGroupActions, vertexGroupName, visibleVertexIds}
  from '../../../src/modules/mesh-20/vertex-groups-ui.mjs'

test('vertex group UI trims new names, preserves exact comparison, and counts UTF-8 bytes', () => {
  const groups = [{name: 'Group'}, {name: ' 带空格 '}, {name: 'e\u0301'}]
  assert.deepEqual(vertexGroupName(' \ufeff 支撑点　', groups), {name: '支撑点', error: null})
  assert.equal(vertexGroupName('中'.repeat(21), groups).error, null)
  assert.ok(vertexGroupName('中'.repeat(22), groups).error)
  assert.equal(vertexGroupName('🙂'.repeat(15)+'xyz', groups).error, null)
  assert.ok(vertexGroupName('🙂'.repeat(16), groups).error)
  for (const name of ['', '　 ', ' Group ', 'a\0', 'a\tb', '\u0080b', '孤立\udbff']) {
    assert.ok(vertexGroupName(name, groups).error, JSON.stringify(name))
  }
  for (const name of ['group', '带空格', 'é']) assert.equal(vertexGroupName(name, groups).error, null, name)
})

const group = {name: ' Exact ', locked: false, members: [[0, 0], [1, Math.fround(.1)], [9, 1]]}
function actions(overrides = {}) {
  return vertexGroupActions({available: true, vertexEditing: true, group, ids: [0], hidden: new Set([9]),
    weight: 0, draftValid: true, ...overrides})
}

test('vertex group UI sends exact names and copied, distinct visible ids; distinguishes zero from absence', () => {
  const ids = [9, 2, 0, 2, -1, 1.5, '3', NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]
  assert.deepEqual(visibleVertexIds(ids, new Set([9])), [0, 2])
  const active = actions({ids, weight: -0})
  assert.deepEqual(active.assign, {method: 'assign', name: ' Exact ', mode: 'v', ids: [0, 2], weight: 0})
  assert.deepEqual(active.remove, {method: 'remove', name: ' Exact ', mode: 'v', ids: [0, 2]})
  assert.equal(actions().assign, null)
  assert.equal(actions({ids: [2]}).remove, null)
  assert.equal(actions({ids: [1], weight: 0.1}).assign, null)
})

test('vertex group UI blocks writes based on mode, lock, validity and capacity without hiding selectable members', () => {
  for (const options of [{available: false}, {vertexEditing: false}, {group: null}, {ids: [9]},
    {ids: Array.from({length: VERTEX_GROUP_MAX_IDS + 1}, (_, i) => i + 10)}]) {
    assert.equal(actions(options).assign, null)
    assert.equal(actions(options).remove, null)
  }
  assert.equal(actions({ids: Array.from({length: VERTEX_GROUP_MAX_IDS}, (_, i) => i + 10)}).assign.ids.length,
    VERTEX_GROUP_MAX_IDS)
  const locked = actions({group: {...group, locked: true}})
  assert.equal(locked.selectable, true)
  assert.equal(locked.assign, null)
  assert.equal(locked.remove, null)
  assert.equal(actions({hidden: new Set([0, 1, 9])}).selectable, false)
  assert.equal(actions({group: {name: 'empty', members: []}}).selectable, false)
  for (const weight of [NaN, Infinity, -.1, 1.0001, '1']) assert.equal(actions({weight}).assign, null)
  assert.equal(actions({draftValid: false}).assign, null)
  const full = actions({ids: [0, 2], weight: .25, membershipCount: VERTEX_GROUP_MAX_MEMBERSHIPS})
  assert.equal(full.overMembershipLimit, true)
  assert.equal(full.assign, null)
  assert.deepEqual(full.remove.ids, [0, 2])
  assert.equal(actions({weight: .25, membershipCount: VERTEX_GROUP_MAX_MEMBERSHIPS}).assign.weight, .25)
})

test('vertex group UI summarizes stored common or mixed weights without using the assignment draft', () => {
  const members = new Map(group.members)
  assert.deepEqual(selectedMemberships([0, 2], members), {inGroup: 1, outside: 1, mixed: false, display: '0'})
  assert.deepEqual(selectedMemberships([0, 1], members), {inGroup: 2, outside: 0, mixed: true, display: null})
  assert.deepEqual(selectedMemberships([1], members), {inGroup: 1, outside: 0, mixed: false, display: '0.1'})
  assert.deepEqual(selectedMemberships([2], members), {inGroup: 0, outside: 1, mixed: false, display: null})
  const nextFloat = Math.fround(0.50000006)
  const shown = selectedMemberships([5], new Map([[5, nextFloat]])).display
  assert.equal(Math.fround(Number(shown)), nextFloat)
  assert.notEqual(shown, '0.5')
})
