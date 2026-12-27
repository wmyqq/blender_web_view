# UV-14 · 原生 Follow Active Quads 接线交接

Issue #302，base fae0b38。独立叶模块，不直接改 CORE 公共入口，main 正式网页接线仍需 CORE 完成。

## 使用/接线

- Standalone 在尚未接 UV11/12/13 的当前基准用本目录 core-integration.patch，先 git apply --check。
- 若已有 UV11 standalone + UV11 U + UV12 after-UV11 + UV13 after-UV12，则用本目录 core-integration-after-uv13.patch **代替** standalone。若公共代码更新，重新审阅所有 op/模态互锁/保留选区/菜单注册项，不覆盖协作者改动。
- 快捷 F3、顶部 UV 展开，U 菜单使用实时注册目录。在面编辑模式选择面后，必须明确手动点选活动四边面；A 批量全选没有点击历史，不允许猜 ID，Shift 点目标面两次（取消再加选）能建立明确活动面。使用现成 activeMeshElement 来自 meshPickHistory 的真实点击历史，打开弹窗时捕获，再比较版本、选区、活动面和图层；一个确认只发一次命令。保留当前所选面和 UV 拾取历史。
- op uv_follow_active_quads，协议 {mode:'f',ids,uvMap,activeFace,edgeLengthMode}；activeFace 是明确所选的可见真实四边面；EVEN、LENGTH、LENGTH_AVERAGE（原生默认）。所有参数都用 Blender 4.3.2 原生 operator。
- seed 活动面使用已有 UV 坐标，不改变其四个角点；原生仅沿连通且无接缝的所选四边面传播。三角/ngon/不连通/缝隔面选择允许，原生不将它们自动展开；仅一个活动面属于原生 FINISHED 无坐标改动。不得强制自动缩放到 0–1，否则非原生。
- LENGTH_AVERAGE 动用完整临时网格拓扑，未选邻接四边面可参与边环平均长度但本身 UV 不被更改。临时 UV sync 等价 native 3D View 面选择语义，原始 UV pin/selection flags 不作为 3D View 选面过滤器且不会被修改。选面固定点的 UV 坐标可遵原生移动，固定标志本身保持。真实无效范围、旧版本、共享数据、原生不可编辑、异常失败无写入；保留网格、材质、对象变换、其它图层及未选区域。

## 可复验
    blender -b --factory-startup -t 2 --python-exit-code 1 --python test/modules/uv-14/test_follow_active_quads.py
    blender -b --factory-startup -t 2 --python-exit-code 1 --python test/modules/uv-14/verify_native_follow_active_quads.py
    CHROME_BIN=/path/to/chrome-headless-shell node --test test/modules/uv-14/follow-active-quads*.test.mjs
在临时/正式接入副本运行 Vite build 后：
    node test/modules/uv-14/verify-http-native-follow-active-quads.mjs --app /path/to/integrated-copy
    node test/modules/uv-14/verify-u-follow-active-quads-browser.mjs --app /path/to/combined-copy
另 probe-browser.mjs.txt、probe-http.mjs.txt 复制到已接线的副本根目录后改扩展名 .mjs 执行。浏览器参数 --source <cube.blend> --app . --layout wide/compact --view Numpad7/Numpad1。

## 已验收
- 后端 Blender4.3.2 原生专项：21项畸形/失效/活动面不明/隐藏/非四边 seed 拒绝无写入；2069面8276角点选区；3边长模式、不同明确 seed、断开/接缝/三角/ngon、仅seed合法不变、pins属性保留，形态键、Mirror、旁观对象及其它图层、几何、变换保持，原生保存重开、preview/apply/idempotence。
- 独立 Blender 原生9/9 exact max error 0；Active non-Basis shape key另9/9。真实 asymmetric grid 的模式分别变化，EVEN/LENGTH max delta .4679288864，LENGTH/LENGTH_AVERAGE .2189323902；同选区不同活动面 max delta 2.38661718。另2×2 twin control（改变未选行几何、相同选区和活动UV）LENGTH 完全不变而 LENGTH_AVERAGE max delta .7399998903（非Basis .7209310532），未选两面/其它层完全保留。连续、独立、边界及 UV-editor flags off 3D View 语义通过。未声称网页 Shape Key 全局 gate已完成。
- 前端 Node+真实 Chromium7/7，真实 pickMeshElement 全选无活动、Shift移除/加选指定 seed、三角阻断、活动面或版本变化失效、Esc/防重复一次、650×490可见所有参数动作。
- Standalone临时Vite build，独立 HTTP三种模式→原生重开→撤销，非法请求零写。
- 未验 Blender 5.3.1 像素同构建一致；不做性能测试。
- 独立真实 HTTP9/9 -> 原生 Blender重开 -> 等字节 Undo，max UV delta 0；10项非法422与陈旧版本409均无写入。原生输入存档自身可能在重开时规范化 dormant clone role，验证以实际重开的原输入文件为基准，非产品属性改写。
- Standalone真实 Chromium 1440×900 顶视和1000×720 正视：A批量后 F3无活动面不提供命令、零写；Shift取消/再选择明确活动面，F3取消零写、顶部 UV菜单确认各一次 R0→1，CtrlZ R2 原档SHA相等。实际请求顶视 seed #5、正视 seed #3，在相同六面上所得原生UV最大差2.3800001144；原生重开8V/12E/6F，各自选中的seed四角、其他层、对象变换、拓扑不变；独立原生对照验证上述传播。
- 五段补丁顺序检查均通过，combined Vite build成功，真实 Chrome U 1440×900、850×680 均通过（紧凑向左展开）；批量选择无活动时禁用，真实点击 Top #0 后启用，键盘Esc零写，鼠标一次EVEN写入、真实重开seed和第二UV层不变、邻面改变、撤销同字节；UV11 Smart、UV12投影、UV13 Lightmap仍启用；UV13 U实际回归通过（New Map保留前坐标、原生重开、撤销）。两个CLI verifier含 NODE_TEST_CONTEXT guard，node --test 2/2。
