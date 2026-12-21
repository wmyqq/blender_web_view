# QA-02 · Blender 文件语义对照

本卡比较原始网格及明确提取的场景状态，不用文件哈希相同作为语义相同的条件。不涉及生产服务接线、浏览器、像素、渲染或评估后网格。

## 复测

从仓库根目录执行，使用可信的本机 Blender 与 Python。无需安装前端依赖，不使用真实项目、下载的 .blend 或用户模型。

```sh
BLENDER_BIN=/absolute/path/to/blender PYTHON_BIN=python3 node qa/modules/qa-02/roundtrip.mjs
```

Node 启动无头 Blender 以工厂设置独立构建并保存 9 个合成文件，每个在单独的 Blender 进程禁用自动脚本后重开，捕获为 JSON，再用 Python 语义比较。文件存放于隔离临时目录；验证退出前检查所有原生输入逐字节一致，inode、权限、文件大小、mtime、ctime 以及目录文件列表未变。读取可能改变 atime，测试不以它作为写入证据。

单独对受信任文件捕获/比较时也可使用下面入口。先创建输出目录，并选择新文件路径：

```sh
"$BLENDER_BIN" --background --factory-startup --disable-autoexec --python-exit-code 1 LEFT.blend \
  --python qa/modules/qa-02/capture_scene.py -- --output LEFT.json
"$BLENDER_BIN" --background --factory-startup --disable-autoexec --python-exit-code 1 RIGHT.blend \
  --python qa/modules/qa-02/capture_scene.py -- --output RIGHT.json
python3 qa/modules/qa-02/scene_diff.py LEFT.json RIGHT.json
```

比较退出码：0 代表此提取范围内相等；1 代表发现语义差异；2 代表无效或未支持，不能当相等。JSON 报告列出类别、对象、差异路径和对应值。

## 对照夹具

|变体|与基准的隔离变化|判定关注点|
|---|---|---|
|equivalent|从空场景独立重建，文件启用压缩；基准未压缩|文件字节不同，支持范围内语义差异应为 0|
|move|`Surface` 的第 2 号点 Z 从 0 到 0.125|顶点坐标路径|
|rewire|`Wire` 改接两条边的端点，顶点与边总数不变|边连接路径|
|face-connectivity|`Diagonal` 的三角对换一条公共对角线，所有点边面数量相同|边和面连接路径|
|winding|`Winding` 同一四边面翻转绕序，数量、顶点集合和显式边不变|面绕序路径|
|uv-corner|`Surface` 的公共顶点只在第二面调整一个 UV 角点；第一面的 UV 不变|逐面角 UV 路径，不能合并为按顶点单值|
|modifier-order|`Surface` 的 Mirror→Boolean 改为 Boolean→Mirror，保留参数与引用|有序修改器栈|
|signed-parent|`SignedParent` 的 X 尺度由 −2 变为 +2，子对象局部矩阵保持|父对象及子对象世界矩阵；原点从 (7,−11,4) 到 (7,5,4)，行列式翻正|

所有正控保持各对象的点、边、面数量。用例会核对该变体独有的对象和路径，不把无关差异抵消或忽略成通过。父子世界矩阵按列主序核对。

## 可主张的边界

同一 Blender 构建的独立文件可以语义相等，即便压缩方式和字节不同；这个结论只覆盖捕获器支持的数据。比较不会按坐标给完全重编号的顶点重新匹配，也不是拓扑同构或像素测试。修改器栈覆盖已支持的 Mirror/Boolean 设置，不代表求值后网格相等；不包括 UV 以外数据层、材质节点图、动画、物理和交互。未知构建哈希按实记录，不用发行版号冒充具体 commit。

## 本轮实测

Node v24.24.0、Python 3.12.16、本机 Blender 4.3.2，发行版返回构建哈希 `Unknown`。9 个真实 .blend 逐一重开且原文件未改变。压缩与未压缩文件字节不同，语义差异 0；移点 1 项、边重接 4 项、对角线换接 6 项（2 条边和 4 条面变化记录）、绕序 1 项、UV 单角点 1 项、修改器换序 1 项、父子矩阵 3 项。子对象两个世界原点恰为 `(7,-11,4)` 和 `(7,5,4)`；其局部矩阵不变。差异数是报告记录数（移除、加入分别计），不是修改操作次数。没有在 Blender 5.3.1、Windows 或浏览器上复测。
