# UV-16 · UV 点/边/岛编辑，G/R/S 与增量吸附

Issue #304；base 6b53dda。仅交付叶模块，公共入口由 CORE 正式接线；未直接修改 main 共享文件。

## 入口和合同
- 尚无 UV11–15 正式接线时用 core-integration.patch，先 git apply --check。若已有 UV11 standalone → UV11 U → UV12 after-UV11 → UV13 after-UV12 → UV14 after-UV13 → UV15 after-UV14，则用 core-integration-after-uv15.patch **代替** standalone。四个公共文件 App.vue、UvViewer.vue、worker.py、index.mjs，保留之前的 viewport.js 接线。
- 在既有 UvViewer 保留原图层切换、查看/重置/Pin/Pack/Unwrap 控件与原2D视图平移缩放；新增 surface-overlay scoped slot传入实际 reactive view，UvEditCanvas 在原生活动图层、现有可编辑网格的编辑模式可用。UV区域焦点消费 A、G/R/S、X/Y、Enter、Esc、Ctrl+Z / Ctrl+Shift+Z，不泄漏3D快捷键；中键/滚轮交回宿主。选择、预览不修改文件；右键、Esc、失效及无实际改变不提交。
- 点、边、岛以原始面 ID 和角点 index 表示，不使用渲染三角或仅坐标重合表示选择。Native 4.3.2 SHARED_LOCATION sticky UV 点以同原始顶点ID和严格相等 UV坐标分组；边是原始顶点对和两端精确UV相等，选中边端点 sticky 扩展。Linked island 按同源顶点 UV 原生连接分组，允许只有共享顶点无共享边；逐轴 inclusive Float32 1e-4，按逆序原始 face/corner seed 分组而非传递式任意焊接。实际未分离的 Mark Seam 不隔断；实际 UV split 隔断（岛遵本原生容差）；无关原始顶点精确重叠不合并。重复点击可循环其他重叠命中，隐藏面不纳入。面积退化点/线岛允许7 CSSpx内最近边命中以避免像素取整无法选择，优先实际面内命中；这是网页拾取可用性，不声明完整原生 UV picker 的所有细节。
- 显式 G/R/S 移动/旋转/缩放，使用所选精确UV点均值 pivot，U/V轴约束（G/S），步进吸附移动0.1UV、旋转15°、缩放0.1，非全部 Blender 吸附模式；自由鼠标预览不发请求。提交选择 refs/pivot/变换参数，UV正角逆时针（与原生 operator API 的旋转正值符号相反，实际 native oracle传负角）。负比例/零比例合法，原 pin 标签不动。结果 Float32。成功自提交后同 scope、revision+1 且回读所有 UV 逐值符合预期才恢复可确证的选区与原来UV焦点；外部变更/不一致清选，绝不抢外部焦点。
- op uv_transform_selected，data {uvMap,corners:[{face,corner}],kind,pivot,delta|angle|scale}。G delta [du,dv]，R angle radians（数学正逆时针），S scale [su,sv]。后端只写活动 CORNER FLOAT2 属性的指定可见角点，保存原生 Blender。拒绝重复、隐藏、失效、真正非有限数值、无改动、无效或共享不可编辑网格。原 flags/roles/未选角点/其它图层/拓扑/材质/shape keys/修改器原生属性不动，rollback。后端形态键安全性已验；网页全局 Shape Key 编辑 gate 不属本卡。
- 现有 /api/edit 请求保持 64KiB；允许合法大岛原子提交的同授权/版本/队列专用 /api/uv-transform，严格只接受 uv_transform_selected，4MiB 上限适配现有通用120k角点限制，而非人为小选区限制；不得改为绕过auth或对所有旧编辑扩容。
- UV 键盘撤销/重做走既有历史 API，活动预览中 CtrlZ 仅取消预览，不写入历史；成功操作后原生档案撤销 byte-exact。数据写入采用明确UV平面变换数学（不是假装无头 native UV operator 被调用），独立真实 Blender UV Editor operator 作格外 oracle。

## 复验
    blender -b --factory-startup -t 2 --python-exit-code 1 --python test/modules/uv-16/test_uv_transform.py
    blender -b --factory-startup -t 2 --python-exit-code 1 --python test/modules/uv-16/verify_native_uv_transform.py
    CHROME_BIN=/path/to/chrome-headless-shell node --test test/modules/uv-16/selection-transform.test.mjs test/modules/uv-16/uv-edit-browser.test.mjs
已接入的临时或正式副本：
    node test/modules/uv-16/verify_http_uv_transform.mjs --app /path/to/integrated/app
在接入副本根目录复制 probe-browser.mjs.txt 为 .mjs，运行 --app . --source <cube.blend> --layout wide/compact --kind G/R/S --selection vertex/edge/island [--snap]。

## 验收证据（Linux Blender 4.3.2）
- 后端合法 G/R/S 与 native archive 测试，五边等多边形、seam-split 角点、未选/同坐标区域、原 pins/roles/flags/其它UV/拓扑/材质/Mirror/shape keys 不变，原生存档重开逐值相同；fake-user 单真实用户与共享数据区分，非法/重复/隐藏/范围/非finite/noop/部分非法batch拒绝无写，模拟末端setter失败回滚，未人为缩小选区。
- 独立实际 Blender 4.3.2 UV Editor 10/10 原生 operator；旋转正负90度、负/零缩放、三选区类型、分缝/精确重叠独立岛/隐藏/五边面/两UV图层。leaf dry preview/apply 与直接原生最大UV差2.3841858e-7。真实HTTP专用路由10/10存档重开及exact Undo，22非法/未授权/陈旧均无存档、历史、目录条目、revision变化；进程重启仍获确认存档/可Undo。一组32×32连通岛4096明确角点98132 bytes，legacy 413不写，专用路由一次原子提交native一致、撤销同字节。
- 实际 native Blender select_linked + sticky point 原生操作证实 stitched Mark Seam 不切岛；同一 source vertex+equal UV但无shared edge仍可选中两个面，split UV与不同source顶点重叠不合并；点只精确位置，原生 island容差1e-4 Float32逐轴 inclusive（对角近值与临界值）、逆序seed A/B/C非传递原生排序差异均已实测复现。
- UI 直接用户操作 preview/Esc、G移动吸附、R正负、S负/零、模式切换、重叠循环、失效/防重复、焦点/选区恢复；真实网页验收按最终记录附后。未声称 Blender5.3.1逐像素一致或测试性能。
- 最终选择/变换专项21/21 + 真实 Chromium UI 1（合计22/22），12次真实手工 payload：点边岛、连通/不连通且重叠UV、marked seam仍缝合、仅同源顶点连接、岛容差及退化线偏1 CSSpx命中、吸附/锁轴、±R、S负/零、取消、重复提交、跨自己确认档的选区/焦点恢复与外部焦点不抢。Browser fixture Node自动发现测试1/1通过，使用浏览器环境条件动态import。
- Standalone Vite 构建与真实完整网页三个选区路径：wide point G snapped [0.3,0.1]、compact edge R -0.3217505158 rad、wide 退化 line island S [1.18585458,1.18585458]；实际点击UV、preview/Esc零写、仅一次专用路由 POST、原生重开8V/12E/6F、选中角点UV vs显式变换逐角精确差0、其它角点/层/变换/拓扑保留，Own-save结果恢复选区与焦点，UV内 Ctrl+Z原档bytes。初次原 line island 点选受精确边命中和真实鼠标像素取整影响失败，添加最近边 fallback 后实测通过。
- 六段先行补丁加本卡增量 patch顺序检查，combined Vite build，实际宽 screen 点G snapped、compact nondegenerate 全岛S snap 1.4，native archive 对照差0、原档撤销、恢复选择/焦点；之前 UV15 compact Top U 实际回归通过，真实视角、原生重开与Undo仍可用。
- 最终组合版重新复制 near tolerance 与 nearest-border fallback 叶文件构建；真实 Chrome compact 退化 line island S snap [1.2,1.2] 命中并只改4个角点，原生重开逐角差0、取消零写、单专用POST、选区和焦点留存、CtrlZ等字节。补充两CLI/fixture默认自动发现守卫测试2/2，未运行全仓库性能测试。
