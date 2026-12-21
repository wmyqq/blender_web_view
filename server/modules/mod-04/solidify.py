"""Checked operations on native Solidify modifiers; no baking or stack reorder."""
import math


_FIELDS = {
    "thickness": "thickness",
    "offset": "offset",
    "rim": "use_rim",
    "showViewport": "show_viewport",
}


def configure_solidify(obj, data):
    if not isinstance(data, dict):
        raise ValueError("实体化参数无效")
    method = data.get("method")
    if method == "add":
        if set(data) != {"method"}:
            raise ValueError("添加实体化使用原生默认值")
        if sum(m.type == "SOLIDIFY" for m in obj.modifiers) >= 3:
            raise ValueError("最多添加三个实体化修改器")
        return obj.modifiers.new("Web Solidify", "SOLIDIFY")
    if method != "update" or set(data) != {"method", "modifier", "settings"}:
        raise ValueError("实体化参数无效")
    target, settings = data["modifier"], data["settings"]
    mod = obj.modifiers.get(target) if isinstance(target, str) else None
    if mod is None or mod.type != "SOLIDIFY":
        raise ValueError("找不到指定的实体化修改器")
    if not isinstance(settings, dict) or not settings or not set(settings) <= _FIELDS.keys():
        raise ValueError("实体化属性无效")
    for key,value in settings.items():
        if key in ("thickness","offset"):
            limit = 1000 if key == "thickness" else 1
            if type(value) not in (int,float) or abs(value)>limit or not math.isfinite(value):
                raise ValueError("厚度须在 ±1000，偏移须在 -1 至 1 之间")
        elif type(value) is not bool:
            raise ValueError("实体化开关须为布尔值")
    if not any(
        not math.isclose(float(getattr(mod,_FIELDS[key])),float(value),rel_tol=1e-7,abs_tol=0)
        for key,value in settings.items()
    ):
        raise ValueError("实体化属性未变化")
    for key,value in settings.items():
        setattr(mod,_FIELDS[key],value)
    return mod
