import { menuResults } from '../../menu-search.mjs';

const rows = [
  ['plane', '平面', 'plane', ['Plane']],
  ['cube', '立方体', 'logo', ['Cube']],
  ['circle', '圆轮廓', 'orbit', ['Circle', '圆形']],
  ['uv_sphere', 'UV 球体', 'orbit', ['UV Sphere']],
  ['ico_sphere', '棱角球', 'logo', ['Icosphere', 'Ico Sphere']],
  ['cylinder', '圆柱体', 'logo', ['Cylinder']],
  ['cone', '圆锥体', 'logo', ['Cone']],
  ['torus', '圆环体', 'orbit', ['Torus']],
  ['grid', '网格平面', 'grid', ['Grid']],
  ['monkey', '猴头（Suzanne）', 'logo', ['Monkey', 'Suzanne']],
  // This application action makes an empty mesh, not Blender's Empty object.
  ['empty', '空网格', 'face', ['Empty Mesh']],
];

export const MESH_PRIMITIVES = Object.freeze(rows.map(([kind, label, icon, aliases]) =>
  Object.freeze({kind, label, icon, path: '添加 网格 Add Mesh',
    aliases: Object.freeze([kind, ...aliases]), enabled: true})));

// Edit-mode Add is the direct native mesh list, without the object-only empty mesh.
export const EDIT_MESH_PRIMITIVES = Object.freeze(MESH_PRIMITIVES.filter(row=>row.kind!=='empty'));
export function searchObjectAdd(query) {
  return menuResults(MESH_PRIMITIVES, query, MESH_PRIMITIVES.length);
}
export function searchEditMeshAdd(query) {
  return menuResults(EDIT_MESH_PRIMITIVES, query, EDIT_MESH_PRIMITIVES.length);
}

/** The owner calls this only in its central viewport shortcut handler. */
export function canOpenObjectAdd(event, {mode, viewport, blocked = false} = {}) {
  return mode === 'object' && canOpenMeshAdd(event,{mode,viewport,blocked});
}
export function canOpenMeshAdd(event, {mode, viewport, blocked = false} = {}) {
  return Boolean(event && viewport && event.target === viewport && ['object','edit'].includes(mode) && !blocked &&
    !event.defaultPrevented && !event.isComposing && event.keyCode !== 229 && !event.repeat &&
    event.shiftKey && !event.ctrlKey && !event.altKey && !event.metaKey &&
    (event.code === 'KeyA' || (!event.code && event.key?.toLowerCase() === 'a')));
}

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

export function visibleViewport(rect, width, height) {
  if (!rect || ![rect.left, rect.top, rect.right, rect.bottom, width, height].every(Number.isFinite)) return null;
  const left = Math.max(0, rect.left), top = Math.max(0, rect.top);
  const right = Math.min(width, rect.right), bottom = Math.min(height, rect.bottom);
  return right - left > 8 && bottom - top > 8 ?
    {left, top, right, bottom, width: right - left, height: bottom - top} : null;
}

/** Keep the popup border inside the visible viewport. */
export function fitPopup(anchor, size, bounds, inset = 4) {
  const width = Math.min(size.width, bounds.width - inset * 2);
  const height = Math.min(size.height, bounds.height - inset * 2);
  const x = Number.isFinite(anchor.x) ? anchor.x : (bounds.left + bounds.right) / 2;
  const y = Number.isFinite(anchor.y) ? anchor.y : (bounds.top + bounds.bottom) / 2;
  return {
    x: clamp(x, bounds.left + inset, bounds.right - inset - width),
    y: clamp(y, bounds.top + inset, bounds.bottom - inset - height),
    width, maxHeight: bounds.height - inset * 2,
  };
}

/** Keep adjacent panels accessible; a very narrow viewport needs one panel. */
export function fitMenuPair(anchor, primary, secondary, bounds, inset = 4) {
  const span = primary.width + secondary.width;
  if (span > bounds.width - 2 * inset) return null;
  const main = fitPopup(anchor, primary, bounds, inset);
  const side = main.x + span <= bounds.right - inset ? 'right' : 'left';
  const start = clamp(side === 'right' ? main.x : main.x - secondary.width,
    bounds.left + inset, bounds.right - inset - span);
  main.x = side === 'right' ? start : start + secondary.width;
  return {main, side};
}
