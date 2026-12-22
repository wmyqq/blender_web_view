# UI-05 验收与主入口交接

本分支的独立组件不会自行接管全局快捷键。接入请由公共入口负责人审阅。
对象模式才由新的指针菜单接手 Shift+A；原「添加」顶栏与编辑模式行为不改。

1. 在现有 `keyboard` 文本/控件、弹层与模态操作检查之后，
   用 `canOpenObjectAdd(event, {mode, viewport, blocked})` 检查该按键。
   `viewport` 是获焦的当前 canvas，不传其外壳。鼠标位置复用同一
   canvas 最近的 clientX/clientY；没有位置时组件以视口中心为后备。
2. 从视口打开 `ObjectAddMenu.openAt({viewport, clientX, clientY})`；
   只有成功打开才消费键。通过 `enabled` 传现有在线/可编辑检查，
   拖动、框选、环切等另走原有的快捷键仲裁。
3. `@add` 直接接现有 `shape(kind)`；不要另加确认键、点击事件或
   第二层 dispatch。Esc 不调用命令；`clientX/Y` 只影响菜单，不影响
   原生 3D 游标处生成物体。未支持项不派发命令。

## 可重复验收

- `node --test test/modules/ui-05/menu.test.mjs`：动作白名单、快捷键
  互斥、视口边界与子菜单翻转。
- 浏览器独立验证：测鼠标、方向键、Esc、搜索筛选、右下角翻转、
  外部点击与焦点；这些只证明组件行为，不代替产品存档验证。
- 接入后，在空场景的非零 3D 游标分别用鼠标和方向键添加立方体。
  每次只应出现一次 primitive 写入、版本加一；下载重开应为
  8 点/12 边/6 面，位置和游标一致。取消前后确认版本与下载字节不变。
- 原生像素对照需记录同一客户区、缩放和 Blender 5.3.1 构建；
  普通 Chromium 截图或 Blender 4.3.2 重开不等于像素通过。
