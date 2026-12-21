# SYNC-01 独立验收

认领：GitHub #1。源码已进入 work/sync-01-idempotency。只用内存适配器，未接 HTTP、WebSocket 或 Blender worker。

    node --test test/modules/sync-01/command-state.test.mjs

预期：11 项通过。覆盖并发重复与丢 ACK、同 ID 异载荷、旧世代／版本／拓扑、预览不持久化、竞争写入、输入快照、失败回执与容量上限，以及排队饱和后可安全重试、已成功提交但回执无法编码时仅重同步、预览结果无法编码时不消耗手势序号。

调用方负责认证、传输体积限制和会话世代轮换。commit 适配器必须具备事务语义；返回补丁需为 JSON 且不超过 64 KiB，否则提交保持成功且 ACK 标记 resyncRequired。preview 只能写隔离状态，也须返回不超过 64 KiB 的 JSON；不合格的结果返回 APPLY_FAILED，不消耗手势序号、不改持久版本，可以重试同一预览。回执在内存内保存，不承诺跨进程恢复；原生文件的检查点发布与恢复属于 SYNC-02。
