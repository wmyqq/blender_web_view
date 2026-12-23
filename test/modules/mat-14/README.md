# MAT-14 验收：活动材质槽上移／下移

只执行原生活动材质槽的一次相邻移动。面上较旧的原始索引依 Blender 规则重映射，原有逐面绑定、空槽和重复槽的身份、DATA/OBJECT 链接、Material 用户、其它原生属性及选区不变。不允许跨槽跳跃、拖动排序或用求值过的网格作为写目标。

在项目根运行：

    BLENDER_BIN=/path/to/blender node --test --test-concurrency=1 test/modules/mat-14/*.test.mjs

默认从 PATH 查找 Blender；实测基线 Linux Blender 4.3.2，不作为 Windows 或 Blender 5.3.1 的兼容性声明。测试启动独立临时工程及动态本机端口，不需要预先启动服务或设置跳过变量。原生 fixture 还复用 MAT-10 的场景构造辅助。

- Vue：精确原活动槽、方向和修订，拒绝边界、陈旧请求、危险状态和重复提交；只有同对象的权威相邻交换回执才更新界面。
- 原生：混合 DATA/OBJECT、重复/空槽、隐式 0 索引、上下边界、项目限制和保存重开；原始面绑定、UV/属性焦点和 Material 用户不变。
- HTTP：实际相邻上移/下移并回读原档、活动槽及逐面材质；拒绝请求不写，核对原生材料关系、保存重开及逐字节撤销/重做。
