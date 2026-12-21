# UI-01 工作区原型

单独的 Vue + Three.js 验收页。大纲与属性正文是模拟数据，没有向 Blender 发写入命令。默认布局参考可公开看到的 [Online 3D Editor](https://www.3d-editor.com/)；页面与图标由本项目独立实现，不带第三方付费入口。区域拓扑与 Blender 5.3.1 默认工作区相符，本预览没有宣称复制原生像素尺寸。

在项目根目录安装依赖后运行：

```sh
npm exec vite -- --host 127.0.0.1
node --test qa/modules/ui-01/workspace.test.mjs
npm exec vite -- build --config qa/modules/ui-01/vite.config.mjs
```

Vite 开发首页之外的预览路径是 /qa/modules/ui-01/ 。可切换布局与建模；拖分割线或聚焦后按方向键（Shift 加速）；最大化再还原；布局的时间线可合并到视口，重置会恢复。任意区域拆分、任意形状并区、跨刷新保留，以及主界面接入不在本阶段。

Chrome 1363×936 实测：左栏从 1121 拖至 965 CSS px；最大化覆盖 1363×882 客户区，还原与切工作区来回保留拖动结果；时间线并区把视口高度从 817 扩至 882 CSS px；重置恢复四区。整窗 1920×1080 与 1366×768（客户区分别减去 54px 上下栏）及受限最小尺寸通过 9 个纯布局测试。
