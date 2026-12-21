# SYNC-03 · 二进制基础网格互操作

## 仓库已约定的部分

- `docs/开发文档.md` §3.2 的 v2 回执例子引用资源 ID（如 `positions: "b81"`），并带 `topologyRev` 和 `positionRev`；要求收齐后同帧交换，不能把新索引搭配旧位置。
- §3.3 给出基础网格是局部位置 Float32×3、边对 Uint32×2、面角索引及 `polygonOffsets`；资源描述应含 ID、字节长度、元素数、类型、分量数、偏移、版本、摘要；按小端、4 字节对齐，并在构造 TypedArray 前检查范围和索引上界。基础网格与显示网格分开；渲染三角化、拆点映射、法线、UV、材质都不是这张卡的基础网格包。
- 基线 `1aec943` 的正在使用路径仍是 `server/worker.py` 的 `bits` / `snapshot` 经 worker JSON 回给 `server/index.mjs`，再由 `/api/state` 返回 JSON。该路径把 `vertices`、`edges`、多边形 `faces` 和附求值面索引的三角形 `tri` 作为数组。前端的 `Float32BufferAttribute` 是渲染侧转换，不是已发布的二进制网络契约。旧快照的世界矩阵与新设计的列主序约定也不由本模块转换。

## 本模块约定，还不是线上协议

`src/modules/sync-03/mesh-buffer.mjs` 的隔离接口使用一个 `buffer` 和四项 `sections`，基础网格数据由编码器按 `positions` → `edges` → `polygonIndices` → `polygonOffsets` 紧密排列；解码器按描述偏移读取，不依赖描述项的顺序，但完整字节范围不允许断档、重叠或多余数据。每项描述记录逻辑包内的字节偏移，版本与网格标识必须一致；位置段另带位置版本。偏移表使用 Uint32 标量，包含起始 0 和最终角点数。没有额外网络头，也不依赖主机端序。

设计文档尚未钉死线上包头、字段名/类型标签、摘要算法和绑定范围、资源 ID 与实际包的映射、分包/转送、包到达顺序、重连等；本模块没有实现这些，也没有修改 WebSocket、Three.js、HTTP/worker 入口或主线程场景交换。未来接线时需由权威快照/增量提供预期网格 ID、拓扑和位置版本，同一几何集完整校验后再替换；实际显示网格与原始索引对应仍需单独验收。

## 复测

从仓库根目录执行：

```sh
PYTHON_BIN=python3 node qa/modules/sync-03/interop.mjs
```

Python 标准库 `struct` 生成一个含 5 个顶点、6 条边、一个三角面和一个四边面的固定 148 字节夹具。Node 从非零起点的精确字节视图读取，核对身份/两类版本、全部坐标、线和面；拒绝有效但过期的拓扑或位置版本，以及不一致的边段。再由 Node 编码、Python 按独立声明的偏移读取并逐字节比对。临时目录自动清理，不需要 Blender、第三方 Python 库、前端构建或浏览器。这里只证明 Node ↔ Python 的基础网格字节兼容，不是浏览器或网络测试。

### 本轮实测

Node v24.24.0、Python 3.12.16 输出 `SYNC-03 Python → Node → Python: PASS`。Python 确认四段描述、148 字节与每个解码值均一致；Node 拒绝过期拓扑、过期位置版本和混用的边段。该结果未使用网络或渲染代码。
