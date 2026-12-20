# MOD-01 · 镜像接缝裁剪：第一阶段

本分支的纯后端裁剪坐标适配模块尚未接入在用的网页 worker；下文另外验证了旧网页的原生反向切分，以及独立预检的拒绝路径。没有修改公共入口、SYNC-01 或现有功能。

## 已确认的原生差异

在 Blender 4.3.2 和 5.3.1 Linux 的真实编辑模式选中 X=0.0005 的顶点，关闭 Merge、打开 Clipping，距离设 0.001，沿 X 移动 0.1：原生结果仍是 X=0。焊接是否启用，不决定近缝点能不能被裁剪。目标构建实现可对照 [Blender 的原生编辑变换裁剪](https://github.com/blender/blender/blob/6dba84d904e6/source/blender/editors/transform/transform_convert.cc#L1129-L1208)。

`capture_planes(object)` 在已更新的依赖图下读取可见并开启裁剪的镜像平面，保留堆栈顺序；`clip_coordinate(old, candidate, planes)` 返回可写回的本地坐标，但不修改 Blender 网格、选区或修改器。它不是镜像求值器，不自行焊点、切分或替换栈。带参照物时变换到参照物空间判断，不可逆矩阵则在预检阶段拒绝。只有发生裁剪才转换回对象空间，避免未裁剪点的无效往返。

## 复验

~~~sh
"$BLENDER_BIN" --factory-startup -b -Y --python-exit-code 17 -t 2 \
  --python test/modules/mod-01/native_clipping.py
~~~

各构建 **15 项通过**：14 项与实际 `bpy.ops.transform.translate` 对照（X/Y/Z、多轴、合并开关、两侧跨面、停用、偏移及旋转参考、两个排序），另 1 项验证奇异参照在模块预检拒绝且原始笼不变。这不是纯公式互比。内部允许的容差在测试中统一为 2e-6 Blender 单位。

## 第二阶段：反向切分、焊接、保存与拒绝

- `native_evaluation.py` 使用不对称双面夹具：以 X=1 为镜像平面，正向保留原始 Z=3 一侧，反向保留 Z=1 一侧；焊接打开时原生求值从 8 点／8 边／2 面变为 6／7／2。两版 Blender 保存后重开，镜像参照、切分参数与求值一致；输入笼不改。
- `native_reject.py` 保存并重开奇异参照的合成文件；独立模块拒绝不可逆参照与非有限候选坐标。网格、修改器、目录文件集合与保存文件字节摘要不变。这是独立预检的测试，不是已接入的 Web 请求回归。
- 在 Blender Link 0.162.0 Chrome 加载 `native_evaluation.py` 的 5.3.1 输出，选 **Offset and reverse** → 修改器 → 镜像参数 → 勾选「反向 X」 → 提交，R0→R1。下载过的文件由独立 Blender 5.3.1 重开，保留 X=1 参照、反向开、合并关，求值 8／8／2，全部求值顶点 Z=1。使用 `--python test/modules/mod-01/chrome_reversed.py` 读回。该动作走原有镜像配置接口，不证明上一阶段的新裁剪模块已接入。

~~~sh
"$BLENDER_BIN" --factory-startup -b -Y --python-exit-code 17 -t 2 \
  --python test/modules/mod-01/native_evaluation.py -- /absolute/path/to/disposable-output
"$BLENDER_BIN" --factory-startup -b -Y --python-exit-code 17 -t 2 \
  --python test/modules/mod-01/native_reject.py -- /absolute/path/to/disposable-output
"$BLENDER_BIN" --factory-startup -b -Y /absolute/path/to/browser-reversed.blend \
  --python-exit-code 17 -t 2 --python test/modules/mod-01/chrome_reversed.py
~~~
