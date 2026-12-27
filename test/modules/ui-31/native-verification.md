# UI-31 调整上一步（F9）原生复算验证

## 对照范围

- [Blender 4.3 手册：Undo & Redo](https://docs.blender.org/manual/en/4.3/interface/undo_redo.html)：F9 打开 Adjust Last Operation，字段跟随上一个操作，而非通用对象属性。
- [Blender v4.3.2 ed_undo.cc 601–657](https://github.com/blender/blender/blob/v4.3.2/source/blender/editors/undo/ed_undo.cc#L601-L657)：执行原生 repeat 检查后先弹出上次操作的 undo 状态，再从该状态重新执行，失败时恢复旧结果。本 Web 服务以原生不可变 checkpoint 替换同一历史项实现对应语义。
- 仓库原有 F9 primitive 重算保留同一历史项，编辑模式读取创建前 checkpoint；独立二阶段拖放有明确禁用条件。原锐边／镜像调整路径保持独立。
- 本卡仅接入有限溶解已确认的角度参数 (0..180°)，不是 Blender 全量 F9 或所有有限溶解 RNA（边界、分隔符等）设置的承诺。浏览器草稿仅在显式确认时 POST，取消不写入；已使用 Blender4.3.2 实际几何验证，未宣称 Blender5.3.1 GUI 像素完全一致。

## 独立模型与原生对照

三个分离的双面折条在各自共享边处夹角 3°、20°、42°，选中原始面索引 [0,2,3,5,6,8]，夹杂未选中面 [1,4,7]。有两层一致 UV、未选面固定点、材质及锐边/接缝标记、非均匀对象变换、未选裸边和一个无关网格。用独立 Blender BMesh 原生 `dissolve_limit`（夹具中明确的三条共享边，而非应用代码）建立各角度参照：

|阈值|点/边/面|
|---|---|
|原始|32/34/9|
|5°|30/31/8|
|30°|28/28/7|
|60°|26/25/6|

复算必须从原始未溶解快照再次运行，因此 60°→30°→5° 能重新出现边和面；不可在上次简化网格上累积运行。每次下载 Blender checkpoint 后重开，比较完整有向面环、所有顶点与边、材质、双 UV/Pin、边标签、对象变换以及无关对象，而非仅比计数。一个 Undo 返回最初确认档字节；Redo 返回最后替换确认档字节。

## 复现命令

```sh
blender -b -t 2 --factory-startup -Y --python-exit-code 13 --python test/modules/ui-31/native-fixture-oracle.py -- make /tmp/ui31-fixture
cp test/modules/ui-31/probe-native-http.mjs.txt /tmp/ui31-native-http.mjs
node /tmp/ui31-native-http.mjs /path/to/integrated/app /tmp/ui31-fixture "$PWD/test/modules/ui-31/native-fixture-oracle.py"
cp test/modules/ui-31/probe-f9-browser.mjs.txt /tmp/ui31-f9-browser.mjs
node /tmp/ui31-f9-browser.mjs --app /path/to/integrated/app --source /tmp/ui31-fixture/source.blend --native-script "$PWD/test/modules/ui-31/native-fixture-oracle.py" --layout wide
node /tmp/ui31-f9-browser.mjs --app /path/to/integrated/app --source /tmp/ui31-fixture/source.blend --native-script "$PWD/test/modules/ui-31/native-fixture-oracle.py" --layout compact
```

HTTP 验收独立验证 21 项，包括多个角度升降、历史替换、来源未改、错误输入/身份/旧 revision/原生拒绝/无效 Origin 与同值操作均不写入、Undo/Redo、无关网格普通修改使回执失效。实际浏览器由真实 WebGL 上传的模型矩阵和正交投影推算六个面中心，通过鼠标／Shift+鼠标选中，再通过 F3 启动原生初始有限溶解；检查预览请求精确索引、F9 取消、反复显式应用和原生回读。

## 实际验收结果

- `native-http-result.json`：21 项全部通过。
- `actual-browser-wide-result.json`：宽屏 7 项核心真实浏览器验收通过。
- `actual-browser-compact-result.json`：紧凑布局扩展为 9 项通过（加入切换对象作用域、实际按钮确认、普通 G 移动使 F9 回执失效）。两种布局均零未捕获浏览器异常；保留原始宽屏证据，不把扩展场景追溯归入原宽屏记录。

## CORE-70 410af65 候选集成复验

在保留 CORE-70 原生材质纹理接线的候选 App 中，再次单独运行原宽屏核心脚本 `probe-f9-browser-core.mjs.txt`，7 项全部通过、零未捕获异常；记录 `actual-browser-core70-wide-result.json`。复验仍使用已知双 UV 与材质槽折条夹具；未把该测试外推为新材质纹理功能本身的专项验证。
