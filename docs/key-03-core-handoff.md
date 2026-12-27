# KEY-03 · 指定形态键顶点坐标与 CORE 接线交接

- 任务：[KEY-03 #313](https://github.com/wmyqq/blender_web_view/issues/313)，依赖 [KEY-01 形态键创建/重命名](key-01-core-handoff.md) 与 [KEY-02 参数/原生求值预览](key-02-core-handoff.md)。
- 本卡实现独立后端：精确指定一个既有非 Basis 相对形态键，读取和修改该键的原始顶点坐标，并提供真实 Blender 的拟议变形预览。严格保持 Basis、其余 KeyBlock 原始坐标、原始 Mesh 与拓扑。公共 App、视口、worker、HTTP/API、全局配置、正式历史/撤销不在叶卡范围，下面接口是 CORE 接线提案，不是已部署接口。

## 原生叶模块接口

`server/modules/key-03/shape_vertices.py` 接收当前 Blender 视图层中解析出的原始网格对象。沿用 KEY-01/02 原生对象资格、相对关系图和预览限制。不接受文件路径、任意原生指令或客户端给出的求值网格作为原始顶点输入。

| 函数 | 参数 | 结果 |
| --- | --- | --- |
| `inspect_shape_key_vertices(obj, data)` | 严格 `{key:string}` | 精确指定键的原始网格局部坐标、原始拓扑及资格快照 |
| `update_shape_key_vertices(obj, data)` | 严格 `{key:string,vertices:[{index:integer,position:[number,number,number]},...]}` | 仅对指定非 Basis 键中的指定点做原子更新，返回新原始键快照 |
| `preview_shape_key_vertices(obj, data)` | 同 update 的补丁 | 在独立临时原生对象、Mesh 和 Key 数据上应用补丁，返回 KEY-02 格式的 Blender 原生求值几何；取消或失败不写源 |

原始键快照示例（仅说明形状；示例坐标和名称不是固定值）：

~~~json
{
  "key": "Smile",
  "isBasis": false,
  "relativeKey": "Basis",
  "positions": [[0, 0, 0], [1, 0, 0], [0, 1, 0]],
  "edges": [[0, 1], [1, 2], [2, 0]],
  "faces": [[0, 1, 2]],
  "editable": true,
  "block": null
}
~~~

- `positions[i]` 是该 **KeyBlock** 的原始局部绝对坐标（Blender 右手、Z 向上；原始对象 local space），而非相对位移、世界坐标、当前混合结果、其他键坐标或求值生成顶点。顶点的 `index` 仅属于当前源网格与修订。
- Basis 使用原生基准键身份判定，改名不影响保护。Basis 可安全读回但不可修改；无键、无效键或非网格不产生伪造快照；不满足 KEY-01/02 写资格、已有损坏相对图时明确拒绝写入。原生目标键 `lock_shape` 启用时允许读取但不可修改；若任一 KeyBlock 点数与源 Mesh 不一致，禁用写入；若被读取键包含已导入的非有限坐标，用 `null` 显示该分量并禁用写入。索引必须是独立、合法的原始整数索引（不接受布尔值、重复、越界或隐式转换）；坐标为严格有限且可由原生 float32 表示的数字（ShapeKeyPoint.co 原生极限约 ±3.402823466e38；叶层不额外套用普通 Mesh 编辑的 ±10000 坐标限值，CORE 自己保留传输预算与合法边界）。坐标必须是三个元素的列表；拒绝布尔、字符串、其他容器、非有限值或 float32 溢出。按原生 float32 规范化后补丁至少有一个真正变化的点；可混有不同索引的合法无变化点，全部无变化或空补丁不形成一次写入。补丁索引唯一且不超过源顶点数。拒绝未知字段或 malformed 数据。
- 正式写入不得调用会改变源拓扑或基准数据的通用 Mesh/BMesh 编辑、Shape Key 混合烘焙或普通网格坐标工具。仅改目标 KeyBlock 中列出的坐标，未列出的目标点保持不变；Basis 与其他键（包括将目标键作为 relative_key 的后代）的所有原始坐标保持不变。各 KeyBlock 名称、顺序、相对引用身份、Value、范围、Mute、顶点组等原始元数据不应因坐标改动而变化；不隐式改变活动键/原生选择。
- 相对键后代的**求值结果**可能因其原生引用目标的局部坐标变化而变化，这是 Blender 的相对变形语义，不能借此改写后代原始 KeyBlock 坐标来补偿。保存源文件前一般检查点失败须完整恢复；叶层原生 setter 失败须按事务原子回滚。
- 预览返回 `{positions,edges,faces}` 的 **求值几何**，和原始键快照不是同一概念。需要精确原始拓扑/索引核对，非有限求值或拓扑不匹配应拒绝。沿用 KEY-02 已验证 preview 范围（无启用修改器或原生 Smooth），其他启用修改器明确拒绝临时预览；复制后原始与 scratch 基线求值、独立 Key 身份、原生相对图、元数据（包括 interpolation/frame/lock_shape）和全部 KeyBlock 原始 Float32 坐标字节须一致（也检查当前零权重的键），再应用拟议补丁。副本对象、Mesh、Key、临时求值资源均应在成功和失败后清理；不改变原始数据、选择、活动对象、Frame 或已保存检查点。

## CORE 公共接线提案（待实现）

沿用 [CORE 状态和操作契约](contracts/state-and-actions.md) 及当前原生 worker / 单队列/修订/检查点方式；不创建第二个写入队列、任意 Python 调用、额外公网入口，也不让浏览器访问任意 native 工作路径。

1. **Worker**：现有 `server/worker.py execute(p)` 解析精确指定的原始对象，建议接入 `read_shape_key_vertices`（读取 `data.key`）、`preview_shape_key_vertices`（返回拟议求值，绝无 output/save）及 `shape_key_vertices`（严格更新）。正式调用后由 worker 更新视图层，`snapshot(ob.name)` 并使用现有 `save(p['output'])` 写入新检查点；随后由 HTTP 正式提交才可确认成功。另行返回/读取原始键快照。
2. **HTTP 读取**：建议 `GET /api/shape-key-vertices?object=<name>&key=<name>&revision=<r>`，参考现有受控材质/UV 读取接口：严格参数、授权令牌、本机 Host 与来源；在同一 `enqueue()` 中校验 revision 与对象/键，并从同一 live worker 读取 `{object,revision,...rawKeySnapshot}`。只读不推进修订。更换对象/键、重开/导入、历史变化后丢弃旧响应并重新解析原始索引；不能把键名或索引当长期稳定 ID。
3. **HTTP 拟议预览**：建议 `POST /api/preview-shape-key-vertices`，复用现有本机同源 POST/token/JSON 规则。请求字段按实际接线严格白名单，必须包含当前 object/revision、正整数 sequence 与完整补丁；仅接受仍匹配当前对象、键、修订和手势 sequence 的最近结果。示例：

~~~json
{"object":"Cube","revision":3,"sequence":7,"patch":{"key":"Smile","vertices":[{"index":1,"position":[1,0.2,0.4]}]}}
~~~

通过 `enqueue()` 在 worker 读取一致状态；旧 revision 返回 409，不自动重放。响应例如 `{object, key, revision, sequence, ...evaluatedGeometry}`，预览无历史/新修订/正式保存。取消、失焦、对象/键切换、历史/导入时清除暂态以及迟到响应；重新显示最后已确认原始键及求值几何。

4. **HTTP 正式写入**：建议现有授权的 `POST /api/edit` 接受：

~~~json
{"op":"shape_key_vertices","object":"Cube","revision":3,"data":{"key":"Smile","vertices":[{"index":1,"position":[1,0.2,0.4]}]}}
~~~

当前通用请求大小上限、写入队列与版本校验保留，禁止客户端将同一逻辑动作自行拆成多次未知部分写入；若需要大批量补丁，由 CORE 单独定义有原子语义且受验证预算限制的协议。成功使用现有 `rpc → save → commit → journal`，失败由 `restoreWorker` 和未提交输出清理恢复权威状态；正式撤销/重做用既有历史游标与单调 revision。操作一次成功只新增一条历史。**不得放宽全局 `editable(ob)` 的含形态键 Mesh 编辑保护**。
5. **UI/视口**（CORE）：明确让用户选择目标键，Basis 仅查看；分别显示原始目标键坐标笼和求值混合表面，只可从原始键笼拾取顶点 ID。不得把求值表面上看似对应的点或世界变换直接作为源点。转换必须按真实局部变换、原始索引和当前修订验证；无法证明映射则禁用。预览不改变 Value/Mute/相对引用或正式存档，避免为了视觉展示而隐式改混合参数。保留原生参数不变，必要时分别显示原始键和当前混合预览。无预览资格时显示原因，不伪造原生结果或强行以普通编辑替代。
6. **接线后回归**：KEY-01 创建/重命名、KEY-02 参数/预览、安全的普通对象及 Mesh 编辑路径、原生 .blend 导入/下载和历史均需独立验证。叶模块已实现并不代表网页入口已接通；CORE 可接收叶交接后推进正式验收，任务最终关闭须明确区分。

## 验收矩阵与证据

| 层次 | 目标 | 状态 |
| --- | --- | --- |
| 原生原始坐标 | 真实 Blender 指定目标非 Basis 键中的部分点；严格验证未选点、Basis、其他键/后代、原始 Mesh 坐标、原始索引/边/面/loop 拓扑、元数据和选择精确保持 | 见独立原生测试实际结果 |
| 原生预览 | 真实 Blender 混合求值（含相对依赖链）与独立 math/native 比较；源坐标、其他键坐标、元数据、拓扑、临时数据及选择不变；取消和故障注入无写入、资源清理；使用真实显著不同的预览数据 | 见独立原生测试实际结果 |
| 拒绝与回滚 | Basis/无效目标、重复或越界索引、非有限和非法类型、无变化、损坏关系图、不可写对象、未验证预览路径；故障后没有部分坐标更新 | 见独立原生测试实际结果 |
| 原生持久 | 隔离原档与成功检查点，真实 Blender 保存/重开后只指定键和指定点变化；其余原始数据保持；恢复旧检查点可还原初始值 | 见独立原生测试实际结果 |
| CORE 正式 UI/HTTP | 原始索引真实拾取，目标切换/取消/迟到预览、旧 revision 409、依法拒绝无效输入、成功仅一条历史；下载已提交 .blend 原生回读并在正式撤销/重做后复验；KEY-01/02 及常规编辑保护回归 | 待 CORE 正式接线与验收 |

本页不预填测试通过。单独原生叶层、原生保存重开或旧检查点恢复不是正式网页/HTTP/真实服务撤销验收，不应混淆。

### 独立真实 Blender 验收记录

- Blender 4.3.2，独立原生验收 21 组通过；`node --test test/modules/key-03/shape-vertices-native.test.mjs` 通过 1/1，零失败/跳过。原生脚本 `test/modules/key-03/verify_native_shape_vertices.py`。受测叶文件 `server/modules/key-03/shape_vertices.py` SHA256：`c41cf31e59210260fdfb8c85f2c87448e3af09ec6d2a8d9f59965b828b8fc22c`。
- 实测：改名后的原生 Basis 仍只读，raw 目标键坐标与混合求值不同；非活动键局部绝对坐标更新（面、松散边、孤立点），跨目标连续更新，真实依赖后代/掩码/混合求值按独立数学与 native oracle 对照；精确保持 Basis/其他键/非目标点、Mesh 坐标、拓扑及其他原生属性。Float32 规范化后无变化请求拒绝，混合合法无变化点与实际改变点通过。
- 实测：重复、越界、非法类型/字段、非有限/float32 溢出（含超大整数）、无变化、已有循环图、只读/共享/绝对键/隐藏/不可选择/编辑模式/动画驱动/外部依赖及链接源等拒绝且源数据不变。真实导入的非有限命名键读取为 null，禁止修改；真实目标 `lock_shape=True` 允许原始读取但写入/预览均拒绝。
- 实测：注入第二个点 setter 实际写入后抛错，首个与失败点恢复；注入已改变 scratch 求值异常仍清理临时 Object/Mesh/Key；真实拓扑改变 SUBSURF 被拒绝，原生 Smooth 预览与应用一致，启用 CAST 预览拒绝/禁用后可预览；真正产生不同变形的预览取消后保持源场景和存档。额外观察零权重目标与锁定的非目标键在实际 scratch 中独立复制，其余键原始坐标/元数据精确不变，当前 mix 可不变而目标 raw 坐标确已正确改变。故障注入物理修改零权重的非目标 scratch KeyBlock，完整原始字节校验在应用前拒绝且原始数据不变、无临时原生 ID 泄漏。
- 真实压缩 .blend 保存/重开验证仅指定目标键点坐标变化，Basis/其他键及原始拓扑与原生求值保持预期；独立真实旧检查点回读恢复原始 native 数据，原档与新档字节分别保持。正式服务修订、浏览器拾取/取消、HTTP 和服务撤销/重做尚未接线或验收。
