# MAT-20 · 原生图像纹理视口与 CORE 接线交接

- 对应 [MAT-20 #314](https://github.com/wmyqq/blender_web_view/issues/314)，依赖 [MAT-21 原生 Base Color 纹理与打包](mat-21-core-handoff.md)。本卡负责独立 native 数据提取、真实 UV/材质分组与浏览器 Three.js 材质预览显示合同，不修改公共 App、viewport、worker、HTTP/API、普通 Solid/Wireframe/选择拾取入口。下述 CORE 接线不是已开放的生产功能。
- 目标是在受支持的原生 Base Color 图像、UV、颜色空间、Alpha 条件下显示可验证的材质预览；不是 Blender HDRI/EEVEE/Cycles 灯光、完整节点求值、所有纹理类型或像素级全面等价。MAT-21 的原生打包和节点写入仍保持独立。

## 原生叶接口

`server/modules/mat-20/material_textures.py` 读取视口当前确切原生 Mesh，不从浏览器接收文件路径、外部图像 URL 或任意原生执行指令。

- `material_texture_snapshot(original, *, evaluated=None, displayed=None, preview=False, loop_limit=120000)`：返回 `{block,vertexCount,faceCount,triangles,materials}`。每个 triangle 含精确原生 loop triangle 关联、原始/对应显示顶点序、face 索引、三个 corner UV（不支持为 null）及材质 palette 索引。每个材质描述的 `kind` 是 `texture` 或 `solid`，支持项含线性 RGB/opacity/alphaMode/roughness/metalness；不支持的贴图明确回退原生基础色并给出 reason，而不是随机图案或错误 UV。
- `material_texture_bytes(original, asset_id, ...same exact displayed scope)` 从同一授权对象及准确显示 mesh 的实际引用图像返回 `{mime,imageBase64}`，仅支持受限合法 PNG/JPEG 原生 packed 原字节。asset ID 是原字节 SHA256，不是路径、Image 名称、文件名或全局可搜资源 ID。

示意元数据（以实际提交的叶模块结构为准）：

~~~json
{
  "block":null,
  "faceCount":1,
  "triangles":[{"vertices":[0,1,2],"face":0,"uv":[[0,0],[1,0],[0,1]],"material":0}],
  "materials":[{"name":"Mat","kind":"texture","color":[1,1,1],"opacity":1,"alphaMode":"OPAQUE","roughness":0.5,"metalness":0,"texture":{"id":"<sha256>","mime":"image/png","dimensions":[64,32],"colorSpace":"SRGB","interpolation":"Linear","extension":"REPEAT","uvMap":"UVMap"},"reason":null}]
}
~~~

### 原生几何、资源及材质范围

1. 由 Blender `mesh.loop_triangles` 和对应的 `triangle.loops` 读取 corner UV; **UV 是每个面角(loop)属性，不是共享 Mesh vertex ID 属性**。同一顶点在 UV 岛缝可有不同 UV；不使用顶点平均 UV、不将 n-gon 简化成任意 fan triangulation。匹配当前原生 triangle 顶点顺序、face 索引、corner loop 与实际可显示 mesh。使用原生 render-active UV 或受支持的直接指定 UVMap（取决于 native graph）；不能将编辑界面的 active UV 自动当作 render UV。存在原生材质槽 DATA/OBJECT 覆盖时按确切显示对象和 mesh 解析；空 OBJECT 覆盖保留空/default solid，不回溯到底层 DATA 贴图（Workbench/MAT05 fallback 不是 shader 预览证据）；原始 face 材质索引为负/越界则阻断快照、不夹取到有效贴图槽。缺失/不一致的映射由原生数据 guard 拒绝或显式回退，不给错误纹理。
2. 原始笼与 evaluated surface 必须使用实际对应的原生对；若使用 evaluated display，沿用 MAT-13 对 exact mesh/object 的保护，而非将原始 UV/材质描述按顶点计数套用 evaluated 几何。未认证的预览或动态拓扑不能沿用上一个纹理快照。原生 face/loop/资源限额保留，超范围要明确不可用。
3. 支持有效、直接、未静音的 Principled Base Color Image Texture 与原生 packed PNG/JPEG 单视图数据。只读验证不解析未打包文件路径、不访问任意外部文件/链接、URL 或全局图像目录。图像色彩空间限经过明确处理的 sRGB、Non-Color / Linear Rec.709；插值 Linear/Closest、extension REPEAT/EXTEND/MIRROR、FLAT 及受支持 UV source。仅支持图像节点的 identity coordinate/color mapping、FLAT；直接 UVMap 节点不接受 from_instancer，空 UVMap 名使用唯一原生 render-active 层；支持直通或忽略 Alpha 源（IMAGE Alpha 须直通）。其他投影/节点组/复杂 Mapping/不支持颜色空间、unpacked/sequence/generated/multiview 等须显式回退或拒绝。不以 Solid material diffuseColor 冒充真实纹理。
4. Alpha 语义独立验证：`OPAQUE` 表示不受图像自身 alpha 影响；`CONSTANT` 使用未链接原生 Alpha 的常量，不把源图像 alpha 再乘一次；`IMAGE` 表示同一个直接 Texture 节点的 Alpha → Principled Alpha，按图像原始 alpha。不能因为 PNG 有透明通道就自动令整个材质透明。其他 Alpha 网络/不支持的组合回退，不能以浏览器近似暗中改变原生 Blender shader。

## 独立 Three.js 叶层

- `src/modules/mat-20/material-texture-layout.mjs`：`materialTextureLayout(positions,normals,indices,visibleTriangles,triangleIds,meta,sourceCopies=null)` 校验原始可显示 triangle 的身份、顶点序/face 关联，以及 UV 和材质匹配。`meta.vertexCount` 定义原始基础 vertex slots；native corner normal 分裂的额外 slots 必须由受信任的 `sourceCopies`（原始顶点 ID → duplicate slot 数组）唯一还原，复制点 XYZ 也验证一致。每一个可见渲染 index 均须还原至对应 triangle corner 的确切原始 ID，拒绝仅因顶点坐标碰巧相同或索引合法而错配 UV；surface 从当前 `geometry.userData.cornerVertexCopies` 传入映射。生成专用非索引 corner display geometry / material groups，不改生产原始 mesh geometry/index/pick caches。
- `src/modules/mat-20/material-texture-surface.mjs`：`createMaterialTextureSurface(T,source,visibleTriangles,triangleIds,meta,loadAsset,{signal}={})` 异步加载已验证的资产字节并构造独立显示 surface；资源验证 dimensions/digest/MIME，严格 Base64 单图最多 12 MiB、总传输 48 MiB、按不同 sampler 纹理计总解码预算 64 Mi 像素；解码使用 ImageBitmap `imageOrientation:'flipY'`、`colorSpaceConversion:'none'`、`premultiplyAlpha:'none'`，Three.Texture.flipY=false，Y 方向只做一次正确转换；使用 Three.js MeshStandardMaterial 及明确的色彩空间、sampler、alpha 设置，不把源图像色调乘上原材质纯色回退。旧 generation 和 abort 后不得安装已迟到资源；异步完成还须验证 `source.geometry/material` 实例与当前可见源 position/normal/index 内容未变化，几何失效即清理和拒绝使用旧结果。相同几何实例但更换 revision/材质绑定时仍依赖 CORE 的 generation abort。所有临时 ImageBitmap、Texture、BufferGeometry 和 Material 生命周期明确。

渲染合同和验证注意事项：

- 图像解码器的数据语义必须与 Blender 原图像色彩空间相匹配：原始像素 bytes 非预乘 alpha，sRGB 采样转线性后正常参与 Three lighting/renderer 输出，Non-Color/Linear 采用相应线性解释；不重复做 gamma 解码或转换 UV V 方向。真实测试必须说明 WebGL2 renderer、色彩测试路径和预期，不能用纯 Node 数值模拟代替像素。
- 同一 packed SHA256 图像可能在多个原生节点中有不同颜色空间、wrap、filter 和 alpha 用途。可以共享只读字节/解码内容，但不同语义不能错误共享已配置的同一个 Texture。按实例/完整 sampler 与色彩语义隔离 Texture；及时释放且不能让某个 surface 释放仍由其他用户使用的资源。
- OPAQUE 不得因贴图自身 alpha 产生透明；CONSTANT 不得把图像自身 alpha 再乘入常量；IMAGE 使用明确原生 alpha 链接。透明对象深度及排序是 Three.js 近似显示限制，不声称所有 Blend/Clip/Hashed 与 Blender 材质渲染、影子、体积和折射等价。
- 以 corner 拆分 UV 及材质 groups 必须保持原绘制拓扑、三角形绕序、法线/缝、visibility 与精准选择数据的对应。新的 **display-only** sibling/no-raycast 不是另一个编辑 mesh；动态选取与普通变换仍走现有原始数据源；叶层提供 `moveMaterialTextureVertex` 及 surface `move(id,x,y,z)`／`positionsChanged()` 更新当前原始顶点的所有显示 corner seam/normal copies 并同步当前 flatShading（仍不修改 source）。CORE 须接现有 moveSurfacePoint/refreshMovedSurface 或在该手势下暂清除/回退纹理预览；若未接和验证，待得到新的已确认 mesh snapshot 后重建，不能展示过期几何或误选。

## CORE 正式接线提案（待实现）

基于当前仓库事实：`server/worker.py` 的 `bits()/display_bits()` 使用 `me.loop_triangles`、`tri=[a,b,c,face]` 与 `triNormals`；`src/viewport.js surfaceGeometry()/draw()/choose()/clear()` 使用原始 cage/picking、可选 native corner normal splits，MAT-05 Solid 颜色 overlay 仅提供纯色显示且 no-raycast。当前 `src/shade-pie.mjs` 中 MATERIAL、RENDERED 两项 disabled；`src/App.vue` 既有原生读取把非 Wireframe 映射为 Solid。所以生产入口尚未自动显示 MAT-20 贴图，不能把 existing Solid 材质色当成已实现 Material Preview。

1. **Worker 数据**：在生成原始/已认证 evaluated 的同一 display snapshot 时调用 MAT20 native reader，确保 `triangleIds`、`tri`、`triNormals`、UV/material metadata 同一 native mesh instance，附带源 `object` 与对应 `revision`/generation。对 edit/live preview、隐藏/过滤 triangle、native-corner normals splitting 等保留对应原始 triangle IDs 及 face 身份。只读，不修改原生 mesh、UV、节点、材质、历史或源文件；若不支持只显示显式回退和原因。
2. **HTTP 资产**：从 MAT21 已 packed 文件读取，不将原始图像 Base64 大量放入每次状态响应；建议 `GET /api/material-texture?object=<name>&revision=<r>&asset=<sha256>`，严格本机同源 Origin/Host、现有 token、参数唯一且规范、revision 等于当前状态，并在同一 `enqueue()` 中解析与元数据使用完全相同的原始/已认证 evaluated scope；只返回确实被本次物体材质引用且已授权的对应 packed bytes，不能凭 digest 遍历项目图像、跨对象读取任意文件、从浏览器给出任意系统路径/URL。图片有独立受限字节预算（沿用 MAT21/REF01 上限），明确真实 MIME，`Cache-Control: no-store`、`X-Content-Type-Options: nosniff`；验证 digest/尺寸/图像 header 不匹配、资产不再被引用、旧 revision 时拒绝。响应不包含系统路径、登录凭据或 token。
3. **前端资源**：在进入 Material Preview 且当前 scope 可用时，使用同源带 token 的请求异步加载，校验 MIME 与实际字节 digest、大小/dimensions、scope/change generation，禁止用未验证外部 URL。decoded image/data、GPU textures、materials 和 geometry 应在对象替换、修订/历史/导入变化、切换 shading、预览取消、上下文丢失或组件卸载释放；等待中的 abort 也需立即释放已分配资源，迟到位图必须独立关闭。旧 surface 应先 abort/dispose 再安装新的显示 sibling，避免旧 cleanup 恢复原 cage visibility 干扰新 generation；任何旧 Promise 即使在 Abort 之后返回也不得安装旧 surface。不能把 Blob URL/asset ID 写入模型文件/历史；输入源图像应从正式 MAT-21 packed archive 取得，任何退出/重载重新按当前已授权 native snapshot 读取。
4. **生产 viewport**：在 CORE 的 `draw/choose/clear` 里安装并切换显示 sibling，保留现有 cage/selection/picks/wireframe、mirror evaluated/scene context、face orientation/xray 等已有功能。当前生产普通 Solid Material 色 overlay 不能被重新命名为 Material Preview；仅在正式 leaf+HTTP+viewport 接线及实际可用状态下开放独立 MATERIAL 模式和对应 shade pie/按钮；RENDERED 不在本卡。原图像贴图解码失败/不支持 graph 应明确告诉用户当前显示的是回退，不硬开按钮假装成功。
5. **操作与历史**：Material Preview 的切换、贴图读取或失焦取消是纯显示，不引入编辑事务或检查点。不修改原生材质或保存文件；MAT21 明确提交图像变更后，依当前新 revision 重新取 native snapshot/assets。旧 revision 或 mutation race 必须放弃旧数据；撤销/重做依当前原生历史版本重取资产，不能复用旧 material bindings。不得破坏已有 MAT-05/07/18/21、选择精度和普通 Mesh 编辑。
6. **浏览器接受**：真正 URL/生产入口中的 auth asset、UI shading、原生 Blender UV/材质/texture commit、WebGL 顶点/像素和取消/资源释放分别验收；不可用时保持 MATERIAL 入口 disabled/明确范围。独立原生及 Three.js fixture 通过可交接 CORE，不等于正式入口通过。

## 实际浏览器测试条件

- 当前 checkout 的 QA-03 全产品 CDP runner 固定了旧 main SHA/UI-03 验收基准，因此不能直接拿它的历史证据认证当前 MAT-20 或擅自取消断言。QA-04 浏览器探针是性能/提交链路夹具，也不是 MAT20 图像像素或全产品验收。
- 云端预装 `/usr/bin/chromium` 包装器运行失败，缺对应底层浏览器二进制。使用 [Google Chrome for Testing 官方测试浏览器](https://developer.chrome.com/docs/automation-and-testing/headless-chrome-shell) 固定独立 headless-shell 159.0.8154.112，不安装系统包、不改安全配置，保留默认浏览器 sandbox（不使用 --no-sandbox）。原生版本命令和完全本地 WebGL2 探针实际通过。
- 独立 4×4 canvas、ANGLE/SwiftShader 软件路径的 `clearColor(.25,.5,.75,1)` 后 `readPixels` 返回 [64,128,191,255]、gl error=0，报告 WebGL 2.0 (OpenGL ES 3.0 Chromium)，renderer 为 ANGLE Vulkan SwiftShader Device (Subzero)。这仅证明测试环境具备真实软件 WebGL2；软件测试不是硬件 GPU 或用户桌面屏幕验收，也不是本卡像素验收结果。
- 真实 fixture 可用该官方固定版本以临时独立 profile、同一执行会话本地回环 server 与 browser 启动进行；不得跨 managed browser 的网络隔离开放公网或通过绕行路径访问。测试用浏览器不是用户登录会话，不接触真实账号/凭据。

## 验收矩阵与证据

| 层次 | 目标 | 状态 |
| --- | --- | --- |
| 原生数据 | 真 Blender 多材质/face/loop UV seam（共享 vertex 但不同 corner UV）、render-active vs 显式 UVMap、多 triangle/n-gon/配对不一致/非法资源核对；原生 packed bytes、colorSpace/Alpha 模式与回退 | 通过本页下述独立实测范围 |
| Three.js 布局与资源 | 真实 geometry/corner/groups 与材质匹配；严格资产 digest/MIME/dims，sampler/colorSpace/alpha，异步迟到/错 scope/abort/disposal，无 raycast 干扰，失败明确回退 | 通过本页下述独立实测范围 |
| 真实 WebGL fixture | 实际软件 Chromium WebGL2 渲染已知不对称图像的不同 UV corner、sRGB vs linear、Opaque/Constant/Image Alpha、分组和回退的可预测像素；真实预期与读像素数据 | 真实独立软件 Chromium WebGL2 像素通过，见下述证据 |
| CORE 生产入口 | 实际原生项目打开后浏览器 MATERIAL 切换、授权纹理请求、当前对象/可见材质/UV、实时编辑/取消/revision race、卸载释放、历史与 MAT21 存档恢复；Solid/Wireframe/选择不回归 | 待 CORE 正式接线和真实全产品验收 |

独立叶模块真实实测结果见下方。不得承诺完整 Blender 材质预览/HDRI/全图形节点或性能等价。

### 当前主干实际网页基线（非 MAT-20 正式入口验收）

基准 7b926f887f49001826aad66ec62aa106755916ae 的独立 checkout，`npm ci --ignore-scripts` 与 Vite build 成功（1023 modules）。在独立数据目录、同一回环测试执行会话启动 Blender 4.3.2 worker 与 Chrome for Testing 159.0.8154.112。实际 `GET /api/state` 返回 revision=0 与 3 个原生场景对象；真实 DOM 标题为 Blender Link · 网页建模台，619×461 的 WebGL2 canvas 使用 ANGLE/SwiftShader，`.shade-mode-material` disabled=true、`.shade-mode-solid` disabled=false。该只读烟雾观察建立真正生产基线能够启动，并证明当前 MATERIAL 入口仍禁用；未做真实 MAT20 生产入口、贴图渲染或浏览器交互验收。

### 最终独立叶模块验收记录

- 实际 Blender 4.3.2 原生独立测试 12 组通过，Node 三套测试共 9/9（7 个 CPU 布局测试、1 个真 Blender wrapper、1 个真 Chrome WebGL browser wrapper；零失败/跳过）。复测用明确的官方 Chrome 测试二进制及正常沙箱：`CHROME_BIN=/absolute/path/to/chrome-headless-shell node --test test/modules/mat-20/*.test.mjs`。测试路径为 `verify_native_material_textures.py`、`material-textures-native.test.mjs`、`material-texture-layout.test.mjs`、`material-texture-browser.test.mjs` 及 `browser/index.html`、`browser/main.mjs`、`browser/pixel-fixture.mjs`（以上均在 `test/modules/mat-20/` 内）。
- 最终受测叶文件 SHA256：`server/modules/mat-20/material_textures.py` `d4ff2d0ed843f68eadf930ca5d9c13f57ede7ce474ccdec63acf55f42a966574`；`src/modules/mat-20/material-texture-layout.mjs` `9800945d33625a0ecb7ed5ff79d3c39e2af8ec58c050e5b846bc45e469c2866d`；`src/modules/mat-20/material-texture-surface.mjs` `fea5db280d30a20fd4713644354943880a7e4af05258f278e902c8e7a9e71542`。
- 原生实测：凹面 native triangulation、多材质、共享顶点不同 loop UV、错误 edit-active 与实际 render-active 的区分、显式 UVMap；sRGB 与 Non-Color、Closest/Mirror、常量及直接图像 Alpha、程序化 Alpha 回退；精确已引用的 packed 资产和路径/摘要/缺失拒绝；preview 与预算拒绝；真实 native evaluated Mirror exact pair 成功且不一致显示网格拒绝；实际 OBJECT 覆盖材质/空 OBJECT 不回退无关 DATA、负或越界原始 face index 阻断；真实 `.blend` 重开后 native UV/material/asset 和 packed bytes 保持，未改文件。
- CPU 布局实测：三角形身份与 face/顺序、UV seam、材质 groups、纯色 fallback，source render index 乱序和坐标重合的错误 ID 拒绝；显式 split-corner provenance 与 live visual move 同步，MATERIAL 模式 gate，源数据未被替换。
- 真实浏览器 fixture 使用 Chrome for Testing 159.0.8154.112、WebGL2、ANGLE/SwiftShader 软件渲染，实际材质取样像素（RGB，TL/TR/BL/BR 表示左上/右上/左下/右下）：sRGB = [11,43,104] / [114,4,24] / [2,140,13] / [26,7,169]；linear TL = [50,99,148]；图像 Alpha 模式 BR = [13,4,85]、TL 保持未改变；常量 0.5 Alpha 的 TL = [6,22,52]、BR = [13,4,85]；材质分组 TL 纯色 [1,196,1]、BR 纹理 [26,7,169]。为真实受控 Three.js 软件像素 fixture 中的采样值，非用户 GPU、完整 Blender 灯光或 HDRI 像素等价。
- 真实浏览器额外断言：错误摘要/MIME/尺寸/缺失资产拒绝；实际 source 失效时旧 surface 不装载；已替换 source 的旧 controller 清理；第二个资产等待时 abort 立即且恰好一次释放已分配 Texture、Material、Bitmap，无需第二个请求完成。当前生产主干 MATERIAL 入口独立烟雾确认 disabled；正式 CORE 的 auth asset endpoint、整个网页 Material Preview、实时手势与完整 browser/Blender 交叉回归仍待接线及验收。
