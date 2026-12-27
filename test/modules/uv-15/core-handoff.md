# UV-15 · Project from View（含 Bounds）CORE 交接

Issue #303，base 0ea3c2a。独立叶模块，不直接修改 CORE 文件；正式入口仍需 CORE 接线。用户优先真实视口与功能，不安排性能测试。

## 接线顺序
- 尚未接 UV11–14 时，可应用本目录 core-integration.patch（先 git apply --check）。
- 已按 UV11 standalone → UV11 U → UV12 after-UV11 → UV13 after-UV12 → UV14 after-UV13 接线时，使用 core-integration-after-uv14.patch **代替** standalone。公共 src/App.vue、src/viewport.js、server/index.mjs、server/worker.py 均为 CORE 所有。若已有其他修改，做正常 rebase/合并及逐项复验，不覆盖他人操作。
- 菜单：F3、顶部 UV 根菜单、已接 U 指针菜单的两个条目（uv-project-view、uv-project-view-bounds）。后者默认 Scale to Bounds=true，而非 Camera Bounds=true。捕获当前真实视口，弹窗打开时保存，确认时再次读取实际相机矩阵、CSS 尺寸及原始面选择/图层/版本，任何改动拒绝；无需保存视图或另写相机。保留选择和 UV 拾取历史。场景相机取景没有本卡已验的原生渲染框合同，明确不可用；普通六向正交/自由观察透视均可用。请勿改为默认视角或伪造单位矩阵。
- viewport.js 增加最小的 currentProjectionView() 读取：场景相机、移动/抓取、尺寸尚未更新时返回 null；普通视口使用真实 Three camera 及 aspectWidth/Height，更新逆世界矩阵后转换 Blender 世界 XYZ→Three XYZ，再到相机空间。真实矩阵行优先；P 为实际 Three projection，viewport CSS 宽高。只对 16×机器精度内的 affine bottom-row inversion 浮点残差规范化为 [0,0,0,1]，真正非仿射矩阵拒绝。
- op uv_project_from_view，data {mode:'f',ids,uvMap,orthographic,cameraBounds,correctAspect,clipToBounds,scaleToBounds,view:{kind:'ORTHO'|'PERSP',width,height,viewMatrix,projectionMatrix}}。原生 RNA orthographic=false、camera_bounds true（只有真实场景相机取景才有实际作用；普通视口 invocation 禁用/false）、correct_aspect=true、clip=false、scale=false。普通视口可切强制正交参数（它不是切换视口正交投影，原生模式忽略镜头缩放和平移、使用方向/对象变换）。
- 后台基于 Blender 4.3.2 原生 Project from View 的同等 Float32 投影数学，将实际网页 P/V/尺寸及对象矩阵用于选角点，视口 UV 按长边平方居中；有符号负 W 正常除，原生 near-zero W 分支保留，不额外进行深度裁剪。原生材质宽高校正使用 Blender 的实际 native 采样与 per-face 纹理因素；缩放和裁剪依原生优先级。未选角点、其它图层与 flags 不变。不是在 headless 强制刷新 RegionView3D 并调用任意网页视点的原生 operator：已证实 matrix RNA setter 不更新缓存，update() 不安全；使用源语义和独立真实原生 operator 对照，不伪称是原生 GUI 执行。
- 不受支持：场景相机取景的 Camera Bounds（需要 frame/aspect/camera render rectangle 等契约）；本卡真实六向普通正交/自由透视无此依赖。5.3.1 GUI 像素一致不宣称。

## 复验

    blender -b --factory-startup -t 2 --python-exit-code 1 --python test/modules/uv-15/test_project_from_view.py
    blender -b --factory-startup -t 2 --python-exit-code 1 --python test/modules/uv-15/verify_native_project_from_view.py
    CHROME_BIN=/path/to/chrome-headless-shell node --test test/modules/uv-15/project-from-view*.test.mjs
临时或正式接入副本 npm run build 后：
    node test/modules/uv-15/verify-http-native-project-from-view.mjs --app /path/to/integrated/app
    node test/modules/uv-15/verify-u-project-from-view-browser.mjs --app /path/to/combined/app
独立 HTTP/真实浏览器探针 .txt 源复制到接入副本根目录并改 .mjs。浏览器参数 --source <cube.blend> --app . --layout wide/compact --view top/bottom/front/back/right/left/persp [--bounds]。

## 验收 (Linux Blender 4.3.2)
- 后端5组专项真实 Blender：负W、W=0、宽高比、剪裁与Scale优先、零跨度轴、非法参数及共享网格无写、active shape key/affine transform/solidify、native现存 RegionView3D直接原生算子对照、保存重开其它UV/flags/geometry；disabled material node原生factor(1,1)。
- 独立 native 10 个真实 RegionView3D（Shading 1293×561、Animation 1023×706、UV Editing 783×1008，真实透视和强制正交）原生 operator对照最大差 2.3841858e-7，含父变换/OBJECT override/非方图/正确宽高/clip/scale。六向普通正交为**源语义解析矩阵对照**，非六个真实 native GUI capture（当前 headless factory仅实际PERSP，无法建立 Xorg viewport）；6/6 最大差2.070177e-7。16 真实 HTTP→Blender原生保存重开→等字节 Undo，10个422非法和陈旧409零写。
- 前端真正 Chromium + Three 7/7，六个正交和透视、CSS尺寸/resize、Bounds默认、失效/取消/防重复、650×490布局；发现一般 Three camera inverse 最后一元素可为1.0000000000000002，错误拒绝普通相机，修复机器精度 affine residual 并用五次实际 CDP 中键自由环绕相机证明；真实非仿射仍拒绝。
- 临时 standalone Vite + 真实浏览器顶视 1189×725、自由透视 Bounds 819×554：F3取消零写、实际 UV 根菜单一次写入、原生下载、CtrlZ精确恢复。
- 六段联合接线补丁顺序 apply --check、Vite构建，U 菜单真实 Chromium 宽屏 MMB 任意透视（1189×725）最大UV差3.7901e-8、紧凑 Top ORTHO Bounds（669×514）差1.65534e-7，真实保存重开 8V/12E/6F + 第二 UV 层及原始 flags 不变，取消零写、一次写入、Undo R2 精确。UV14 U实际回归通过。两个CLI verifier都含 NODE_TEST_CONTEXT guard。
- Root额外真实HTTP六向 Three Camera ORTHO + 任意真实透视，与独立 Vector3.project 屏幕坐标长边归一化比较全部通过（最大4.766e-8），Bounds 所选 U/V 极值 0..1；原生重开拓扑不变、Undo每次同字节，非法请求零写。第一次独立 probe 发现真实任意相机 inverse 最后一元浮点残差，修正捕获后通过；另一轮 Node HTTP reuse socket 被服务端关闭，探针明确逐请求 Connection: close 后8/8全过，不把该探针错误当产品功能或性能缺陷。
- Root真实浏览器正视1189×725及自由透视819×554 Bounds的 F3 → 取消 → 顶部 UV 真实鼠标确认；native archive按实际捕获的 V/P 做独立屏幕投影校验，差1.8302e-8 / 4.9857e-7，8V/12E/6F，变换、原拓扑、其它UV、原活动层名不变，CtrlZ等字节。
