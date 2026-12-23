# MAT-10 验收：移除未用的活动材质槽

只移除原始未用的活动槽。面仍引用的槽（包括空槽及重复材质槽）拒绝；不会删除 Material、制造新孤儿、隐式迁移旧面材质或改变外观。只允许 Blender 为保持原绑定对更高的原始数字槽索引减一。共享、隐藏、链接、原始异常索引或不明确的隐藏对象材质引用拒绝。

项目根运行：

    BLENDER_BIN=/path/to/blender node --test --test-concurrency=1 test/modules/mat-10/*.test.mjs

默认从 PATH 查找 Blender。基线为 Linux Blender 4.3.2，不作为 Windows 或 5.3.1 兼容性声明。HTTP 使用动态本机端口和独立临时归档；不需要 opt-in 环境变量或常驻服务。

- Vue：确认范围和已保存回复验证，取消/过期不写，确认框不种下回车误提交。
- 原生：中间/首尾槽重映射、保留原始 Material 用户和引用、隐藏绑定及无效输入拒绝；覆盖真实节点、不变原生属性与 4096 Material 边界。
- HTTP：只删除未用活动槽；保存重开、原始逐面绑定/外观与 Material ID 保留、拒绝不写、逐字节撤销/重做。
