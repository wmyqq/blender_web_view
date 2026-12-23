"""Identify a previously evaluated, bounded, direct mesh color source."""
# Only native stacks verified by this card. Do not expand worker geometry
# evaluation or traverse depsgraph instances just to discover colors.
DIRECT_MESH_MODIFIERS = frozenset(("MIRROR", "BEVEL", "ARRAY", "SUBSURF"))
# MAT-19: color-only extension for one active newly verified classic
# modifier on a viewport mesh that was already evaluated by the worker.
# Keep classic stack and geometry admission unchanged; no new mixed stacks.
DIRECT_SINGLE_MODIFIERS = frozenset(("SOLIDIFY", "TRIANGULATE", "EDGE_SPLIT", "WELD"))


def unknown_instance_domain(obj):
    return (obj.instance_type != "NONE" or bool(obj.particle_systems)
            or any(m.show_viewport and m.type in {"NODES", "PARTICLE_SYSTEM"}
                   for m in obj.modifiers))


def evaluated_material_object(original, evaluated, displayed, *, preview=False):
    """Return the exact source for an already verified viewport Mesh, else None."""
    if (preview or original is None or original.type != "MESH" or original.is_evaluated
            or original.mode != "OBJECT" or unknown_instance_domain(original)
            or evaluated is None or not evaluated.is_evaluated
            or evaluated.original != original or evaluated.type != "MESH"
            or evaluated.mode != "OBJECT" or displayed is None or displayed.is_editmode
            or evaluated.data != displayed):
        return None
    # In Blender 4.3.2 evaluated object's data.is_evaluated can be false.
    # Trust its exact owner and data relation, never face count or that flag.
    active = [m.type for m in original.modifiers if m.show_viewport]
    verified_classic = active and all(m in DIRECT_MESH_MODIFIERS for m in active)
    verified_single = len(active) == 1 and active[0] in DIRECT_SINGLE_MODIFIERS
    return evaluated if verified_classic or verified_single else None
