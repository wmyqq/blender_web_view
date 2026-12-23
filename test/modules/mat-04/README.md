# MAT-04 实现：网页编辑模式切原生活动材质槽，不丢选区

## 最小变更

- 继承 MAT02 原生命令 `material_slot_activate {index,fromIndex}`，无新增 mode/选面/编辑意图字段；后台仍是同一个原生 Blender Object 模式 setter，保留已证的 native `ob.mode==="OBJECT"` 与 `mesh.is_editmode===false` 等防共享编辑 Runtime 的守卫。不调用 Blender mode_set、BMesh，也不改变面的 material_index、材质绑定或其它对象。
- 只放开浏览器编辑模式的路径；前端必须是已选单一且独立可写 mesh（现有 `writable`，不能因原生支持 Object-mode 共享 mesh 而绕过），仍满足在线、归档非预览、非相机/局部、未锁定、无 busy/变换/拖放/测量/互斥模态等。Object-mode 原有 MAT02 共享可切资格不受浏览器编辑能力影响。App 把编组的非对话框交互拦截放进响应式 eligibility；点击执行前用已知 Reka open Dialog DOM 状态补覆盖模态（真实 dialog `role="dialog" data-state="open"`，不依赖 stock aria-modal）。保留原生 block 与无槽/单槽/no-op限制。
- 原有行点击 handler，无新 F3、没有确认窗口。scope 除之前 document/epoch/revision/object/活跃 index/行签名外捕捉网页 `geometryMode`、`domain`（名称局部，均不发送）；编辑/物体切换或 v/e/f 域已改的旧点击不自动重定向。成功仍以原生快照更新活动行；pending 锁同步，拒绝或重复不冒出活动高亮。

## 选区与 MAT03 配合

- 现有 MAT02 App `preserveMeshSelection` 与 `preserveUvPickHistory` 两处已列 `material_slot_activate`，正式引入 MAT04 勿删。`accept` 会临时清 `sel` 触发同步历史 watcher，应该调用现有 pure 恢复函数，而不是绕过 watcher 或调用 `setDisplay`（会清选区和切属性标签）。请求成功将发布快照，**响应到达时**捕获最新用户的 edit-v/e/f + 完整ordered IDs/历史，若用户已换域/模式，保持较新状态，不用点击时旧选区覆盖；匹配同 epoch、对象、域和 R+1 的合法历史才恢复。外部 revision 冲突由既有刷新处理，此时不能盲目恢复可能因拓扑改动过时的 IDs。
- 切换后，MAT03 当前槽与命令 scope 立即按原生响应重算，已选面仍在，用户再按 Assign 才会改材质索引；点击槽不能自动 Assign。MAT03 面板提示按真实激活资格（编辑模式允许则点击另一槽，不能时才建议物体模式路径），边/点模式可以切活动槽但不能 Assign。


## 验收

运行 node --test test/modules/mat-04/material-slot-edit.test.mjs。真实 Chrome 选顶面，活动#1→空槽#2仍编辑、1/6原始面选区未动。下载原生只活动变化；再独立点击Assign仅面5指派2。