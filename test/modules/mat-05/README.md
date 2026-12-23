# MAT-05：实心材质显示色

只读、仅网页当前原始活动网格。开始时继续显示既有灰色。点击 3D 视口顶部“实心”旁的下箭头“实心颜色设置”，在“实心颜色类型”选择“材质显示色”，再关闭面板。Z 饼菜单仍用于切换实心/线框；这里不是新加的“材质预览”或“渲染”模式。设置按网页工作区临时保留，打开另一份工程从灰色开始，不写 .blend。

参考：官方 Blender 将“颜色类型”放在实心着色面板，材质色取材质面板 Viewport Display，而不是节点。网页保留独立 Z 着色饼菜单，由相邻实心颜色设置对话框提供相同操作语义，不复制源码 UI 或材质色调、灯光。
[Blender 4.3.2 视口界面代码](https://github.com/blender/blender/blob/v4.3.2/scripts/startup/bl_ui/space_view3d.py)、
[官方实心着色手册](https://docs.blender.org/manual/en/4.2/editors/3dview/display/shading.html)、
[Blender 4.3.2 Workbench 材质代码](https://github.com/blender/blender/blob/v4.3.2/source/blender/draw/engines/workbench/workbench_materials.cc)。

## 颜色与显示

- 后端只为 `state.mesh` 当前原始对象增加 `materialColors:{palette,faceColor,block}`，不为全场多个对象添加面数组。逐面使用 Blender 原始多边形 ID；由前端使用现有 `triPicker[i][3]` 查色，不用旧 `faceMaterialKeys`。对象的有效覆盖优先；空 OBJECT 覆盖按 Workbench 回对应 DATA，仍空取 Blender 默认 .8 线性 RGB。槽属性面板则保持自己的实际空覆盖判定，不改。
- 读入线性 RGB；夹至网页显示范围后交给 Three.js。无 alpha、纹理、着色器、HDR、真实渲染或 Blender 色管/Workbench 像素对应的承诺。显式 malformed/不可读取面色回现有灰；整个无效块不猜颜色。其他网格对象、实际显示的评估网格、时间轴与相机预览留灰。哪怕原始与 evaluated 同面数也不依赖推断。实心原始的普通编辑模式可显示；面朝向、线框、X-ray 优先。橙色点线面选择覆盖始终使用原路径。
- 单色按统一 linear uniform 显示，保留原几何（关闭时恢复原 gray）；多色仅加一个纯渲染 sibling。惰性准备，颜色边界只在必要时拆渲染顶点，源三角顺序/面 ID、源 opacity/选取、原 normal split、锐边描边都不动。真实 Raycaster、对象/面/游标拾取和缓存 BVH 仍命中同一个原 Mesh；彩色 sibling 不参与 raycast，不放入 context occluders。原 Mesh 只关 `material.visible` 以避免双重绘制，`object.visible` 与几何仍由原逻辑控制。
- 鼠标 G 和移动 gizmo 共用 `moveSurfacePoint`，将同一物理顶点 XYZ 复制到所有源 normal-split 与 color-split 可视顶点；碰到预览中的 numeric linear rebuild，仍按原始三角面顺序建立，同一 fallback 正常使用原几何计算法线。实时变形暂用既有 flat shading，结束/取消恢复 native corner normals。不会变更 .blend、顶点索引、选区、隐藏状态、相机与 undo 栈。

## 容量和复验

- 30,000 个原始多边形、129 颜色行（128 原生槽+默认）、120,000 原始 loop 对应最多 360,000 可见三角角点、150,000 源渲染槽硬校验。有限 RGB、完整 `faceColor` length、三角索引不合规时全灰。常见调色板用最大 4MiB 临时密集表；超过时以有界稀疏表回退。相同 RGB 的视觉复用不改变原生槽 ID。
- Node24/Intel Xeon 8573C 纯 CPU 开销（非 WebGL 帧率），48 采样、8 预热，完整冷创建（含 Three Mesh CPU，未上传 GPU）：1 万均匀四边形 1 色 P50/P95 0.46/1.46ms，无附加几何；2 色 2.58/8.20ms，0.98MB typed；8 色 2.77/3.84ms，1.76MB typed；3 万四边形8 色 8.29/13.53ms，5.64MB typed。摇移/缩放一般不重建；热切同一几何时只切 material uniform/显隐，不每次重新分配。极端大量面的反复 numeric redraw 仍可能受 CPU/GPU 上传限制，未测量整体 FPS。
- 纯布局用真实 Three.js（含 612 三角形 BVH）验证隐藏后的准确面位置与法线、选取/深度/游标不变、原始和颜色拆分点同步变形、数值变形无原生角法线时保持现有策略、稠密/稀疏精确等价、优先级和回退。动态端口测试了源、下载、journal、revision、原生选区均不变。独立 native EGL Workbench 对照确认空槽 .8线性、空OBJECT回DATA及上下越界clamp。


运行：

    npx vite build
    BLENDER_BIN=blender node --test test/modules/mat-05/*.test.mjs

真实 Chrome 使用本目录 visual-fixture.py 生成独立原生夹具，当前壳深蓝沙黄青色，共享对象暖橙覆盖，评估Mesh灰；面朝向/线框/X-ray优先，返回材质色仍在。R0唯一 archive与下载SHA256一致。真实G拖动彩面同步，取消无写（MAT06延伸联测）。
