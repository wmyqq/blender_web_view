# MESH-04 环切起始边与开放边界

用 Blender 后台运行 `fixture.py -- /tmp/blocked.blend blocked`，或 `fixture.py -- /tmp/clear.blend clear`。两份原始四边面条带保持相同的开放边界、UV 和交替材质。

Chrome / Blender 5.3.1 正交顶视：前景实面挡住的 x=-1 起始边无法进入滑移，露出的 x=+1 可以；Esc 下载字节同 R0。对露出边输入 25% 并确认一次，保存 R1。以原生 Blender 重开下载文件运行 `verify-single.py`（`--python-exit-code 1`），读得 15/22/8，仍是四边面，新增点的 Y=-0.5，所有面角 UV 及材质按原条带保持。此为存档读回校验，不是原生 UI 的环切对照。前景影响起始边，不截断穿过它后方的原始拓扑环。

## 双刀与 UV 接缝

```sh
blender -b --python-exit-code 1 --python qa/modules/mesh-04/fixture.py -- /tmp/seams.blend blocked seams
blender -b --python-exit-code 1 --python qa/modules/mesh-04/native-dual.py -- /tmp/seams.blend /tmp/reference.blend
blender -b --python-exit-code 1 --python qa/modules/mesh-04/verify-dual.py -- /tmp/reference.blend
blender -b --python-exit-code 1 --python qa/modules/mesh-04/verify-dual.py -- /tmp/browser-dual.blend
```

浏览器使用 seams 夹具，顶视聚焦编辑对象。实心模式从露出边移到被挡边，再按 Enter，不使用旧预览，不写 R0；打开穿透后同一被挡边可进入滑移，Esc 不写。关闭穿透，悬停露出边，按 2 后 Enter 确认等分双刀，得到 20 点 / 31 边 / 12 面。撤销恢复原始 10/13/4，下载与 R0 逐字节相同，再次环切能进入滑移。

在 Blender 5.3.1 重开两份文件：独立原生 BMesh 网格细分和 Chrome 下载，均通过同一验证器，检查 Y=±1/3、全部十二个四边面连接、每面角 UV（包含反向 UV 与接缝）、交替材质。未做 Blender 原生桌面 UI 对照。4.3.2 不支持打开 5.3.1 的此下载文件；产品的独立全量测试在两版本各通过 226 项。
