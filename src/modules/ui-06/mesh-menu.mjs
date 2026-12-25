// Reference order: Blender v5.3.1 (6dba84d904e6), VIEW3D_MT_edit_mesh.
// This is a UI projection, not an operator registry or topology validator.
const row = (id, label, options = {}) => ({id, label, ...options});
const unavailable = (id, label) => row(id, label, {unimplemented:true});
const divider = id => ({id, separator:true});
const group = (id, label, items, shortcut) => row(id, label, {items, shortcut});
const command = (id, label, {catalog = id, modes, shortcut, kind, operation = catalog, permission} = {}) =>
  row(id, label, {catalog, modes, shortcut, permission,
    action:Object.freeze({id:operation, ...(kind ? {kind} : {})})});
const target = (id, label, kind) => command(id, label,
  {catalog:'weld', operation:'merge-target', kind, modes:'v', permission:'target'});
const deleteRow = (id, label, kind, modes) => command(id, label, {catalog:'delete', kind, modes});
const shapes = [
  group('transform','变换',[
    unavailable('transform-translate','移动'),
    unavailable('transform-rotate','旋转'),
    unavailable('transform-scale','缩放'),
    divider('transform-basic-end'),
    command('to-sphere','球形化…',{modes:'v',shortcut:'Shift+Alt+S'}),
    unavailable('transform-shear','切变'),
    unavailable('transform-bend','弯曲'),
    unavailable('transform-push-pull','推拉'),
    divider('transform-general-end'),
    unavailable('transform-to-circle','圆形化'),
    unavailable('transform-flatten','平面化'),
    command('shrink-fatten','法向缩放…',{shortcut:'Alt+S'}),
    unavailable('transform-space-edge-loops','均匀分布循环边'),
    unavailable('transform-relax-edge-loops','松弛循环边'),
    unavailable('transform-curve-edge-loops','在所选项之间弯曲循环边'),
    unavailable('transform-fit-edge-loops','将循环边拟合到标注'),
    unavailable('transform-skin-resize','缩放蒙皮'),
    unavailable('transform-warp','弯绕'),
    unavailable('transform-randomize','随机化'),
  ]),
  unavailable('mirror','镜像'), unavailable('snap','吸附'),
  divider('transform-end'),
  command('duplicate-elements','复制',{shortcut:'Shift+D'}),
  group('extrude','挤出',[
    command('extrude-faces','挤出面',{catalog:'extrude',modes:'f',shortcut:'E'}),
    command('extrude-along-normals','沿法线挤出面',{catalog:'extrude-normals',modes:'f'}),
    command('extrude-individual-faces','挤出独立面',{catalog:'individual-extrude',modes:'f'}),
    unavailable('extrude-manifold','流形挤出'),
    command('extrude-edges','挤出边',{catalog:'extrude',modes:'e',shortcut:'E'}),
    command('extrude-vertices','挤出顶点',{catalog:'extrude-vertex-wire',modes:'v',shortcut:'E'}),
    divider('extrude-more'),
    unavailable('extrude-repeat','重复挤出'), command('spin','旋绕',{catalog:'spin-wire',modes:['v','e']}),
  ]),
  divider('create-end'),
  group('merge','合并',[
    target('merge-center','到中心','CENTER'),
    target('merge-cursor','到 3D 游标','CURSOR'),
    command('merge-collapse','塌陷',{catalog:'collapse',modes:'v'}),
    target('merge-first','到首选点','FIRST'),
    target('merge-last','到末选点','LAST'),
    divider('merge-target-end'),
    command('weld','按距离',{modes:'v'}),
  ],'M'),
  group('split','拆分',[
    command('split-faces','选中项',{modes:'f',shortcut:'Y'}),
    divider('split-selection-end'),
    unavailable('split-edges','按边'), unavailable('split-faces-by-edges','按面'),
  ]),
  group('separate-group','分离',[
    command('separate','选中项',{modes:'v'}),
    unavailable('separate-material','按材质'), unavailable('separate-loose','按松散部件'),
  ],'P'),
  divider('parts-end'),
  command('bisect','平分网格…',{modes:'f'}), unavailable('knife-project','投影切割'),
  command('knife','切刀',{shortcut:'K'}), unavailable('convex-hull','凸包'),
  divider('cut-end'),
  command('symmetrize','对称化',{modes:'f'}),
  unavailable('symmetry-snap','吸附到对称'),
  divider('symmetry-end'),
  group('normals','法线',[
    command('normals-flip','翻转',{modes:'f'}),
    command('normals-outside','重算外侧',{modes:'f',shortcut:'Shift+N'}),
    unavailable('normals-inside','重算内侧'),
    divider('normals-recalculate-end'),
    unavailable('normals-set-from-faces','从面设置'),
    unavailable('normals-rotate','旋转…'), unavailable('normals-point','指向目标…'),
    unavailable('normals-merge','合并法线'), unavailable('normals-split','拆分法线'),
    unavailable('normals-average','平均法线'),
    divider('normals-edit-end'),
    unavailable('normals-copy','复制向量'), unavailable('normals-paste','粘贴向量'),
    unavailable('normals-smooth','平滑向量'), unavailable('normals-reset','重置向量'),
    divider('normals-vectors-end'),
    unavailable('normals-select-strength','选择面强度'), unavailable('normals-set-strength','设置面强度'),
  ]),
  group('shading','着色',[
    command('shade-smooth-faces','平滑面',{modes:'f'}),
    command('shade-flat-faces','平直面',{modes:'f'}),
    divider('shading-face-end'),
    command('shade-smooth-edges','平滑边',{catalog:'clear-sharp',modes:'e'}),
    command('shade-sharp-edges','锐边',{catalog:'mark-sharp',modes:'e'}),
    divider('shading-edge-end'),
    unavailable('shade-smooth-vertices','平滑顶点着色'), unavailable('shade-sharp-vertices','锐顶点着色'),
  ]),
  unavailable('weights','权重'),
  unavailable('set-attribute','设置属性'), unavailable('sort-elements','排序元素…'),
  divider('data-end'),
  group('show-hide','显示／隐藏',[
    command('reveal-mesh','显示隐藏项',{shortcut:'Alt+H'}),
    command('hide-mesh','隐藏选中项',{shortcut:'H'}),
    command('hide-unselected-mesh','隐藏未选中项',{catalog:'hide-mesh',
      operation:'hide-unselected-mesh',permission:'hideUnselected',shortcut:'Shift+H'}),
  ]),
  group('clean-up','清理',[
    command('delete-loose','删除松散元素'), divider('cleanup-loose-end'),
    unavailable('decimate','精简'), command('dissolve-degenerate','溶解退化元素',{catalog:'degenerate-dissolve',modes:['v','e']}),
    command('clean-limited-dissolve','有限溶解',{catalog:'limited-dissolve'}),
    command('make-planar','使面平面化',{catalog:'planarize-faces',modes:'f'}), divider('cleanup-planar-end'),
    command('connect-nonplanar','连接非平面面',{catalog:'split-nonplanar',modes:'f'}), unavailable('connect-concave','连接凹面'),
    command('clean-weld','按距离合并',{catalog:'weld',modes:'v'}),
    unavailable('fill-holes','填充孔洞'),
  ]),
  divider('cleanup-end'),
  group('delete-group','删除',[
    deleteRow('delete-vertices','顶点','vertices','v'),
    deleteRow('delete-edges','边','edges','e'),
    deleteRow('delete-faces','面','faces','f'),
    deleteRow('delete-edges-faces','仅边和面','only_edges_faces','e'),
    deleteRow('delete-only-faces','仅面','only_faces','f'),
    divider('delete-options-end'),
    command('dissolve-vertices','溶解顶点',{modes:'v'}),
    command('dissolve','溶解边',{modes:'e'}),
    unavailable('dissolve-faces','溶解面'),
    divider('delete-dissolve-end'),
    command('limited-dissolve','有限溶解'),
    divider('delete-limited-end'),
    unavailable('edge-collapse','塌陷边'), command('delete-edge-loops','循环边',{catalog:'delete-edge-loop',modes:'e'}),
  ],'X'),
];

export function buildMeshMenu({catalog, selectionMode, mergeTargets, hideUnselected} = {}) {
  const enabledIds = new Set((Array.isArray(catalog) ? catalog : [])
    .filter(entry => entry?.enabled === true).map(entry => entry.id));
  const validMode = ['v','e','f'].includes(selectionMode);
  function project({catalog:catalogId, modes, permission, items, action, ...item}) {
    if (items) return {...item, children:items.map(project)};
    return {
      ...item, action,
      enabled: Boolean(action && validMode && (!modes || (Array.isArray(modes) ? modes.includes(selectionMode) : modes === selectionMode)) &&
        enabledIds.has(catalogId) &&
        (permission !== 'target' || (Object.hasOwn(mergeTargets ?? {},action.kind) && mergeTargets[action.kind] === true)) &&
        (permission !== 'hideUnselected' || hideUnselected === true)),
    };
  }
  return shapes.map(project);
}

/** Unknown, unavailable, separator and branch rows cannot dispatch. */
export function meshMenuAction(items, id) {
  if (typeof id !== 'string') return null;
  for (const item of items) {
    if (item.id === id) return item.enabled ? item.action : null;
    if (item.children) {
      const action = meshMenuAction(item.children,id);
      if (action) return action;
    }
  }
  return null;
}

/** Recheck the same intent against live inputs after the root closes the menu. */
export function canRunMeshMenuAction(inputs, request) {
  if (typeof request?.id !== 'string') return false;
  function allowed(items) {
    return items.some(item => (item.enabled && item.action?.id === request.id &&
      item.action.kind === request.kind) || (item.children && allowed(item.children)));
  }
  return allowed(buildMeshMenu(inputs));
}
