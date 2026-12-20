# SYNC-01 独立验收

认领：GitHub #1。源码已进入 work/sync-01-idempotency。只用内存适配器，未接 HTTP、WebSocket 或 Blender worker。

    node --test test/modules/sync-01/command-state.test.mjs

预期：8 项通过。覆盖并发重复与丢 ACK、同 ID 异载荷、旧世代／版本／拓扑、预览不持久化、竞争写入、输入快照、失败回执与容量上限。

调用方负责认证、传输体积限制和会话世代轮换。commit 适配器必须具备事务语义，并返回可克隆的补丁；preview 只能写隔离状态。回执在内存内保存，不承诺跨进程恢复；原生文件的检查点发布与恢复属于 SYNC-02。
