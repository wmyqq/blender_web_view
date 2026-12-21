# MESH-04 环切起始边与开放边界

用 Blender 后台运行 `fixture.py -- /tmp/blocked.blend blocked`，或 `fixture.py -- /tmp/clear.blend clear`。两份原始四边面条带保持相同的开放边界、UV 和交替材质。

Chrome / Blender 5.3.1 正交顶视：前景实面挡住的 x=-1 起始边无法进入滑移，露出的 x=+1 可以；Esc 下载字节同 R0。对露出边输入 25% 并确认一次，保存 R1。以原生 Blender 重开下载文件运行 `verify-single.py`（`--python-exit-code 1`），读得 15/22/8，仍是四边面，新增点的 Y=-0.5，所有面角 UV 及材质按原条带保持。此为存档读回校验，不是原生 UI 的环切对照。前景影响起始边，不截断穿过它后方的原始拓扑环。此阶段未验收双刀。
