# REF-03 · 原生参考图变换、锁定、隐藏及父级管理
Issue #310 · 认领凭证 https://github.com/wmyqq/blender_web_view/issues/310#issuecomment-8108965727
Dot-ID: f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379

main bf76634，含另一 Dot 的 CORE56 #333；依赖 REF01 #331 / REF02 #334。仅交付叶模块，正式共享入口由 CORE 接管。

## 接线与契约
- 在最新基准 bf76634（已含另一 Dot CORE56）实际检查并应用先行 UV11–16 七段 + MESH47 after-UV16 + REF01 after-MESH47 + REF02 after-REF01-combined 共十段补丁，无冲突；再接 core-integration-after-ref02-combined.patch。若仅先接 REF01 standalone + REF02 after-ref01，则使用 core-integration-after-ref02.patch。先 git apply --check，两个增量不可重复应用。四公共 App.vue、viewport.js、worker.py、index.mjs。
- 原生 Blender IMAGE Empty（已打包的有效本地图像，不替换/访问外部图），objects[].inspection.referenceManagement：name、location、rotation(WXYZ 单位四元数)、rotationMode、rotationEuler（原生欧拉弧度或 null）、scale(有符号)、matrixWorld、lockLocation/Rotation/Scale、lockRotationW/lockRotations4D、hideSelect、hidden、visible、parent、eligibleParents、canTransform/canManageFlags/canHide/canParent。
- 单一受同源 token/revision/queue/journal 防护的 /api/edit op reference_manage，exact object name，data 按 action：
  - transform：{action:"transform",location?,rotation?:[w,x,y,z],scale?}，稀疏局部原生 TRS 数据，保留当前原生旋转模式（六欧拉顺序、Quaternion、AxisAngle），支持带符号非零缩放和 native 轴锁；保留已设 delta channels。
  - flags：{action:"flags",lockLocation?,lockRotation?,lockScale?,lockRotationW?,lockRotations4D?,hideSelect?}，稀疏 native flags。
  - visibility：{action:"visibility",hidden:bool}，原生当前视图层 hide_set/hide_get，与全局 viewport/collection 隔离，隐藏时仍可同名管理和恢复。选择锁同样不阻断已明确的 flags/visibility 恢复；普通 transform/parent 遵循原生可选择、可见及通道锁。
  - parent：{action:"parent",parent:name|null,keepWorld:bool}，原生对象父级（保持世界矩阵或保持局部 authored TRS）；保留符号缩放、delta、位置和旋转模式。父级矩阵不可逆、循环/不安全外部依赖、无法以原生 TRS 精确表示的剪切、原生锁定通道冲突拒绝，无近似写入。已有子级按明确世界/局部语义管理，未选网格及其它资源不被意外修改。
- 结果 top referenceManagement 与原生 snapshot 同对象、revision+1、实际字段校验，保存原生 .blend、支持既有历史。明确管理名称与数据校验，隐藏/禁选对象不是任意路径/外链读取入口。不在此卡实现全局集合删除、一般网格对象变换、完整 Blender 交互式 G/R/S 手柄。
- feature referenceManagementEnabled / MODELER_DISABLE_REFERENCE_MANAGEMENT=1；停用保留 REF01/02。
- 网页属性栏「参考图管理」独立面板列出原生全部参考图像，包括不可选/隐藏项；不用通过视口重新选择它才能恢复。独立目标选择、变换/锁定/可见性/父级分组、局部位置、欧拉度数（按原生顺序转换）及有符号比例、轴/选择锁切换、父级与保持世界选项，显式应用；Esc/取消草稿无写；提交不确定锁定重试等待重新同步。
- 物体模式真实 Image Empty 平面点选沿用 REF02 原生矩阵、大小/aspect/offset、side/axis/projection/depth、选择锁与遮挡；透明图像按源像素双线性 alpha 阈值，完全透明像素可穿透，未模拟原生 outlines/框选或 mipLOD。FRONT/DEFAULT/BACK 与可见网格遮挡排序，已锁网格仍可遮挡；图层独立，不截获编辑模式网格/游标拾取。对象隐藏、禁选、当前局部/相机环境或陈旧纹理时不误拾取。

## 复验与证据
- Blender 4.3.2 native smoke test_native_reference_management.py：八原生旋转模式、负缩放、锁定、独立视图层、两级父子、非标准 delta 保持世界 detach、剪切/循环/依赖/不可逆/锁冲突拒绝、原生 .blend 重开 pack 不变。
- 真实独立 HTTP verifier + Blender4.3.2 native oracle: 27 confirmed ops、55零写拒绝（archive/history/entry/revision精确不变）、28 portable reopens、26 exact packed reads、27次Undo及27次Redo逐字节相同、2重启包括前向栈，禁用REF03保留REF01/02、源.blend和PNG逐字节不变。See native-http-result.json；覆盖八种旋转、4D W锁、signed/nonuniform父级、子/孙级世界不变、delta保留世界detach及剪切/循环/外部依赖拒绝。
- Vue 管理组件 9 单元 + 1 实际 Chromium 300px fixture：隐藏恢复、禁止选择/轴锁、负比例、keep-world parent/unparent、取消未写、活动对象不抢、无效回执拒绝重复。点选 leaf 7 单元+1真实 Chromium PNG alpha 实际像素/UV/深度测试，含透明穿透、signed/sheared/offset、未载入或陈旧清理、锁定/遮挡，现有网格/游标拾取未改变。相关 leaf + Node自动发现守卫合计 21/21。
- 完整临时 App combined（最新 CORE56 已保留，加先行 UV/MESH47/REF01/02）wide：真实顶部图像四象限中点实际点击选中 IMAGE Empty，打开管理面板→变换 x=1.25 / X旋转90° / scaleX1.5→锁X和禁选→隐藏→隐藏状态下恢复仍禁选→解锁→parent Cube keepWorld→unparent keepWorld，精确原生世界矩阵及 pack sha 不变，取消零写，8真实checkpoint与8 Ctrl+Z逐字节对应历史。standalone REF01/02/03 在 compact 1000×720同样实际点选/全流程通过。功能测试并非性能测试；没有宣称 Blender 全原生 GUI 像素一致。
- 另一 Dot CORE56 文件本卡完全不改；CORE56原始基准五个相关测试文件 62/62；combined初测59/62，失败为先行UV modal的新 refs 缺少 fixture mock。只在临时副本补齐 uvFollowOpen / uvLightmapOpen / uvProjectionOpen / uvSmartOpen / uvViewProjectOpen / uvPointerRequest / refImageDialog（无产品改动），复验62/62；未将别人的 fixture 改动混入本卡。生产接线时请 CORE 统一更新。

```sh
blender --factory-startup -b -Y --python-exit-code 13 --python test/modules/ref-03/test_native_reference_management.py
CHROME_BIN=/path/to/chrome-headless-shell node --test test/modules/ref-03/reference-management*.test.mjs test/modules/ref-03/reference-image-pick*.test.mjs
node test/modules/ref-03/verify_http_reference_management.mjs --app /path/to/connected/checkout
```
完整真实网页 probe-browser.mjs.txt 复制为本机接线app根目录 ref03-browser-probe.mjs，先 build，用 node ref03-browser-probe.mjs --app . --source /path/to/uv-mapped-cube.blend --image /path/to/reference-colors.png --layout wide 或 compact；需要 Blender、Chrome headless shell 和 Pillow。
