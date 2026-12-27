# KEY-01 · 原生形态键叶模块与 CORE 接线交接

- 对应任务：[KEY-01 #311](https://github.com/wmyqq/blender_web_view/issues/311)，依赖关系见 [下一批开发任务卡](下一批开发任务卡-2026-12-27.md)。
- 本卡负责网格对象的 Shape Keys 原生列表、Basis、相对键创建和重命名。叶模块不接线公共 App、worker、HTTP/API、全局配置或样式。本页的接线提案不是现有可用 API。
- KEY-02 的 Value、范围、相对引用和 Mute **编辑**、求值预览，以及 KEY-03 的指定键顶点编辑均不属于本卡。读回已有键的元数据不意味着可编辑这些字段；不实现键删除或重新排序。

## 原生 Python 边界（叶模块）

`server/modules/key-01/shape_keys.py` 接收 Blender 中已解析的原始对象（非求值网格），不接受客户端文件路径或 Blender 表达式：

| 函数 | 输入 | 输出 |
| --- | --- | --- |
| `inspect_shape_keys(obj)` | 原始对象 | 非网格为 `None`；网格返回只读形态键快照 |
| `create_shape_key(obj, data)` | 严格的 `{"name": string}` | 新的原生快照。无 Basis 时先创建 Basis；以 Basis 作为相对键基准、`from_mix=False`。仅在无键时允许单独创建名字为 Basis 的基准键 |
| `rename_shape_key(obj, data)` | 严格的 `{"key": string, "newName": string}` | 新的原生快照。定位原有键后改名（含 Basis）；保留原生基准键身份与所有相对引用，不隐式创建键或名称后缀 |

形态键快照示例（字段非完整几何数据）：

~~~json
{
  "basis": "Basis",
  "active": "Smile",
  "useRelative": true,
  "keys": [
    {"name": "Basis", "relativeKey": "Basis", "isBasis": true, "value": 0, "sliderMin": 0, "sliderMax": 1, "mute": false},
    {"name": "Smile", "relativeKey": "Basis", "isBasis": false, "value": 0, "sliderMin": 0, "sliderMax": 1, "mute": false}
  ],
  "editable": true,
  "block": null
}
~~~

无键时为空列表、Basis/active 为空；相对引用为空时 `relativeKey` 为 `null`，原生非有限数字以 `null` 表示，不将其转化为可编辑默认值。UI 以原生返回为准，而不是把示例的值或名称当成硬编码约束。Basis 的识别应使用原生基准键本身，而不是字符串匹配。维护现有键数据、拓扑与相对引用；新增键不复制当前混合变形，不主动改变已有活动键。若外部原生 ID 直接引用对象、网格或 Key 数据，则拒绝不支持的依赖写入，不承诺迁移外部脚本或数据中的字符串引用。若对象/网格/Key datablock 只读、共享、链接、覆写，或对象隐藏、不可选择、模式不合适或当前键为绝对/动画驱动等不安全状态，应阻止不支持的写入而仍允许安全只读展示。重名、无效或过长名称、无效对象/目标、重复或未知字段均不自动修正；以叶模块实际校验为准。原生模块不拥有版本号、文件保存、浏览器状态或撤销历史。

## CORE 公共接线提案（待实现）

沿用 [CORE 状态与操作契约](contracts/state-and-actions.md) 以及当前 `server/worker.py`、`server/index.mjs` 现有路径：不引入第二个修改队列、单独历史、额外公网入口、任意 Python 执行或客户端文件路径。

1. **Worker 读取**：在现有 `execute(p)` 中接入 `read_shape_keys`；参数 `object` 精确定位当前视图层原始网格对象（当前 `obj_named()` 模式）。只调用 `inspect_shape_keys`，识别非网格/缺失对象，不做写入。
2. **Worker 写入**：建议操作名为 `shape_key_create`、`shape_key_rename`。解析原始对象，执行对应叶函数，更新视图层，以现有 `snapshot(ob.name)` 返回权威场景快照并 `save(p['output'])`；需要时把叶快照放在独立 `shapeKeys` 字段或重新读取。原生模块应报告与写入一致的 eligibility；若只读信息不足，则仍以写入时完整校验为准，客户端不得自行授权。这里使用形态键专属写入前置校验，**不可直接放宽全局 `editable(ob)`**。后者特意禁止含形态键的常规几何编辑，须继续保护原有形态数据。
3. **HTTP 读取**：建议 `GET /api/shape-keys?object=<name>&revision=<r>`。参考现有材质读接口：检查本机 Host、来源与授权令牌，拒绝缺失/重复/未知参数及不可用对象；在 `enqueue()` 中检验当前修订，调用同一 live worker。响应为 `{object, revision, ...nativeSnapshot}`；无效/不可读对象返回明确错误，不发送用户目录、存档路径或令牌。只读操作不推进修订。
4. **HTTP 写入**：复用现有 `POST /api/edit` 的精确同源 + token + JSON 校验和队列；操作加入允许列表，严格验证 `op/object/data/revision` 与数据字段。例如：

~~~json
{"op":"shape_key_create","object":"Cube","data":{"name":"Smile"},"revision":3}
~~~

~~~json
{"op":"shape_key_rename","object":"Cube","data":{"key":"Smile","newName":"Grin"},"revision":4}
~~~

在队列中检查修订；过期请求返回 409，原生拒绝按现有错误映射反馈，不自动重试。由既有 `rpc → save → commit → journal` 流程提交；失败使用 `restoreWorker` 回滚并清理未提交输出。撤销/重做使用原有历史游标与 `revision`，成功切换后修订仍递增；严禁对当前文件或原始导入文件原地覆盖。补充操作标签，沿用历史发布与 `GET /api/download`。
5. **浏览器/交互**（CORE）：列表绑定当前对象与修订，切换对象、重开、历史或修订失效时丢弃旧响应。以原生 `editable/block` 控制写操作和拒绝原因，名称确认前不发送写请求；Esc/取消、失焦不应新建键或产生历史。成功响应后重取原生键列表；收到 409 后重取当前快照并要求重新确认，而不是自动对新修订施加旧请求。暂不添加 KEY-02/03 交互。
6. **正式接线前验证**：现有主干的普通网格编辑仍保护含形态键的数据，原生文件打开/下载、材质、变换等原有路径不得发生回归。叶模块可独立合并和交接，正式入口验收由 CORE 完成后再关闭任务。

## 验收矩阵与证据

| 层次 | 要求 | 本页状态 |
| --- | --- | --- |
| 原生叶模块 | 真实 Blender 执行无键读回、单独 Basis/自动 Basis+相对键、连续创建、改名及重新读取；从混合状态创建时维持原始基准语义；键元数据、既有键坐标和拓扑保持；相对键关系不应因普通键或 Basis 改名丢失 | 见独立原生测试及其实际运行证据；本页不预填通过 |
| 原生叶模块 | 拒绝无效、重名、无变化的重命名、不可写对象、不支持状态等；断言拒绝无持久副作用 | 同上 |
| 原生存档 | 保存到隔离测试文件；用真实 Blender 重开，确认 Key datablock、键名称、相对关系、数值、坐标与拓扑，而非模拟对象；输入原档不覆盖 | 同上 |
| CORE 正式入口 | 浏览器成功、取消、过期 409、拒绝；写入成功一条历史，未提交操作零历史；撤销和重做后下载实际 .blend 并重开核对；常规网格防护仍在 | 待 CORE 接线及验收 |
| KEY-02/03 | 修改权重/范围/相对引用/Mute、求值预览和形态键顶点编辑 | 不在本卡 |

叶测试需以实际 Blender 版本/构建、命令、原生 fixture、断言与实际结果为准。浏览器 API 集成、取消与 stale/undo 的全链路验收不能用叶层单测代替。本页仅是接口与交接设计，不据此宣称 KEY-01 已对最终网页用户开放。

### 已执行的独立叶模块验收

- 认领：[#311](https://github.com/wmyqq/blender_web_view/issues/311#issuecomment-8108862859)；Dot-ID: 083958448a01130d6f38c4b018114dbb5d120984fb34468e1857d4979d98f01a~6b23c40e976483eab32e36b35350e2f0
- 认领基准 main `658152f64db49798632a9c28460f10227673d7f8`；组装验证基准 main `bf76634b2e28f5afb53e1d703bb7777ea14b5bae`，工作分支 `work/key-01-native-shape-keys`。
- Linux x86_64、Blender 4.3.2（系统构建的 `bpy.app.build_hash` 为 Unknown，实际 /usr/bin/blender SHA256 `0dfe9af0f3e67643ecf15327fa5e14e7315f61d1a81afdcafe76a71b1918e2b4`）、Node.js 24.24.0。原生叶文件 SHA256 `591e141c42eb754938d928a8562ba12230dc951c9872be319702d23b5ff3d072`。

```sh
blender -b --factory-startup --python-exit-code 1 --python test/modules/key-01/verify_native_shape_keys.py
node --test test/modules/key-01/shape-keys-native.test.mjs
```

独立复验以及组装树复验均成功：原生测试 12 组 PASS，最终 `KEY01_NATIVE_PASS`、退出码 0；Node 入口 1/1，失败和跳过均为 0。组装树 Node 测试执行 3.596 s（重现记录，不是性能验收）。

输入包含独立原生网格及旁观对象、已有非零混合与级联相对键、Unicode 名称、63 字节名称；实际验收覆盖只读空列表、隐式和显式 Basis、连续创建、Basis 与相对键精确改名并保持原生关系/坐标/其他数据；拒绝非法参数、名称冲突、过期的键名、重名/无变化、直接依赖、共享、绝对、隐藏、禁选、驱动、非网格、真实编辑模式及外链库。使用隔离临时目录保存和真实重开压缩 .blend，断言形态键、几何和元数据相同，取消式只读及拒绝不改原始文件；原始基线保留字节级一致并重开至原有原生状态。

当前仅确认 **叶模块原生验收**。原生旧档重开不等于网页或 HTTP 版本历史的实际撤销；真实浏览器交互、HTTP revision/409、生产 CORE 事务和原有网页回归、Blender 5.3.1 均未在本卡验证。待 CORE 按本交接接线后进行完整验证，不提前关闭任务。
