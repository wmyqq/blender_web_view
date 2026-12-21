# PHY-01 · Blender 原生刚体落体与保存重开

本卡覆盖刚体对象/世界参数。下面是**原生 Blender 探针**，不经过生产 HTTP、浏览器或替身物理；原生缓存正控之后另测适配器保护。还没有生产播放、缓存生命周期、时间线或物理 UI 接线。

## 安全复测

使用可信本机 Blender，脚本每次创建隔离临时目录、全新合成场景，无下载的场景、外链或用户文件。两个无头进程顺序运行，每个使用 2 线程、工厂启动且禁用自动脚本，结束后清理临时场景。无需前端依赖。

```sh
# 不附 --output 时打印同一 JSON 到 stdout。
python3 qa/modules/phy-01/native-probe.py --blender /absolute/path/to/blender \
  --output /tmp/new-phy01-report.json

# 若要求仓库锁定的精确 Blender 5.3.1 构建，再加以下选项。
python3 qa/modules/phy-01/native-probe.py --blender /absolute/path/to/blender \
  --require-target-build --output /tmp/new-phy01-pinned-report.json
```

默认还运行同仓库适配器的原生已烘焙只读保护；若只想跑 Blender 对照，可加 `--native-only`，此时报告明确标为未运行适配器保护。`--output` 只接受尚不存在的文件。报告记录实际 Blender 版本及其自报 build hash，锁定目标为仓库 `docs/baseline-5.3.1.json` 的 5.3.1 / `6dba84d904e6`。默认允许运行另一个构建作独立证据，但 `targetBuildVerified` 必须为 false；显式要求锁定构建时不匹配即失败并不产生报告。

## 场景与断言

- 边长 2、位置 Z=4 的 ACTIVE 立方体（BOX、质量 2.75、摩擦 0.63、弹性 0.05），落在 Z=0、边长 20 的 PASSIVE 网格平面（MESH、摩擦 0.47、弹性 0.025）。场景重力 Z=-9.81，24 fps，世界时间倍率 1，6 个子步、16 次求解迭代，帧范围 1 到 48。其余原生状态和单精度读回值见 JSON。
- 在**第 1 帧且未烘焙、未步进**时先保存副本，这样重开验证的是同一初始状态与参数，不是后段求值姿势或复用的模拟缓存。原生进程逐帧 `frame_set`，从依赖图读取求值矩阵，而不是把计算值写回对象变换。第二个进程从该文件独立重开，逐帧重算并核对所有世界设置、两个刚体的保存状态、立方体全部 48 个列主序矩阵与被动平面恒定矩阵。
- 允许同一构建回放矩阵的绝对误差至多 `1e-5`；起点、落下和末段稳定都必须发生，不能用静态原始矩阵填满 48 帧。两次运行均逐帧确认物体原始 location/Euler/scale 未改；检查源文件字节和 inode/权限/大小/mtime/ctime 不变，未出现备份。JSON 输出全部 48 帧，不在仓库里再复制一套原始矩阵。
- 另一个正交探针只在临时重开场景的**内存**执行 Blender 原生点缓存烘焙，记录 `is_baked`、原生移除 operator 的 `poll()` 和相关 RNA 的只读标记，不尝试移除对象或赋值。它不是缓存管理 API；在不支持该操作的环境如实报告不可用。

## 本轮原生证据

本机 Linux 的 Blender 4.3.2，原生 `bpy.app.build_hash` 返回 `Unknown`；未在可用本机路径发现目标 5.3.1 构建，`targetBuildVerified=false`。文档中的锁定构建哈希只是目标，不替代本轮实际版本。

- 48 帧独立重开重算的矩阵最大绝对误差 **0**。立方体求值 Z：F1 4.0000，F8 3.5762，F16 2.0955，F24 1.0495，F32 1.0100，F40 1.0100，F48 1.0100。原始位置始终 Z=4；被动平面恒为单位矩阵；源文件保持不变。
- 原生 `ptcache.bake` 返回 `FINISHED`，点缓存从未烘焙变为 `is_baked=true`；此时刚体 `object_remove.poll()` **仍为 true**，质量和世界时间倍率的 RNA `is_property_readonly` **仍为 false**。这些原生标记不能代替调用方显式拒绝已烘焙世界的写入。没有调用原生写操作来试探限制，也未改写临时源文件。随后实际调用适配器的 `apply_body`、`remove_body`、`apply_world`，三个都返回同一个已烘焙只读策略错误；直接 RNA 对照确认世界、刚体、缓存标记、活动对象和选择均未变化。
- 仅证明该构建的本地原生读回和顺序求值。没有覆盖 Blender 5.3.1、跨平台误差、修改后缓存失效、倒拖/取消、烘焙释放、浏览器或持久化服务接线。
