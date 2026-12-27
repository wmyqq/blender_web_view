# KEY-02 · 形态键参数、原生变形预览与 CORE 接线交接

- 任务：[KEY-02 #312](https://github.com/wmyqq/blender_web_view/issues/312)，依赖已合并的 [KEY-01 原生形态键模块](key-01-core-handoff.md)。本卡只实现独立叶模块与原生验收，不改动公共 App、viewport、worker、HTTP/API、依赖或全局配置。以下 CORE 接线仅为提案，不是现有网页功能。
- 为既有相对形态键提供 Value、slider min/max、relative_key、Mute 参数写入，以及拓扑不变化的原生变形求值预览。保留 Basis 与各键坐标。KEY-03 指定形态键顶点编辑、任意拓扑编辑、动画/驱动迁移、绝对键转换不属于本卡。

## 原生叶模块合同

`server/modules/key-02/shape_parameters.py` 接受当前 Blender 原始网格对象；沿用 KEY-01 的只读、共享、链接、覆写、动画/驱动、外部依赖及引用资格保护。不从客户端接收路径、表达式或任意原生指令。

| 函数 | 输入 | 输出 |
| --- | --- | --- |
| `inspect_shape_parameters(obj)` | 原始对象 | KEY-01 形态键元数据快照；非网格返回 `None`，没有可编辑非 Basis 键或关系图无效时 `editable=false` 与 `block` 原因 |
| `update_shape_key_parameters(obj, data)` | 严格对象 `{key, ...参数字段}` | 原生参数更新后的元数据快照；不负责文件写入、历史及修订 |
| `evaluate_shape_keys(obj)` | 原始对象 | 原生局部坐标求值的几何快照（下述形状）；目标须通过原生数据授权及相对图校验 |
| `preview_shape_key_parameters(obj, data)` | 与 update 相同的严格参数补丁 | 建立独立临时对象及独立形态键数据，求值拟议结果，清理临时数据；不写原始对象 |

参数补丁必须定位一个已存在的非 Basis 相对形态键，可包含 `value`、`sliderMin`、`sliderMax`、`relativeKey`、`mute` 中至少一个字段；未提供字段保持不变（范围收窄导致旧 Value 超出范围时，允许 Blender 原生夹取该 Value，并以回读值为准）。数值须是真实有限数值，不接受布尔值或字符串替代；`relativeKey` 须对应存在的原生键，拒绝自身、成环或损坏引用，预先存在的损坏关系图也拒绝修改或预览（包括尝试修复某一条边）；`mute` 为布尔值。Blender 4.3.2 原生范围边界为 [-10,10]，最小范围差 0.001；字段采用原生 float32 语义。明确传入的 Value 若超出最终范围，则拒绝而非静默夹取。未传入 Value 时范围调整导致的原生夹取应反馈真实更新后的值。范围与 Value 的联合校验不得错误套用字段顺序或写入其他未请求字段；必要时先扩张边界再收缩，并回读验证。拒绝无变化、未知字段、非法或不存在目标；版本过期由 CORE 校验，不在叶层虚构 revision。参数相互依赖时按一次事务处理。溢出、异常或原生回读不一致时不发布部分成功。

求值几何格式（以实际叶模块返回为准）：

~~~json
{
  "positions": [[0, 0, 0], [1, 0, 0], [0, 1, 0]],
  "edges": [[0, 1], [1, 2], [2, 0]],
  "faces": [[0, 1, 2]]
}
~~~

坐标为 Blender 原始对象局部坐标；保持原始顶点索引、边和面连接及绕序，不能按计数相等推定拓扑一致。遇到修改器或其他 depsgraph 结果使原始拓扑/索引无法证明一致，应拒绝该求值路径，不将生成元素混入原始编辑网格。原生变形包含相对键依赖与顶点组等实际原生语义，不以客户端自行插值代替。当前正式只读求值来自真实 depsgraph，并可能包含不改变拓扑的修改器。拟议参数的 scratch 预览则明确限定为无启用修改器或仅含已独立验证的原生 Smooth；禁用的修改器不阻止预览。原生源拓扑不匹配就先拒绝；还需比较应用前 scratch 与原始对象的基线求值完全一致，并在复制对象创建后确认原始求值没有变化。临时对象的集合、场景和对象身份可能不同，未经独立证明不得开放其他修改器的 scratch 预览，也不能据返回索引授权源网格编辑。禁止通过前端自身插值绕过拒绝。预览只返回拟议几何，不提交已保存项目、原始参数、坐标、活动选择或历史；成功和异常都清理临时对象、网格、Key 数据与求值临时数据。

## CORE 接线提案（待实现）

延续 [CORE 状态与操作契约](contracts/state-and-actions.md) 、KEY-01 API 交接与现行 `server/worker.py`、`server/index.mjs` 分工：

1. **Worker**：在现有 `execute(p)` 接入形态键参数读取、只读当前几何求值和临时参数预览，建议操作名 `read_shape_parameters`、`evaluate_shape_keys`、`preview_shape_parameters`。使用当前视图层真实原始网格对象精确匹配，禁止把预览网格当作可写原始网格。预览调用不得带 `output` 文件参数或触发 save。
2. **HTTP 读取**：延续 KEY-01 的 `GET /api/shape-keys?object=<name>&revision=<r>` 提案；读取当前参数快照。建议可另设受控的只读求值路由，避免给无形态键对象的每次普通刷新加入额外求值。精确检查参数、本机同源授权、对象和当前修订；在既有单写队列中读取一致快照。只读不改变修订。
3. **HTTP 预览**：按现有 `/api/preview-linear` 等同源 POST 约定，建议新增 `POST /api/preview-shape-parameters`，校验 token、JSON、完整字段、正整数 `sequence`，在 `enqueue()` 检查 `revision`（过期 409），转发同一 worker。响应回显 `{object, revision, sequence, ...geometry}`。例子：

~~~json
{"object":"Cube","revision":3,"sequence":12,"parameters":{"key":"Smile","value":0.5}}
~~~

预览响应无保存文件 ID、无修订推进。浏览器仅采用仍匹配当前对象、键、修订和本次手势 sequence 的最近响应。取消/失焦/切换对象/历史/导入后丢弃尚未返回的预览；恢复最近已提交权威状态，绝不自动提交旧预览。

4. **HTTP 写入**：建议由现有 `POST /api/edit` 接受 `shape_key_parameters`：

~~~json
{"op":"shape_key_parameters","object":"Cube","revision":3,"data":{"key":"Smile","sliderMin":-1,"sliderMax":2,"value":0.5,"mute":false}}
~~~

先校验当前修订与完整数据，worker 调用原生叶 update，更新视图层后回传权威 `snapshot(ob.name)`；原生叶的参数/求值快照可另外读取。采用既有 `rpc → save → commit → journal` 的单一原生文件检查点，出错 `restoreWorker` 恢复先前已提交状态，清理未提交输出；不直接覆盖导入原档、旧检查点或用副本预览结果代替正式提交。合法用户操作成功一次进入一条历史，撤销/重做走既有 history 游标及单调 revision；补充历史操作标签。**不要放宽全局 `editable(ob)` 中保护形态键的常规网格编辑门槛**。
5. **浏览器表现**（CORE）：用原生 KEY-01/02 元数据控制参数写入可用性；`editable=true` 并非所有当前修改器都可做 scratch 预览，独立显示预览拒绝原因且不伪造预览。Value slider 预览与保存操作分离，范围/相对引用/Mute 的编辑使用明确提交。不要让对话框取消、控件重建、重载状态或延迟预览触发保存。UI 明确区分源网格、变形预览和已持久状态；如果不能确认原始索引映射就不要启用相关编辑。不得把 KEY-02 求值顶点作为 KEY-03 输入，直到指定键坐标写入合同单独完成。

## 验收矩阵

| 层次 | 目标 | 状态 |
| --- | --- | --- |
| 原生参数 | 真实 Blender 非 Basis 相对键 Value/范围/relativeKey/Mute，原生回读；多个相对键依赖、顶点组影响；联合范围/数值的边界及非法/NaN/循环/无变化/无效字段拒绝 | 见独立原生测试实际结果 |
| 原生预览 | 比较已知加权变形与原生求值，保持顶点索引、边、面、绕序；只改变预览几何，不改变输入参数、源坐标、拓扑、选择、原生数据数量或基线检查点；失败清理 | 见独立原生测试实际结果 |
| 原生文件 | 正式参数改动保存隔离 .blend；由真实 Blender 重开核对参数、引用关系、拓扑与各键坐标；基线可恢复 | 见独立原生测试实际结果 |
| CORE 浏览器/HTTP | 真实 UI 成功、取消、连续滑动丢弃过期预览、旧 revision 409、无效/无变化拒绝；提交成功新增单条历史；撤销/重做后下载并实际原生重开对照；KEY-01 与普通网格防护回归 | 待 CORE 正式接线与验收 |
| KEY-03 | 指定形态键顶点编辑、保证 Basis/其他键数据不变的坐标操作 | 本卡不实现 |

本页不声称正式网页支持、完整浏览器回归、服务撤销或性能验收；独立原生叶 PR 可交接 CORE，正式入口测试通过后再关闭任务。

### 独立原生测试实测记录

- Blender 4.3.2，实际运行通过 18 组；`node --test test/modules/key-02/shape-parameters-native.test.mjs` 通过 1/1、零失败/跳过。原生脚本 `test/modules/key-02/verify_native_shape_parameters.py`。受测叶文件 `server/modules/key-02/shape_parameters.py` SHA256：`c0283d7eee30e182997bddd4411ed895ca24eafb1729db4a69478799878e4059`。
- 实际验证：独立数学混合 oracle 与 Blender depsgraph 原生求值（包括顶点组掩码、相对链）、Value/负数与扩展范围/Mute/relativeKey 原生回读、省略旧 Value 的夹取、正负不相交区间的正确 setter 顺序；非法类型、名称/自引用/循环、无变化及已有损坏图修复尝试均拒绝。
- 实际验证：无键/绝对键、隐藏/不可选择/编辑模式、共享/外部链接/原生依赖/动画驱动等拒绝；故障注入验证部分原生 setter 写入回滚、预览失败临时 Object/Mesh/Key 清理；预览取消保持原始场景/选中/基线原生文件。
- 真实修改器覆盖：SUBSURF 实际改变拓扑被读取求值与预览拒绝；Smooth 实际产生形变且预览/应用一致；CAST 保持索引的原生读取可用，但启用时 scratch 预览明确拒绝、禁用后预览通过。
- 真实压缩 .blend 保存/重开后参数、原始拓扑、各键坐标及原生求值得到验证；旧检查点原生重开恢复基线。此证据不是正式 HTTP 修订、浏览器真实取消及服务撤销/重做结果；不得提前报告这些状态为完成。
