# MOD-02 布尔依赖验收

## 原生双通孔

在仓库根目录运行（输出必须与原夹具不同）：

```sh
blender --factory-startup -b -Y -t 2 --python-exit-code 13 \
  --python test/modules/mod-02/native_dependency.py -- \
  qa/workflow-100-twin-hole.blend /tmp/mod-02-native.blend
```

使用现有仓库的合成双孔夹具。两个切割体闭壳由同一对象持有，
保留原生 EXACT Difference 引用，关闭切割体视口显示及渲染显示。
沿 Y 移动 0.8 个 Blender 单位，从正反两侧分别采样两个新旧孔位：
新孔处双向贯通，原孔处重新成为实体；两孔之间保留实体对照点。
同时检查闭合求值网格、欧拉示性数及体积，原网格不变；
保存独立副本、重开后重复验证，并核对输入文件字节不变。

Blender 4.3.2 和 5.3.1 同样通过。这个阶段是原生基准，
不等同于网页操作、修改器顺序或无操作数拒写验收。
