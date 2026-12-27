# IO-02 · 原生 OBJ / FBX 导出

Issue #316；基线 `651d67c2ce6537e463cfc04a64cf870f8c254124`。依赖已合并的 IO-01 原生 scene scope helper。不覆盖公共文件，交付卡号叶目录及 CORE 接线补丁，README 不增加冗长细节。

Dot-ID: f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379
Claim: https://github.com/wmyqq/blender_web_view/issues/316#issuecomment-8109959124

## 接入

- `core-integration.patch` 用于尚未接入 IO01 公共文件的副本；`core-integration-after-io01.patch` 用于已应用 IO01 接线补丁的副本。先检查最新公共文件再 `git apply --check`；二者选一，不重复覆盖。公共涉及 server/index.mjs、App.vue、15 个显式模态 mock 测试。已在临时组合副本实现文件→导出→Wavefront (.obj) / FBX (.fbx) 两个原生风格入口，各预设对应格式。
- POST `/api/export-mesh-format` 精确 JSON `{revision,format:'OBJ'|'FBX',scope:'SCENE'|'SELECTED',objects:[name...],applyModifiers:boolean,globalScale:number,axisForward:'X'|'-X'|'Y'|'-Y'|'Z'|'-Z',axisUp:同,exportMaterials:boolean}`。SCENE objects 必空，SELECTED 非空且唯一明确名；原存档历史选择不影响。Native OBJ scale 0.0001..10000，FBX scale .001..1000；前/上轴不许共线。默认 scale 1、forward -Z/up Y、应用修改器、导出材质（原生默认）。请求 4MiB，旧 edit 仍64KiB，最多2048名/255 UTF-8字节，资源限制128MiB/2048项/120s，非形状限制。
- 固定安全文件名 `scene-Rn.obj.zip`（application/zip；OBJ、必要 MTL、纹理资源）或 `scene-Rn.fbx`（application/octet-stream；真实 FBX binary，材质开启时嵌入纹理）。浏览器核验 MIME、文件名、长度和 ZIP/FBX header；明确确认才下载；取消、选区/版本/工作区变化中止过期客户端结果，不改变原档。Native OBJ 按 Blender 的原生可见性规则跳过隐藏对象；FBX 场景包含隐藏对象，支持原生可导出摄像机灯光等，但不声称所有格式特性都支持。
- 与 IO01 一样使用单独 Blender 只读进程、禁 autoexec、temp dir、版本 queue 及本机 origin/token；不调用持久 worker 写入，不修改确认 .blend、历史、选择、版本。场景 scope native collection 防其他场景父级遍历泄漏；可选中的显式名称验证。
- OBJ 原生 `wm.obj_export`，FBX 原生 `export_scene.fbx`。选中纹理资源先在 disposable child 私有目录物化（packed PNG 也可导出），使用唯一便携文件名；OBJ ZIP 校验实际引用文件，FBX 校验 binary 内置 Video。原生 OBJ 对混合无材质对象/空槽会遗留上一个 usemtl，修复后的可移植 MTL 包使用无碰撞的中性无纹理占位：OBJ 格式不能表达真正空槽，不能假称材质精确无差异。FBX 无原生 material bool；材质关闭过滤原生 FBX 序列化材质/纹理记录和链接，在 modifier 求值之后而非删原档 material ID；保留几何。真实 native scope/格式语义按导出器而非模拟。
- Snapshot `meshFormatExportEnabled:true` 默认；`MODELER_DISABLE_MESH_FORMAT_EXPORT=1` 禁用。

## 验收与复验

- 12 UI 单元 + 1 real Chromium 宽窄测试，包含 OBJ/FBX 下载校验、比例/共线轴阻止、取消与过期。standalone 与组合 App 各 94/94 公共模态回归，standalone/组合 Vite build 通过。
- 实际 temporary App 浏览器：wide File→Wavefront，选择 Unicode 子网格、scale 2、X forward/Z up、Apply Modifiers/材质打开，下载真实 ZIP（1024 bytes（最终重跑），含 scene.obj/scene.mtl/PNG，重导入2四边面、1纹理）；compact combined File→FBX，整场景 scale 2、X/Z、Apply Modifiers、材质关闭，下载真实 FBX（26108 bytes，重导入子对象2四边面、Decoy 1面、无材质）。取消无请求、一次明确导出、源/档案/history/revision R0 文件不变。组合副本文件→glTF 2.0 原 IO01 SCENE ZIP 仍真实导出 2058 bytes，原档不变。
- 注：以上浏览器运行记录为临时公共接线验证，不声称主分支当前已正式开启全部菜单；Blender Linux4.3.2 功能验收，不做性能/5.3.1视觉像素承诺。

```sh
CHROME_BIN=/path/to/chrome-headless-shell node --test test/modules/io-02/mesh-format-export-ui.test.mjs test/modules/io-02/mesh-format-export-browser.test.mjs
node test/modules/io-02/verify_http_mesh_export.mjs --app /path/to/integrated/app --evidence /tmp/io02-verification
```

实际 App 副本根目录，应用所需补丁并构建：

```sh
blender -b -t 2 -Y --factory-startup --python-exit-code 13 --python test/modules/io-01/verify_native_gltf_export.py -- create /tmp/io02-source.blend
cp test/modules/io-02/probe-browser.mjs.txt io02-browser-probe.mjs
node io02-browser-probe.mjs --app . --source /tmp/io02-source.blend --layout wide --scope SELECTED --format OBJ --chrome /path/to/chrome-headless-shell
node io02-browser-probe.mjs --app . --source /tmp/io02-source.blend --layout compact --scope SCENE --format FBX --chrome /path/to/chrome-headless-shell
```
- 跨场景/隐藏/选择独立验证：四组 OBJ/FBX SCENE+SELECTED native reimports、12 个不变检查；精确保持外部父级下活动子网格世界顶点 [9.5,-2,-1]、[11,-2,-1]、[9.5,-1.25,-1]，外部场景未授权对象排除；显式选择外部/隐藏/锁选拒绝。OBJ 原生 SCENE 跳过隐藏物体、FBX SCENE 包含隐藏物体；两者 SCENE 均包含活动可见锁选物体。见 `cross-scene-result.json`。
- 混合材质：独立 native HTTP 重导入，混合面片 x=.333 原纹理 1，x=3.333 空槽 0，原无材质 Decoy 0，原纹理子网格保留1；独立不变检查通过。原生 FBX 材质开/关后，额外 backend 独立 GN 材质驱动选择示例均保留同一三角形 [(3,0,0),(3,1,0),(4,0,0)]，off 无材质。OBJ 中性名称经实测避免与真实 `off`、`IO02_Unassigned` 材质碰撞。详见 `obj-material-isolation-result.json`。
- 主分支同期另一 Dot 已合并 MAT21（7b926f8）；本卡 standalone 接线补丁对最新主分支 apply --check 通过。
- 普通6个独立原生比较＋37项逐字节不变验证、真实 R1 界限和逐字节 Undo；故障独立补跑6项（disable、模拟成功但无文件、缺失纹理的 OBJ/FBX 拒绝、关闭材质时可正常重开）。另跨场景四组/12项及 OBJ 材质隔离一组/1项，共11组完整 native 对照、56项不变检查。普通首轮在后续重启遇本机 Vite 清空 dist，故障阶段单独重跑通过；见 `ordinary-result.json`、`fault-result.json`，不把这次构建竞争误报为导出故障。
- 最终独立 FBX GN 追加对照：direct native material-on 与 HTTP 相同；HTTP on/off 原生重导入同一三角形坐标、矩阵、UV 完全一致，on 保留两个 material IDs，off 为0；2次档案/历史/版本/临时文件不变。见 `fbx-gn-result.json`。累计13组独立 native 重开（6常规+4跨场景+1 OBJ材质隔离+2 FBX GN）和58项不变检查；另含独立故障与重启验证。
- 最终在稳定 dist 私有接线副本完整重跑普通+故障阶段：6/6 原生 oracle 对照、43项不变、R1 与 byte Undo、禁用/缺失输出/缺失纹理均通过。见 `native-http-result.json`；该43项包含先前37+6，不重复计数，连同其他专项仍合计58。
- CORE61 随后合并（4374eb7，正式 UV14/15 接线修改共享 App 及 mock），早期 standalone 补丁不再直接适用；另提供 `core-integration-after-core61.patch`，基于 CORE61 重新生成而不覆盖该 Dot 的 UV14/15 代码。当前未接入 IO01 的 CORE61 主线副本 App 模态回归94/94。CORE 如已继续接入 IO01 或其他卡，应按最新 main 合并相应增量，先 check，不整块覆盖。
