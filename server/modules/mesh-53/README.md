# MESH-53 · 原生重算内侧法线

叶模块只提供 Blender 4.3.2 原生 BMesh 适配，不接公共 worker/UI。
`native_normals_inside()` 需要面域中完整、可见、无自定义法线的闭合壳，
将每个连通壳重算法线并定向为内侧；失败通过 `ValueError` 拒绝，调用方负责
隔离副本、撤销/存档和回执。
