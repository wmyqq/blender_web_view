# MAT-08 验收：按原生活动材质槽选择面

读取活动槽在原始网格中的可选择面；客户端改变网页选区，不执行原生写入。以原始面材质索引而不是材质名称/指针为准，同一 Material 的不同槽与空槽保持独立。隐藏的面及关联隐藏点、边不返回。

项目根运行：

    BLENDER_BIN=/path/to/blender node --test --test-concurrency=1 test/modules/mat-08/*.test.mjs

默认从 PATH 查找 Blender；基线为 Linux Blender 4.3.2，非 Windows 或 5.3.1 兼容性声明。测试使用临时归档和动态本机端口，不需要跳过开关或常驻服务。

- Vue：测试网页选择/取消选择的并差集、点击顺序，以及旧请求、请求乱序和切换后再切回时的丢弃规则。
- Blender 原生：用原生 FACE 操作交叉核对正常槽；异常原始索引不得因 BMesh 窄化而命中。
- HTTP：精确可见原始面 ID、权限和版本拒绝；读取前后归档、原始选区与材质信息不变。
