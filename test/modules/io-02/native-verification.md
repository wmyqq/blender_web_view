# IO-02 原生 OBJ / FBX 导出验收

在已经接入本卡并可启动的副本中执行：

```sh
npm run build
node test/modules/io-02/verify_http_mesh_export.mjs --app . --evidence /tmp/io02-test
node test/modules/io-02/verify_http_mesh_export.mjs --app . --cross-only --evidence /tmp/io02-cross
node test/modules/io-02/verify_http_mesh_export.mjs --app . --material-isolation-only --evidence /tmp/io02-obj-mtl
```

真实 Blender 4.3.2 与 HTTP 服务。可用 `BLENDER_BIN` 指定 Blender。默认 Node 测试发现不启动导出进程；CLI 自建测试源档，保留证据仅影响指定临时目录。非性能测试。

- 独立 Python oracle 直接调用原生 OBJ/FBX 导出器并用 Blender 重导入，复用 IO-01 自生成纹理和父子层级夹具。对照世界坐标、有向面/UV、材质及像素。OBJ 中空间转义为下划线是原生行为。
- 测试显式选区和活动场景、Mirror 应用前后、非默认坐标轴 X/Z、比例 2 或 .25、材质开关。OBJ ZIP 自带原生 OBJ/MTL 与实际 PNG，FBX 为原生二进制、纹理嵌入。两种格式均拒绝非法签名/来源、空或重复选区、非法比例或轴参数、过期 R、禁用功能。实际推进 R1 后重新导出、不增历史检查点；Undo 恢复 R0 确认档字节。
- 跨两个场景的父子层级，单物体场景成员边界严格：SCENE / SELECTED 都保留外部父级的活动子网格世界顶点，而非活动场景对象不能作为导出的独立网格。显式隐藏/禁选/外部场景对象拒绝。原生 OBJ 场景导出忽略隐藏对象，FBX 场景导出可包含隐藏对象；两者保留活动场景中的可见禁选对象（SCENE 非 SELECTED）。见 `cross-scene-result.json`。
- 核对源档、确认档、日志、历史检查点列表/哈希、临时资源；生成失败（模拟导出进程声称成功却未产出文件）和缺失外部纹理均不改档。材质关闭不需要读取原纹理。
- OBJ 原生材质状态可能跨对象边界或空槽继承前一面材质。独立 `--material-isolation-only` 夹具在 stock Blender 导出中先复现继承，再通过实际 HTTP 验证新导出的未分配材质面无纹理，已分配纹理面继续具有原纹理；中性占位材质是修复原生格式行为，不写回 .blend。

补充分组（无需重跑全部 oracle）：

```sh
node test/modules/io-02/verify_http_mesh_export.mjs --app . --fault-only --evidence /tmp/io02-fault
node test/modules/io-02/verify_http_mesh_export.mjs --app . --fbx-gn-only --evidence /tmp/io02-gn
```

普通对照首轮的六组 export/reimport、R1 与 Undo 已通过；在重启服务进入故障验收时遇到并行 Vite 清空 dist 的环境中断，因此保留 `ordinary-result.json` 作为先前已通过阶段证据，并独立运行 `--fault-only`，`fault-result.json` 已记录六项未写入检查通过。若无需浏览器交互，验证服务可在稳定 dist 的临时接线副本中运行，避免并行构建冲突。

FBX 关闭材质必须保留材质条件驱动的几何节点结果，而非在求值前清空源材质槽；`--fbx-gn-only` 构造基于 Material Selection 的 Geometry Nodes 选择一侧三角形，材质开/关的原生回读几何应一致，仅材质记录变化。

最终完整重跑已消除临时构建竞争：`native-http-result.json` 记录 6 个原生比较与 43 个不变检查，包含普通和故障阶段；累计跨场景、OBJ 材质隔离与 FBX GN 为 58 个不变检查和 13 次独立原生重开。
