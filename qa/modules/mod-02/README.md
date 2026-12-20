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

## 修改器顺序

```sh
blender --factory-startup -b -Y -t 2 --python-exit-code 13 \
  --python test/modules/mod-02/native_order.py -- \
  qa/mirror-first-boolean-fixture.blend /tmp/mod-02-stack-order
```

用同一个 X 镜像底座、同一右侧切割体：
镜像→布尔，只有右孔贯通；布尔→镜像，左右孔均贯通。
每孔取中心和四个偏置样点，从上下两面各打一条射线，并在中间取实体对照。
确认两个输出均为闭合网格，欧拉示性数分别为 0、−2；
原始底座、切割网格和引用均未变，保存重开后重复检查。
两版 Blender 通过。现有 Chrome 堆栈顺序入口也提交了独立 R1，
5.3.1 重开后证实左右孔贯通。

## 空切割体保护（独立模块）

`test/modules/mod-02/native_operand.py` 在两版 Blender 上验证：
有面网格接受、边线网格／非网格／无引用拒绝，不写场景。
这里的模块尚未接入主分支；主分支普通“配置布尔”仍可接受无面输入。
