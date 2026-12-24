# Blender 版本兼容与验收边界

本文把**正式已合并基线**、**实际后端局部测试**与**尚待集成的兼容候选**分开，避免把版本号识别、UI 布局对照或若干单项通过误当成全平台完成。记录基准为 2026-12-24 的阶段证据；此后正式版本增加功能，仍须以实际提交和该提交的完整回归结果为准。

## 1. 已核验的正式基线

| 项目 | 可核验结论 |
|---|---|
| Blender Link | 应用版本 0.162.0；[基线提交 abfd990f1dfc3ec5397ff19d13fec44092a42141](https://github.com/wmyqq/blender_web_view/commit/abfd990f1dfc3ec5397ff19d13fec44092a42141)，独立面挤出 [PR #220](https://github.com/wmyqq/blender_web_view/pull/220) 已合并 |
| Blender 4.3.2（Linux） | 该基线完整 Node／原生 Blender 回归 827/827，零失败、跳过、取消或待办；另有实际 Chrome 交互、下载后原生回读及撤销验证。不是 827 次浏览器手工操作 |
| 运行环境 | 实测 Linux x64、Node.js v24.24.0；项目要求 Node.js 22.12+，桌面浏览器支持 WebGL 2 |
| 后端建议 | 对该基线优先固定 Blender 4.3.2。正式 5.3.1 全量兼容、Windows 11／macOS 实机运行均未验收 |

已合并基线包括基本几何体、点边面编辑、环切、镜像／布尔、限域网格操作、C 圆选与套索、UV 部分操作、材质槽管理及实心材质显示色。不是完整 Blender UI、UV 编辑器或材质节点编辑器。应用右上角、启动脚本的版本文字，以及 `baseline-5.3.1.json` 的历史布局快照都不是完整回归证书。

## 2. Blender 5.3.1 部分验证

已隔离安装 Blender Foundation 正式 **5.3.1 Linux x64**，构建号 `6dba84d904e6`，发行日期 2026-12-08。通过 [Blender 官方镜像入口](https://mirror.blender.org/release/Blender5.3/blender-5.3.1-linux-x64.tar.xz) 下载，发行归档为 405,880,728 bytes；严格核对 [官方 SHA-256 清单](https://mirror.blender.org/release/Blender5.3/blender-5.3.1.sha256) 与独立镜像的一致清单：

```text
32949925325bb85ee4273ea4c05841aa7abad81c5549c1543409f6824bc182fe  blender-5.3.1-linux-x64.tar.xz
```

确认是真正的 CLI 后端，不是 PyPI wheel、源码仓库版本或只修改 UI 标签。以下是在该正式基线、独立数据目录的实测子集：

- 实际 Chrome 启动并执行默认立方体居中环切，一次请求记录约 136 ms；8 点 / 12 边 / 6 面变为 12 点 / 20 边 / 10 面，下载的 .blend 由同一 Blender 5.3.1 原生重开验证四边面及切环。
- 实际 Ctrl+Z 后下载档案与原始档案逐字节一致。单次请求时间不代表视口帧率或所有模型性能。
- 带父级负缩放的局部／全局 R/S 变换和材质新建、分配、显示的部分独立原生测试通过。
- 同一后端的 UV 选区和若干拓扑命令存在版本差异：例如未加兼容修复时，UV 固定点遇到相邻共享 UV 可能被 Blender 原生扩选，项目拒写；独立面挤出遇到新原生 UV 属性也可拒写。不能将前述几例通过解释为全部建模操作兼容。

### 兼容候选（尚未纳入上述正式验收基线）

| 任务卡 | 4.3.2 / 5.3.1 定向测试 | 兼容范围 |
|---|---:|---|
| UV-08 固定点 | 13/13 · 3/3 | 仅临时场景关闭会扩选的粘连选择，严格保留真实角点和已有固定点 |
| MESH-27 独立面挤出 | 7/7 · 7/7 | 仅允许精确的原生新增全 false 共享 UV 选区，原有选择按映射检查 |
| MESH-28 独立面内插 | 1/1 · 1/1 | 原生内插和真实档案回读验证 |
| MESH-32 平分（Bisect） | 5/5 · 5/5 | 验证新旧 UV 接缝属性名、完整空共享选区；非空、部分、陌生或错误类型属性拒写 |
| MESH-34 相邻面独立内插 | 47/47 · 47/47 | 严格保持共享边、角点、UV 等原生证明 |
| MESH-35 沿法线挤出 | 42/42 · 42/42 | 源属性及几何回读定向验证 |
| MESH-37 拆分非平面 | 1/1 · 1/1 | 复用共享属性守门；会丢失已有真实 UV 选区的拆分安全拒写 |
| MESH-40 面实体化 | 5/5 · 5/5 | 原生厚度、闭壳、属性和侧壁 UV 警示定向验证 |

上表是各独立候选的最终定向测试计数，包含原生 HTTP/下载回读、部分 App 白盒测试，部分单项包含多个成功和拒绝情形。不同候选存在重复测试，不可相加作为全量覆盖率。上述候选的源码、合并状态与完整回归仍以各自正式版本为准；不据此更改项目的 4.3.2 推荐后端。进入发布需要对实际合并树分别跑完对应全量回归并检查原生重开。

Blender 5.0 起，UV 选择在 UV 图层之间共享（[官方 Python API 变更说明](https://developer.blender.org/docs/release_notes/5.0/python_api/#mesh)）。5.3.1 的实测共享 Boolean 属性为 `.uv_select_vert`、`.uv_select_edge`（面角）和 `.uv_select_face`（面）。已有真实选择不能视为不存在：支持新物化空属性的兼容守门仍应保留原有值，不能证明时拒绝保存，而非删去用户数据伪造成功。

## 3. Windows 11 D 盘首次验收与版本隔离

按 [README](../README.md) 中的 Windows 11 首次自检步骤操作。示例在 D 盘为当前 CMD 设置 Node.exe 的 PATH 和完整的 Blender 可执行文件路径，不修改系统级环境变量。

先以 4.3.2 完成默认立方体环切 → 下载原生 .blend → 同后端重开 → 浏览器撤销 → 下载对比。记录实际 Node、Blender、操作系统、浏览器及失败信息；可选使用 Windows CMD 的 `certutil -hashfile "原始.blend" SHA256` 与撤销后文件的 SHA-256 对比。Windows 尚无实际运行证据，不能用 Linux 结果替代。

如果随后测试 5.3.1，请保留已配置的 Node.js PATH，明确指定 5.3.1 的可执行文件。示例：

```bat
cd /d D:\Projects\blender_web_view
set "BLENDER_BIN=D:\Apps\Blender-5.3.1\blender.exe"
set "MODELER_DATA=D:\BlenderLinkData\smoke-53-new"
set "BLEND_SOURCE="
set "PORT=8788"
call Start-Windows.cmd
```

为每个后端／验收使用从未写入的独立数据目录，不复用现有生产归档、不清除其历史。要测试已有可信作品，先保留原始文件，再选一个新目录，并将 `BLEND_SOURCE` 指向其副本。若该目录已有 history.json，重新指定新目录，不依赖更新 `BLEND_SOURCE` 强行替换旧历史。不同端口可避免并行实例冲突。

**重要的文件格式边界：** Blender 5.0 及以上生成的新格式 .blend 无法由低于 Blender 4.5 的版本打开（[官方兼容说明](https://developer.blender.org/docs/release_notes/compatibility/#changes-to-low-level-blendfile-format)）。在本次 Linux 实测中，4.3.2 打开由 5.3.1 保存的独立原生探针档案失败，提示文件头不完整／来自更新版本。5.3.1 可以用于自己的副本和历史，但不能直接将其新格式归档交还给 4.3.2。禁止将两个后端交替连接同一 `MODELER_DATA` 或覆盖原始 .blend；这是数据安全边界，不只是 UI/API 差异。
