# MAT-07 验收：修改独占纯色材质

只修改本地独占 DATA 槽内的同一原生 Material 的不透明视口颜色和 Principled Base Color。拒绝其它槽、复杂/共享材质及过期或 Float32 等价的颜色；槽、面材质索引和原有其它节点属性不变。

项目根运行：

    BLENDER_BIN=/path/to/blender node --test --test-concurrency=1 test/modules/mat-07/*.test.mjs

默认从 PATH 查找 Blender；基线为 Linux Blender 4.3.2，非 Windows 或 5.3.1 兼容性声明。测试使用临时归档和动态本机端口，不需要跳过开关或常驻服务。

- Vue：精确保留原始线性颜色，近似色号未修改、同/旧颜色、取消与 IME 中不写。
- Blender 原生与 HTTP：真实拒绝边界、两处写入原子性、外部引用保护，重开后再次修改；未命中的对象、原始布局和归档保持。
- 跨操作：新建彩色材质 → 分配独立面 → 重启 worker 从归档重新打开 → 修改颜色；核对原生槽索引与三步逐字节撤销/重做。
