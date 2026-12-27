# MAT-21 · 原生 Base Color 图像纹理与 CORE 交接

- 任务：[MAT-21 #320](https://github.com/wmyqq/blender_web_view/issues/320)，先依赖已验证的 MAT-18 原始活动 DATA 槽材质；后续 [MAT-20 #314](https://github.com/wmyqq/blender_web_view/issues/314) 处理视口纹理显示、UV、颜色空间、透明度与材质预览布局。
- 当前卡只负责真实 Blender 材质节点的原生读写和本地图像 PNG/JPEG 打包的可移植性。叶模块不修改公共 App、viewport、worker、HTTP/API、启动配置，也不声称浏览器正在显示纹理。下面的 CORE 接线是交接提案，不是现有接口。

## 原生叶模块契约

`server/modules/mat-21/base_color_texture.py` 接收当前原始 Blender 网格对象，不从浏览器接受任意文件路径、URL、网络下载、脚本、任意节点名称或文件读取指令。

| 函数 | 输入 | 结果 |
| --- | --- | --- |
| `inspect_base_color_texture(obj)` | 原始对象 | `{index,fromCount,material,baseColorLinked,texture,editable,block}` 活动原始槽及节点元数据；无可用目标或不支持状态给出拒绝原因 |
| `set_base_color_texture(obj,data)` | 严格 `{index:int,fromCount:int,material:string,filename:string,imageBase64:string}` | 对当前精确目标进行原生图像加载/打包和节点连接或受支持的替换，返回新只读快照 |
| `base_color_texture_bytes(obj)` | 原始对象 | 仅当前有效未静音的直接图像链接和节点中已验证打包的 PNG/JPEG 原字节（MIME 与 Base64）；不读外部未打包路径 |

`texture` 为 null 或受支持的直接图像节点元数据：
~~~json
{
  "nodeName": "Image Texture",
  "imageName": "pattern.png",
  "source": "FILE",
  "packed": true,
  "dimensions": [128, 64],
  "format": "PNG",
  "mime": "image/png",
  "colorSpace": "sRGB",
  "interpolation": "Linear",
  "extension": "REPEAT",
  "projection": "FLAT",
  "packedPath": "//textures/base-color-<content-digest>.png"
}
~~~

示例名称/尺寸/节点选项不是客户端可任意写入字段。filename 通过纯文件名验证后用于 native 图像显示名称；Blender 原生截断/重名后缀以实际 Image.name 回读为准，不能作为持久上传 ID 或任意文件路径。读取以实际原生数据、当前槽为准；不支持或不可安全校验的图像维度/路径返回 null 或明确拒绝；元数据可读的已静音链接并不等于有效着色，原生写入与纹理字节读取均拒绝静音或无效连接，不将外部路径或临时解码路径放入响应。图像原始打包字节与像素解码结果分别验证；文件扩展名、客户端声明 MIME、图像尺寸或节点有连线均不足以单独证明安全/可移植。

### 原生目标与事务保护

- 当前原始对象和 Mesh 可写、本地、单用户，活动槽是已绑定材质的实际 DATA 槽；精确确认槽索引、原始槽数、材质名及实际原生指针。不得对空槽隐式新建/绑定材质，或覆盖 OBJECT 槽、其他槽和其他面材质归属。不得绕过 MAT-01/07/17/18 的原始槽、独占材质及依赖保护。
- 材质为独占本地可写 Material，原生嵌入 Shader node tree 可写，现行直接 Principled BSDF → Material Output Surface 拓扑与活动输出明确，不迁移或改写共享、外部链接、库覆盖、动画/驱动等不安全节点或数据。
- 无 Base Color 链接时，仅新增受支持的 Image Texture 节点，使原生 Color 输出直接链接 Principled Base Color；新节点独立放在树空间旁侧，不改变已有 frame 成员、父节点与活动焦点；Base Color 已是明确且安全的直接图像 Texture 节点时，仅替换这个节点的 image 数据引用；既有 Image 须为单视图静态 FILE 源或节点尚未绑定 Image，不转换生成、序列或多视图等来源；仅允许其 Color→Base Color 唯一外出链接，避免改变任何其他 socket 的图像结果。目标 Base Color 上的程序化/混合/节点组/歧义链接、多个活动输出或不受支持的共享目标等应拒绝；其他与该目标无关的原生节点与链接不因存在而一律限制，也绝不为了导入而拆除或重写。原始 Mesh 即便存在修改器/形态键，也不因单纯存在就被视为此次材质节点编辑必须拒绝（仍须满足所有独占和可写资格）。相同原生已打包字节的重复提交拒绝无变化操作；不以不同显示文件名强制生成重复 Image。
- 保留其他原生节点和连接、所有未修改 shader 参数、材质名称/颜色状态、非目标材质与槽、原生 Mesh/UV/面材质索引、对象选择和元数据。旧图像 ID 不主动删除、改写或从仓库/主目录读入；原生替换严格只改现有节点的 Image 引用，既有 UV/Vector 输入连接和 interpolation/extension/projection 等节点设置须保持；如果替换后失去最后一个用户，Blender 原生保存可能按正常规则不保留 orphan，这不等于现有检查点被覆盖。撤销应恢复独立历史 .blend，不凭孤立 Image ID 复原。
- 图像来源仅接受用户已选定的本地静态 PNG/JPEG 数据，按 REF-01 已验证的严格 Base64、纯文件名、实际格式头与原生 decoder/尺寸保护（最多 12 MiB，最长边 8192 像素，总量最多 32 Mi 像素）进行解析：原生解码使用私有临时文件，不以用户 filename 拼接路径。打包采用原始字节，校验 native PackedFile 大小与字节一致，路径是内容寻址、项目内包含式逻辑相对引用；不把操作系统路径、临时名称写入项目。Base Color 新图像原生 sRGB，不能借本卡修改颜色管理全局配置。
- 成功/失败均清理叶层临时文件；如果加载、原生打包、链接或验证失败，不留下半写入的节点、材质连接、替换图像或临时 Image ID。叶层不负责正式文件保存及历史；CORE 还须在正式写入失败时回滚上一检查点。

## CORE 接线提案（待实现）

现有 `/api/edit` 的 JSON 通用入口限制为 65536 字节，不能为上传图像无差别放开。继续采用 [CORE 状态与操作契约](contracts/state-and-actions.md)、`server/index.mjs` 现有独立 `importBlend` 上传 staging、`enqueue` 版本检查与同源鉴权，不新增第二条写入队列。

1. **读取元数据**：在现有 worker `execute(p)` 加入建议 `read_base_color_texture`，用 `obj_named()` 精确匹配当前视图层原始网格对象。HTTP 建议 `GET /api/base-color-texture?object=<name>&revision=<r>`，只允许本机 Host 与同源令牌，拒绝重复/未知参数，进入现有队列校验当前修订后读取。返回 `{object,revision,...nativeSnapshot}`，不触发外部文件解码/路径解析、不推进 revision。若需为 MAT-20 取得图像，另加受控只读 packed bytes 路径（见下面 MAT-20 边界）。
2. **上传阶段（无项目修改）**：明确用户选中 PNG/JPEG 后，建议专用受权的 binary-only 上传端点（如 `POST /api/base-color-texture/upload`），精确限制本机 Host、同源 Origin、token、声明 Content-Type、长度和请求预算；按实际叶层字节、维度、像素上限实施每项限流。文件由服务在当前私有 MODELER_DATA staging 目录生成随机名，`wx`/0600，流式累计真实大小，不信任 Content-Length 或 filename；校验实际格式和单帧图像。filename 仅作为经验证的纯显示名称，不用于系统路径。返回短期、不可猜测且受当前项目/会话权限控制的一次性上传 ID；绑定当前 revision 与目标 object/slot/count/material；上传成功并非材质已修改。取消、过期、请求中断、服务恢复/重启须清理无主文件；严禁网络抓取、文件路径参数、目录遍历、任意本地路径、symlink 跳转或 data URI 作为文件选择替代。
3. **明确提交**：建议受权 `POST /api/edit` 中的小 JSON 提交上传 ID 而不是客户端路径或大 Base64，例如：

~~~json
{"op":"material_slot_base_color_texture","object":"Cube","revision":3,"data":{"index":0,"fromCount":2,"material":"Mat","uploadId":"<opaque-id>"}}
~~~

在既有 `enqueue()` 中重新校验当前修订、目标槽与对应上传 ID 的授权和元数据，旧 revision/目标改变返回 409；只允许合法、未消费的上传 ID，对象和材质不可由浏览器绕过绑定重定向。服务从获准 staging 文件读取已限定字节并转为叶模块所需严格 `imageBase64`；worker 只接受服务生成的确切 payload，绝不接收客户路径。配合已验证的 RPC frame/请求大小预算，不在日志、错误响应、历史文本或调试信息记录原始图像 Base64、令牌或系统路径。失败/过期/成功时确保 staging 清理与 ID 失效，明确失败后重新选图确认，不盲目重放旧请求。

4. **Worker 正式写入**：在现有 `execute(p)` 新增上述操作，精确解析目标后调用 leaf set，更新视图层，返回权威 `snapshot(ob.name)`（可另含原生结果字段），使用现有 `save(p['output'])` 写入新 .blend；随后由既有 `rpc → save → commit → journal` 提交唯一正式检查点。出错则 `restoreWorker` 原子恢复原先已发布 .blend 并清理失败输出；只有完整源文件和历史清单都发布后才报告成功。成功一次只推进一个 revision/历史条目；撤销/重做沿用既有游标/单调 revision，下载的是已实际提交的原生文件。不得覆盖导入原档和既有历史。
5. **浏览器 CORE UI**：读取当前活动槽真实元数据；仅对明确可写目标展示选择图片操作，确认字段包含对象/活动槽/材质/文件名、是否替换当前安全图像。换对象/槽、打开文件、撤销、修订变化时清理旧选择/上传证明；Esc/取消/无效/过期时不新建节点、Image ID 或历史。若用户在 UI 选择已有图像，它只能按未来明确经验证的原生 ID 合同处理，不能用路径或文件名替代上传证明。成功后重读当前节点状态，不以客户端缩略图假装原生图像已打包。
6. **既有能力不回归**：MAT-07 的纯色编辑 guard 必须继续拒绝已链接 Base Color，不允许残留纯色入口绕过节点纹理；MAT-18 在空槽创建纯色材质依旧与此卡独立。其他槽、同名数据、共享材质、原生导入/下载和存档历史不得意外变化。

## MAT-20 接线边界

- 当前节点编辑只建立真实 Blender 的 Base Color Color 链接和 packed Image；不更改 UV、面角、法线、色彩管理或 Alpha shader 链接。即使外部 PNG 含 alpha，打包字节可保留它，但不能据此声称 Principled Alpha 或视口透明混合已经接线。
- MAT-20 后续需从确实用于显示的原生网格取面/材质/UV 及对应 packed 图像；验证颜色空间、UV 采样、透明度/Alpha 计算、过滤方式与浏览器的真实效果。不要用现有 Solid material diffuseColor 或任意贴图占位冒充 Material Preview。
- 若实现图像读取，只按当前对象/槽/修订和原生明确绑定关系从已验证 PackedFile 返回允许的 PNG/JPEG 原字节、安全 MIME、私有无缓存响应；不把文件路径暴露为通用 GET、远程 URL 或可读任意本地文件的 API。其他材质或未打包外部图像须有独立明确授权/合同，不能自动解析或读取系统资源。

## 验收矩阵

| 层次 | 目标 | 状态 |
| --- | --- | --- |
| 原生节点 | 真实 Blender 目标活动 DATA 单独材质：Base Color 未链接时新增直接图像节点；受控替换仅改节点 image 引用；其他原生节点/链接/参数、槽/面归属/UV/Mesh 和非目标对象保持 | 见独立原生测试实际结果 |
| 原生图像及持久 | 用户选定 PNG/JPEG 的原生加载、颜色空间、尺寸、像素和 packed 原始字节；保存独立 .blend 后移除源素材，再用真实 Blender 重开并原生读取纹理数据与节点连接、不依赖旧暂存路径 | 见独立原生测试实际结果 |
| 拒绝/回滚 | 空槽、非 DATA、共享/外部材质/不可写、危险节点图/多链接、无效及超限字节/格式/路径/槽号；装载/打包/节点连接故障时保留原状态、清理临时 Image ID | 见独立原生测试实际结果 |
| CORE 正式入口 | 真实浏览器选择/取消/断流/旧 revision、无效上传 ID、受限本机源；成功一条历史，拒绝/取消零历史；正式撤销/重做、下载原生 .blend 删除输入图片并重开；MAT-07/18 界限不回归 | 待 CORE 接线、真实浏览器和服务验收 |
| MAT-20 | 浏览器 UV/图像采样/颜色空间/透明度/Alpha 及真实 Blender/浏览器对照 | 由 MAT-20 独立接线和验证；不属于本卡 |

本页不预填验收通过结果，也不声称已实现正式网页或公网部署。

### 独立真实 Blender 验收记录

- Blender 4.3.2，原生独立测试 21 组通过；`node --test test/modules/mat-21/base-color-texture-native.test.mjs` 通过 1/1，零失败/跳过/取消。原生脚本 `test/modules/mat-21/verify_native_base_color_texture.py`。受测叶文件 `server/modules/mat-21/base_color_texture.py` SHA256：`cc103872660eb8a3dafe3ffe6dc233dc7dd14cdc2c5cfe81e7262f5f3efeaa63`。
- 实测本地生成的不对称 PNG/JPEG（非外部素材）；空 Base Color 读取/取消不分配 ID，原生 Color→Principled Base Color 新图像连接，替换保留原 Texture node、Vector links、interpolation/extension/projection，并保留原 Image 数据、其他节点/链接/参数/Alpha fallback、UV、原始 Mesh、材质槽和面归属。真实嵌套 frame 验证旧节点父级/位置/frame 宽高与选择/焦点均保持，新图像节点不属于现有 frame。实际原生 sRGB、尺寸、像素、打包原字节与规范逻辑路径均核对通过；不声称穷举任意 RNA 节点属性或像素级渲染一致。
- 实测路径类/不正确后缀/损坏与非法 Base64、过期目标槽或材质、共享/非 DATA/隐藏/外部链接/真实 Edit Mode、Fake User/节点动画/程序化 Base Color/多个图像输出消费者等拒绝；静音原生图像节点的有效读/写拒绝、生成图像转换拒绝、相同打包字节重复操作拒绝。旧未打包的外部图像仅提供安全元数据、不返回外部路径或 bytes；删除其原始素材后仍可按受支持目标安全替换，旧 Image 数据不被改写。代码同时限制单视图 FILE，真实立体 multiview 文件未单独验收。
- 三类故障注入分别在真实原生新节点分配、连线或现有节点 Image 引用替换后抛错，验证恢复先前节点/引用/焦点并清理新节点及 Image ID。
- 保存真实压缩 .blend 后删除输入 PNG/JPEG，再用真实 Blender 独立重开；原生节点关系、Image PackedFile 原始字节、像素、规范逻辑路径、UV/槽与相关节点设置保持。旧检查点原生重开恢复初始未连接材质，不等于正式 HTTP/browser/history 撤销已接线。MAT-20 的视口纹理显示、浏览器颜色空间/透明度/UV 对照仍需独立验收。
