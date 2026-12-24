# CORE19 Selection to Active — 独立浏览器权限叶模块

**默认关闭的源码候选，不含网页菜单/后端连接，不是实体 Blender 或实体浏览器验证。** 只消费原生服务端拥有的资格与证明，不在浏览器计算位置、重建锚点或写入几何。和 CORE17 Keep Offset、CORE18 Selection to Cursor、现有 Cursor to Active / Shift+S 独立。

- `captureActiveSnapScope` 校验原生 capability、明确的 2–64 个有资格网格对象、已选中活动对象、真实原生五种枢轴及原生变换标志。捕获紧凑完整对象元数据（包括不在渲染上下文中的成员）、实际选中活动对象原点及完整矩阵的原生 f32 位模式。游标是独立保留的约束，不是移动目标。
- 活动锚点仅来自显式选区中的同名真实对象原生行；必须与 active mesh 原生快照一致。活动稳定不移动/不变矩阵，即使别的对象和它重合、原生遍历顺序与浏览器次序不同、已存 native selection 与显式浏览器选区不同。冻结完整原生选择/场景/帧/游标/枢轴和文档/工作区/画布/代际引用。捕获不意味着原生组变换一定有数值运动；最终必须经预检，全部 no-op 不发放可写证明。
- `activeSnapPreflightCommand` / `acceptActiveSnapPreflight` 验证精确 scope、预检版本/序列/证明、所有成员原始位模式、原生真实改变量和锚点本身原点与完整矩阵前后一致。最终变换后的各成员位模式由原生计划提供；JS 不做坐标恢复/计算或假定目标数值精确等于活动锚点。若原生活动锚点自身需归一化有符号零则拒绝，不默默修改锚点。
- `createActiveSnapAuthority` 只接受自己当前专属一次性命令和回执。实际回执必须严格等于已批准的计划、当前版本/代际、原生归档选区和所有成员位、锚点原始位及矩阵、游标位/场景/时间/结构约束，包括未动成员。发出后旧结果不得自动重试。浏览器的 owner 约束不能替代原生证明仓库的代际/nonce/存档失效。
- `activeSnapCancelCommand` 只生成确切旧请求所属合法证明的取消命令；跨 CORE17、CORE18 的请求/证明无效。独立 proof 路径服务端另行接入。未来 App 必须使用现有 Selection to Active 子菜单，确保独占 owner 和 peer modal/预检互斥、请求时重新捕获、状态/画布/代际 ABA 消除；旧的 Cursor to Active、Keep Offset、Selection to Cursor 及 Shift+S 路由不改。
- 纯测试：`node --test --test-concurrency=1 test/modules/snap-to-active/active-snap-ui.test.mjs`。合成原生形状，不是实际 Blender。覆盖2、64、1/65拒绝、全部5 pivots、重合、混合未动、源位模式（包含有符号零及非锚点浮点抵消）、原生活动锚点不同于光标且全矩阵保持、锚点在显式选区中间、归档选区和原生遍历顺序独立、无渲染上下文、跨证明拒绝、锚点/游标/代际过期、取消和回执完整性。真实 App/HTTP/native/物理浏览器验证另行记录。
