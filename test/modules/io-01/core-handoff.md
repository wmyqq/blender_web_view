# IO-01 · 原生 GLB / glTF 导出

Issue #315。基线 `6beda393ec09595613af386028f47ad1780e83ae`；叶模块、独立验证与 CORE 公共接线补丁，README 不增加详细内容。

Dot-ID: f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379
Claim: https://github.com/wmyqq/blender_web_view/issues/315#issuecomment-8109686419

## 接入与接口

- 当前实现独立启动 Blender，使用已确认历史档案作为只读输入，隔离配置、脚本与输出目录，禁用 autoexec；不调用持久 worker 的编辑或保存，不创建历史版本、不改变已确认档案的选择或工程状态。全程使用现有 queue 保持版本和档案清理一致。
- 将 `core-integration.patch` 应用于已含本卡叶文件的副本（先 `git apply --check`），公共文件由 CORE 接管，不整块覆盖。补丁涉及 server/index.mjs、App.vue 和 15 个公共 App 提取测试的显式 modal mock；真实 UI 文件菜单→导出→glTF 2.0。与原生有效场景/当前浏览器选区一致，默认 GLB、整个活动场景、不应用修改器。
- POST `/api/export-gltf` 精确 JSON `{revision,format:'GLB'|'GLTF',scope:'SCENE'|'SELECTED',objects:[name...],applyModifiers:boolean}`。SCENE objects 必须为空；SELECTED 显式非空唯一名称，绝不依赖 .blend 存档中的历史选区。保留本机 origin/token、当前 revision 和队列门；该路由接受 4MiB JSON，旧编辑路由仍为64KiB。最多 2048 名称，每个 255 UTF-8 字节，输出文件与资源总预算 128 MiB/2048 项，Blender subprocess 120s。边界用于导出资源保护，不限制合法模型几何形状。
- 返回真实原生二进制 `model/gltf-binary` 或 `application/zip`，固定文件名 `scene-Rn.glb`/ `scene-Rn.gltf.zip`，长度与 no-store，浏览器核验 MIME、文件名与文件头再触发下载。GLTF_SEPARATE ZIP 包含 .gltf、.bin、纹理资源（Blender 4.3.2 已不支持 GLTF_EMBEDDED），解压后维持相对路径。GLB 内嵌资源。
- `bpy.ops.export_scene.gltf` 原生 Y-up，摄像机/灯光开启，应用修改器对应 export_apply；有骨架/动画/形态键的行为遵 Blender 自身语义（启用 modifier 可能丢失原生 morph 数据，需具体项目复验），没有伪造功能。使用 private collection scope 处理 Blender 原生全局父子遍历跨场景泄漏，保留合法活动场景对象、隐藏成员、集合实例及外部祖先子物体世界变换。缺失实际参与纹理拒绝；未参与纹理不会阻断其他正常选择。当前版本不支持已打包 UDIM 的原生导出行为时明确拒绝。
- Snapshot `gltfExportEnabled:true` 默认；`MODELER_DISABLE_GLTF_EXPORT=1` 关闭。UI 在版本、工作区、选区变化时中止过期请求并禁止下载，Esc/取消同样；若 Blender 已开始隔离导出，客户端取消不保证已经停止 native 计算，但不改 .blend。

## 可复验

```sh
CHROME_BIN=/path/to/chrome-headless-shell node --test test/modules/io-01/gltf-export-ui.test.mjs test/modules/io-01/gltf-export-browser.test.mjs
node test/modules/io-01/verify_http_gltf_export.mjs --app /path/to/integrated/app --evidence /tmp/io01-evidence
```

完整 App 接好并 `npm run build` 后，在其根目录：

```sh
blender -b -t 2 -Y --factory-startup --python-exit-code 13 --python test/modules/io-01/verify_native_gltf_export.py -- create /tmp/io01-source.blend
cp test/modules/io-01/probe-browser.mjs.txt io01-browser-probe.mjs
node io01-browser-probe.mjs --app . --source /tmp/io01-source.blend --layout wide --scope SELECTED --format GLB --chrome /path/to/chrome-headless-shell
node io01-browser-probe.mjs --app . --source /tmp/io01-source.blend --layout compact --scope SCENE --format GLTF --chrome /path/to/chrome-headless-shell
```

## 已验证

- 11 项 UI 单元测试和真实 Chromium 宽/窄 1 项通过；取消、过期、错误、格式、资源下载、确认及焦点。后端实际 Blender4.3.2 四种组合、Unicode 对象、外部/打包图、Array 24→72、缺失纹理按选区拒绝、跨场景隔离、实例与世界变换、输入 .blend 字节不变；12 项 malformed schema 检查。
- 完整临时 App 真浏览器文件→导出：wide 手动选中 `选择纹理 Child`（与原档保存选区不同），GLB Apply Modifiers 导出 2084 bytes，Blender 重开只含 Child，4 三角面、纹理图 1。compact SCENE GLTF ZIP 导出 2058 bytes，重开含 Child、Parent、Decoy、Camera、Light；ZIP 含 scene.gltf/scene.bin/textures PNG；无第二场景 sentinel。均取消无请求、一次明确导出确认、R0 不变、源/历史/版本档案字节及文件列表完全一致。
- 94/94 公共 App 路由回归，通过新增 modal gate 的明确 mock；Vite build 通过。仅 Blender Linux 4.3.2 功能验证，未宣称5.3.1视觉像素一致或性能。
- 主分支另一 Dot 同期合并 KEY03（482dfe2），本卡接线补丁对该提交 `git apply --check` 通过，无需覆盖其他 Dot 文件。
- 独立跨场景 native/HTTP 附加验收：stock native 4.3.2 会误导出外部场景的父子对象；修复后的 SCENE/SELECTED 无外部节点且保留活动场景子网格世界坐标，直接选择外部父对象 422，3 次逐字节不写检查通过。见 `cross-scene-result.json`、`native-verification.md`。
- 最终普通 HTTP 独立 oracle：5 个合法原生导出/重导入精确对照，37 项源文件、确认档、历史版本及临时目录不变；真实 R1 旧版本拒绝、有效当前档导出、撤销逐字节一致；关闭能力、进程假成功无输出清理和 GLB/ZIP 参与缺失 PNG 拒绝通过，独立不相关选择仍可导出。另跨场景 2 个原生重开与3项零写，合计7个完整 native 对照及40项不变检查。证据 `native-http-result.json`。
