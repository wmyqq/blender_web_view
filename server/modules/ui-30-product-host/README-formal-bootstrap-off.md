# 正式主入口连接：仍关闭的本机 host 预检

本卡不是 UI30 正式功能启用，也不是固定 known fixture TEST-only 的已实测
15/15 HTTP 复用。无新原生执行、V2 route、public capability 或任意原档准入。
旧 UI30 V1 三条 route 保持原协议、认证与取消/所有权行为；新接线只提供
一个明确 disabled 的本机 operator prerequisite 入口。在任何状态下，
UI30 仍无法得到 enabled capability，普通编辑器/其它原生功能应保持原行为。

## 启动和信任边界

- 正式 server/index.mjs 仍显式 broker:null。缺少配置、默认未开启、
  kill-switch、仅开启旧 draft flag、错误配置、scope 不一致、未知 quarantine、
  本机 runtime 失败或 primary identity 失败均不能启用 UI30。
- 仅本机可信 operator 可显式以两项独立 CLI 参数提供自己的私有配置路径
  和审核确定的 SHA-256：--ui30-host-config <operator-private-config>
  --ui30-host-config-sha256 <operator-verified-sha256>。同时需原有 draft
  opt-in 开关且 kill-switch 未启。参数既非环境里的路径/摘要，也非HTTP参数，
  不应在公共运行日志或仓库记录真实值。配置文件和权限、路径规范性仍由
  detached local-runtime leaf 检验。单独 flag 或配置不能获得 actual authority。
- 配置涉及的 primary runtime executable 必须与主 server 当前完整绝对
  Blender binary 路径相同，archiveRoot 必须是当前主服务实际 workspace dir；
  BLEND_SOURCE/import startup 不允许此预检。配置/路径不一致时普通服务照常，
  UI30 fail-closed。没有新 main native RPC，也不推断归档已经获准。
- 合法配置通过原/冷 runtime 完整性以及 durable quarantine 独立预检后，
  也只安装由本模块固定构造的 createDetachedProductHost disabled broker，
  不是配置中的任意代理/上层 callback 返回的 broker。实际 main worker
  ready 后、退出/重启/关闭时同步记录或清除私有主执行身份；该观察绝非
  source qualification/native readiness。未配置时这些 hooks 是无操作。
  身份异常不会影响普通服务，也不能开启 native selection。
- 私有诊断只有无路径、无秘密的固定 phase 标签和 false authority；不接入
  /api/state、其他API、public logs、token 或浏览器。错误对象（包括配置
  文件名、stderr、目录及异常消息）全部不转发。有下一阶段资格前不要发布
  实际本机路径、归档、source audit、临时ID、凭证或真实机器inode。

## 下一次受控实际 formal default-OFF 验收（未执行）

经独立 review 核准且 root 分配唯一 native slot 后，使用此精确源和构建，
官方 Linux5.3.1、fresh isolated synthetic workspace，优先先做普通正式入口
四组（非旧 test index）：
1. 未提供 draft flag、未提供本机配置（默认正常编辑器）。
2. draft flag true，仍无本机配置，不应读取任何本机配置路径。
3. flag true 且明确 operator CLI 配置但摘要/路径/scope 不匹配，预检拒绝，
   普通主服务仍可启动，不泄露配置路径或错误原文。
4. 可另行明确验证合法 synthetic 本机配置、原/冷 runtime 全树、独立真实
   主执行 inode、durable quarantine 清空，但尚无 actual source/native 产品
   资格。即使所有 local prerequisites 成立仍必须保持 disabled readiness；
   未知 quarantine 则拒绝，绝不可启动 isolated stock。

对各组验证已存在3条 UI30 route 返回503（authorised exact请求），不可信
token/origin/method 拒绝、重复键/超过16KiB拒绝；actual /api/state 未增加
capability/泄露本机参数，无 V2 route 或 URL，历史/归档原数据不改。保存
fresh 请求/原始服务退出及回读、原文件 hash/inode、必要的真实主worker与
runtime隔离前后证明。测试 synthetic private config 仅在本地专用目录，
不写生产仓库。不启用任何 fixture/select 动作，也不执行 isolated stock。
普通旧V1/未接线的V2 UI与另外14 proof 行为保持不变。

这些实际检查尚未运行；当前只有源码和纯测试。下一阶段须另设计和审查
固定夹具真实正式 host admission/实际 source raw resource/native broker
qualifications，不能用本机完整性预检当作已认证的 actual 归档/native能力。
在受控 fixture 获独立产品正式入口真实正负验证前，默认关闭。用户其它
工程、Windows或其它Blender build均不由此证明。不得把TEST-only成功的
固定路径/真实archive/进程快照或临时Token写入Git。
