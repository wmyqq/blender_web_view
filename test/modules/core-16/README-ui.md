# CORE16 物体着色 UI（独立门控源码候选，未做实际原生/浏览器验收）

匹配官方 Blender 5.3.1 源码（6dba84d904e6）[VIEW3D_MT_object_context_menu](https://raw.githubusercontent.com/blender/blender/6dba84d904e6d8ed72ba6c96396bd0417bf821b5/scripts/startup/bl_ui/space_view3d.py) 的 Mesh 原生顺序：Shade Smooth、Shade Auto Smooth、Shade Flat。此处仅接入 Smooth/Flat 两个物体级动作，Auto Smooth 仍禁用。不同于编辑模式 Face Shading、视口 Solid/Material Preview 切换，也不调用编辑面选工具。F3 搜索中物体和网格面使用分别命名/路径的动作；旧编辑面语义不改。

## 明确协议和作用域

仅当服务端响应顶层 `objectShadeEnabled === true` 时显示可执行物体着色路线。后端独立开发门控默认关闭；UI 不自行读取环境变量，不以版本号或视觉外观判断可用。原始活动网格提供 `objectShade:{block:null|string,smoothCount:number|null,faceCount:number|null}`；已阻止、缺失或不合法元数据不执行。完整原网格面数 1–30000，smoothCount 精确计数。全平只允许平滑，全滑只允许平直，混合面允许两项；仅原始单一活跃、已明确选择、可编辑、可见可选 Mesh。原生后端另外检查完整依赖/共享/复杂数据等；UI 快照不是授权替代。

点击原生顺序右键行或 F3 只发一个明确动作，无几何预览：

```json
{"op":"object_shading","object":"NativeObject","revision":7,"data":{"mode":"OBJECT","selected":["NativeObject"],"smooth":true,"keepSharpEdges":true}}
```

选择 Flat 时 smooth=false，其余完全一致。保存回执必须含精确顶层 `objectShading:{kind:"OBJECT_SHADING",object,smooth,keepSharpEdges:true,faceCount,smoothBefore,smoothAfter}`，新活动 mesh.objectShade 与回执数一致，原对象/选区、原始笼/拓扑/变换不变。每次实际发送前重算 scope，接收后仅当前同一 archive revision、epoch、object、state/mesh/selection identity 和 generation 且回执匹配才采用 native snapshot。原地改变混合 smoothCount 即使两个菜单项仍都可用也会使旧 UI22 请求失效（exact metadata 纳入 key）。F3 闭合后才提交；其他模态、非聚焦 canvas、只读、局部视图和过期上下文拒绝。编辑面旧入口不绕过此物体路由。保持 UI22 Snap、CORE14 policy 与原有菜单/凭证所有权。

现有 Three.js 原生 corner-normal adapter 消费正常 Blender snapshot 的 triNormals；UI 不重算法线来模拟成功。全滑必须收到限长真实角法线；全平在无自定义法线的认证范围内不包含 triNormals。无修改器/保留属性等更细证明仍由独立后端负责。此候选仅源码/Vue/实际 App 传输测试，不代表 Blender native 或 Chrome 已执行。待双方独立证据合并，实际原生/物理和完整回归后才考虑正式激活。
