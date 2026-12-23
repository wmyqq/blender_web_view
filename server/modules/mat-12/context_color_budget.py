"""Read-only prototype for consuming original material RGB under one snapshot cap."""
from dataclasses import dataclass

# Active MAT-05 max (V=30k, loops=120k) remains admissible as first object.
CAPS = (30_000, 120_000, 256, 150_000)
# measures faces, native loops, source slots, vertices+loops respectively;
# 3 * loops is an upper bound on triangulated corners.
@dataclass
class ContextColorBudget:
    caps: tuple = CAPS
    used: tuple = (0, 0, 0, 0)

    def try_colors(self, obj, displayed, *, source, read, verified_evaluated=False):
        """None = no payload. Never call the collector on a wrong face domain.

        Source must be selected alongside the actual display geometry.
        Caller prioritizes the active cage, then existing context order, and
        keeps ordinary gray geometry even when material colors are omitted.
        """
        if (obj is None or obj.type != "MESH" or displayed is None or displayed != obj.data
                or obj.mode != "OBJECT" or displayed.is_editmode
                or (source == "ORIGINAL" and (obj.is_evaluated or displayed.is_evaluated))
                or (source == "EVALUATED" and (not verified_evaluated or not obj.is_evaluated))
                or source not in {"ORIGINAL", "EVALUATED"}):
            return None, "domain"
        f = len(displayed.polygons)
        if f == 0:
            return None, "empty"
        loops = len(displayed.loops)
        nslots = len(obj.material_slots)
        if nslots != len(displayed.materials) or nslots > 128:
            return None, "slots"
        needed = (f, loops, nslots, len(displayed.vertices) + loops)
        after = tuple(a+b for a,b in zip(self.used, needed, strict=True))
        if any(a > b for a,b in zip(after, self.caps, strict=True)):
            return None, "budget"
        info = read(obj, face_limit=self.caps[0])
        if not info or info.get("block"):
            return None, "invalid"
        self.used = after
        return info, None
