# QA-03 · 建模浏览器回放证据与原生回读

基线 `b9a24fd`。QA-03 的正式验收依赖已合并的 UI-03；在依赖未合并时可以编写回放表、在当前主分支做有限的真实浏览器探测。不能把探索性结果、未跑步骤或替代路径写成完整通过。不改产品功能。

## 回放与取证

从仓库根目录检查 `qa/modules/qa-03/plan.json`，并用回放验证器判定一份观察：

```sh
python3 qa/modules/qa-03/verify.py /absolute/path/to/observations.json
node qa/modules/qa-03/evidence-controls.mjs
```

正式回放前从云端 Git 复查当前 `main`、被测提交和 UI-03 的实际合入记录；文档或未合并 PR 不兑现依赖。锁定浏览器版本、客户区大小、DPR、页面布局、合成输入、Blender 版本及会话。逐条用浏览器实际鼠标/键盘操作，按照计划记录焦点、Tab 进入编辑、顶点选择、Ctrl+R 的预览与 Esc、环切确认、镜像、撤销、下载、重开。失败和阻塞要有理由；未运行不得填 pass。键路由不通时仍要保留失败点，不能借用直接的 `POST /api/edit`、脚本修改网格或 CLI 写入来替代 UI 操作。只读状态、确认文件和日志可以支持诊断。

每个宣称通过的步骤应有当步的截图和观察，使用同一个专门的本机回环测试页与合成模型；不录入其他站点、账号、访问令牌或本机项目。截图使用报告目录下的相对文件，并与浏览器记录、视口和执行提交相配；同一张截图不能重复充当正式步骤证据。重放准备产生的合成 PNG 仅测试报告守卫，不是屏幕证据。客户端 Tab、焦点、序号、选区和悬停预览是 UI 状态，不意味着 Blender 存档已经写入。

- **Esc 与预览：** 记录进入预览之前和取消之后的确认版本、已确认 .blend 字节摘要、网格数量和几何摘要。预览必须先确实出现，取消后消失；两检查点的持久版本和原生文件摘要应完全一样，不能只凭预览消失判定成功。
- **环切、镜像、撤销：** 环切确认应只发布一次版本和新拓扑。增加 Mirror 时要观察修改器状态和确认版本，不能把求值后显示网格计数当作基础笼改变。撤销按真实历史行为产生新的可见版本，验证其恢复的几何/修改器而非仅检查按钮。
- **下载与重新打开：** 保存真实浏览器下载的独立 .blend，记录摘要；在新隔离会话用浏览器文件选择操作重新打开，记录来源摘要和新确认文件。逻辑会话标签不是认证令牌。计划区分载入下载作为全新会话起始文件（R0）和在全新会话通过浏览器文件选择导入（R0→R1）；前者不能声称按过 Ctrl+O 或使用过文件选择器。无法下载、无法通过 UI 选择文件或缺少可验证的原生检查点时应报告未验，不能使用后端文件副本作 UI 通过证据。独立 Blender 回读只用来核对数据语义。

## 固定基线的浏览器探索性复测

`browser-replay.mjs` 专门针对本卡开始时的主分支提交，不接受其他 checkout 的结果冒充。若此脚本位于之后的提交，可只将该 QA 脚本复制进固定基线的临时工作树，保持被测应用不变：

```sh
OUT=$(mktemp -d)
git worktree add --detach "$OUT/checkout" b9a24fdd563ace9f31f7adabb7a1fde89103e416
mkdir -p "$OUT/checkout/qa/modules/qa-03"
cp qa/modules/qa-03/browser-replay.mjs "$OUT/checkout/qa/modules/qa-03/"
(
  cd "$OUT/checkout"
  npm ci
  npm run build
  node qa/modules/qa-03/browser-replay.mjs --chrome /absolute/path/to/chrome --blender /absolute/path/to/blender --artifacts "$OUT/replay" --software
)
python3 qa/modules/qa-03/verify.py "$OUT/replay/browser-evidence.json"
```

`$OUT/replay` 必须是新的目录；`--software` 仅在请求 SwiftShader 时使用，并以实际报告的 renderer 为准。脚本在隔离的回环端口和临时 Blender 工作目录启动，使用仓内原生合成夹具。失败时程序可返回非零而产出诊断；保留该产物，不覆写成空报告。该基线 UI-03 尚未合入，即便观察到若干正确步骤，结果仍为探索性。正式复测请以合入后的当时主分支与环境重新校准回放，而不是把基线探索标签改为 full。

## 备用合成输入与原生读回

如果需要一个可自行生成的半边开放条带，下面入口创建 9 顶点、12 边、4 四边面，Z=0，X≥0；保留活动物体、材料槽、逐面角 UV，起始无修改器。它和现有 `qa/core-01/closed-by-mirror-start.blend` 是不同夹具；不能套用另一夹具的屏幕坐标或环切后计数。

```sh
OUT=$(mktemp -d)
"$BLENDER_BIN" --background --factory-startup --disable-autoexec --python-exit-code 1 \\
  --python qa/modules/qa-03/fixture.py -- --output "$OUT/qa03-open-strip.blend"
```

真的通过浏览器保存与重新打开后，保留两份可信合成模型产物，原生检查可单独运行：

```sh
BLENDER_BIN=/absolute/path/to/blender PYTHON_BIN=python3 \\
  node qa/modules/qa-03/native-readback.mjs saved-from-browser.blend reopened-from-browser.blend
```

此工具逐份用 QA-02 捕获与比较原始几何、UV、受支持的修改器和矩阵，核对输入字节及文件元数据未变化。允许两个独立产物字节不同但语义相等；不支持的字段、结构差异或缺失文件均不通过。此读回不能单凭两个文件证明它们来自真实的浏览器交互。

本轮辅助工具实测：在 Blender 4.3.2 下用备用夹具独立生成压缩、未压缩两份原生文件（发行版返回构建哈希 `Unknown`）。文件字节不同、原始 9/12/4 网格及其它已支持范围的语义差异 0，源文件字节与文件状态保持不变。此项只是原生读回正控，**不是**正式浏览器下载/重开结果，也不是 Blender 5.3.1 验收。

## 证据检查器正控

本轮 Node 24.24.0 / Python 3.12.16 运行 14 个合成控制，验证三种不能升级为完整通过的情况（完全形状的合成记录、依赖未合入的探索性记录、非主分支提交），以及遗漏步骤/失败原因、取消变更、截图/物理视口/文档身份、下载与重开来源等失败条件。控制中的 PNG 与文件头是验证器样本，不能作为浏览器动作、真实下载或 `.blend` 文件格式正确的证据。

## UI-03 合入后的正式功能证据

参见[独立原生回读与验收边界](native-acceptance.md)。合并前的 `b9a24fd` 探索回放仍单独保存，不作为正式回放输入。
