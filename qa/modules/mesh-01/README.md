# MESH-01 基本几何体验收

先用指定 Blender 构建直接调用原生添加命令，捕获本地顶点、面索引、
包围盒与每个面角的 UV，不写 .blend：

```sh
blender --factory-startup -b -Y -t 2 --python-exit-code 13 \
  --python test/modules/mesh-01/native_primitives.py
```

| 默认体 | 点 / 边 / 面 | 尺寸（近似 Blender 单位） | UV 面角数 |
| --- | --- | --- | --- |
| 立方体 | 8 / 12 / 6 | 2 / 2 / 2 | 24 |
| 平面 | 4 / 4 / 1 | 2 / 2 / 0 | 4 |
| 圆柱 | 64 / 96 / 34 | 2 / 2 / 2 | 192 |
| UV 球 | 482 / 992 / 512 | 2 / 2 / 2 | 1984 |

球体极小的浮点误差保留在原生数据中；表格尺寸不作为精确断言。
用同一构建分别运行桥接测试：

```sh
BLENDER_BIN=blender node --test test/modules/mesh-01/native-parity.test.mjs
```

测试经真实 HTTP 写入四种默认体，各自下载并用同构建 Blender 重开，
与当场新生成的原生几何比较拓扑、本地顶点、包围盒、整层逐面角 UV。
浮点按六位小数比较；忽略面的枚举先后及同一面循环起点，保留绕序并逐个匹配顶点及同一面角的 UV。UV 球的原始面列表顺序不同，但这种比较不把排序差异当成几何改动。坏尺寸、非布尔 UV 选项、
非整数面段数与越界环数均拒绝，无新对象、新版本或存档字节改变。
覆盖 Linux Blender 4.3.2 和 5.3.1；不声称 Windows 实机或跨版本存档通过。
