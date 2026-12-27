# REF-01 · Blender 原生参考图像 Empty
Issue #308，认领凭证：https://github.com/wmyqq/blender_web_view/issues/308#issuecomment-8108313677
Dot-ID: f2c03304be0b4596993fac2c5f1c265c74c480822deefacaee96564ca415b5a4~6b0fef258e5083ea90f6f65cc0587379

认领主线 3122878，阶段推送同步 a525d99（仅后续公共文档改变）；叶先合入，正式 CORE 接线由公共入口负责人负责，不修改 main 公共文件。

## API、原生语义与接入
- 尚未接入其他候选补丁时，先 git apply --check 再用 core-integration.patch。已顺序接入 UV11 standalone → UV11 U → UV12 after-UV11 → UV13 after-UV12 → UV14 after-UV13 → UV15 after-UV14 → UV16 after-UV15 → MESH47 after-UV16 时，改用 core-integration-after-mesh47.patch，不能双重应用。公共 App.vue、worker.py、index.mjs、UI05 ObjectAddMenu.vue。
- Blender 4.3.2 真实 IMAGE Empty（非几何体），在当前 3D Cursor、世界轴向添加。原生 Reference: DEFAULT depth/DOUBLE_SIDED；Background: BACK/FRONT；两者透视/正交均可见、offset [-.5,-.5]。REF01导入和属性；原生显示方向、前后、正侧背多图及 Three 立体视口真实对照由 REF02 完善，**不宣称当前 3D 参考图视口已经接入**。当前网页属性面板支持原生打包缩略图。
- POST /api/reference-image?revision=N&filename=...&displaySize=...&opacity=...&kind=REFERENCE|BACKGROUND，application/octet-stream，受本机 Host、origin/token、revision、队列保护；原始数据 PNG/JPEG ≤12 MiB，最长边≤8192，≤32M pixels；文件名仅 basename，不允许 URL、路径、控制字符、外部来源读取。服务内部 Base64 RPC op reference_image_create，data {filename,displaySize,opacity,kind,imageBase64}, object=null。旧 JSON /api/edit 不准调用 create。
- op reference_image_update，/api/edit，data {displaySize,opacity}，对象为明确命名 IMAGE Empty。尺寸 .0001–1000、opacity 0–1；实际 Blender Float32。在用户参数不变/no-op、对象隐藏/锁定/不可编辑或未打包不受支持时拒绝，不写入。保留 native Image、像素、变换、颜色 RGB、offset/depth/side、视图可见性及已有选区；不丢原材质/其它对象。
- 创建新原生 Empty 和 native Image，mandatory Image.pack(data=raw,data_len=len(raw))，原始原图 bytes 保存完全一致；临时解析文件只在worker控制的隔离临时目录，pack后使用 contained logical //references/reference-<digest>.ext，源图不覆盖；重复文件名原生 .001。原始 RGB/alpha 与 JPEG 实际 Blender 解码行为保留。
- snapshot objects[].inspection.referenceImage 内含 {name,imageName,dimensions,packed,displaySize,opacity,kind,format,mime,useAlpha,depth,side,showPerspective,showOrthographic,onlyAxisAligned,offset,editable}；更新/创建 top receipt referenceImage。不可读/外链未打包不加载外部文件，信息显示该状态不泄露物理路径。
- GET /api/reference-image-content?object=<name>&revision=N，token、revision、origin fence，返回 {mime,imageBase64,object,revision}，只读已验证原生已打包 PNG/JPEG 的字节，不接受任意路径/URL。
- feature referenceImageEnabled / MODELER_DISABLE_REFERENCE_IMAGE=1。启用时真实 F3 添加参考/背景图、物体顶部添加→图像、Shift+A 图像→Reference/Background；浏览器本地 PNG/JPEG preview (CSP data URL) 在明确确认前不发上传、取消不写入；原生存档完成后检验引用/属性/新对象选择与版本，非乐观写入。属性调整保留对象浏览选择，当前项目通用历史撤销。
- 本卡优先真实功能/视觉，不安排性能测试/Blender5.3.1 像素级声明。

## 独立复验
```sh
CHROME_BIN=/path/to/chrome-headless-shell node --test test/modules/ref-01/reference-image-ui.test.mjs test/modules/ref-01/reference-image-browser.test.mjs
node test/modules/ref-01/verify_http_reference_image.mjs --app /path/to/connected/app
```
后者需要已接线且构建好的项目。浏览器 probe 把 probe-browser.mjs.txt 复制为已接线副本根目录的 ref01-browser-probe.mjs，配测试用带UV立方体原始 .blend，及 leaf 中的 3×2 reference-fixture.png。可使用 --app . --source path --image path --layout wide --kind REFERENCE --entry F3，或 --layout compact --kind BACKGROUND --entry pointer。

## 真实验收
- Linux Blender 4.3.2 independent HTTP 3 create + 3 update：3×2不对称透明 RGBA PNG Reference、5×3 JPEG Background、重复 .001；原生 operator 独立 oracle 对照全部坐标/矩阵/RGBA像素/flags/读回一致。整个原图目录移除后仅复制 .blend 至新目录独立重开，原始 pack SHA/bytes及像素一致。既有外链数据未读，源数据不变。
- 46 项无写入拒绝/取消（含并发同 revision 只有一写、413、auth/origin/陈旧、隐藏/锁定/未打包、不合法尺寸、损坏/错误格式、no-op、禁用）；6次 Undo/6次 Redo 字节级对应历史文件一致；服务重启和9次授权packed读取通过。机械证据 native-http-result.json；CLI复跑结果逐字节一致。
- 前端7单元+1真实Chromium fixture：285×400窄屏、真实本地文件选择和EXIF orient JPEG原始比例、本地预览无请求，取消无写，错误文件、scope变化、原文件字节、属性调整为0、packed thumb、失效拒绝；Node 默认发现入口guard通过。
- 完整临时 App Node+Blender+Chromium：wide F3 Reference 和 compact 实际 Shift+A→图像→背景。真实本地图预览，Esc 取消且 history 未变，第二次明确确认仅一次raw POST、native 3×2 Empty、Reference DEFAULT/DOUBLE_SIDED或Background BACK/FRONT、原始 PNG exact SHA；属性面板真实显示打包缩略图，size 5→7 opacity 1→.25，原生重开确认，只改此对象显示参数；两次 Ctrl+Z 原生档逐字节对应保存前版本，输入图源 SHA 不变。最早的临时 App 初始化顺序导致空屏错误已修复并真浏览器复验，不以 Vite build 替代运行。
- 额外 wide 顶部 Add→Image→Reference 实际交互完整验证通过（本地预览取消、独立提交/原生重开、属性更新、双Undo）。七段 UV 补丁 + MESH47 + REF01 增量补丁顺序 apply/check，Vite build 和 compact Shift+A→Background 完整真实验证同样通过。
- 同一 combined App 实际 MESH47 compact Ctrl+E→细分旧功能回归：8/12/6→26/48/24、取消零写、一次提交、原生重开、字节级 Undo 均通过。
