# QA-04 · 建模性能与可靠性测量

本卡验证隔离测试管线，不改产品算法。基线为 `deae6be`，已合入 VIEW-03 与 SYNC-04；两者都还没有接入生产视口或网络。绩效数字不是上线、GPU 或真实网络验收。

## 复测顺序

从仓库根目录执行。请用空闲机器或隔离运行窗口，避免同时运行另一套重负载或浏览器基准。固定相同 Git 提交/Node/Three、对象与网格尺寸、工作目录所在文件系统和网络模式，保留 JSON 原始输出。

```sh
npm ci
node --test qa/modules/qa-04/report.test.mjs

# 将 QA04_CHECKPOINT_DIR 设为待验证卷上已有、可写的临时目录。
: "${QA04_CHECKPOINT_DIR:?please select the filesystem being measured}"
OUT=$(mktemp -d)
node qa/modules/qa-04/bench.mjs \
  --triangles 10000,100000,1000000 --rtts 0,50,150 \
  --trials 3 --samples 12 --checkpoint-dir "$QA04_CHECKPOINT_DIR" --out "$OUT/node.json"
node qa/modules/qa-04/report.mjs "$OUT/node.json"
```

正式隔离矩阵为 1 万、10 万、100 万三角形 × 0、50、150 ms **模拟**往返延迟，每格至少三次独立试验。同一网格的对象数为 1；每次试验新开 Node 子进程，先用 1,000 三角形进行 3 次固定热身并尝试 GC；随后分开测目标网格第一次几何创建和重复稀疏编辑（64 个连续点）。创建不含进程冷启动、夹具生成或模块加载，不把它叫做冷启动。报告区分系统临时目录与显式检查点卷；Linux 记录文件系统类型或 statfs 原始标识，非 Linux/无法识别时明确为空。若使用 tmpfs，计时不能推导实体磁盘速度；overlay 也不是直接物理盘基准。这里没有覆盖 §6.1 的 100/1000 个对象、产品冷启动或跨机器时延。缩减网格、档位、试验次数的冒烟结果可用于排查，但完整矩阵验收器应拒绝它，不能补零或用旧数字替代。

报告校验器验证 9 组条件、每组唯一试验与完整样本，核对实际 Three 索引计数正控、保存字节数、计时范围及明示空帧数据。p50/p95/p99 以最近秩定义：对同一格的有效原始值排序，取第 `ceil(p*n)` 个；各试验的一次性指标只贡献一个值，逐操作指标汇集各试验原始样本，不对三次 p95 做平均。验证器从原始值重建统计；缺格、重复、错误网格数、少样本或篡改统计均退出非零。它验证证据的内部一致性，不是对 JSON 来源的认证。

如要强制要求真实生产端到端验收，可加 `--require-production`。当前工具只有隔离覆盖，因此该检查应退出非零，并列出确实未测的部分。没有测量的值用 `null`/不可用标记并说明原因，不可填作 0；未运行的浏览器结果也不从 Node 数据推导。

## 数字分别表示什么

|字段|当前测量边界|不应解读为|
|---|---|---|
|`initialGeometryMs`、`adapterDirtyMs`|Node 内实际 Three 与 VIEW-03 的初次 CPU 几何准备、位置稀疏更新|指针输入到屏幕显示、GPU 上传、实际帧时|
|`backendConfirmMs`|进程内 SYNC-01 命令派发到回执|远程服务器/Blender 编辑确认或真实 socket RTT|
|`simulatedConfirmMs`|进程内确认加设定的往返延迟；0 表示不加延迟，并非测出局域网 RTT=0|真实局域网/50/150 ms 网络结果|
|`sceneAssemblyMs`|进程内 SYNC-04 的资源齐备与场景协调|浏览器出帧或渲染交换|
|`checkpointSaveMs`、`checkpointBytes`|SYNC-02 本地文件发布、校验、同步，内容是合成载荷|Blender 的原生压缩 `.blend` 存档时间或崩溃恢复|
|`memory`|子进程热身后 RSS 起点、发布后 RSS 终点、含热身的进程 RSS 高水位，以及 JS 堆、external、ArrayBuffer 字节|全主机物理内存、显存、每个网格净用量；ArrayBuffer 属于 external，不重复相加|
|`droppedFrames: null`|Node 路径没有渲染器|零丢帧、稳定 60 FPS|

将浏览器帧观测独立呈现，并保留 Chromium 版本、实际渲染设备/软件后端、视口尺寸、空闲采样基线、轮次与是否可用。空闲参考的 rAF 间隔和据此估算的漏间隔不是显示器/合成器逐帧丢帧记录；CPU 提交时间也不是 GPU 完成时间。不可将它们塞回 Node 的模拟 RTT 矩阵。生产验收仍需指针到可见帧转换、真实客户端与 Blender 服务经过受控网络的 ACK、原生存档和发送/显示观测；§6.1 的延迟目标仍只是预算，不能用本表作通过结论。

## 单独复测浏览器帧探针（在 Node 矩阵完成之后）

先选择可信的本机 Chromium 或 Chrome 可执行文件，运行时使用独立临时配置和本机回环夹具，不访问线上服务。仅在需要软件渲染时使用 `--software`，它会请求 SwiftShader；若要区分硬件结果，不能仅凭未传该选项判断。

```sh
node qa/modules/qa-04/browser-run.mjs --chrome /absolute/path/to/chrome --software   > "$OUT/browser.json"
node qa/modules/qa-04/report.mjs --browser "$OUT/browser.json"
```

完整探针每档三次独立重复，每次分别观测静态提交和真实 VIEW-03 脏更新加 WebGL2 提交；三档各两种操作共 18 行。检查实际提交三角形数与每行 rAF 间隔数，再从原始间隔复核该行 p50/p95/max。校验器接受完整软件/未认证后端的证据，但不称为硬件、屏幕呈现或合成器丢帧验收；`--smoke` 和 `status: unavailable` 不能通过完整浏览器矩阵。浏览器没有 0/50/150 ms RTT 维度，两个报告不要拼成假端到端结果。
