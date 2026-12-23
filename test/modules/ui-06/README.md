# UI-06 网格菜单：接入与核验

目录内只提供菜单叶组件、现有命令意图及守卫投影，不安装全局快捷键，不直接执行命令，不修改模型。
原生顺序以 [Blender 5.3.1 / 6dba84d904e6 的视图菜单源码](https://raw.githubusercontent.com/blender/blender/6dba84d904e6/scripts/startup/bl_ui/space_view3d.py) 为准；本机 Blender 4.3.2 为辅助核对，不代表 5.3.1 的画面或可用性完全一致。未接入操作保留禁用占位，不动态加载原生操作资产。网页的面/边/点子集以当前已有命令为准，不宣称原生允许的所有选择域都已覆盖。

## 生产接入

- **宽工具栏**：在已有编辑模式 `MenubarRoot` 内用 `MeshTopbarMenu` 替换旧的网格分组。可以转发 `@close-auto-focus` 给根现有恢复焦点的函数。
- **窄工具栏**：保留已有的「建模菜单 → 网格」`MenubarSub` / `MenubarSubTrigger` / `MenubarPortal` / `MenubarSubContent` 壳，仅把内容换成 `MeshMenuBranch`。不要在子菜单内套另一个 MenubarRoot。
- 两处传入同样的 `catalog`（App 的 `opCatalog`）、`selectionMode`（v/e/f）、`mergeTargets`（以 FIRST/LAST/CENTER/CURSOR 为键的布尔值）和 `hideUnselected`（当前 `canHideMesh`）并监听 `@run="runMeshMenu"`。FIRST/LAST 仅在 `canWeld` 为真且记录顺序与当前选区逐项一致时为真；CENTER/CURSOR 仍需当前 `canWeld`。例如 `canWeld && manual?.length === selection.length && manual.every((id,i)=>id===selection[i])`。
- 由 Reka 处理点击、方向键、Enter 和 Esc；只从 Reka 的 `select` 回调派发，不同时绑定 click/keydown 写操作。Escape 正常关闭菜单，无命令。仅在有效动作已请求时才设置已有的「返回视口焦点」标记、关闭根菜单，再在 nextTick 重新读取实时状态。确认仍在编辑模式且 `canRunMeshMenuAction(liveInputs, payload)` 仍为真后，依现有流程焦点回画布，再分派。
- `run` 是普通对象而非 DOM Event。常规 `{id}` 用实时 `opCatalog` 中相同 ID 的 enabled handler 并以零参数调用。特别是 `weld` 只走现成 `openWeld(true)`；M 标在合并父项，不标在按距离子项。
- `{id:'merge-target',kind}`：若 `openWeld()` 成功，再 `chooseWeldKind(kind)`，继续原生预览／确认流程。 `{id:'delete',kind}`：若 `openDelete()` 成功，再按现有对话框选择写入 `deleteKind`，不直接提交删除。 `{id:'hide-unselected-mesh'}`：复用 `meshVisibility('ISOLATE')`。 `symmetrize` 只调用现成目录命令。

测试：`node --test test/modules/ui-06/menu.test.mjs`。集成后分别在点、边、面域，用鼠标和键盘从宽与窄菜单测试；验证 Esc 与禁用项均不调用命令、M 提示位置、By Distance 参数入口，而不是直接产生写入。
