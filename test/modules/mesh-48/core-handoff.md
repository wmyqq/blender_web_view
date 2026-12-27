# MESH-48 · 通用原生三角面转四边面

Issue [#306](https://github.com/wmyqq/blender_web_view/issues/306)；[认领](https://github.com/wmyqq/blender_web_view/issues/306#issuecomment-8108412014)；基准 `862f3590130039c35607ef70705ab79cdb7783f3`。

交付独立叶模块、UI 与 CORE 后端接线候选。未直接改共享 App、HTTP、worker 或主干。主站原 Alt+J／单对入口仍在，待 CORE 统一接入及整站实测。

## 语义

原生 `bpy.ops.mesh.tris_convert_to_quads('EXEC_DEFAULT', ...)` 处理所选面，支持连通及分离的多对。角度输入度数，传输弧度 0..π，默认显式 40°／40°；UV、颜色、接缝、锐边和材质比较默认关闭。原生 Blender 4.3.2 只选一对时可对未显式设置的原生角度特殊处理；本面板显式采用用户设置的角度。未选面不参与合并；结果可以保留被比较条件排除的三角面。

预览只操作独立副本。原生即便返回 FINISHED，如果没合并也不签发、不落盘。只接受可写独占的本地网格；形态键、原生编辑对称、不可见直接选区拒绝；保留对象变换和已有修改器。仅将 Blender 已知的 UV 内部全 false 标志视为等同不存在，不忽略其他用户图层。写入前重算并核对一次性原生回执，实际写入与失败回滚使用 CORE 的现有归档事务。

## CORE 接线

1. 在隔离副本 `git apply --check test/modules/mesh-48/core-backend-integration.patch`，再由 CORE 应用。与同时合并的其他叶卡 rebase 时，合并跨工具失效规则而非覆盖它。禁用开关 `MODELER_DISABLE_TRIS_TO_QUADS=1`；旧单对 op 保留供后备。
2. App 以 `trisToQuadsEnabled` 和 `mesh.trisToQuadsBlock === null` 门控，在真实面选区捕获 object、revision、epoch、generation、workspace 和面 IDs。挂 `NativeTrisToQuadsDialog.vue` 与 `createTrisToQuadsController`；打开 modal 不构成全局 blocked，变更当前对象／模式／版本、其他预览、关窗／Esc 要取消或 observe。提交 transport 返回完整快照，不抢先修改原 scope；由 `onCommitted` 更新模型/选择。正式 Alt+J、F3、面菜单接入由 CORE 统一，保证新旧命令不同时触发。
3. 以下为专用同源＋令牌＋有序工作队列路由。参数 `data={mode:'f',ids,faceThreshold,shapeThreshold,uvs,vcols,seam,sharp,materials}`。
   - `POST /api/preview-tris-to-quads`：`{object,revision,sequence,triangles:data}`，返回原生回执＋`revision,sequence,proof`。
   - `POST /api/cancel-tris-to-quads`：`{object,revision,sequence,proof}`。
   - `POST /api/tris-to-quads`：`{op:'tris_to_quads',object,revision,data:{...data,confirm:true,sequence,proof}}`。
   - 回执 `{object,kind:'TRIS_TO_QUADS',mode:'f',sourceIds,options,before,after,vertices,edges,faces,selectedDomains,selected,hidden,signature}`，归档结果通过 `reply.trisToQuads` 返回。证明绑定当前归档、revision、对象、面 IDs、选项及 server-owned 原生结果；未确认、取消、过期、重播、无变化都不能写入。

## 复验

使用全新夹具目录，勿碰在用模型：
```sh
fixture="$(mktemp -d)"
qa=test/modules/mesh-48/verify_native_tris_to_quads.py
blender -b -Y --factory-startup --python-exit-code 1 --python "$qa" -- create "$fixture"
blender -b -Y "$fixture/source.blend" --python-exit-code 1 --python "$qa" -- exercise "$fixture"
blender -b -Y "$fixture/result.blend" --python-exit-code 1 --python "$qa" -- verify-reopen "$fixture"
blender -b -Y "$fixture/source.blend" --python-exit-code 1 --python "$qa" -- compare-backend "$fixture" --module-dir server/modules/mesh-48
node --test test/modules/mesh-48/preview-proof.test.mjs
MESH48_INTEGRATION="$CORE_APP" MESH48_FIXTURE="$fixture/source.blend" node --test test/modules/mesh-48/tris-to-quads-http.test.mjs
```

`CORE_APP` 是已套后端补丁并构建的隔离副本。Blender 4.3.2／Linux：独立原生 14/14，重开 14 个对象；后端与原生成功结果一致 10 项，正确拒绝 3 个无变化结果（未显式角度的 1 项单作原生专测）；HTTP 2/2，覆盖真实预览、取消、旧代、参数变化、拒绝未获授权、无操作、关闭开关、原生存档重开、逐字节 undo/redo。证明层 4/4。未验证 Blender 5.3.1、其他平台、性能和主 App 正式入口。

### UI 叶模块复验

```sh
node --test test/modules/mesh-48/test-tris-to-quads.mjs
CHROME_BIN=/path/to/chrome-headless-shell node --test test/modules/mesh-48/test-tris-to-quads-browser.mjs
```

UI 单元 10/10；实际无头 Chrome for Testing 143.0.7499.169 的独立对话框 1/1，覆盖角度输入、比较开关、取消/迟到预览、明确确认和焦点返回。这个浏览器测试使用独立夹具传输，另有真实 Node/Blender HTTP 测试；两者不构成正式 App 端到端验收。
