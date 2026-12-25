# UI-06 网格菜单：接入与核验

目录内只提供菜单叶组件、现有命令意图及守卫投影，不安装全局快捷键，不直接执行命令，不修改模型。
原生顺序以 [Blender 5.3.1 / 6dba84d904e6 的视图菜单源码](https://raw.githubusercontent.com/blender/blender/6dba84d904e6/scripts/startup/bl_ui/space_view3d.py) 为准；本机 Blender 4.3.2 为辅助核对，不代表 5.3.1 的画面或可用性完全一致。未接入操作保留禁用占位，不动态加载原生操作资产。网页的面/边/点子集以当前已有命令为准，不宣称原生允许的所有选择域都已覆盖。

## 生产接入

- **宽工具栏**：在已有编辑模式 `MenubarRoot` 内用 `MeshTopbarMenu` 替换旧的网格分组。可以转发 `@close-auto-focus` 给根现有恢复焦点的函数。
- **窄工具栏**：保留已有的「建模菜单 → 网格」`MenubarSub` / `MenubarSubTrigger` / `MenubarPortal` / `MenubarSubContent` 壳，仅把内容换成 `MeshMenuBranch`。不要在子菜单内套另一个 MenubarRoot。
- 两处传入同样的 `catalog`（App 的 `opCatalog`）、`selectionMode`（v/e/f）、`mergeTargets`（以 FIRST/LAST/CENTER/CURSOR 为键的布尔值）和 `hideUnselected`（当前 `canHideMesh` 且该选择域存在可隐藏的可见未选元素；若无法确认则保持禁用）并监听 `@run="runMeshMenu"`。FIRST/LAST 仅在 `canWeld` 为真且记录顺序与当前选区逐项一致时为真；CENTER/CURSOR 仍需当前 `canWeld`。例如 `canWeld && manual?.length === selection.length && manual.every((id,i)=>id===selection[i])`。
- 由 Reka 处理点击、方向键、Enter 和 Esc；只从 Reka 的 `select` 回调派发，不同时绑定 click/keydown 写操作。Escape 正常关闭菜单，无命令。仅在有效动作已请求时才设置已有的「返回视口焦点」标记、关闭根菜单，再在 nextTick 重新读取实时状态。关闭前捕获文档／版本、活动网格、选择域、逐项选择 ID 和选点顺序，nextTick 确认同一操作上下文仍成立，且 `canRunMeshMenuAction(liveInputs, payload)` 仍为真，再恢复画布焦点并分派。不要只检查命令 ID：边／面挤出共用 ID，但不能换域继续执行。
- `run` 是普通对象而非 DOM Event。常规 `{id}` 用实时 `opCatalog` 中相同 ID 的 enabled handler 并以零参数调用。特别是 `weld` 只走现成 `openWeld(true)`；M 标在合并父项，不标在按距离子项。
- `{id:'merge-target',kind}`：若 `openWeld()` 成功，再 `chooseWeldKind(kind)`，继续原生预览／确认流程。 `{id:'delete',kind}`：若 `openDelete()` 成功，再按现有对话框选择写入 `deleteKind`，不直接提交删除。 `{id:'hide-unselected-mesh'}`：复用 `meshVisibility('ISOLATE')`。 `symmetrize` 只调用现成目录命令。

测试：`node --test test/modules/ui-06/menu.test.mjs`。集成后分别在点、边、面域，用鼠标和键盘从宽与窄菜单测试；验证 Esc 与禁用项均不调用命令、M 提示位置、By Distance 参数入口，而不是直接产生写入。

## 临时接入验收（2026-12-23）

在本卡叶提交 `1904cca` 的副本挂接 App，仅用于验证，不是主线接入。
Chromium 159 + Blender 4.3.2：宽版 1440×900 与紧凑版 880×800 均复核 22 个同序根项。
真实键鼠覆盖点、边、面守卫，M 只标于合并父项，Collapse、Esc、默认 0.001 范围无匹配时不产生写入。
Last 双向走只读预览；First 实际 A→B 与 B→A 各写一次，原生重开各为 8V/8E/2F，分别保留 (-1,-1,0) 和 (1,-0.5,0)。
临时接入未实测关闭瞬间换选区的竞态，也未做 Blender 5.3.1 同构建像素对照。

### 着色子菜单与 MESH-16 / MESH-17 的边界

菜单按原生顺序展示「平滑面／平直面」「平滑边／锐边」「平滑顶点着色／锐顶点着色」。
前两项只在面选择模式且实时目录启用 `shade-smooth-faces` 或 `shade-flat-faces` 时可选，分别以 `{id}` 走原有 handler；目录尚未提供、无效选区或切换模式时不分派。
「平滑边／锐边」分别对应现有目录 `clear-sharp`／`mark-sharp`，仅在边选择模式且对应命令实时启用时以 `{id}` 分派。父层用目录中的 handler 零参数调用，不额外传入布尔值或 DOM 事件。
顶点的锐度项仍是「未移植」，不会调用改变顶点位置的 `smooth-vertices`。本卡不提供着色后端，也不改生产入口。

## 着色临时联动复验（2026-12-23）

基础主线 `cd2f78e`、菜单叶文件 `72f1504`，未改生产入口。
真实 Chromium 159 / SwiftShader 和 Blender 4.3.2，宽版 1440×900
鼠标、窄版 880×800 键盘（含 Enter autorepeat）各四项操作恰一 POST。
每项 Ctrl+S 下载并由独立 Blender 重开，共八份；平滑面、平直面仅变更指定面，
标记与清除锐边仅变更共享边并保留另一个原有锐边。坐标、拓扑、材质、UV、接缝、
折痕、倒角权重、显隐、修改器均未被误改；错误域、未移植项及 Esc 不写版本或存档。
证据与复跑入口：[shading-browser-evidence](shading-browser-evidence/README.md)。
这不是正式 App 接入或 5.3.1 同构建像素验证。

## 关闭菜单后的操作上下文锁（2026-12-24）

可选的接线助手 `captureMeshMenuIntent` / `canDispatchMeshMenuIntent`
位于 `src/modules/ui-06/mesh-menu-intent.mjs`，不自行写文件或挂接 App。
建议 CORE 在现有派发函数中用同一个 live getter，避免仅按操作 ID 校验
（例如边与面的挤出都叫 `extrude`，但语义不同）：

```js
const meshMenuScope=()=>({
  display:display.value, epoch:vertexGroupDocumentEpoch.value,
  revision:state.value?.revision, object:name.value, mode:mode.value,
  ids:sel.value, history:meshPickHistory.value,
})
// meshMenuInputs() returns the current catalog, selectionMode, mergeTargets,
// and hideUnselected; it must read current refs rather than cached values.
function requestMeshMenu(payload) {
  const intent=captureMeshMenuIntent(meshMenuScope(),meshMenuInputs(),payload)
  if(!intent)return
  returnViewportFocus=true
  modelingMenu.value=''
  nextTick(()=>{
    host.value?.querySelector('canvas')?.focus({preventScroll:true})
    if(!canDispatchMeshMenuIntent(intent,meshMenuScope(),meshMenuInputs()))return
    // Dispatch intent.action once via existing adapters described above.
  })
}
```

必须先捕获再关闭；在恢复画布焦点及任何同步焦点回调之后重新读取。
文档代次、版本、网格身份、点边面模式、选区 ID、直接点击顺序任一改变即拒绝；
目录权限也在派发前重新检查。空选区仍可用于显示隐藏项等已有操作。
独立测试：`node --test test/modules/ui-06/menu*.test.mjs`。
本节验证叶模块的上下文锁，不代表生产 App 已接线或浏览器竞态实测。

## Knife (K) 接线：MESH-21 / MESH-22

主线 `e71860d` 已有原生单面、连续共面多面切刀；`App.vue` 的
`knifeCanStart` / `startKnife()` 是既有的工具入口（目前尚无 F3 catalog Knife 条目）。
本卡将 Mesh → Knife 的原占位替换为仅在实时目录有
`{id:'knife',enabled:true}` 时启用的 K 项；所有点、边、面选择域均允许，
但不绕过原生启动守卫。CORE 可以在共享目录中注册以下项，或只在网格菜单的
实时目录内注入相同项：

```js
{id:'knife',enabled:knifeCanStart.value,run:startKnife}
```

**不要**将 `knifeModalPresent()` 纳入菜单打开期间的显示启用条件：
该函数会把菜单本身视为打开的模态，导致始终禁用。捕获操作上下文后，
先关闭 Menubar，再恢复画布焦点并复验上下文与实时目录，然后零参数调用
原有 `startKnife()`（该函数自身再次检查其他模态、工具、可写网格、
遮挡状态和视口条件）。若仍有打开菜单，拒绝启动；不要移除原生守卫。
此操作只启动现有模态，不能直接调用 `knife_segment` / `knife_path` 写入，
只有实际选定两端并确认才由既有路径提交。Knife Project 仍禁用，Bisect 见下文；
不宣称完整版 Blender Knife。新增测试覆盖三域、缺失/关闭/伪造目录、
跨版本/跨域/失去许可，待 CORE 联动后实际验证 K 菜单→ Esc 零写、
单面确认一次原生写入、多面确认一次写入及下载重开。

## 独立面挤出接线（MESH-27）

主线 `abfd990` 已提供真实 F3 目录 `individual-extrude`（挤出各个面）
及原生参数对话框。Mesh → Extrude → 挤出独立面 只在面选择模式且
该目录行实时启用时返回 `{id:'individual-extrude'}`。
沿用既有 E 区域挤出；不给独立面添加 E 快捷键或直接调用后端操作
`extrude_individual_faces`。父层捕获上下文，关闭菜单、恢复焦点后复验，
再用原有 catalog handler 零参数打开 `openIndividualExtrude()`。
该方法自检其他模态并重新计算 `individualExtrudeEligibility`；
只支持 2–16 个独立凸平面开放四边面，不绕过原生限制。
打开对话框不写档；仅由既有确认入口提交，取消及无效选区不写。
本卡不修改 App 或 worker，不声称生产网格菜单已经接入。

## 变换与平分接线（MESH-31 / 32 / 33）

以 Blender 5.3.1 的 `VIEW3D_MT_transform` / `VIEW3D_MT_transform_base`
为子菜单顺序依据。Mesh → Transform 中的「球形化…」`Shift+Alt+S`
（点模式）和「法向缩放…」`Alt+S`（点、边、面模式）分别使用实时
目录 `to-sphere` 和 `shrink-fatten`。其他变换项在本菜单保留禁用占位，
即使部分功能已可通过独立的视口快捷键操作，也不在这里另行绑定。
「平分网格…」在 Mesh 根菜单、投影切割前，无快捷键，仅面模式、实时
目录 `bisect` 启用时可选。此处不包含内插面或选择菜单命令。

以上三项只发出 `{id}`。父层关闭菜单、复核实时目录及留存操作上下文，再
把对应已存在的 handler 零参数调用。可写性、完整选区、形状约束、活动模态和
参数检查仍由原有入口处理。Leaf 不写入网格，不新增操作，仅在确认后走
原有提交路径。

## 沿法线挤出、旋绕与清理接线（MESH-35–39 / 41）

按 Blender 5.3.1 的 `VIEW3D_MT_edit_mesh_extrude` 和
`VIEW3D_MT_edit_mesh_clean`，沿用六个原有行与原生顺序；这些新接入项
均不添加快捷键提示。

| 原菜单行 | 实时目录 ID | 现有功能选择模式 |
| --- | --- | --- |
| 沿法线挤出面 | extrude-normals | 面 |
| 旋绕 | spin-wire | 点／边 |
| 删除松散元素 | delete-loose | 点／边／面 |
| 溶解退化元素 | degenerate-dissolve | 点／边 |
| 使面平面化 | planarize-faces | 面 |
| 连接非平面面 | split-nonplanar | 面 |

所有项均只发出 `{id}`，父层保留操作上下文并关闭菜单、恢复画布焦点后
复验原始文档版本、对象、选择域/选区与实时目录，再零参数调用原有 handler。
几何条件、活动模态及参数不在 Leaf 重实现。

**使面平面化是既有的单步提交**（`makeFacesPlanar()`），不另设弹窗或
预览，不伪称有一次额外的确认。其余五项打开既有参数对话框，确认才会提交；
取消、无效选择或旧意图不应写入。Face 中的单面内插、实体化、外扩和其他
选择菜单命令不在本卡的 Mesh 顶栏菜单；塌陷项的独立接线见下文。

## 合并 → 塌陷（MESH-43）

原生 5.3.1 的 Merge enum 顺序为 CENTER、CURSOR、COLLAPSE、FIRST、LAST，
随后分隔线与 By Distance（见固定源码的 `merge_type_items`）。
塌陷保留第三行与原有 ID `merge-collapse`，仅点模式启用；M 仍是合并父菜单快捷键，
不为该子项分配独立快捷键。

主线 `2a82513` 已有独立原生塌陷控制器、能力开关及指针合并菜单，但全局
opCatalog 尚未注册该项。父层必须在 Mesh 菜单的**实时目录**增加以下合成条目，
而不是沿用 `weld` 或 `merge-target`：

```js
{
  id: 'collapse',
  enabled: collapseMenuAvailable.value &&
    mergePointerAllowed(weldScope.value).includes('COLLAPSE'),
  run: openCollapse,
}
```

`collapseMenuAvailable` 已包含 idle 阶段及 `collapseEligibility`，而后者要求
服务端严格能力 `collapseWireEnabled===true`、完整独立开放线链和其它原有选择约束。
`mergePointerAllowed(weldScope.value)` 再确认现有合并作用域允许 COLLAPSE。
不要把 `collapseBlocked()`、`pointerAddModalPresent()` 或整个
`mergePopupBlocked` 作为菜单展开期间的启用条件：它们会因当前菜单打开而拒绝。
保留位于实际启动处的守卫。

Leaf 只发出 `{id:'collapse'}`。父层捕获真实操作上下文，先关闭菜单，等待 DOM
退出菜单状态并恢复画布焦点，然后再次核对同一文档、对象、版本、选择域/选区、
`canRunMeshMenuAction` 与上述实时目录；若原来允许但现在不允许，立即拒绝。
只有这些检查通过才零参数调用 `openCollapse()`。控制器自身再核对阻挡状态、idle
和真实作用域，先执行只读原生预览，仅显式应用才写入；取消由原有控制器处理。
不从菜单直接发送 API、不等同于合并到中心、不绕过预览确认，也不接管指针 M 菜单。

## 删除 → 循环边（MESH-44）

原生 Blender 5.3.1 的 `VIEW3D_MT_edit_mesh_delete` 末组为 Edge Collapse、
Edge Loops（`mesh.delete_edgeloop`）。沿用最后一项的行 ID
`delete-edge-loops`，不添加快捷键；X 仍提示删除父菜单。
主线 `5a31fa7` 的现有 opCatalog ID 是单数 `delete-edge-loop`；
本叶只在边模式且该条目录实时启用时发出 `{id:'delete-edge-loop'}`。
Edge Collapse 保持禁用，且不把普通 Delete、Dissolve Edges 或后端操作名
映射为此操作。

原生能力 `deleteEdgeLoopEnabled===true`、idle 阶段及严格
`deleteLoopEligibility` 已由主线 `deleteLoopMenuAvailable` 汇总。
目前仅支持完整三层矩形闭壳（12V／20E／10F）的中间四边循环，不宣称支持任意边循环。
父层捕获当前文档/对象、版本、选择域及选区，关闭 Menubar、等待菜单 DOM
退出并恢复画布焦点，再复验同一上下文、实时目录及 `canRunMeshMenuAction`；
通过后仅零参数调用既有 handler `openDeleteLoop`。该控制器在实际启动前再次
检查 idle、阻挡与实时作用域。不要在显示菜单时用会把当前菜单视为模态的
`deleteLoopBlocked()` 替代 `deleteLoopMenuAvailable`，也不得移除控制器守卫。
启动只做只读原生预览；确认才由现有控制器提交，取消/过期由其处理。
本卡不直接调用 API、不改 App、不接管指针 X 菜单。

## 挤出 → 挤出顶点（MESH-46）

Blender 5.3.1 的 `VIEW3D_MT_edit_mesh_extrude` 将
`mesh.extrude_vertices_move` 放在挤出边之后、分隔线之前。保留行 ID
`extrude-vertices`。原生默认 E 键绑定的是上下文挤出
`view3d.edit_mesh_extrude_move_normal`，不是单独的顶点挤出操作。
这里的 E 只是主线已存在的网页上下文快捷键提示：点模式中，画布聚焦时的
未组合、非重复 E 调用 `openExtrudeVertex()`。不新增键盘监听，也不修改
边/面模式原本的 E 区域挤出。

主线 `8a2b46c` 的独立目录 ID 是 `extrude-vertex-wire`。
服务端默认启用，`MODELER_DISABLE_EXTRUDE_VERTEX=1` 时关闭；
只有实时状态 `extrudeVertexEnabled===true`、单个独立点或开放裸线端点
及其它原生作用域通过，且没有占用的 wire preview owner，才由现有
`extrudeVertexMenuAvailable` 投影为可用。不宣称支持任意点网格或多个选择点。
Leaf 仅在点模式及该条实时目录严格启用时发出 `{id:'extrude-vertex-wire'}`，
不由通用区域 `extrude`、后端操作名或行 ID 替代。

父层捕获同一文档/对象、版本和选择域/选区，关闭菜单、等待 DOM 退出、
恢复画布焦点并复核当前上下文与实时目录、`canRunMeshMenuAction`；
通过后仅零参数调用现有 `openExtrudeVertex()` handler。实际启动时其自身
再核验 `wireEditBlocked('extrude-vertex')`，不可绕开；也不要用这个会
识别当前菜单模态的函数来替代展开菜单期间的可用性计算。
打开只建立数值参数草稿，**不发送预览或写入**；用户明确点击 Preview
才请求原生预览，明确 Apply 才走已存在的控制器提交。取消或过期沿用现有流程。
本卡不接管顶点菜单或 E、不直接调后端，也不实现裸边细分。

## 正式入口候选（2026-12-26）
以 PR #101 合并后的 `deaf552e11cf9b5ddb9ad6fb62028afca68d287b` 为基础，连接实际宽、窄菜单到共同的 UI-06 叶组件及既有原生目录。只修改网格菜单入口，不改其他物体菜单、后端几何操作或默认开关。回填焦点在 Reka close-auto-focus 回调迟到情况下仍保留画布焦点。真实 Chrome 宽窄验证了 A→B 选区竞态零写、正常 A 恰一次原生操作、B 不变、Ctrl+S 下载重开、Ctrl+Z 恢复原字节；22+9 菜单顺序及弹层边界通过。见 [接入实测](app-integration-evidence/README.md)。未跑性能或宣称桌面 Blender 5.3.1 像素级一致。
