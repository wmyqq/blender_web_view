# README 详细参考

> 根目录 README 只保留简介、当前状态、启动入口、安全边界和大模块目录。本文件承载小模块说明、文件清单、验收证据与历史版本；新增细节优先写入对应 `docs/` 专项文件。

## 当前文档基线

- 以 `d38f074`（DOC-08）为整理前主线，QA-79–QA-87 已完成 Skin CustomData 生命周期链的原生验证。
- [QA-79–86 与 MESH-101–113 边界交接](coverage/qa-79-86-and-mesh-101-106-111-113-boundaries.md) 记录输入/输出拓扑、Skin rows、UV/material/seam/hidden/selection、source/reopen/no-write 证据及 no-op/blocker 边界。
- MESH-101 是 Screw，MESH-102 是 Average Normals；两者与 MESH-159 custom normals/shape-key guards 的冲突前置条件均以专项文档为准。
- 共享 CORE（`src/App.vue`、`server/index.mjs`、`server/worker.py` 与菜单接线）不在本次 README 整理范围。

## 历史 README 内容

# README 详细内容（历史保留）

> 本文件完整保留 DOC-04 前 README 的功能、验收和版本细节。根目录 README 只保留入口摘要；后续详细内容应更新本文件或对应专项文档。

# Blender Link · 网页建模台
本项目由多个 Dot 协作开发。

给人和浏览器 Computer Use 使用的 Blender 风格网格编辑器。**Vue + Reka UI 做界面，Three.js 做视口和拾取，Blender 无头端执行建模并保存原生 .blend。** HTML 画布不是唯一入口：常用命令都有可找到的菜单、按钮和可访问名称。

## 启动与使用

需要 Node.js 22.12+、Blender 与启用 WebGL 2 的桌面浏览器。此仓库提供源码。克隆后先在项目目录运行 `npm ci` 和 `npm run build`。完整回归的基线为云端 Linux + Chrome + Blender 4.3.2。Blender 5.3.1 Linux 已有历史针对性验证（启动、居中环切、原生存档下载与撤销、部分编辑/UV 属性兼容，以及旧范围内带仿射 UV 的 MESH-42 外插邻面真实 Chrome 操作和原生重开）；这些证据不覆盖本轮 MESH-35–42 扩围，尚不代表完整兼容。Windows 11 打包脚本未在实机完成全套复验。

- **Windows 11**：构建后，双击 `Start-Windows.cmd`。若 Blender 在 D 盘且无法自动找到，打开 CMD，指定 `set "BLENDER_BIN=D:\Apps\Blender\blender.exe"` 再运行脚本。
- **Linux / macOS**：`BLENDER_BIN=/path/to/blender node server/index.mjs`；若 Blender 已加入 PATH，可直接运行 `node server/index.mjs`。
- 出现 `MODELER_READY` 后打开 **http://127.0.0.1:8787**。保持此进程运行。Ctrl+C 关闭，重启后从工作目录已保存版本接续。
- `文件 → 打开 .blend` 读取可信文件的副本，浏览器导入上限 64 MiB；大文件用 `BLEND_SOURCE` 绝对路径启动，并给 `MODELER_DATA` 一个新目录。相对路径外链资源建议先打包，不保证浏览器导入后延续外部依赖。
- `文件 → 下载当前 .blend` 或右上角按钮保存副本。每次成功编辑自动落盘；编辑历史保留最近 32 个版本，不覆盖原文件。

## 建模优先功能

[网页建模快捷键与适用范围](网页建模快捷键与适用范围.md)：可用入口、取消规则、受限高级操作及独立候选的验证状态。 最新累计源码候选已在云端 Chrome 定向实测模式菜单备用按钮、句点枢轴、M 到中心合并的显式提交与原生存档撤销、小键盘焦点；下一累计候选另已定向实测 X／Delete 单点删除指针菜单、取消、预览、原生提交与撤销。 UI16 的 Shift+G 选择相似指针菜单已接入现有七项边/面域网页选择功能，真实 Chrome 定向实测默认立方体按边长及面积匹配并选中全部边/面，未写入存档；其余五项仍以自动化验证为证。具体边界见该说明第 5 节，尚非完整发布验收。

UI17–19（累计候选）：Linux Chrome + Blender 4.3.2 已定向实测两条线链悬停 L/Shift+L 点/边增减选、X-Ray 拒绝且不写档；边/面操作备用按钮分别完成单边 UV 接缝标记、单面三角化预览与原生写入/撤销。原生重开及归档校验通过。Ctrl+E/Ctrl+F 是否被浏览器直接传递及其余菜单项全量物理验证不在该证据内。详细记录见[第 5 节](网页建模快捷键与适用范围.md)。

MESH-43：编辑模式 M 菜单现支持受限的完整独立开放线链塌陷（只支持顶点域、无面网格），原生预览与显式确认，不是普通合并。独立候选已通过 Linux Blender 4.3.2 / 5.3.1 专项真实试验；gated Chrome → 4.3.2 存档重开实测 8V/4E/0F → 5V/1E/0F，取消不写档并可撤销。当前发布候选默认启用；设置 `MODELER_DISABLE_COLLAPSE=1` 重启可禁用。最终整合树完整回归仍待验证，详情见[MESH-43 操作与验收边界](../test/modules/mesh-43/README.md)。

MESH-44：X／Delete 与 F3 受限删除边循环，三层矩形闭壳整圈选中时原生预览及确认。独立 4.3.2/5.3.1 专项默认及停用开关均通过；累计 Linux Chrome 已实际验证简单盒壳 12V/20E/10F → 8V/12E/6F，取消不写档、F3 确认和原生档案撤销。完整累计回归尚待验证，详情见[操作合同](../test/modules/mesh-44/README.md)。

MESH-45/46：受证书约束的独立裸边等分（边选择域，边菜单 Subdivide／F3）与独立顶点挤出（单个孤点或裸线端点，点选择域 E／F3／顶点菜单，明确本地轴向距离）。原生预览、取消无写档，显式 Apply 才写入。两者此前 gated 原生 Linux 4.3.2/5.3.1 专项各 2/2 通过，四操作交叉证明两版本各 2/2。修复后的 gated 官方 Linux 5.3.1 + Chrome 两操作均实际验证 5V/2E/0F→6V/3E/0F、精确原生重开及逐字节撤销；随后的默认启用精确候选 522d66e2 已通过官方 Linux Blender 5.3.1 专项原生 6/6、零失败或跳过（M45 17.558 s、M46 9.853 s、四操作矩阵 7.113 s；均包含停用开关拒绝），随后精确文档候选 fea2418b（可执行源码及测试未改）亦通过 Linux Blender 4.3.2 默认启用专项 6/6、零失败或跳过（M45 25.936 s、M46 24.653 s、四操作矩阵 13.956 s）。累计完整门禁仍待复验。重启前可分别设置 `MODELER_DISABLE_SUBDIVIDE_WIRE=1`、`MODELER_DISABLE_EXTRUDE_VERTEX=1` 停用。详情：[M45](../test/modules/mesh-45/README.md)、[M46](../test/modules/mesh-46/README.md)、[交叉证明](../test/modules/mesh-45-46/README.md)。

- **基本几何体**：Shift+A 在主视口指针处打开添加菜单，支持平面、立方体、圆轮廓、网格平面、UV 球、棱角球、圆柱、圆锥、圆环、猴头（Suzanne）和空网格。以 Blender 当前 3D 光标为默认添加位置；F9 或左下「调整上一步」可重算大小、分段、封口、位置和旋转等。物体模式添加为独立对象；编辑模式添加至活动网格，保留原点、对象变换和修改器。空网格只作为独立对象创建。
- **删除对象（CORE13 限定范围候选）**：物体模式单选一个普通独立、无材质槽、无依赖网格，聚焦主视口按 X／Delete，等待原生预检并明确确认才删除；取消不写档。删除最后一个网格时保留相机灯光，撤销可恢复原生存档。普通 CORE13 路径仍拒绝带材质槽的对象；复杂对象不支持，CORE14 独占材质保留是下述单独确认路径。Linux 4.3.2/5.3.1 已通过独立原生删除验证，4.3.2 Chrome 已定向验证预检、取消、两次删除与撤销；累计发行门禁未完成。可由管理员设置 `MODELER_DISABLE_OBJECT_DELETE=1` 完全停用。
- **删除对象并保留独占材质（CORE14 默认可用发行候选）**：同一物体模式 X／Delete、F3、物体菜单或 UI21 右键 Delete，单一简单本地 DATA 独占材质须原生预检证明实际唯一所有者、无 Fake User、无真实库来源弱引用，才出现单独明确确认；取消不写档，确认才设置 Fake User 并删除整个对象和专用网格。材质可经 MAT17 绑定到现有空 DATA 槽，无克隆；撤销恢复对象及原 Fake User。官方 Linux 5.3.1 实际 Chrome+原生重开与 Linux 4.3.2／5.3.1 定向原生证据已取得（原开发开关候选），默认可用转换已通过 Linux 4.3.2／官方 5.3.1 定向原生测试各 6/6（合计12/12）及官方5.3.1无开发开关 Chrome 右键删除→明确保留→撤销、原生存档重开；累计发行门禁仍待完成。官方 5.3.1 工厂材质真实来源弱引用仍拒绝；不清理其他数据或支持共享、复杂材质。独立停用 `MODELER_DISABLE_MATERIAL_PRESERVE=1`；全局 CORE13 停用同时关闭两条删除路径。
- **顶点编辑**：切到「建模」或「编辑模式」。点／边／面选项及快捷键 1／2／3；Shift 加选；浏览器画布聚焦后按 G 开始移动；X/Y/Z 锁定世界轴，可输入数值，左键或 Enter 确认，右键或 Esc 取消。工具栏移动手柄仍可拖。B 框选，Alt+Z 切穿透；可按序选点建边／面（F），选边／面挤出（E），可删点边面、重算法线。
- **环切**：选择左侧环切工具，或视口聚焦后按 Ctrl+R。悬停边预览，滚轮或数字调整 1–4 刀。单刀左键进入滑移、右键居中；多刀等分，左键一次提交。进入滑移前右键取消；进入滑移后右键是居中确认，Esc 才取消、不写入。失焦或范围变化会取消。三角面和 n-gon 停止传播，非流形或冲突路径拒绝。
- **镜像**：在「属性 → 修改器」添加真正的 Mirror 修改器，支持 X/Y/Z、切分及反向、裁剪锁缝、中心合并、容差。单侧网格可直接复制并合并；双侧不应默认叠镜像，先启用切分并核对保留侧。可应用由网页创建的镜像。
- **布尔**：添加两个网格并错开；在目标对象的「修改器」页选差集／并集／交集及另一对象，设置真实 Blender EXACT 布尔。物体模式可看结果；可保留修改器或应用到网格；遮挡时用大纲隐藏切割体。对非封闭几何的结果通常不可靠，优先使用闭合网格。

## 原生布局与视角

- 「布局」「建模」从当前 .blend 的 Layout／Modeling 矩形区域推导左／右与上下的初始比例。分隔线可拖，「视图 → 恢复 Blender 原始分栏」可复位，切换工作区时应用对应文件比例；过小区域受可操作尺寸限制。复杂和不兼容的布局回退到网页分栏。
- 采用 Blender 的 +Z 向上，前视从 −Y；右视从 +X，顶视从 +Z。鼠标中键旋转、Shift+中键平移，滚轮缩放；小键盘 1/3/7 前／右／顶，Ctrl 切反面，5 切透视／正交，小键盘 2/4/6/8 旋转并自动转到用户透视；小键盘小数点框入选中、保持当前角度和投影；普通反引号键打开视图导航菜单。45° 用户视角是网页附加入口，部分相机/框选选项按条件可用。页面上的轴按钮也可以点。
- 「视图 → 恢复 Blender 原生视角」读取 Blender 会话的视角四元数、焦点、距离、焦距和裁剪面；常规透视按上游镜头换算适配窗口长宽。右上角「原生布局与快捷键」从 Blender 工作区列出实际 Area，便于逐项查缺。
- **不宣称整套 UI 已像素级一比一。** 布局工作区底部提供只读动画时间轴，不编辑关键帧；版本历史也可恢复存档。相机灯光只显示、不可编辑；已有受限 UV 图层查看/新建/切换/命名、按面原生展开/固定点/重置、整张活动图层打包与统一岛比例，以及材质槽查看/新建/绑定/分配/调整与实心材质显示色。不是完整 UV 编辑器或材质节点编辑器；材质预览/渲染、雕刻、关键帧编辑、任意区域拆分未移植。非 Mesh 数据不会被编辑；共享/链接和形态键网格主要只读。单对象原始网格上限 30,000 点、边或面，额外的场景网格有轻量显示预算。

## 源码、安全与复验

验收状态：主干先合入 [PR #250](https://github.com/wmyqq/blender_web_view/pull/250)（MESH29–34、CORE12 及限定 5.3.1 兼容），Linux Blender 4.3.2 完整回归 873/873；随后 [PR #254](https://github.com/wmyqq/blender_web_view/pull/254)（MESH35–42、快捷菜单 UI07–14 与 5.3.1 定向兼容，合并提交 `d30d55e3`）完整回归 961/961、零失败/取消/跳过/待办（274 个默认发现测试文件）。上述是历史精确源码基线；MESH-35–42 本轮扩围及后续 UI15 删除菜单、UI16 选择相似不在这两次完整回归的精确源码范围内。

`npm ci && npm run build` 重建。运行 `npm test` 需要 Blender；样例和验收记录见 `qa/`。此版本只绑定 127.0.0.1；只接受同源有令牌的编辑请求，不接收任意 Python 指令，加载 .blend 时禁用脚本。不要直接开放到公网。远程主机可通过已有授权的 SSH 隧道（例如 `ssh -N -L 8787:127.0.0.1:8787 user@your-server`）使用。该发行包不含 Blender 二进制，不需要克隆官方仓库才能运行。

当前 [Blender 4.3.2 官方对照源码](https://github.com/blender/blender/tree/32f5fdce0a0a571a39198edf8d7b5d719bf59f2c)，通过右上角「原生布局与快捷键」可分别查看 Blender Link 应用、实际 Blender 后端与对照源码。源码用来核对布局和操作行为，不是启动运行所需；前端独立实现，不打包 Blender 源码或复制其界面图标。[Reka UI](https://reka-ui.com/docs/overview/introduction) 负责不带样式的无障碍控件。


## 0.161.0

布尔面板可直接选中已保存的切割体。隐藏的普通可编辑切割体显示后再选中，不改渲染开关；不可选的对象保持隐藏。可见切割体只改变网页选区。镜像选择支持 F9 局部 X/Y/Z 与保留原选区。

## 当前版本号 0.162.0

从布尔修改器面板打开切割体后，编辑完成回到物体模式，可在「对象」属性中点击「返回布尔目标」。只切换选区和属性面板，不改模型或可见性。


### MESH-35–42 八项高级建模扩围

本轮八项均已完成源码扩围，不再按固定小型测试网格限制常规建模：

- **沿法线挤出 / 面平面化**：单面及不规则、相邻或分离多面选区，支持 n-gon；沿法线调用 Blender 原生区域挤出宏、正负距离与 Even Thickness，面平面化调用原生单次迭代，允许共享顶点随选面移动。
- **拆分非平面 / 删除松散 / 退化溶解**：原生判定相邻或凹多边面的实际划分；清理选中孤点、裸线及显式启用的松散面，必要时可清空网格但保留对象；原生阈值处理多个退化边或选定端点，保留实际属性融合与未受影响的几何。
- **面实体化 / 旋绕 / 外插邻面**：相邻或分离、凹面、折弯及普通闭合面选区的正负厚度；局部或多个开放/闭合轮廓、轴上点、孤立点的正负全圆旋绕，首尾合并可选；不规则单面或多面选区从未选邻面原生产生条带，不要求固定矩形和固定条带数量。

仍遵循原生几何语义。全选闭壳沿法线挤出可能复制壳；面实体化部分选区可能产生多面共边；旋绕不会自动焊接轴上重合点；外插邻面至少需要一条连接未选邻面的边。大距离可能导致重叠，不能保证自动修复或无自交。各项仍保留实际适用的本地独占可写原始网格、受支持属性、有限参数、合法拓扑及编辑预算保护（单网格至多 30,000 点、边或面）；不等同任意复杂对象、多物体编辑或全部 Blender 参数。

本轮采用 Linux Blender 4.3.2 专项原生 HTTP、独立原生操作对照、归档下载重开及逐字节撤销作为功能验证，配合实际 Chrome 定向入口、交互与显示验证。详见[当前操作范围与逐卡验收说明](网页建模快捷键与适用范围.md)。不将这些专项证据视为新的整合全量发布门禁、性能测试、整套 UI 像素级一比一或 Blender 5.3.1／Windows 扩围兼容证明。

八项扩围与 UI-06 入口组合的定向 Node 功能测试 63/63 通过，Vite 构建通过；并逐项完成原生及真实浏览器验证。未执行性能压测。

### 网页直接操作补充（Linux Blender 4.3.2，定向功能与视觉验证）

- 编辑模式边倒角左侧工具：选中小型封闭凸壳的一条三价凸棱，拖黄色外向手柄，滚轮调 1–4 段；只有当前原生预览返回后释放才会提交。零偏移、Esc 取消不写档；不扩张原 Ctrl+B 倒角适用范围。真实 Chrome 的两段示例由 8 点/12 边/6 面变为 12 点/18 边/8 面，Blender 独立原生对照一致，撤销恢复原档。
- 物体模式原点标记使用对象实际世界矩阵的位置，不是包围盒中心。活动对象和其他选中对象使用不同颜色；不增加新的可选择对象或修改存档。普通对象与偏移原点对象已定向检查。
- 面选择模式 L／Shift+L 在悬停的明确可见原始面上增加／取消关联选择；采用 Blender 新鲜面域默认 UV 缝合线分隔。隐藏面、隐藏边与遮挡拒绝，锐边和 UV 坐标不连续本身不是该默认分隔条件；不改变 Ctrl+L。实际浏览器验证了跨锐边、止于缝合线、隐藏与遮挡、增减选；无原生写档。
- Knife 左栏工具与快捷键在首个切点锁定之前也会显示当前原始边／点的绿色吸附候选；移离有效位置、视口或取消即清除。真实两边点击并 Enter 的单面示例由 4 点/4 边/1 面变成 6 点/7 边/2 面，独立原生重开与撤销通过。
- 大纲选中名称和独立物体类型图标按 Blender 样式修正；隐藏、渲染禁用、禁止选择的显示区分。普通对象真实隐藏及恢复接口保持不变，独立原生重开验证共享数据、父关系、禁选、预先隐藏对象和拓扑未被改动。
- 视口顶部点、边、面域采用独立的 Blender 式选择图标，快捷键及真实选择行为不变。挤出工具可先激活，再选中单个有效面并拖动手柄；空白取消选面仍保留工具，待命时可使用小键盘小数点框入选区。
- 物体模式「选择 → 按模式选择」及 F3 同名入口通过 Blender Python 原生 fnmatch 计算，支持大小写、扩展选区和中文名称；匹配不可选类型时明确拒绝，不猜测、无编辑写档。当前模式字段最多 64 UTF-8 字节；仅当前可见可选对象，保持活动对象。
- 内插工具也可先激活后选面；空白取消选面保留工具，待命时小键盘小数点可框入选区。真实鼠标内拖操作仍由 Blender 生成候选与最终网格；不扩大单个凸平面适用范围。
- 物体模式「选择 → 成组选择」支持直接子级、递归子级、父级和同级，使用真实 Blender 对象关系而非名称猜测。递归不跨越隐藏／禁选中间节点，父级成功时使其为活动对象；可替换或扩展选区，不写入工程。
- 边倒角工具可先激活，再拾取原有适用范围内的凸棱；空白清除选边而保留工具，重新选中才显示手柄。可在待命时框入选区，保持原生段数及 2 段实测几何、撤销。
- 视口左上信息遵循 Blender 两行布局：实际视角及 Local 状态、当前显示帧与活动对象。预览帧切换和未选中的活动对象也能正确显示；不假定活动集合，默认统计关闭，底栏点边面统计保留。
- 编辑模式旋转和缩放左栏工具可在零选择时激活，再拾取元素；编辑 Move／Rotate／Scale 待命时可框入选区，活动预览期间仍阻止视角变化。当前定向验证实际旋转原生写档与撤销，缩放新入口/手柄显示已验证，既有缩放操作域不变。
- 物体模式「选择活动相机」和 F3 使用当前参考 3D 视口真实局部相机或场景相机；局部相机未设置不误回退。不支持隐藏、禁选或不在当前视图层的目标；只选择不改变当前取景方式，不写档。
- 四种编辑器标题图标采用 Blender 式语义（3D 视口、大纲、属性、时间轴），仅外观变化，没有添加虚假的编辑器切换按钮。
- 左栏持久框选工具可在物体／编辑模式保持激活；短点击沿用普通拾取，拖框替换、Shift 加选、Ctrl 减选、Esc 取消当前拖框。现有 B 单次框选仍可用。物体框选沿用原始三角形多深度命中；不扩大此前支持范围、不写档。
- 右侧属性导航五个已有分类（工具、物体、网格数据、修改器、材质）的图标形状和颜色按 Blender 原生主题统一，现有标签切换、具体属性及实际修改器状态不变。
- 成组选择新增「集合」：按 Blender 原生直接集合成员（不递归）查询。零／单集合直接处理；多集合明确列出实际候选，默认替换先清可见选区，扩展模式保留旧选区，取消也遵循该语义。隐藏、禁选、歧义或不支持的对象类型按明确边界处理；原生文件保持不变。
- 持久圈选工具在左栏持续激活，鼠标按下开始笔划、松开结束；左键替换再连续追加，Shift 加选、Ctrl 减选，独立半径 1–512 像素。原 C 单次模态仍使用原半径与按键。物体使用真实原点，编辑使用现有可见性拾取范围，不写档。
- 物体镜像选择使用 Blender 的真实名称翻转规则（包括后缀、数字及 Unicode），并按原生视图层选区顺序处理；不是按照空间坐标寻找对称物体。仅对原生名称缓冲可精确表示的对象开放，匹配不支持类型或歧义拒绝，不写档。
- 物体／编辑模式选择框添加原生语义图标，保留真实模式切换和现有快捷键。
- 左工具栏按选择、变换和建模操作分组；较短视口内工具栏独立垂直滚动，确保末端已有工具可触达，不误触视口缩放，不更改原有操作顺序。
- 持久套索工具在物体模式按真实原点，在编辑模式仅开启穿透时支持三态（替换／Shift 加／Ctrl 减）；短点击维持真实普通拾取，拖动才绘制闭合路径，Esc 保留选区。编辑实心模式仍使用既有 Ctrl+右键加减，不假装支持完整持久套索。
- 中等宽度 3D 编辑器头部按实际可用空间换行，保持模式下拉、着色、透视及穿透等真实控件可读、可点击。宽屏保持单行，既有紧凑菜单规则不变。
- 左侧选择工具组合为同一个 Blender 式工具槽，显示当前真实工具。右下角、长按或键盘打开普通／框选／圈选／套索菜单；不可用项保持禁用，切换后焦点返回视口，原算法与快捷键不变。
- 物体模式「选中项到活动项」通过 Shift+S、物体菜单及右键菜单直接执行 `bpy.ops.view3d.snap_selected_to_active()`：各选中对象的原点分别对齐活动对象原点，不使用游标或保留组偏移。当前范围为 2–64 个普通独立可见可选本地网格；复杂父子、约束、动画、锁定或修改器等拒绝。原生保存保持其他对象、网格、非位置通道及原存档选择，撤销恢复原档。
- 持久框选、圈选和套索各自拥有实际顶栏模式：替换、扩展、减去；Shift／Ctrl 临时覆盖且不改变工具默认。旧 B／C／Ctrl+右键保持原行为。框选和套索尚未支持的差集／交集项明确禁用。
- 窄属性区四个已有选择按钮自适应成 4、2 或 1 列，不将中文逐字挤成竖排；原有操作及禁用状态不变。
- 物体模式的「选中项到游标」新增不保留偏移的独立原生操作 `bpy.ops.view3d.snap_selected_to_cursor(use_offset=False)`，1–64 个普通独立可写网格的原点分别到真实游标位置；原有保留偏移操作及编辑模式语义不变。原生重开核对游标、非位置通道、数据及原存档选区，支持撤销。
- 框选和套索在已验证的物体／编辑穿透点及面适用范围内增加差集（XOR）和交集（AND），保持原生空命中行为（框选空交集无变化、套索空交集清除可选域）及隐藏／屏幕外保护。边和未验证实心范围仍禁用组合模式，圈选仍为原生三项。
- 窄属性区的本地加点坐标字段改为清晰的 XYZ 纵向数值输入，保留原本的加点动作；真实输入正负小数后原生新增独立顶点，原网格未改变。
- 窄镜像参数区将轴组标题与 XYZ 控件分行，裁剪与合并选项也保持完整可读；宽区保留原一行布局。定向真实提交 X→XY，原生存档重开确认原参数、拓扑及对象矩阵保留。
- 挤出工具组保持已有 Region 法线鼠标手柄，并提供真实「沿法线」「挤出各个面」数值入口；两者使用原有 Blender 后端确认及撤销，未支持的流形挤出和挤出到游标明确禁用。
- 编辑模式新增「选中项到游标」不保留偏移：在隔离原生网格直接执行 Blender `snap_selected_to_cursor(use_offset=False)`，核验原始顶点身份、拓扑、选区及未选点，再将原生所选坐标写回原网格。选点会汇合但**不会焊接**，原点边面数、UV/属性、材质及原存档选择保留；复杂／隐藏／不可写网格拒绝。原有保留偏移入口保持。
- Knife／Bisect 工具组保留原有真实鼠标 Knife 切割，新增局部轴平分的数值入口；仅在原生许可的选区开放。真实 X=0 平分立方体产生 12 点／20 边／10 面，可撤销。
- 窄布尔参数区交集、并集、差集纵向完整显示，宽区保持横排，原 EXACT 求解、切割对象及保存逻辑不变；已验证真实差集改并集的存档重开。
- 编辑「选中项到活动项」仅在当前点／边／面域存在完整真实直接点选历史和活动元素时开放；批量选择不凭空猜活动项。通过隔离原生 Cursor to Active/Selection to Active 得到真实中心及结果，原始游标、未选点、属性与拓扑均保持，选点汇合但不焊接；原生存档可撤销。
- 左栏新增受限鼠标立方体放置：物体模式顶视正交、以真实 3D 游标 Z 为底面高度，拖动对角预览固定比例立方体，释放调用已有 Blender 原生 primitive 创建；Esc／短点击／离开有效视角不写档。不是任意表面或自由长方体放置；原添加菜单保持。独立原生重开验证世界几何、UV、其他对象及游标，并可撤销。
- 左栏添加几何体组新增受限 UV 球体鼠标放置：固定比例圆形直径预览、游标 Z 底面、球心为该高度加半径，释放调用原生 UV Sphere（32×16）。保留立方体放置，并明确禁用尚未接入的其它鼠标放置工具；原添加菜单全部保持。
- 编辑「游标到活动项」依据完整真实点选历史调用 Blender 原生 `snap_cursor_to_active()`，仅修改原生游标位置，保持旋转、原网格与选区、其他对象变换；原生重开及撤销均验证。
- 编辑属性区移动／挤出的本地轴、距离输入在窄区清晰分栏，完整显示精确负小数，宽区恢复并排；真实数值移动保持其它轴、拓扑与矩阵。
- 添加工具组新增圆柱体鼠标放置：顶视正交的固定比例圆形直径，底面真实游标 Z，高度等于直径；原生32边、NGON封口、UV。继续保留立方体、UV球体及原有数值菜单。
- Snap「游标到世界原点」执行真实 Blender `snap_cursor_to_center()`，按原生规则复位游标完整变换（包括旋转），不同于普通坐标输入；位置已为0但旋转非零时仍可用，撤销恢复原档。
- 添加组新增圆锥鼠标放置：顶视正交、真实游标底平面、底半径=直径/2、顶半径0、高=底直径，圆形底面与锥顶导线仅为放置提示；原生生成32边、NGON封口及UV。前四种鼠标工具与原有添加菜单保持。
- 窄倒角修改器数值字段的角度、幅度、段数、轮廓标签完整显示，扩大输入并在已有提示中提供完整真实值；宽栏仍并排。真实幅度变更经独立原生归档验证，原始网格及其它受检设置保持。
- 添加组第五项棱角球支持同样的顶视正交鼠标放置：名义直径导引、原生半径与细分2，实际底面 Z 经原生回读等于游标高度；42点／120边／80三角面。圆形提示不冒充棱角网格精确轮廓，原生五项添加组均有独立真实鼠标入口。
- 物体「游标到选中」执行原生 `snap_cursor_to_selected()` 并遵循真实场景枢轴：非对称原点的包围盒中心不同于中值，其他原生枢轴采用对应原生结果；游标旋转、其余对象和原生选择均保持，普通坐标输入不改。
- 阵列窄栏对数量和相对／固定XYZ偏移提供完整标签、宽输入与真实数值提示；宽栏保持横向。实际相对Y偏移保存，原生独立重开验证其余轴、数量、原始网格及修改器栈保持。

- Subdivision modifier: narrow properties layout keeps native Catmull–Clark and level fields readable; editing viewport levels preserves render levels and the modifier stack.

- Independent cuboid placement: draw a rectangular base in top orthographic view, confirm numeric height, and adjust width/depth/height independently via F9 without adding an undo step; fixed proportional cube remains available.
- Edit-mode Cursor to Selected: native Blender bounds/median pivot and actual vertex/edge/face selection, no active history fabricated; preserves geometry and cursor rotation.
- Independent cylinder placement: drag circular footprint, confirm numeric height, then F9 adjusts radius and depth while retaining center. Fixed ratio stays separate; this is not yet native two-click mouse depth placement.
- Narrow Mirror actions: application and removal labels readable in stacked rows; application preview is non-writing until explicit confirmation.

- Cylinder placement: optional native-style second mouse depth phase for standard unrolled top orthographic +Z, using the source-derived diagonal fallback. First release locks base, positive depth preview follows mouse, second left press commits once; fixed and numeric modes remain.
- Native Object/Edit Selection to Cursor (Keep Offset): preserve common relative position using native bounds, median and admissible active pivots. Edit active pivot requires actual complete pick history; unsupported scopes remain unavailable.
- Object transform precision: preserve native unchanged values and original degree precision across Properties and N sidebar, including locked and delta transforms; no relaxation of backend axis guards.

- Native-style positive mouse depth placement extends to cone (apex and four side guides) and independent cuboid (rectangular footprint, top rectangle and four linking edges). First release only locks the footprint; second left press writes once. Existing fixed/aspect and numeric modes remain.
- Cursor to Grid connects the native unit-grid operator in verified matching perspective scopes (Blender 4.3.2, perspective and visible grid of 1 unit, compatible metric/NONE units). Orthographic, mismatched or hidden grid stays unavailable.
- Material slots: narrow controls wrap below the list; Assign/Select/Deselect sit immediately below active material slots like Blender, with actual face-only material assignment preserving UV and mesh data.

- Edit-mode stock cube drag: in certified single local, translation-only mesh scope, a fixed cube is appended via the actual native mesh operator; existing mesh/UV stay unchanged and only new element selection is returned. Other edit drag shapes and unsupported transforms remain unavailable.
- Material display color: keep the real color action immediately accessible with exact raw RGBA in a separate expandable section; only existing native material write routes are used.
- Selection to Grid in object mode: in the certified visible unit perspective grid, move each admissible object's origin individually using the native operator; objects already on-grid, relative non-location channels, original selection, and mesh assets are preserved.

- Edit-mode fixed UV Sphere and Icosphere drag use the same strict translation-only single local mesh scope as edit cube, appending native geometry and selecting only new elements. Existing mesh/UV and other objects remain unchanged. Icosphere uses a nominal circular diameter guide, not the exact faceted outline.
- Vertex Groups narrow panel displays complete group-name and precise weight entry fields, preserving native lock restrictions and original group/mesh data; list no longer horizontally overflows.
- Edit-mode Selection to Grid uses the native per-vertex grid operator for real point, edge or face selections in the same certified perspective unit-grid scope; no welding, unchanged unselected coordinates, topology, attributes and original active history.

- Edit-mode cylinder and cone drag complete all five fixed stock shapes within the certified translation-only single local mesh scope. Existing object-mode mouse/numeric depth preferences are isolated; original mesh/UV unchanged and new geometry selection is native.
- Face Orientation overlay uses Blender 4.3.2 default theme opacity 179/255 and linear alpha-over in the existing shaded surface path; preserves front/back diagnosis, base lighting, selection, and no-write display semantics.
- Edit mesh normals actions form a separate full-width group independent of delete controls. Native recalculation preview/confirmation remains explicit, with orientation legend visible when the diagnostic is active.

- Edit Cube fixed world placement supports certified positive uniform scaling+proper rotation in addition to translation. Native operator and output checks preserve the object transform, existing mesh and UV; other edit shapes remain translation-only until independently verified.
- Set Origin → Origin to Geometry offers Blender-native Bounds/Median behavior via explicit native preview/confirm. Object origin and local coordinates change; world geometry and UV are preserved. Geometry to Origin remains separate.
- The certified positive uniform-scale/rotation mesh lane also supports native fixed edit UV Sphere; sphere world radius, poles, bounds and new selection are checked while preserving original mesh, UV and transform.

- Set Origin → Geometry to Origin keeps the object's original matrix while moving its mesh as a whole via the native Bounds/Median operator. Preview explicitly explains the world-position change before confirmation; topology, UV and original object selection are preserved.
- Native crease and bevel-weight edge attributes are displayed using distinct value-dependent theme colors when valid, with existing seam/sharp diagnostics retained; malformed edge attributes are withheld rather than misrepresented.
- Certified positive uniform-scale/rotation Edit Icosphere uses the native 42/120/80 topology, radius and Z pole checks; the circular placement guide is nominal and the actual faceted outline is retained.

- Certified uniform-scale/rotation edit cylinder preserves original mesh/UV and object transform while native output checks the two 32-point rings, axial height, radius, side connectivity and caps.
- Set Origin → Center of Mass (Surface) uses the actual native surface-area weighted origin, not vertex average; verified valid faces only, with explicit preview and world geometry retained.
- Edge selection mode defaults to source-aligned marked outer stroke + selected/active inner stroke, with seam > bevel weight > crease > sharp priority and an explicit legacy diagnostic toggle. Existing selection, move draft, X-ray/Wire behavior and no-write display semantics are retained; other selection domains remain on the legacy display until verified.

- Certified positive uniform-scale/rotation Edit Cone completes all five basic native fixed shapes in the validated transform lane. World base ring and positive-Z apex, height, topology, original mesh/UV and new selection are verified; unsupported transforms remain unavailable.
- Set Origin → Center of Mass (Volume) uses actual Blender volume centroid on a proved single outward-oriented convex closed shell with nonzero volume; explicit previews refuse open, concave, multi-shell or nonmanifold meshes instead of substituting a different center.
- Native edge marker outer strokes also render in vertex selection mode with per-endpoint selection gradients and visible native-style vertex selection points; no model writes. Face mode remains legacy until independently verified.

- Object-mode fixed Cube drag additionally supports the certified standard unrolled front orthographic view: XZ base on cursor Y, depth toward the viewer (−Y), actual native orientation. Existing top-view tools and their independent dimension preferences remain unchanged; Edit and other shapes in front view remain disabled.
- Face selection mode also uses source-aligned marker outer strokes, with active face perimeter and selected face perimeter inner coloring derived from actual topology. Face fills, existing pick behavior and raw vertex/edge selection modes remain unchanged; zero-write display toggle.
- Fixed Object Cube additionally supports standard unrolled right orthographic view: YZ base on cursor X, depth toward viewer (+X) using the actual native orientation. Front and top paths are retained; right-view Edit and other shapes remain unavailable.
- Non-Manifold selection uses Blender's actual select_non_manifold operator through an isolated native read-only selection query for vertex and edge modes. Default extension and point-only loose/non-manifold semantics are preserved; face mode is unavailable, and archives are never modified.

- Fixed Object Cube additionally supports standard unrolled back orthographic view: XZ base on cursor Y, depth toward the viewer (+Y), with screen-right mapping to world −X and native orientation. Existing top/front/right and Edit restrictions remain unchanged.
- Edit face normal vectors are a read-only native snapshot/overlay with explicit adjustable world length (default 0.1), hidden face filtering and inverse-transpose normal transformation under non-uniform object scale; geometry drafts temporarily suppress stale vectors without changing the preference or file.
- Fixed Object Cube additionally supports standard unrolled left orthographic view: YZ base on cursor X, depth toward viewer (−X), screen-right mapped to world −Y with native orientation; other shape/Edit restrictions remain.
- Select Loose Geometry now uses Blender's true point/edge/face mode selection through the native isolated read-only route. The stock menu uses native replacement and clears batch history; a separately labeled F3 extend action preserves existing direct picks. Hidden elements are excluded, no delete or model write is triggered.

- Fixed Object Cube supports standard unrolled bottom orthographic view: XY base on cursor Z, depth toward viewer (−Z), actual native orientation. All six standard orthographic Object Cube views are now covered within the fixed-gesture scope.
- Read-only native vertex normal vectors can be enabled independently alongside face normals, share the world size setting, and use inverse transpose for non-uniform scale without confusing native custom per-corner normals with averaged vertex vectors.

- Standard front and right orthographic Object UV Sphere fixed drag uses the desktop-native radius=1 plus scale=physical radius path, native orientation/UV, unique direction validation and proper cursor-plane poles; other non-top sphere directions remain unavailable pending verification.
- Read-only native split/corner normal vectors use actual per-loop position and corner normal without deduplicating shared vertices with distinct custom normals. Three independent switches share world size, hidden corners are excluded, draft geometry suppresses stale normals, and the archive remains unchanged.
- Fixed Object UV Sphere now also covers standard unrolled back, left and bottom orthographic views, with independently certified native orientation, world poles, UV and undo in each; all six standard orthographic sphere views are covered.

- Standard unrolled front/right orthographic fixed Object Cylinder uses the actual desktop normalization (radius=1, depth=2, scale=physical radius), preserving the native 32-side/cap topology, UV and view orientation. Back, left and bottom now use the same native normalization, with all six standard orthographic views verified; existing top depth options remain unchanged.
- Select Interior Faces calls the actual native Blender face-group selection through the isolated read-only query in vertex/edge/face modes; prior direct selection extends natively, including internal triangulated panels not captured by a simple edge-use rule. Hidden interiors and closed exterior meshes behave natively; no model writes.
- Standard front/right orthographic fixed Object Cone uses the same desktop-native unit radius/depth plus physical-radius scale, with pointed native apex toward view, one NGON base, 32 triangles and native UV. Back/left/bottom now use the same native normalization; all six standard orthographic views are verified.
- Select Faces by Sides now invokes Blender's read-only native face-side comparison in all three original selection domains, with native Less/Equal/Greater/Not Equal and Extend/Replace behavior, hidden filtering and unchanged archival data.
- Native edge-length measurement overlays expose real Blender local/world selected-edge labels without modifying geometry, in supported Metric, Imperial and None unit/grid formats; hidden edges are excluded, occluded visible selections remain labelled like Blender, and transform drafts suspend stale labels.
- Standard unrolled Object Ico Sphere fixed-ratio placement now covers all six orthographic directions; five non-top views use desktop unit-radius/native scale, fixed subdivisions=2, 42 vertices/120 edges/80 triangles and native UV. The circle guide is nominal diameter, not a claim of round polygonal bounds.
- Select Similar Edge Length now invokes native Blender world-space squared-length comparison with Equal/Greater/Less and actual seed history. Verified non-uniform scaling/rotation; unreproducible transforms are refused rather than approximated, with no archive mutation.
- Select Similar Face Area now uses Blender's actual world-matrix area comparator for selected original faces, including differently oriented faces and nonmatching polygon counts; native Equal/Greater/Less and direct pick history preserved, without modifying the archive.
- Native face-area measurement overlays use Blender BMesh tessellated triangle sums and triangle-weighted display anchor (not polygon area/center approximations). Local/world labels, verified unit formats, hidden filtering, occlusion behavior, and concurrent edge labels share the same display-space control; transform drafts temporarily suppress stale labels.
- Fixed six-direction orthographic Edit Cube adds native new geometry to the existing Mesh for translation-only editable objects, preserving both authored UV layers and original topology/transform, selecting only new elements; all six standard orthographic directions for translation-only objects are verified; rotation-scaled non-top lanes remain separately gated.
- Select Similar Edge Direction now uses Blender's native world-space bidirectional angular comparison; explicit degree input maps to native fractional-pi threshold, with original seed/history preserved and degenerate/unreproducible geometry refused. No archival writes.
- Native edge-angle measurement reports unsigned angle between exactly two radial face normals, with Blender's own global-space normal transform and degree/radian formatting. Non-manifold, boundary and loose edges receive no fabricated angle; length/angle co-display, shared measurement space, and draft suppression preserve native meaning without archive edits.
- Native Select Similar adjacent-face count replaces the web approximation with Blender EDGE_FACES (Equal/Greater/Less, no irrelevant threshold). Loose edges, boundary, manifold and non-manifold counts follow actual BMesh adjacency, including hidden incident faces on a visible selected edge; direct history and archive are retained.
- Edit Cube in every standard unrolled orthographic direction now also accepts verified rotation plus positive uniform object scale, keeping native world-aligned new geometry, original geometry, authored UVs and object transform. Nonuniform/reflected/parented transforms remain outside the certified lane.
- Select Similar Face Perimeter uses the native BMesh world-matrix perimeter of original polygon boundaries (not tessellated diagonal edges), with native Equal/Greater/Less and point-pick history preserved, no archived mutations.
- Native face-corner angle measurement uses the original BMesh loop's actual angle with local/world coordinate transforms (including concave non-reflex semantics), face bounds-center-to-corner native anchor, degree/radian formatting, and native selection propagation; hidden/degenerate corners are withheld, existing length/area/edge-angle overlays remain independently toggleable.
- Six standard orthographic Edit UV Sphere drag directions now append the native fixed 32×16 sphere into the current source Mesh for both translated and verified positively uniform rotated/scaled objects. Original topology, native authored UV layers/matrix and other objects remain intact; only new cage elements are selected. Back/left/bottom are now independently verified for both object transform lanes.
- Native Select Similar Face Normal uses original world inverse-transpose normal direction with Blender's angular threshold: reversed normals no longer match forward normals unless the explicit tolerance reaches 180 degrees, unlike bidirectional edge direction. Hidden faces and unreproducible/degenerate sources are refused or filtered; original selection history and archive remain intact.
- Explicit debug-only Mesh Element Indices overlay defaults to disabled; it verifies native source identity and displays selected original vertices, edges or faces exclusively in the active domain, with native position/median anchors, hidden filtering and native separation when shown with edge length/angle. Evaluated or stale index labels are withheld.
- Native Select Similar Face Material now matches the original Mesh DATA slot's actual Blender Material datablock identity, not display color, name, or the OBJECT override. Repeated identical DATA IDs match; distinct linked IDs with identical names/color do not; empty DATA slots do not imply equivalence. All seven existing supported Shift+G similarity choices now invoke native Blender selection.
- All six standard orthographic Edit Ico Sphere directions now append a fixed native subdivision-2 Ico (42 vertices/120 edges/80 triangles) for translated or verified positive-uniform rotated/scaled objects, preserving both original UV layers and topology. Its circle is a nominal-diameter guide, not a claim of exact rounded polygon bounds.
- Native Select Similar Face Sides adds an independent reference-face polygon-count comparator (Equal/Greater/Less, multiple references) alongside the existing explicit number-based face selection; hidden faces are filtered and native direct history is retained.
- During a verified ordinary single-vertex Edit G gesture in NONE units on an unmodified original cage, edge length overlays show real incident-edge draft lengths (even if those edges were unselected). Draft geometry must exactly match Blender float32 move coordinates and existing native static length/format evidence; unsupported/transient cases remain hidden instead of displaying stale lengths. Other measurement overlays remain paused during geometry drafts.
- Native Select Similar Vertex Edge Count opens the formerly unavailable vertex-domain Shift+G feature for actual BMesh connection valence, including isolated, endpoint, junction and hidden-incident-edge topology, multiple selected references and native comparison. Direct pick history is retained, with no archive edits.
- Verified single-vertex Edit G live edge measurement also supports fixed METRIC meters/centimeters/millimeters without split units, using native physical scale and rounding verified against actual Blender/C formatting. Unsupported unit combinations remain withheld, and the move/undo operation stays native.
- All six standard orthographic Edit Cylinder directions now append native fixed-diameter-height geometry (64 vertices/96 edges/34 faces, 32 side quads and two NGON caps) to the active source Mesh for translated or verified positive-uniform rotated/scaled objects. Original mesh, native UVs and transform are retained. Back/left/bottom have now been verified for both established object transform lanes.
- Native Select Similar Vertex Face Count uses actual BMesh incident-face count, independent from the number of connecting edges. Isolated and wire-only vertices share zero incident faces, visible vertices count hidden incident faces, and multi-reference comparison preserves direct pick history without modifying the archive.
- All six standard orthographic Edit Cone directions now append fixed native diameter-height geometry (33 vertices/64 edges/33 faces, 32 triangles and one base NGON) for translation and verified positive-uniform rotated/scaled objects, preserving original source topology, authored UVs, transform and cursor; back/left/bottom have also been independently verified for both object transform lanes.
- Native Select Similar Vertex Normal uses the original BMesh vertex normal transformed by Blender's native inverse-transpose direction rule, not neighboring face or displayed custom split normals. Explicit angular threshold distinguishes reverse directions; invalid/zero original normals and unreproducible transforms refuse the query; native history remains read-only.
- Verified ordinary Edit G live edge measurement now supports multiple directly selected vertices. All selected draft positions must match the original native float32 move, and visible incident edges are shown exactly once even when both selected endpoints retain the same edge length; unrelated edges stay hidden. Non-proportional, unmodified original cage and existing certified units only; move/undo remain native.
- Native Select Similar Edge Seam matches the actual original BMesh seam flag, not inferred UV splits; mixed marked/unmarked references follow Blender's native select-all-visible branch. Hidden edges and direct history are handled natively, without changing UV or archive contents.
- Native Select Similar Edge Sharpness queries the actual original BMesh sharp/smooth edge flag, not geometric angle, face shading, or seam state. Native mixed-reference selection and direct active history are read-only and hide-aware.
- Ordinary verified Edit G now synchronizes existing native point/edge selection marker geometry to the actual float32 draft buffer, retaining original orange/white/edge colors and seam/sharp outline layers rather than showing stale highlights. Unknown or mismatched draft identity keeps the old safe suppression; cancel and commit rebuild the source geometry as before.
- Object Cube front orthographic view now supports a free rectangular base and independent second mouse depth stage, using the official right/up diagonal projection. First release locks the base without writing; second affirmative press creates the native box toward the view. Negative depth and invalid state refuse, F9 modifies native dimensions and a single Undo restores the original archive. Other non-top independent-depth views remain gated.
- Object Cube right orthographic view now has the verified independent rectangular mouse depth workflow, same first-release/no-write and second-confirm behavior as front/top; native local axes and F9 dimensions retain true world orientation and UV.
- Native Select Similar Face Smooth directly compares the original Blender face smooth/flat flag, independent of sharp edge marks and displayed normals. Mixed references follow native visible selection and preserve direct history without archive writes.

- Object Cube independent rectangular base and second mouse depth now covers all six standard orthographic directions; back, left and bottom preserve native local axes, first-release/no-write, negative refusal and single-step Undo.

- Native Select Similar Coplanar compares actual world-space plane distance and Blender native normal orientation with the original scalar tolerance; no conversion to degrees or inferred display geometry.
- Ordinary direct Edit G point/edge moves preserve already-known active selection history only when the original identity and exact native coordinates are verified; unrelated operations and Undo/Redo retain existing behavior.

- Object Cylinder independently sets radius and second mouse depth in all six standard orthographic views; fixed ratio markers and Edit mode remain separate, with native 32-sided caps and unchanged older behavior.

- Object Cone independently sets radius and second mouse depth in all six standard orthographic views, using the original native cone with one tip; fixed-ratio and Edit paths remain separate.
- Native Select Similar Edge Face Angle uses native world-space two-face angle, radian threshold, and original non-manifold fallback; initial unmatched wire/boundary and hidden-selection semantics follow Blender.
- Ordinary Edit G also keeps verified original face fills and face-dot markers aligned with the draft, including shared unselected neighbor face centers, and restores known face active history only after a matching native move.

- Edit Cube supports independent rectangular base and second mouse depth in all six standard orthographic views; supported translated and rotated positive-uniform objects retain the original mesh, existing UV layers and matrix. New independent Edit Box does not reuse the older fixed-ratio F9 path.
- Native Select Similar Edge Crease and Edge Bevel Weight use separate FLOAT/EDGE attributes, including native missing-layer zero behavior, raw scalar comparisons and original selection history.
- Unconstrained keyboard Edit R typed angle now maps the native view-relative input sign to the existing mathematical solver. Explicit world/local axes, mouse and gizmo gestures, scale and backend geometry solver are unchanged.
