# MAT-UI-01：Blender 风格紧凑材质属性区
依据 Blender 4.3.2 官方 `scripts/startup/bl_ui/properties_material.py` 将原生材质列表改为单行槽位、3/5行滚动列表，增减控件在右侧，下方活动数据块、角色及真实分配/选择/取消选择。对象可用范围、确认、归档不变。只显示已实现的操作；新增纯色/追加已有材质不等同于原生新建空槽或替换当前槽。材质数据显示与真实渲染预览区分。
- Vite 及前序 MAT01–11/UI 定向70/70，真实 Vue/SFC 渲染事件、禁用与读回验证。
- 实际 Chrome 常规/180px 属性栏，两个槽+完整活动名、改名对话框无改动禁止提交、取消恢复原焦点。编辑模式三项控制同行；选择/取消当前活动槽面 0→1→0，原生 R0 archive 下载完全一致。
- 运行：`node --test test/modules/mat-ui-01/material-ui-fidelity.test.mjs`。基于 Linux Blender 4.3.2 官方源码，不声明 5.3.1 或像素完全一一对应。
