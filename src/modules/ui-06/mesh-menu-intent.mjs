// Capture the exact edit context before the Menubar closes. The caller supplies
// live scope (not a cached computed snapshot) immediately before dispatch.
import {canRunMeshMenuAction} from './mesh-menu.mjs';

const index = value => Number.isSafeInteger(value) && value >= 0;
const validIds = ids => Array.isArray(ids) && [...ids].every(index) && new Set(ids).size === ids.length;
const sameIds = (a,b) => a.length === b.length && a.every((id,i)=>id===b[i]);

function scopeSnapshot(scope) {
  if (!scope || scope.display !== 'edit' || !index(scope.epoch) || !index(scope.revision) ||
      typeof scope.object !== 'string' || !scope.object || !['v','e','f'].includes(scope.mode) ||
      !validIds(scope.ids) || !validIds(scope.history)) return null;
  // History is an ordered subset of the current selection, not a sorted list.
  const selected = new Set(scope.ids);
  if (scope.history.some(id=>!selected.has(id))) return null;
  return Object.freeze({
    display:scope.display, epoch:scope.epoch, revision:scope.revision, object:scope.object,
    mode:scope.mode, ids:Object.freeze([...scope.ids]), history:Object.freeze([...scope.history]),
  });
}

export function captureMeshMenuIntent(scope, inputs, action) {
  const captured = scopeSnapshot(scope);
  if (!captured || inputs?.selectionMode !== captured.mode ||
      !canRunMeshMenuAction(inputs,action)) return null;
  return Object.freeze({scope:captured, action:Object.freeze({
    id:action.id, ...(action.kind === undefined ? {} : {kind:action.kind}),
  })});
}

export function canDispatchMeshMenuIntent(intent, scope, inputs) {
  const current = scopeSnapshot(scope), captured = scopeSnapshot(intent?.scope);
  return !!(captured && current && inputs?.selectionMode===current.mode &&
    ['display','epoch','revision','object','mode'].every(key=>captured[key]===current[key]) &&
    sameIds(captured.ids,current.ids) && sameIds(captured.history,current.history) &&
    canRunMeshMenuAction(inputs,intent.action));
}
