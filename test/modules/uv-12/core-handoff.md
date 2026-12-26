# UV-12 · 原生 Cube / Cylinder / Sphere Projection 交接

Issue #300，base main `ef7ee87`。本目录为叶模块验收，不宣称公共入口已上线。正式 `src/App.vue`、`server/index.mjs`、`server/worker.py` 由 CORE 所有。

## 接线顺序

- 若 main 仍未接 UV-11，用本目录 `core-integration.patch` 检查并接本卡；通过 F3 与顶部 UV → 展开 → 三种投影入口。若随后接 UV-11，需要合并相邻行上的注册项及模态互锁，不能强制覆盖。
- 若已按 UV-11 交接顺序应用其 `core-integration.patch`、`core-u-menu.patch`，使用本目录 `core-integration-after-uv11.patch` **代替** standalone UV-12 patch，保留 UV-11 与 U 菜单的注册项。所有补丁均以 clean ef7ee87 为基础；在有其它 CORE 提交时重新审阅，禁止强制覆盖。
- 两种方案均保持现有保存队列、编辑成功后的所选面及 UV 查看器拾取状态、版本/撤销语义。互锁涵盖既有模态快捷键。UV-12 不改变其它公共入口功能，也不更改全局 Shape Key 编辑许可。
- `vp.currentNativePose()?.rotation` 是实际 Three.js 相机换算为 Blender Z-up 的 camera-to-world WXYZ 四元数。打开、确认时各读一次，不从旧 computed 缓存取值。视角变化（四元数正负等价）拒绝视角依赖写入；无视角不静默使用单位矩阵，仍可选择 Align to Object。对象模式、非面选择、失效版本或选区仍不可提交。

## 协议

`uv_native_projection`，data 均含 `mode:'f', ids, uvMap, projection, correctAspect, clipToBounds, scaleToBounds`。
* CUBE: `cubeSize:null` 表原生自动按选面包围盒尺寸；显式 0 等价于 Blender 的 1，数值上限 1e6。
* CYLINDER / SPHERE: `direction`（VIEW_ON_EQUATOR 默认、VIEW_ON_POLES、ALIGN_TO_OBJECT）、`align`、`pole`、`seam`；CYLINDER 另有 `radius`，视角依赖模式需非零且不小于 float32 最小正常数。
* 仅视角依赖模式含 `viewRotation`，规范化后的 Blender WXYZ。Align to Object 和 Cube 不携带视角；缺失/伪造/非单位四元数拒绝。
* 源场景原生 pivot/cursor 语义保留；网页 R/S 局部枢轴覆盖不属 UV 操作。无活动编辑历史时 ACTIVE_ELEMENT 为原生无历史回退，不宣称有活动面历史的完整等价。
* 真实 Blender 原生 operator 计算坐标；视角方向通过临时对象等价矩阵传入，非网页端近似算法。保留源对象变换、材质、拓扑、选区及未选 UV 和其它 UV 层，不动源存档。原生投影可改变选中固定点的坐标但不改变其固定标记。合法投影可重叠、折叠；Clip/Scale 依照原生优先级。非方纹理材质宽高比使用原生处理。

## 可复验命令

在仓库根目录：
```sh
blender -b --factory-startup --python-exit-code 1 --python test/modules/uv-12/test_native_projections.py
blender -b --factory-startup --python-exit-code 1 --python test/modules/uv-12/verify_native_projection.py
CHROME_BIN=/path/to/chrome-headless-shell node --test test/modules/uv-12/native-projection*.test.mjs
# 临时或正式接入副本，先 npm run build
node test/modules/uv-12/verify-http-native-oracle.mjs --app /path/to/integrated-copy
# 另两探针为 .txt 源，为避免默认测试扫入未接线的 main，复制到接线副本根目录为 .mjs 后执行。
# probe-browser.mjs 默认 --kind CYLINDER --view Numpad1；可用 CUBE / SPHERE 和 Numpad7，--layout wide/compact。
```

## 已验收证据

Linux Blender 4.3.2；非 Blender 5.3.1 像素相同证明，不进行性能测试。
- Native leaf：21 个畸形/失效/隐藏请求零写；2401 面、9604 角点；Mirror/Shape Keys 及其它属性保存重开，原生裁剪退化和 Auto/0/1。
- 独立真实 Blender 对照 16/16，Shading + Animation 两个真实 RegionView3D；非对称旋转对象、变换父级剪切/反射、OBJECT 材质覆盖、256×64 贴图、CURSOR / MEDIAN / Bounds；最大 UV 角点误差 1.1920929e-7。默认 Cylinder/Sphere 两视角差异分别 .07960/.03605，极点 .29184/.06862；Align to Object 两视角误差均为 0。Cube Auto vs 1 最大差 1.09637。16 结果原生保存重开检查元数据与未选角点。
- 临时公共接线真实 HTTP 16/16 原生对照，最大误差同上；每次撤销字节完全复原，源文件不改。另 7 种命令 HTTP 回读/撤销及异常 422 零写实测通过。
- 前端 Node+真实 Chrome 7/7，覆盖缺失/变化视角、三投影、取消、650×490 小窗操作按钮，1000×800 布局。
- 临时 standalone 接线 Vite 构建通过；真实浏览器 5 案：Cube 1000×720 顶视，Cylinder 1440×900 正视/顶视，Sphere 1440×900 正视/顶视。每案 F3 打开后 Esc 零写入、顶部 UV 菜单确认一次 R0→1、Ctrl+Z R2 原存档 SHA 相同。5 个下载档均由 Blender 原生重开，8V/12E/6F、对象变换与原拓扑完全相同，24 UV 角点变化；圆柱、球体正视/顶视角点最大差各 0.9999998658895493。正视实际 WXYZ [0.7071067812,0.7071067812,0,0]，顶视近似 [1,0.0000005,0,0]。该项作为网页真实相机传入证据，独立 16 项精确原生语义比较见上。
- UV-11 两段补丁再 UV-12 after-uv11 补丁全部 apply --check 通过（clean ef7ee87），combined Vite 1018 modules 构建成功。实际 Chromium 1440×900 U→展开：Smart/Cube/Cylinder/Sphere 可用，Lightmap Pack 仍禁用；UV-12 圆柱及 UV-11 Smart 两专项，键盘 dialog Esc 后零写，鼠标确认各单写进 R1，Ctrl+Z 精确恢复 R2；圆柱 Front WXYZ 正确，原生重开拓扑不变。测试 `probe-u-browser.mjs.txt`（放接线副本根路径执行，参数同前）及 UV-11 原探针。
