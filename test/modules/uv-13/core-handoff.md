# UV-13 · 原生 Lightmap Pack 协作交接

Issue #301，base 22d93d3，本 PR 为独立叶模块交付；正式 src/App.vue、server/index.mjs、server/worker.py 由 CORE 最终接入。未直接修改公共入口，不宣称 main 正式 UI 已启用。

## 接入合同
- 未接 UV-11/12 时，在当前基准用本目录 core-integration.patch（先 git apply --check）。
- 已接 UV-11 两补丁及 UV-12 core-integration-after-uv11.patch 时，使用本目录 core-integration-after-uv12.patch **代替** standalone；不叠加另一份独立 patch。依次为 UV11 standalone → UV11 U → UV12 after UV11 → UV13 after UV12。CORE 新提交需要审阅重新接线，不能强推或覆盖其他注册表。
- 新 op uv_lightmap_pack，一次 /api/edit，现有保存、版本、Undo、所选面与 UV 查看器点选保留；F3、顶部 UV 展开，已接 U 菜单时通过实时目录启用 Lightmap Pack。编辑模式面选择；即使选区为空，仍可打开并改为所有面。
- 参数：{mode:'f',ids,uvMap,context:'SEL_FACES'|'ALL_FACES',packInOne,newUvMap,quality,margin}。ids 是浏览器当前明确面选区，用来保持选择；ALL_FACES 包含原生隐藏面，与 ids 无关，需要明确范围和提示。SEL_FACES 必须有非空有效可见面选区。
- 原生 Blender 4.3.2 PREF_CONTEXT SEL_FACES 默认，PREF_PACK_IN_ONE true，PREF_NEW_UVLAYER false，PREF_BOX_DIV Pack Quality 整数 1–48 默认 12，PREF_MARGIN_DIV Margin .001–1 默认 .1。真实 RNA/源码**没有图像或分辨率参数**，质量和边距不得冒充像素。单对象共享纹理空间开关依 native 单对象行为，两值结果相同。Object 模式/多物体纹理空间不在本卡编辑面入口中。
- **New UV Map 原生行为**：有活动 UV 图层时，追加未激活的原生 UVMap / 碰撞后缀（如 UVMap.001），备份打包前活动层坐标，fresh false UV flags；打包仍写原活动层，保留其角色与标记、其它图层与所有原非UV数据。不应自动切新层或声称打包进新层。8层容量只限制显式创建备份，不限制既有活动层操作。无活动层请使用既有 UV03 创建；保留原有网格可编辑及版本保护。原生光照贴图打包可能有原生面岛形状约束，不采用网页近似算法。

## 可复验
在仓库根目录：
    blender -b --factory-startup -t 2 --python-exit-code 1 --python test/modules/uv-13/test_lightmap_pack.py
    blender -b --factory-startup -t 2 --python-exit-code 1 --python test/modules/uv-13/verify_native_lightmap.py
    CHROME_BIN=/path/to/chrome-headless-shell node --test test/modules/uv-13/lightmap-pack*.test.mjs
临时或正式接入副本，先 npm run build：
    node test/modules/uv-13/verify-http-native-lightmap.mjs --app /path/to/integrated-copy
    node test/modules/uv-13/verify-u-lightmap-browser.mjs --app /path/to/combined-copy
另两探针 .txt 源复制为接入副本根目录 .mjs 后运行；浏览器探针参数 --source <cube.blend> --app . --variant selected/all-new/all-empty --layout wide/compact。

## 验收证据：Linux Blender 4.3.2
- 原生独立后端专项24个畸形/失效/隐藏请求零写；混合四边、三角、凹 n-gon、2071面8284角点；真实保存重开，既有材料/UV属性/选区/隐藏/形态键/修改器与旁观 mesh不变；New UV Map 命名冲突、容量/失败回滚、无临时场景残留。
- 独立 Blender 原生 9/9，最大 UV 差 **0.0**；原生直接 oracle 使用隐藏四边面、凹面、三角、父变换、材质、多个图层及真实标记。ALL 结果不随空/非空浏览器选择改变且包含隐藏面；SEL不改未选角；New UV Map 原生追加 UVMap.001 未激活备份旧坐标。Active non-Basis shape key 的额外独立原生9/9通过（不宣称网页全局 shape-key编辑已启用）。
- 临时 HTTP→原生重开→Undo9/9精确 oracle，最大 UV 差0.0、每次撤销存档字节相同，7个非法请求422及陈旧版本409全部零写；另三种真实 HTTP 测例覆盖 SEL/ALL、备份、质量/边距变化、保存重开与撤销。
- 前端 Node+真实 Chromium8/8，650×490布局检查，原生选项、新图层语义/容量、空选择、隐藏面提示、失效/快速重复、Esc取消。
- Standalone Vite build；实际 Chromium F3 Esc无写、顶部 UV菜单单次提交，wide SEL / compact ALL+New UV 两例，原生重开8V/12E/6F、活动UV更新、备份原坐标、变换不变、撤销R2精确。
- 联合接入四补丁顺序 apply --check + Vite build，实际 Chrome U→展开→Lightmap Pack（1440×900）键盘取消零写、鼠标 New UV Map 一次提交；原生重开拓扑/备份正确，CtrlZ原档完全恢复；UV11 Smart与UV12三种投影保持启用，UV14仍禁用；UV11 Smart 与 UV12 Cylinder 真实 U 菜单两个回归均通过。
- 未验 Blender 5.3.1 真实同构建 UI 像素，未进行性能测试。
- 追加真实浏览器 wide 空选区验收：Alt+A 后打开 F3，Esc 零写，顶部 UV 选择 ALL_FACES，明确发送 ids:[]，单次写入六面原生投影；保存重开，拓扑/变换及原活动层名不变，Ctrl+Z 精确恢复。测试探针初次误用 CDP Meta modifier（4）导致实际仍有6个所选面，判定失败；已用正确 Alt modifier（1）重新验证成功，不是产品缺陷。
- 联合 U 菜单 compact 850×680 复测通过：子菜单向左翻并在画布内，New UV Map 单提交，原生重开和等字节撤销；两 CLI 验证脚本加 NODE_TEST_CONTEXT 守卫，默认 node --test 不会错误执行未集成环境的 HTTP 探针。
