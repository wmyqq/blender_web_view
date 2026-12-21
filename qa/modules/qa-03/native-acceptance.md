# QA-03 · 合并 UI-03 后的独立原生回读

正式回放测试了当时的 `origin/main` **`7ce1c75cb70145e86c1eeefecb91c1e0319a49f4`**，通过 Git 祖先关系确认 UI-03 的合入提交 `b46e2846fd048793a6fa5bdb9a6afe84bd826ed1` 在被测提交内；不拿旧基线录屏替代。这里仅复核浏览器运行留存的合成场景和流程报告，不修改应用及夹具。

## 复核命令

在仓库根目录运行：

```sh
E=qa/modules/qa-03/browser-evidence-ui03
python3 qa/modules/qa-03/verify.py "$E/browser-evidence.json"
BLENDER_BIN=/absolute/path/to/blender node qa/modules/qa-03/native-readback.mjs \
  "$E/downloads/model-r3.blend" "$E/reopened/fresh-r1.blend"
```

- **同份下载来源，不要求重新保存文件逐字节相同。** 第一个文件确实由浏览器下载，其摘要与源会话 R3 一致。另一个文件来自隔离的新会话，真实浏览器 Ctrl+O 选择了这份下载，导入只提交一次（R0→R1）。需要同时核对新文档、新会话、源摘要及新确认文件，不能用复制下载文件替代打开。
- **两份文件分别由 Blender 4.3.2 无头回读**（发行版构建哈希 `Unknown`，关闭自动运行脚本）。QA-02 支持范围内语义差异为 0：主对象 `Open_Base` 为 12 顶点、20 边、9 面，没有 Mirror；陪测对象 `Plain_Cutter` 为 8/12/6，也没有修改器。两份独立产物字节不同；读取未改变原始字节、大小、模式、inode、设备及修改/状态变更时间。
- **持久化的 R0 取消与 R1/R2/R3 链路。** 重复 Ctrl+R 保持活跃导引线，不重载、不推进 R0；Esc 后导引线消失，保留的原生 R0 文件摘要未变化。环切 R1 从 8/12/5 到 12/20/9；R2 添加了未应用的 `Web X Mirror`，独立原生抽查 R1→R2 的单一差异为 `Open_Base` 的修改器栈，不是基础笼、UV 或矩阵变化。撤销 R3 指向原始 R1 检查点（字节摘要相同）。仓内合成夹具及两会话种子副本都与固定 Git blob 的 SHA-256 一致。
- **视口焦点诊断。** 输入框真有焦点时，即使指针位于视口也没有触发建模模式切换；视口保有焦点时，指针移到面板不会劫持 Tab。两者均不改变确认版本及存档字节。

## 此次归档的可复核值

| 文件 | 字节 | SHA-256 |
|---|---:|---|
| 原始夹具 `closed-by-mirror-start.blend`（前后相同） | 83,533 | `b2f42af3a40b890f1ca1655d7bc9271a34fe4d78b1c7b7caf801289cc9b7e680` |
| 浏览器下载 `model-r3.blend` | 83,764 | `c2e0da8a2e551359c00650cae1199d25fa7fc7ac60cbcb809726649cbdcd223f` |
| 浏览器导入后的 `fresh-r1.blend` | 84,294 | `c4371071999fbc9b275157b2c3d218d3876629df4a2aa2ff27d7604b2820ade8` |

正式验证器报告 `PASS`、11/11，焦点和重复环切按键两项诊断均通过。以这份真实报告的独立临时副本作反例：分别移除焦点或重复按键诊断均得到 `BLOCKED`；移除一步截图、只改下载文件一个字节、声称 Esc 新增版本、声称重开沿用旧会话均得到 `FAIL`。正式记录的 11 个独立截图文件中有 9 种字节内容：无可见改动的成对检查点允许像素完全相同。

11 项正式功能回放仅覆盖固定合成建模场景，另核对上述键路由诊断。环境为 Headless Chromium 159、SwiftShader 软件 WebGL、1440×900 / DPR 1 及 Blender 4.3.2，不代表 Blender 5.3.1、显卡性能、整套快捷键或原生 UI 像素一致。
