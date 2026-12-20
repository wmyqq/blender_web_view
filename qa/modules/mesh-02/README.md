# MESH-02 · 网格选择域

阶段一覆盖普通单域切换（不含 Ctrl/Shift 修饰的扩展／收缩切换），不改变模型或保存格式。

- 两个相邻四边面：相邻点转边，完整／部分点或边转面，边转点，面转边／点。原生 History 在跨域切换后清空。
- 隐藏一个角点后，该点、相连两边及涉及该点的面均为隐藏；其余可见点转面只选到仍完整可见的相邻面。
- Chrome 复验：进入编辑模式，单击第一个平面角点，Shift 单击相邻角点。切至边模式得到一条边；重复切同域不丢选区；切回点模式得到两点。Shift 再点一个选中点减到一；补选四点再转面得到一面。全程 R0，前后下载的原生文件逐字节一致。

运行：`BLENDER_BIN=/path/to/blender node --test test/modules/mesh-02/selection-domains.test.mjs`。  
- 活动元素读数对应直接点击历史，不等同于 Blender 的材质活动面缓存。SET/XOR 语义按 [Blender 4.3.2 编辑网格源码](https://github.com/blender/blender/blob/v4.3.2/source/blender/editors/mesh/editmesh_select.cc) 核对：Shift 减掉活动元素后回退到上一个直接点选的剩余元素，切换域或批量选区不伪造历史。Chrome 5.3.1：点 #2→#3→#2、边 #3→#2→#3，直接选择面 #0，再全选清空活动记录，整个序列 R0、前后下载逐字节一致。
- Chrome 隐藏一个角点是既有的写入操作，R0→R1；之后点击原位置不选回，选择全部可见点得三点，转面得到零面，R1 前后下载逐字节相同。

以上不宣称覆盖 Blender 所有键位、拾取或活动面缓存。
