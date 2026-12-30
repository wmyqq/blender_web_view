# CORE-RENDER-01 shared boundary: call the verified native render leaf only.
_RENDER_LEAF_MODULE = None

def _render_frame_native(p):
    global _RENDER_LEAF_MODULE
    frame = p.get('frame')
    require(type(frame) in (int, float) and not isinstance(frame, bool) and math.isfinite(frame) and abs(frame) <= 1048574,
            "渲染帧参数无效")
    scene_name = p.get('scene')
    require(scene_name is None or (isinstance(scene_name, str) and 0 < len(scene_name) <= 256 and '\x00' not in scene_name),
            "渲染场景参数无效")
    leaf = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'modules', 'render-01', 'headless_render.py')
    if not os.path.isfile(leaf):
        raise RuntimeError('RENDER-01 leaf unavailable; merge #724 first')
    if _RENDER_LEAF_MODULE is None:
        import importlib.util
        spec = importlib.util.spec_from_file_location('render_01_headless_render', leaf)
        if spec is None or spec.loader is None:
            raise RuntimeError('RENDER-01 leaf could not be loaded')
        module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)
        _RENDER_LEAF_MODULE = module
    return _RENDER_LEAF_MODULE.render_frame(frame=frame, scene_name=scene_name)

def execute(p):
    if p.get('op') == 'render_frame':
        return _render_frame_native(p)
    return _execute_existing(p)

# CORE-TEST
"""Persistent Blender background worker. All coordinates are Blender object-local."""
import os
import sys

import bpy
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mesh-102"))
try:
    from native_average_normals import apply_average_normals
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mesh-103"))
try:
    from blend_shape import apply_blend_shape
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mesh-101"))
try:
    from screw import apply_screw
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mesh-99"))
try:
    from edge_split import apply_edge_split
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mesh-97"))
try:
    from wireframe import apply_wireframe
finally:
    sys.path.pop(0)
import bmesh
import json
import math
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mesh-106"))
try:
    from native_fill_grid import apply_fill_grid
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mesh-107"))
try:
    from native_flip_normals import apply_flip_normals
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mesh-108"))
try:
    from native_edge_rotate import apply_edge_rotate_native
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mesh-109"))
try:
    from native_seam import apply_seam_native
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mesh-110"))
try:
    from native_sharp import apply_sharp_native
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mesh-95"))
try:
    from intersect_boolean import apply_intersect_boolean
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mesh-94"))
try:
    from native_freestyle_edge import apply_freestyle_edge
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mesh-98"))
try:
    from native_freestyle_face import apply_freestyle_face
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mesh-96"))
try:
    from native_edge_collapse import apply_edge_collapse
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mesh-93"))
try:
    from smooth_laplacian import apply_smooth_laplacian
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mesh-87"))
try:
    from sharpness_by_angle import apply_sharpness_by_angle
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mesh-91"))
try:
    from intersect_faces import apply_intersect_faces
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mesh-92"))
try:
    from native_convex_hull import apply_convex_hull
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mesh-90"))
try:
    from native_fill_holes import apply_fill_holes
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mesh-88"))
try:
    from native_offset_edge_loops import apply_offset_edge_loops
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mesh-86"))
try:
    from unsubdivide import apply_unsubdivide
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mesh-85"))
try:
    from native_edge_slide import apply_edge_slide
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mesh-84"))
try:
    from beautify_faces import apply_beautify_faces
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mesh-83"))
try:
    from connect_vertex_pairs import apply_connect_vertex_pairs
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mesh-82"))
try:
    from vertex_crease import apply_vertex_crease
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "ref-01"))
try:
    from native_reference_image import create_reference_image, update_reference_image, reference_image_state, reference_image_bytes
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "ref-02"))
try:
    from native_reference_viewport import reference_viewport_state, update_reference_viewport
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "ref-03"))
try:
    from native_reference_management import reference_management_state, manage_reference
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "ui-edge-measure"))
try:
    from native_edge_measure import read_edge_measurement
    from native_face_area import read_face_measurement
    from native_edge_angle import read_edge_angle_measurement
    from native_face_angle import read_face_angle_measurement
    from native_element_indices import native_element_indices
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mesh-36"))
try:
    from planarize_faces import planarize_faces_block, apply_planarize_faces
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mesh-29"))
try:
    from shortest_path import native_shortest_path
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mesh-31"))
try:
    from shrink_fatten import shrink_fatten_state, apply_shrink_fatten
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mesh-33"))
try:
    from to_sphere import to_sphere
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mesh-32"))
try:
    from native_bisect import bisect_block, apply_bisect
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mesh-27"))
try:
    from individual_extrude import individual_extrude_block, apply_individual_extrude, local_id as origin_local_id
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mesh-43"))
try:
    from native_collapse import collapse_block, apply_collapse, preview_collapse
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "core-object-delete"))
try:
    from object_delete import apply_object_delete, preflight_object_delete
    from material_preserve import (preflight_preserve_material, apply_preserve_material,
                                   verify_preserved_archive)
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mesh-44"))
try:
    from native_delete_loop import loop_state, apply_delete_loop, preview_delete_loop
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mesh-45"))
try:
    from native_subdivide_wire import subdivide_wire_state, apply_subdivide_wire, preview_subdivide_wire
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mesh-48"))
try:
    from native_tris_to_quads import tris_to_quads_state, preview_tris_to_quads, apply_tris_to_quads
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mesh-49"))
try:
    from native_bridge_edge_loops import bridge_edge_loops_state, apply_bridge_edge_loops, preview_bridge_edge_loops
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mesh-47"))
try:
    from native_subdivide_mesh import subdivide_mesh_state, apply_subdivide_mesh, preview_subdivide_mesh
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mesh-46"))
try:
    from native_extrude_vertex import extrude_vertex_state, apply_extrude_vertex, preview_extrude_vertex
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mesh-42"))
try:
    from native_outset import outset_state, apply_outset
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mesh-40"))
try:
    from solidify_faces import solidify_block, apply_solidify
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mesh-39"))
try:
    from degenerate_dissolve import degenerate_dissolve_state, apply_degenerate_dissolve
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mesh-37"))
try:
    from split_nonplanar import block as split_nonplanar_block, apply as apply_split_nonplanar
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mesh-28"))
try:
    from individual_inset import individual_inset_block, apply_individual_inset
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mesh-35"))
try:
    from extrude_normals import extrude_normals_state, apply_extrude_normals
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mesh-38"))
try:
    from delete_loose import delete_loose_block, apply_delete_loose
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mesh-41"))
try:
    from spin_wire import spin_wire_block, apply_spin_wire
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mesh-26"))
try:
    from vertex_bevel import vertex_bevel_block, apply_vertex_bevel
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mesh-25"))
try:
    from grid_fill import grid_fill_block, apply_grid_fill
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "core-11"))
try:
    from mesh_write_diagnostic import mesh_write_block
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mesh-23"))
try:
    from proportional_move import proportional_move_block, proportional_preview, proportional_move
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mesh-snap-cursor"))
try:
    from edit_cursor_snap import edit_cursor_snap_block, apply_edit_cursor_snap, cursor_rotation_signature, grid_vertex_witness, protected_signature as origin_mesh_signature
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mesh-select-nonmanifold"))
try:
    from native_nonmanifold import native_select_nonmanifold, native_select_loose, native_select_interior, native_select_by_sides, native_select_similar_length, native_select_similar_area, native_select_similar_direction, native_select_similar_edge_faces, native_select_similar_perimeter, native_select_similar_normal, native_select_similar_material, native_select_similar_face_sides, native_select_similar_vertex_edges, native_select_similar_vertex_faces, native_select_similar_vertex_normal, native_select_similar_edge_seam, native_select_similar_edge_sharpness, native_select_similar_face_smooth, native_select_similar_coplanar, native_select_similar_edge_angle, native_select_similar_edge_crease, native_select_similar_edge_bevel, native_select_similar_vertex_crease, native_select_similar_vertex_groups, native_select_similar_edge_freestyle, native_select_similar_face_freestyle, native_select_similar_face_regions, native_freestyle_available
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mesh-21"))
try:
    from knife_segment import knife_block, apply_knife_request
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mesh-22"))
try:
    from knife_path import apply_knife_path_request
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mesh-24"))
try:
    from folded_knife_path import apply_knife_folded_path_request
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mat-08"))
try:
    from material_slot_faces import material_slot_faces_block, material_slot_face_ids
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mat-07"))
try:
    from material_slot_color import material_slot_color_block, color_material_slot
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mat-06"))
try:
    from material_slot_create import material_slot_create_block, create_material_slot
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mat-11"))
try:
    from material_slot_rename import material_slot_rename_block, rename_material_slot
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mat-10"))
try:
    from material_slot_remove import material_slot_remove_block, remove_material_slot
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mat-09"))
try:
    from material_slot_attach import material_slot_attach_block, material_library_entries, attach_material_slot
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mat-05"))
try:
    from material_display import original_material_colors, material_display_block, exact_mesh_material_colors
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mat-12"))
try:
    from context_color_budget import ContextColorBudget
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mat-13"))
try:
    from evaluated_material_display import evaluated_material_object, unknown_instance_domain
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mat-03"))
try:
    from material_slot_assign import material_slot_assign_block, assign_material_slot
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mat-14"))
try:
    from material_slot_move import material_slot_move_block, move_material_slot
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mat-15"))
try:
    from material_slot_link_mode import material_slot_link_mode_block, set_material_slot_link_mode
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mat-17"))
try:
    from material_slot_bind import bind_material_library_entries, material_slot_bind_block, bind_material_slot
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mat-18"))
try:
    from material_slot_create_bind import material_slot_create_bind_block, create_bind_material_slot
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mat-16"))
try:
    from material_slot_empty_add import material_slot_empty_add_block, add_empty_material_slot
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mat-02"))
try:
    from material_slot_activate import material_slot_activate_block, activate_material_slot
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mat-01"))
try:
    from material_slots import material_slot_state
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "uv-09"))
try:
    from uv_reset import uv_reset_block, reset_uv_faces
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "uv-08"))
try:
    from uv_pin import uv_pin_block, pin_uv_corners
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "uv-07"))
try:
    from uv_rename import uv_rename_block, rename_uv_layer
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "uv-06"))
try:
    from uv_average import uv_average_block, average_uv_islands
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "uv-05"))
try:
    from uv_pack import uv_pack_block, pack_uv_islands
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "uv-04"))
try:
    from uv_activate import uv_activate_block, activate_uv_layer, uv_layer_roles
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "uv-03"))
try:
    from uv_create import uv_create_block, create_uv_layer
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "uv-02"))
try:
    from uv_unwrap import uv_unwrap_block, unwrap_selected_faces
    import uv_unwrap as uv_tools
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "uv-11"))
try:
    from smart_project import smart_project, smart_project_block
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "uv-12"))
try:
    from native_projections import native_projection, native_projection_block
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "uv-13"))
try:
    from lightmap_pack import lightmap_pack, lightmap_pack_block
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "uv-14"))
try:
    from follow_active_quads import follow_active_quads, follow_active_quads_block
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "uv-15"))
try:
    from project_from_view import project_from_view, project_from_view_block
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "uv-16"))
try:
    from uv_transform import uv_transform_selected, uv_transform_block
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "uv-01"))
try:
    from uv_read import uv_metadata, read_uv_layout
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mod_03"))
try:
    from mirror_stack import array_signature, bounded_selected_pair, read_mirror_only
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mod-04"))
try:
    from solidify import configure_solidify
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mod-15"))
try:
    from bevel_profile import configure_bevel as configure_bevel_base, validate_bevel_profile
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mod-17"))
try:
    from bevel_vgroup import configure_bevel_vgroup
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mod-06"))
try:
    from array_modifier import MAX_COUNT as ARRAY_MAX_COUNT, configure_array, array_preview_block
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mod-07"))
try:
    from subdivision import (MAX_LEVELS as SUBDIVISION_MAX_LEVELS, configure_subdivision,
                             subdivision_preview_block, subdivided_upper_bound)
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mod-08"))
try:
    from triangulate import configure_triangulate, triangulate_preview_block
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mod-09"))
try:
    from ordered_preview import mixed_array_subsurf_preview
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mod-16"))
try:
    from reorder_stack import modifier_reorder_block, reorder_modifier
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mod-10"))
try:
    from weld_modifier import configure_weld, weld_preview_block
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mod-12"))
try:
    from planar_decimate import configure_planar_decimate, planar_decimate_preview_block
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mod-11"))
# ``mesh-99`` and ``mod-11`` intentionally share the historical module name
# ``edge_split``.  The former is already imported above for the edit-mesh
# operator, so clear Python's name cache before loading the modifier helper.
sys.modules.pop("edge_split", None)
try:
    from edge_split import configure_edge_split, edge_split_preview_block
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "core-07"))
try:
    from import_diagnostics import unpacked_relative_images
finally:
    sys.path.pop(0)
from mathutils import Matrix, Vector, Quaternion

# Module ownership directories use hyphens and are not Python packages.
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mod-01"))
try:
    from mirror_clipping import capture_planes as clip_planes, clip_coordinate as mirror_clip
finally:
    sys.path.pop(0)

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mod-02"))
try:
    from boolean_operands import require_nonempty_operand
finally:
    sys.path.pop(0)

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mesh-07"))
try:
    from limited_dissolve import dissolve_faces as limited_dissolve_faces
finally:
    sys.path.pop(0)

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mesh-08"))
try:
    from dissolve_vertices import dissolve_vertices
finally:
    sys.path.pop(0)

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mesh-09"))
try:
    from connect_vertex_path import connect_vertex_path
finally:
    sys.path.pop(0)

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mesh-10"))
try:
    from limited_dissolve_preview import preview_limited_dissolve
finally:
    sys.path.pop(0)

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mesh-20"))
try:
    from vertex_groups import vertex_group_state, configure_vertex_group
finally:
    sys.path.pop(0)

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "key-01"))
try:
    from shape_keys import inspect_shape_keys, create_shape_key, rename_shape_key
finally:
    sys.path.pop(0)

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "key-02"))
try:
    from shape_parameters import inspect_shape_parameters, update_shape_key_parameters, evaluate_shape_keys, preview_shape_key_parameters
finally:
    sys.path.pop(0)

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "key-03"))
try:
    from shape_vertices import inspect_shape_key_vertices, update_shape_key_vertices, preview_shape_key_vertices
finally:
    sys.path.pop(0)

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mat-20"))
try:
    from material_textures import material_texture_snapshot, material_texture_bytes
finally:
    sys.path.pop(0)

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mat-24"))
try:
    from image_color_space import inspect_image_color_space, set_image_color_space
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mat-23"))
try:
    from image_extension import inspect_image_extension, set_image_extension
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mat-22"))
try:
    from image_interpolation import inspect_image_interpolation, set_image_interpolation
finally:
    sys.path.pop(0)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mat-21"))
try:
    from base_color_texture import inspect_base_color_texture, set_base_color_texture, base_color_texture_bytes, _ref as mat21_still
finally:
    sys.path.pop(0)

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mesh-19"))
try:
    from bevel_weight import set_bevel_weight
finally:
    sys.path.pop(0)

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mesh-18"))
try:
    from edge_seam import set_edge_seam, capture_seam53, verify_seam53
finally:
    sys.path.pop(0)

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mesh-17"))
try:
    from edge_sharp import set_edge_sharp
finally:
    sys.path.pop(0)

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mesh-16"))
try:
    from face_shading import set_face_shading
finally:
    sys.path.pop(0)

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mesh-15"))
try:
    from edge_crease import set_edge_crease
finally:
    sys.path.pop(0)

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mesh-14"))
try:
    from smooth_vertices import smooth_visible_vertices
finally:
    sys.path.pop(0)

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mesh-13"))
try:
    from poke_faces import poke_visible_faces
finally:
    sys.path.pop(0)

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mesh-30"))
try:
    from checker_deselect import checker_deselect
finally:
    sys.path.pop(0)

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mesh-12"))
try:
    from rotate_edge import rotate_visible_edge
finally:
    sys.path.pop(0)

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "mesh-11"))
try:
    from symmetrize import symmetrize_faces
finally:
    sys.path.pop(0)

LIMIT = 30000
def require(ok, message):
    if not ok:
        raise ValueError(message)

def coords(raw):
    require(isinstance(raw, list) and len(raw) == 3 and all(
        type(x) in (int, float) and math.isfinite(x) and abs(x) <= 10000 for x in raw
    ), "坐标必须在 ±10000 以内")
    return Vector(raw)

def pick(items, ids, lo=1, hi=LIMIT):
    require(isinstance(ids, list) and lo <= len(ids) <= hi and
            all(type(x) is int and 0 <= x < len(items) for x in ids) and
            len(ids) == len(set(ids)), "选择已失效，或选择数量不正确")
    chosen=[items[i] for i in ids]
    require(not any(el.hide for el in chosen),'选择包含已隐藏元素，未修改网格')
    return chosen

def obj_named(name):
    ob = bpy.context.view_layer.objects.get(name)
    require(ob is not None and ob.type == 'MESH', "找不到网格对象")
    return ob

def editable(ob):
    # A local Object may own a Mesh library override. Blender reports that
    # Mesh as editable and its geometry can change in memory, but the native
    # override resync on open restores reference geometry. Keep this source
    # cage read-only, just like linked geometry, instead of committing a
    # checkpoint whose acknowledged edit disappears on reopen.
    return (ob.library is None and ob.data.library is None and ob.data.users == 1
            and not ob.data.shape_keys and not ob.override_library
            and not ob.data.override_library)

def tris_to_quads_in_source_context(callback, ob, data):
    # M48's independently authored scratch scene overrides scene/view_layer,
    # but Blender 4.3.2 background context.selected_objects can still refer
    # to the original selected objects. That makes a selected .blend fail
    # before native Edit Mode (object not in scratch ViewLayer). Isolate the
    # CORE source selection before entering the authored operation, then
    # restore precisely the source layer's selection and active object.
    # Mesh element flags and geometry are never changed by this adapter.
    context=bpy.context
    scene,layer=context.scene,context.view_layer
    require(context.mode=='OBJECT' and ob.mode=='OBJECT',"需要原始物体模式")
    active=layer.objects.active
    selected=tuple(o for o in layer.objects if o.select_get(view_layer=layer))
    selected_ids={o.as_pointer() for o in selected}
    context_selected=tuple(context.selected_objects)
    select_mode=tuple(scene.tool_settings.mesh_select_mode)
    selectable=ob in context.selectable_objects
    try:
        for other in selected:
            other.select_set(False,view_layer=layer)
        layer.objects.active=None
        layer.update()
        require(not tuple(context.selected_objects),"无法隔离源场景原生对象选区")
        return callback(ob,data,editable=editable,selectable=selectable,limit=LIMIT)
    finally:
        # If native code cannot leave its scratch/EDIT context safely, its
        # caller restores the committed archive instead of reporting success.
        require(context.scene==scene and context.view_layer==layer and context.mode=='OBJECT',
                "原生四边化未恢复源场景或物体模式")
        for other in layer.objects:
            if other.select_get(view_layer=layer) and other.as_pointer() not in selected_ids:
                other.select_set(False,view_layer=layer)
        for other in selected:
            if not other.select_get(view_layer=layer):
                other.select_set(True,view_layer=layer)
        layer.objects.active=active
        layer.update()
        require(layer.objects.active==active and
                {o.as_pointer() for o in layer.objects if o.select_get(view_layer=layer)}==selected_ids and
                tuple(context.selected_objects)==context_selected and tuple(scene.tool_settings.mesh_select_mode)==select_mode,
                "原生四边化未恢复源场景对象选择或工具模式")

def native_select_region(ob,data):
    require(editable(ob) and ob.visible_get(),"无法在隐藏或只读网格中扩展选区")
    require(max(sizes(ob.data))<=LIMIT and len(ob.data.loops)<=LIMIT*4,"网格超过选区上限")
    modes={'v':(True,False,False),'e':(False,True,False),'f':(False,False,True)}
    require(isinstance(data,dict),"选区扩展参数无效")
    mode,kind=data.get('mode'),data.get('kind')
    require(isinstance(mode,str) and mode in modes and kind in ('MORE','LESS','SHARP','MIRROR'),"选区扩展参数无效")
    raw=(ob.data.vertices,ob.data.edges,ob.data.polygons)['vef'.index(mode)]
    if kind=='MIRROR':
        axes=data.get('axes',['X'])
        extend=data.get('extend',False)
        require(isinstance(axes,list) and 1<=len(axes)<=3 and
                all(isinstance(axis,str) and axis in ('X','Y','Z') for axis in axes) and len(set(axes))==len(axes),
                "镜像选择须指定不重复的局部 X、Y 或 Z 轴")
        require(type(extend) is bool,"保留原选区必须是布尔值")
    if kind=='SHARP':
        require(mode=='e', "锐边选择需要边模式")
        angle=data.get('angle',30)
        require(type(angle) in (int,float) and 0.01 <= angle <= 180,
                "锐边阈值必须是 0.01° 到 180° 的数字")
        seeds=[el.index for el in pick(raw,data.get('ids'),lo=0)]
    else:
        seeds=[el.index for el in pick(raw,data.get('ids'))]
    # Call the actual Blender edit operator on an isolated scene and mesh.
    # No original object, selection, tool setting or mesh enters Edit Mode.
    context=bpy.context
    scratch=None
    mesh=None
    probe=None
    try:
        scratch=bpy.data.scenes.new("Web Selection Scratch")
        mesh=ob.data.copy()
        probe=bpy.data.objects.new("Web Selection Scratch",mesh)
        scratch.collection.objects.link(probe)
        layer=scratch.view_layers[0]
        layer.objects.active=probe
        probe.select_set(True,view_layer=layer)
        scratch.tool_settings.mesh_select_mode=modes[mode]
        with context.temp_override(scene=scratch,view_layer=layer,active_object=probe,object=probe):
            require('FINISHED' in bpy.ops.object.mode_set(mode='EDIT'),"无法创建只读选区检查")
            try:
                bm=bmesh.from_edit_mesh(mesh)
                groups=(bm.verts,bm.edges,bm.faces)
                for group in groups:
                    group.ensure_lookup_table()
                    group.index_update()
                for group in reversed(groups):
                    for elem in group:
                        elem.select=False
                candidates=groups['vef'.index(mode)]
                for seed in seeds:
                    require(not candidates[seed].hide,"选区的元素已隐藏")
                    candidates[seed].select_set(True)
                bm.select_flush_mode()
                with context.temp_override(edit_object=probe):
                    if kind=='SHARP':
                        result=bpy.ops.mesh.edges_select_sharp(sharpness=math.radians(angle))
                    elif kind=='MIRROR':
                        result=bpy.ops.mesh.select_mirror(axis=set(axes),extend=extend)
                    else:
                        operator=bpy.ops.mesh.select_more if kind=='MORE' else bpy.ops.mesh.select_less
                        result=operator(use_face_step=True)
                    require('FINISHED' in result,"Blender 未能计算选区")
                indices=[elem.index for elem in candidates if elem.select and not elem.hide]
            finally:
                if probe.mode=='EDIT':
                    bpy.ops.object.mode_set(mode='OBJECT')
        return {'object':ob.name,'mode':mode,'kind':kind,'ids':indices}
    finally:
        if probe is not None:
            bpy.data.objects.remove(probe,do_unlink=True)
        if mesh is not None:
            bpy.data.meshes.remove(mesh)
        if scratch is not None:
            bpy.data.scenes.remove(scratch)

def editable_render_visibility(ob):
    return ob.type=='MESH' and editable(ob) and ob.animation_data is None and not ob.is_property_readonly('hide_render')

def mirror_settings(mod):
    return {"axes":list(mod.use_axis),"bisect":list(mod.use_bisect_axis),"flip":list(mod.use_bisect_flip_axis),
            "clipping":bool(mod.use_clip),"merge":bool(mod.use_mirror_merge),"mergeDistance":mod.merge_threshold,
            "bisectDistance":mod.bisect_threshold,"mirrorObject":mod.mirror_object.name if mod.mirror_object else None}

def bool_triplet(raw):
    require(isinstance(raw,list) and len(raw)==3 and all(type(v) is bool for v in raw),"镜像轴选项格式错误")
    return tuple(raw)

def distance(raw):
    require(type(raw) in (int,float) and math.isfinite(raw) and 0 <= raw <= 100,"镜像容差必须在 0–100 之间")
    return raw

def mesh_transform_coords(ob, picked, mode, data):
    vertices = set(picked) if mode=='v' else {v for el in picked for v in el.verts}
    require(bool(vertices) and not any(v.hide for v in vertices),"不能变换隐藏顶点")
    matrix=ob.matrix_world
    require(abs(matrix.to_3x3().determinant()) > 1e-10,"对象变换不可逆")
    inv=matrix.inverted()
    kind,axis=data.get('kind'),data.get('axis')
    basis={'X':(1,0,0),'Y':(0,1,0),'Z':(0,0,1)}
    space=data.get('space','GLOBAL')
    require(isinstance(space,str) and space in ('GLOBAL','LOCAL'), "无效的变换坐标空间")
    local_axis=None
    if space=='LOCAL':
        require(isinstance(axis,str) and axis in basis,"局部变换必须指定 X、Y 或 Z")
        linear=matrix.to_3x3()
        axes=[linear.col[i].normalized() for i in range(3)]
        require(all(abs(axes[i].dot(axes[j]))<=1e-6 for i in range(3) for j in range(i+1,3)),
                "局部轴不可用：对象矩阵存在剪切")
        local_axis=axes['XYZ'.index(axis)]
    if kind=='rotate':
        angle=numeric(data.get('value'),-36000,36000)
        require(abs(angle%360)>1e-8,"旋转没有变化")
        direct=local_axis if space=='LOCAL' else coords(list(basis[axis])) if isinstance(axis,str) and axis in basis else coords(axis)
        require(abs(direct.length-1)<1e-4,"旋转轴必须是单位向量")
        change=Matrix.Rotation(math.radians(angle),3,direct.normalized())
    elif kind=='scale':
        factor=numeric(data.get('value'),-1000,1000)
        require(abs(factor-1)>1e-8,"缩放没有变化")
        require(isinstance(axis,str) and axis in ('X','Y','Z','ALL'),"缩放轴必须是 X、Y、Z 或全轴")
        if space=='LOCAL':
            # Scale the component parallel to the signed world-space local axis.
            change=Matrix([[float(i==j)+(factor-1)*local_axis[i]*local_axis[j]
                            for j in range(3)] for i in range(3)])
        else:
            change=Matrix.Diagonal(Vector([factor if axis in ('ALL',a) else 1 for a in 'XYZ']))
    else:
        raise ValueError("只支持旋转或缩放")
    # Average unique world-space vertices, even when selected edges/faces share vertices.
    world={v:matrix @ v.co for v in sorted(vertices,key=lambda v:v.index)}
    pivot_mode=data.get('pivot','MEDIAN_POINT')
    require(isinstance(pivot_mode,str) and pivot_mode in {'MEDIAN_POINT','CURSOR'},"不支持的变换枢轴")
    if pivot_mode=='CURSOR':
        pivot=coords(list(bpy.context.scene.cursor.location))
    else:
        pivot=sum(world.values(),Vector((0,0,0)))/len(world)
    planes=clip_planes(ob)
    moved={v:coords(list(mirror_clip(v.co,inv @ (pivot+change @ (q-pivot)),planes))) for v,q in world.items()}
    require(any((v.co-pos).length_squared>1e-12 for v,pos in moved.items()),"网格没有位移，未生成存档")
    return moved

def inset_single_face(bm, face, thickness):
    # Use local-space even offset. Reject inputs for which a single planar
    # inward polygon cannot bound the result (including overshooting).
    require(not any(v.hide for v in face.verts) and not any(e.hide for e in face.edges),
            "内插不能修改隐藏元素")
    face.normal_update()
    normal=face.normal.copy()
    corners=[v.co.copy() for v in face.verts]
    require(3<=len(corners)<=128 and normal.length_squared>.99,"只支持非退化的凸平面")
    scale=max((p-corners[0]).length for p in corners)
    tol=max(1e-7,scale*2e-6)
    require(thickness>tol and all(abs((p-corners[0]).dot(normal))<=tol for p in corners),
            "厚度太小或选中面不平")
    sides=[]
    for i,a in enumerate(corners):
        j=(i+1)%len(corners)
        direction=corners[j]-a
        require(direction.length>tol,"选中面包含退化边")
        inward=normal.cross(direction.normalized())
        require(all((p-a).dot(inward)>tol for k,p in enumerate(corners) if k not in (i,j)),
                "内插首版只支持严格凸面")
        sides.append((a,inward))
    result=bmesh.ops.inset_individual(bm,faces=[face],thickness=thickness,depth=0.0,
                                      use_even_offset=True,use_interpolate=True)
    ring=result.get('faces',[])
    require(face.is_valid and len(face.verts)==len(corners) and len(ring)==len(corners),
            "未生成完整内插圈")
    require(all((v.co-a).dot(inward)>=thickness-tol for v in face.verts for a,inward in sides),
            "内插厚度超出这个面的可用范围")
    inner=[v.co for v in face.verts]
    require(all((inner[(i+1)%len(inner)]-p).length>tol for i,p in enumerate(inner)) and
            face.calc_area()>tol*tol and all(f.calc_area()>tol*tol for f in ring),
            "内插过大，会生成退化面")
    return face

def inset_connected_region(bm, faces, thickness):
    vertices={v for f in faces for v in f.verts}
    require(3<=len(vertices)<=512 and sum(len(f.verts) for f in faces)<=1024 and
            not any(v.hide for v in vertices), "区域包含隐藏顶点或顶点过多")
    bm.normal_update()
    normal=faces[0].normal.copy()
    origin=faces[0].verts[0].co.copy()
    tol=max(1e-7,max((v.co-origin).length for v in vertices)*2e-6)
    require(normal.length_squared>.99 and all(f.normal.dot(normal)>.99999 for f in faces),
            "区域面必须共平面且绕序一致")
    require(thickness>tol and all(abs((v.co-origin).dot(normal))<=tol for v in vertices),
            "区域不共平面或厚度太小")

    def sides_of(f):
        sides=[]
        for loop in f.loops:
            va,vb=loop.vert,loop.link_loop_next.vert
            a=va.co.copy()
            delta=vb.co-a
            require(delta.length>tol,"区域含退化边")
            inward=normal.cross(delta.normalized())
            require(all((v.co-a).dot(inward)>tol for v in f.verts if v not in (va,vb)),
                    "区域子面必须严格凸")
            sides.append((loop.edge,va,vb,a,inward))
        return sides

    owners={}
    fans={v:{} for v in vertices}
    adj=[set() for _ in faces]
    for i,f in enumerate(faces):
        for v in f.verts:
            fans[v][i]=set()
        for edge,va,vb,a,inward in sides_of(f):
            require(not edge.hide and len(edge.link_faces)<=2, "区域包含隐藏或非流形边")
            owners.setdefault(edge,[]).append((i,va,vb,a,inward))

    def reachable(graph,root):
        seen={root}
        pending=[root]
        while pending:
            for nxt in graph[pending.pop()]:
                if nxt not in seen:
                    seen.add(nxt)
                    pending.append(nxt)
        return seen

    outer={}
    incoming=set()
    seams=[]
    for entries in owners.values():
        i,va,vb,a,inward=entries[0]
        if len(entries)==1:
            require(va not in outer and vb not in incoming,"区域边界存在分叉")
            outer[va]=(vb,a,inward)
            incoming.add(vb)
        else:
            require(len(entries)==2 and entries[1][1:3]==(vb,va),"共享边绕序不一致")
            j=entries[1][0]
            adj[i].add(j)
            adj[j].add(i)
            seams.append((i,j))
            for v in (va,vb):
                fans[v][i].add(j)
                fans[v][j].add(i)

    require(len(reachable(adj,0))==len(faces),"区域必须由共边相邻面连成一片")
    require(len(outer)>=3 and incoming==outer.keys() and len(vertices)-len(owners)+len(faces)==1,
            "区域必须只有一圈外边界，不可有孔")
    k=start=next(iter(outer))
    loop=set()
    signed=0.0
    while k not in loop:
        loop.add(k)
        nxt,_,_=outer[k]
        signed+=(k.co-origin).cross(nxt.co-origin).dot(normal)*.5
        k=nxt
    require(k==start and len(loop)==len(outer),"区域必须只有一圈外边界，不可有孔")
    # Each selected vertex must be a single topological fan. At an interior
    # vertex all attached edges must be selected; otherwise inset can drag
    # unrelated loose or vertex-connected geometry without previewing it.
    for v,fan in fans.items():
        interior=v not in outer
        n=len(fan)
        require(len(reachable(fan,next(iter(fan))))==n and
                sum(map(len,fan.values()))==2*(n if interior else n-1),
                "区域顶点不是单一连续网格扇")
        if interior:
            require(all(e in owners for e in v.link_edges),"区域内点连接了未选中的几何")
    require(len(seams)==len(set(seams)),"两个区域子面共用多条边")
    outer_sides=[(a,d) for _,a,d in outer.values()]
    require(all((v.co-a).dot(inward)>=-tol for a,inward in outer_sides for v in vertices),
            "区域外边界必须为凸形")
    total=sum(f.calc_area() for f in faces)
    area_tol=max(tol*tol,total*1e-5)
    require(signed>tol*tol and abs(signed-total)<=area_tol, "区域面重叠或面积不一致")

    counts=[len(f.verts) for f in faces]
    ring=bmesh.ops.inset_region(bm,faces=faces,use_boundary=True,use_even_offset=True,
                               use_interpolate=True,thickness=thickness,depth=0)['faces']
    require(len(ring)==len(outer) and all(f.is_valid and len(f.verts)==n for f,n in zip(faces,counts)),
            "区域未生成完整内插圈")
    inner_owners={}
    for i,f in enumerate(faces):
        for e in f.edges:
            inner_owners.setdefault(e,[]).append(i)
    require(sorted(tuple(ids) for ids in inner_owners.values() if len(ids)>1)==sorted(seams),
            "区域内侧共享边改变")
    inner={v for f in faces for v in f.verts}
    require(all((v.co-a).dot(inward)>=thickness-tol for v in inner for a,inward in outer_sides),
            "内插厚度超出这个区域的可用范围")
    for f in [*faces,*ring]:
        f.normal_update()
        require(f.normal.dot(normal)>.9999 and f.calc_area()>tol*tol and
                all(e.calc_length()>tol for e in f.edges), "区域内插过大，会生成退化或翻转面")
    for f in faces:
        sides_of(f)
    require(abs(sum(f.calc_area() for f in [*faces,*ring])-total)<=area_tol, "区域内插面积不一致")
    return faces


def simple_planar_loop(points):
    """Return unsigned area for a simple nearly planar loop, or raise ValueError."""
    if not 3 <= len(points) <= 128:
        raise ValueError('补面只支持 3–128 个边界顶点')
    if any(len(p)!=3 or not all(math.isfinite(c) for c in p) for p in points):
        raise ValueError('边界坐标不合法')
    sub=lambda a,b:tuple(x-y for x,y in zip(a,b))
    dot=lambda a,b:sum(x*y for x,y in zip(a,b))
    cross=lambda a,b:(a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
    def norm(v):return math.sqrt(dot(v,v))
    local=[sub(p,points[0]) for p in points]
    n=len(points)
    length=max(norm(p) for p in local)
    distance=max(1e-6,1e-5*length)
    eps=distance*max(length,1e-3)
    edges=[sub(local[(i+1)%n],local[i]) for i in range(n)]
    if any(norm(e)<=distance for e in edges):
        raise ValueError('边界有重合或过短的边')
    area_vector=[0.,0.,0.]
    for i in range(1,n-1):
        t=cross(local[i],local[i+1])
        for j in range(3):area_vector[j]+=t[j]
    area2=norm(area_vector)
    if area2<=eps:raise ValueError('边界面积不足或自交')
    normal=tuple(x/area2 for x in area_vector)
    if any(abs(dot(normal,p))>distance for p in local):
        raise ValueError('首版只补近似共面的开口')
    k=max(range(3),key=lambda i:abs(normal[i]))
    p=[tuple(v[i] for i in range(3) if i!=k) for v in local]
    def orient(a,b,c):return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
    def between(a,b,c):
        return all(min(a[i],b[i])-distance<=c[i]<=max(a[i],b[i])+distance for i in range(2))
    def hit(a,b,c,d):
        ac,ad=orient(a,b,c),orient(a,b,d)
        ca,cb=orient(c,d,a),orient(c,d,b)
        if any(abs(o)<=eps and between(x,y,z) for o,x,y,z in
               ((ac,a,b,c),(ad,a,b,d),(ca,c,d,a),(cb,c,d,b))):return True
        return ac*ad<0 and ca*cb<0
    for i in range(n):
        a,b,c=p[i-1],p[i],p[(i+1)%n]
        if abs(orient(a,b,c))<=eps and sum((a[j]-b[j])*(c[j]-b[j]) for j in range(2))>distance**2:
            raise ValueError('边界含折返重叠边')
        for j in range(i+1,n):
            if j==i+1 or (j==n-1 and i==0):continue
            if hit(p[i],p[(i+1)%n],p[j],p[(j+1)%n]):
                raise ValueError('边界轮廓自交')
    return area2*.5

if __name__=='__main__':
    concave=[(-1,-1,0),(1,-1,0),(1,1,0),(.23,.17,0),(-1,1,0)]
    assert abs(simple_planar_loop(concave)-3.17)<1e-10
    assert abs(simple_planar_loop([(z+5,x+4,y-7) for x,y,z in concave])-3.17)<1e-10
    for invalid in ([(-1,-1,0),(1,1,0),(-1,1,0),(1,-1,0)],
                    [(0,0,0),(1,0,0),(1,1,1),(0,1,0)],
                    [(0,0,0),(1,0,0),(.8,0,0),(1,1,0),(0,1,0)]):
        try:
            simple_planar_loop(invalid)
        except ValueError:pass
        else:raise AssertionError(invalid)
    print('planar cap guard: concave and rotated pass, crossed, warped and folded loops rejected')
def join_tri_pair_from_request(ob,bm,data):
    require(isinstance(data,dict) and data.get('mode')=='f',"请在面模式选择两个相邻三角面")
    require(not ob.data.has_custom_normals and not ob.data.color_attributes,
            "首版不修改带自定义法线或顶点颜色的网格")
    bm.faces.ensure_lookup_table()
    pair=pick(bm.faces,data.get('ids'),2,2)
    require(all(len(f.verts)==3 for f in pair),"只支持恰好两个选中三角面")
    fa,fb=pair
    common=set(fa.edges)&set(fb.edges)
    require(len(common)==1 and len(set(fa.verts)|set(fb.verts))==4,"两面必须共用一条边和四个顶点")
    edge=common.pop()
    require(edge.is_manifold and edge.is_contiguous and not edge.seam and edge.smooth,
            "共享边非流形、朝向不一致，或标记为缝线／锐边")
    require(fa.material_index==fb.material_index and fa.smooth==fb.smooth,"不跨材质或着色边界合并")
    bound=(set(fa.edges)|set(fb.edges))-{edge}
    require(all(not e.hide and len(e.link_faces)<=2 and all(not f.hide for f in e.link_faces) and
                all(not v.hide for v in e.verts) for e in bound|{edge}),
            "不能修改隐藏或非流形的相邻拓扑")
    for layer in bm.loops.layers.uv.values():
        uv_a={l.vert:tuple(l[layer].uv) for l in fa.loops}
        uv_b={l.vert:tuple(l[layer].uv) for l in fb.loops}
        require(all(uv_a[v]==uv_b[v] for v in edge.verts),"共享边两侧 UV 不连续")
    bm.normal_update()
    require(fa.normal.dot(fb.normal)>.99999,"首版仅支持几乎共面的三角对")
    link={}
    for e in bound:
        for v in e.verts:link.setdefault(v,[]).append(e)
    require(all(len(es)==2 for es in link.values()),"四边面轮廓不简单")
    start=min(bound,key=lambda e:e.index);v=start.verts[0];side=start
    left=set(bound);ring=[]
    while side in left:
        left.remove(side);ring.append(tuple(v.co));v=side.other_vert(v)
        side=next(e for e in link[v] if e!=side)
    require(not left and len(ring)==4 and side==start,"四边面轮廓未闭合")
    area=simple_planar_loop(ring)
    vecs=list(map(Vector,ring))
    turns=[(vecs[(i+1)%4]-vecs[i]).cross(vecs[(i+2)%4]-vecs[(i+1)%4]).dot(fa.normal) for i in range(4)]
    require(all(t>1e-9 for t in turns) or all(t<-1e-9 for t in turns),"首版不合并凹或退化四边形")
    seam=[list(v.co) for v in edge.verts]
    before=[len(bm.verts),len(bm.edges),len(bm.faces)]
    others=set(bm.faces)-set(pair)
    out=bmesh.ops.join_triangles(bm,faces=pair,cmp_seam=True,cmp_sharp=True,cmp_uvs=True,
                                 cmp_vcols=True,cmp_materials=True,angle_face_threshold=math.pi,angle_shape_threshold=math.pi)
    quads=out['faces']
    count=[len(bm.verts),len(bm.edges),len(bm.faces)]
    require(count==[before[0],before[1]-1,before[2]-1] and len(quads)==1 and len(quads[0].verts)==4 and
            not edge.is_valid and all(f.is_valid for f in others) and abs(quads[0].calc_area()-area)<=max(1e-7,area*1e-5),
            "Blender 未能无损合并此三角对")
    return quads,seam,before,count


def triangulate_faces_from_request(ob,bm,data):
    require(isinstance(data,dict) and data.get('mode')=='f',"请切到面选择模式")
    require(not ob.data.has_custom_normals,"首版不修改带自定义法线的网格")
    bm.faces.ensure_lookup_table()
    picked=pick(bm.faces,data.get('ids'),1,1024)
    targets=[f for f in picked if len(f.verts)>3]
    require(bool(targets),"所选面已是三角面")
    for f in targets:
        ring=list(f.verts)
        simple_planar_loop([tuple(v.co) for v in ring])
        require(all(not v.hide for v in ring) and all(not e.hide and len(e.link_faces)<=2 and
                all(not n.hide for n in e.link_faces) for e in f.edges),
                "无法三角化隐藏或非流形的相邻拓扑")
        boundary=set(f.edges)
        require(not any(e not in boundary and all(v in f.verts for v in e.verts)
                        for v in ring for e in v.link_edges),
                "所选面已有冲突对角边")
    others=set(bm.faces)-set(targets)
    old_edges=set(bm.edges)
    before=[len(bm.verts),len(bm.edges),len(bm.faces)]
    added=sum(len(f.verts)-3 for f in targets)
    require(max(before[0],before[1]+added,before[2]+added)<=LIMIT and
            sum(len(f.verts) for f in bm.faces)+added*2<=LIMIT*4,"三角化结果超过编辑上限")
    out=bmesh.ops.triangulate(bm,faces=targets,quad_method='BEAUTY',ngon_method='BEAUTY')
    faces=out['faces']
    edges=[e for e in bm.edges if e not in old_edges]
    count=[len(bm.verts),len(bm.edges),len(bm.faces)]
    require(not out.get('face_map_double') and count==[before[0],before[1]+added,before[2]+added] and
            len(edges)==added and len(faces)==len(targets)+added and all(f.is_valid for f in others) and
            all(e.is_manifold and e.is_contiguous for e in edges) and
            all(len(f.verts)==3 and f.calc_area()>1e-10 for f in faces),
            "结果出现冲突、退化三角或非流形对角，未修改")
    return faces,edges,before,count,len(targets)


def fill_rim_from_request(ob,bm,data):
    require(isinstance(data,dict) and data.get('mode')=='e',"请在边选择模式选择一条闭合边界")
    bm.edges.ensure_lookup_table()
    picked=pick(bm.edges,data.get('ids'),3,128)
    require(all(e.is_boundary and not e.link_faces[0].hide and
                all(not v.hide for v in e.verts) for e in picked),
            "每条选中边必须属于一个可见面，不能填充内部边或松散边")
    link={}
    for e in picked:
        for v in e.verts:link.setdefault(v,[]).append(e)
    require(all(len(x)==2 for x in link.values()),"选中的边不是一条闭合环")
    start=min(picked,key=lambda e:e.index)
    v=start.verts[0];edge=start
    remaining=set(picked);rim=[]
    while edge in remaining:
        remaining.remove(edge);rim.append(v);v=edge.other_vert(v)
        edge=next(e for e in link[v] if e!=edge)
    require(not remaining and v==rim[0] and edge==start,"一次仅支持一条闭合环；不支持同时填多个孔或带内环")
    area=simple_planar_loop([tuple(v.co) for v in rim])
    before=[len(bm.verts),len(bm.edges),len(bm.faces)]
    require(before[2]+1<=LIMIT and sum(len(f.verts) for f in bm.faces)+len(rim)<=LIMIT*4,
            "补面结果超过编辑上限")
    contacts={e:e.link_faces[0] for e in picked}
    old_faces=set(bm.faces)
    output=bmesh.ops.holes_fill(bm,edges=picked,sides=len(picked))['faces']
    require(len(output)==1,"Blender 未能生成一个面")
    face=output[0]
    result=[len(bm.verts),len(bm.edges),len(bm.faces)]
    require(result==[before[0],before[1],before[2]+1] and
            len(face.verts)==len(rim) and set(face.verts)==set(rim) and
            all(f.is_valid for f in old_faces) and abs(face.calc_area()-area)<=max(1e-7,area*1e-5) and
            all(e.is_manifold and e.is_contiguous and f in e.link_faces for e,f in contacts.items()),
            "补面改变了原拓扑，或边界绕向不一致")
    bm.normal_update()
    return picked,face,before,result,area


def bridge_rims_from_request(ob,bm,data):
    require(isinstance(data,dict) and data.get('mode')=='e',"请在边选择模式选中两条完整边界环")
    bm.edges.ensure_lookup_table()
    picked=pick(bm.edges,data.get('ids'),6,128)
    require(all(e.calc_length()>1e-7 and len(e.link_faces)<=1 and
                all(not v.hide for v in e.verts) and all(not f.hide for f in e.link_faces) for e in picked),
            "只支持可见的网格边界或独立边，不能桥接内部边")
    links={}
    for e in picked:
        for v in e.verts:links.setdefault(v,[]).append(e)
    require(all(len(incident)==2 for incident in links.values()),"每个环顶点必须正好连接两条选中边")
    rings=[]
    left=set(picked)
    while left:
        start=min(left,key=lambda e:e.index)
        edge=start;v=start.verts[0];points=[];edges=[]
        while edge in left:
            left.remove(edge);points.append(v);edges.append(edge)
            v=edge.other_vert(v)
            edge=next(e for e in links[v] if e!=edge)
        require(edge==start and v==points[0] and len(points)>=3,"选中边必须组成闭合环")
        require(all(not e.link_faces for e in edges) or all(e.is_boundary for e in edges),
                "每个环必须全是独立边，或全是开口边界")
        rings.append((points,edges))
    require(len(rings)==2 and len(rings[0][0])==len(rings[1][0]),"需选两条不相连且边数相同的闭合环")
    n=len(rings[0][0])
    points=[[v.co.copy() for v in vs] for vs,_ in rings]
    scale=max((co-ps[0]).length for ps in points for co in ps)
    tol=max(1e-6,scale*1e-5)
    def normal_of(ps):
        origin=ps[0];normal=sum(((ps[i]-origin).cross(ps[i+1]-origin) for i in range(1,len(ps)-1)),Vector())
        require(normal.length>tol*tol,"边界环面积不足")
        normal.normalize()
        require(all(abs((p-origin).dot(normal))<tol for p in ps),"首版只桥接平面边界环")
        require(all((ps[(i+1)%n]-ps[i]).cross(q-ps[i]).dot(normal)>tol*tol
                    for i in range(n) for j,q in enumerate(ps) if j not in (i,(i+1)%n)),
                "首版要求简单的凸边界环")
        return normal
    a,b=map(normal_of,points)
    require(abs(a.dot(b))>.9999 and
            abs((points[1][0]-points[0][0]).dot(a))>tol,"需要两个分离、近似平行的边界环")
    prior=[len(bm.verts),len(bm.edges),len(bm.faces)]
    existing=set(bm.edges)
    result=bmesh.ops.bridge_loops(bm,edges=[e for _,es in rings for e in es],
                                  use_pairs=False,use_cyclic=False,use_merge=False,twist_offset=0)
    faces=result['faces']
    new=[e for e in bm.edges if e not in existing]
    count=[len(bm.verts),len(bm.edges),len(bm.faces)]
    side=set(rings[0][0])
    require(count==[prior[0],prior[1]+n,prior[2]+n] and len(new)==n and len(faces)==n and
            all(len(f.verts)==4 and f.calc_area()>tol*tol for f in faces) and
            all(sum(v in side for v in e.verts)==1 and e.is_manifold and e.is_contiguous for e in new) and
            all((e.is_manifold and e.is_contiguous) or e.is_boundary for e in picked),
            "此配对不能生成绕向一致的四边面，未修改")
    require(max(count)<=LIMIT and sum(len(f.verts) for f in bm.faces)<=LIMIT*4,"结果超过编辑上限")
    return new,faces,prior,count


def split_faces_from_request(ob,bm,data):
    require(isinstance(data,dict) and data.get('mode')=='f',"请在面选择模式选择要原地拆开的面")
    bm.faces.ensure_lookup_table()
    faces=pick(bm.faces,data.get('ids'),1,2000)
    scope=set(faces)
    edges={e for f in faces for e in f.edges}
    verts={v for f in faces for v in f.verts}
    require(all(not e.hide and 1<=len(e.link_faces)<=2 for e in edges) and
            all(not v.hide and all(not e.hide and 1<=len(e.link_faces)<=2 for e in v.link_edges) and
                all(not f.hide for f in v.link_faces) for v in verts),
            "首版不支持隐藏、松散边或非流形的相邻拓扑")
    boundary=[e for e in bm.edges if e in edges and len(e.link_faces)==2 and
              sum(f in scope for f in e.link_faces)==1]
    require(bool(boundary),"所选面没有与未选面共用的边")
    segments=[[list(v.co) for v in e.verts] for e in boundary]
    before=[len(bm.verts),len(bm.edges),len(bm.faces)]
    # Capture retained face identities; only the selected region is recreated.
    adjacent={f for v in verts for f in v.link_faces if f not in scope}
    output=bmesh.ops.split(bm,geom=[*faces,*sorted(edges,key=lambda e:e.index),
                                  *sorted(verts,key=lambda v:v.index)],use_only_faces=True)
    new_faces=[el for el in output['geom'] if isinstance(el,bmesh.types.BMFace)]
    require(len(new_faces)==len(faces) and len(bm.faces)==before[2] and all(f.is_valid for f in adjacent),
            "拆分改变了非选区面，未修改")
    shared={v for f in new_faces for v in f.verts}
    final=[len(bm.verts),len(bm.edges),len(bm.faces)]
    require(not any(v in shared for f in adjacent for v in f.verts) and final[1]-before[1]==len(boundary),
            "该选区无法安全拆成独立几何")
    require(max(final)<=LIMIT,"结果超过编辑上限")
    return new_faces,segments,before,final


def duplicate_elements_from_request(ob,bm,data):
    require(isinstance(data,dict) and data.get('mode') in ('v','e','f'),"请选择要复制的顶点、边或面")
    mode=data['mode']
    lookup={'v':bm.verts,'e':bm.edges,'f':bm.faces}
    for seq in lookup.values():
        seq.ensure_lookup_table()
    picked=set(pick(lookup[mode],data.get('ids')))
    # Flush selected topology by component mode, like Blender. A copied face
    # includes its boundary; standalone vertices/edges remain standalone.
    verts=picked if mode=='v' else {v for elem in picked for v in elem.verts}
    if mode=='v':
        edges={e for v in verts for e in v.link_edges if not e.hide and all(w in verts for w in e.verts)}
        faces={f for e in edges for f in e.link_faces if not f.hide and all(w in edges for w in f.edges)}
    elif mode=='e':
        edges=picked
        faces={f for e in edges for f in e.link_faces if not f.hide and all(w in edges for w in f.edges)}
    else:
        faces=picked
        edges={e for f in faces for e in f.edges}
    require(all(not el.hide for el in verts|edges|faces),"无法复制所选部件中隐藏的顶点或边")
    require(max(len(bm.verts)+len(verts),len(bm.edges)+len(edges),len(bm.faces)+len(faces))<=LIMIT and
            sum(len(f.verts) for f in bm.faces)+sum(len(f.verts) for f in faces)<=LIMIT*4,
            "复制结果超过编辑上限")
    world=coords(data.get('offset'))
    matrix=ob.matrix_world.to_3x3()
    require(all(math.isfinite(x) for row in matrix for x in row) and abs(matrix.determinant())>1e-12,
            "对象变换不可逆")
    delta=matrix.inverted()@world
    planes=clip_planes(ob)
    for v in verts:
        co=coords(list(v.co+delta))
        require((mirror_clip(v.co,co,planes)-co).length<=1e-6,
                "镜像裁剪会改变复制形状；请更改偏移以避开镜像接缝")
    source=[el for group in (verts,edges,faces) for el in sorted(group,key=lambda el:el.index)]
    out=bmesh.ops.duplicate(bm,geom=source)['geom']
    added=tuple([el for el in out if isinstance(el,t)] for t in
                (bmesh.types.BMVert,bmesh.types.BMEdge,bmesh.types.BMFace))
    require(tuple(map(len,added))==(len(verts),len(edges),len(faces)) and
            not any(el in verts or el in edges or el in faces for el in out),
            "未能完整复制网格选区")
    added_verts=set(added[0])
    require(all(v in added_verts for el in [*added[1],*added[2]] for v in el.verts),
            "复制体与原网格意外连接")
    for v in added[0]:
        v.co=coords(list(v.co+delta))
    return added['vef'.index(mode)],added


def extrude_from_request(ob,bm,data):
    require(isinstance(data,dict) and data.get('mode') in ('e','f'),"选边或面后才能挤出")
    mode=data['mode']
    seq=bm.faces if mode=='f' else bm.edges
    seq.ensure_lookup_table()
    picked=pick(seq,data.get('ids'))
    direction=data.get('direction')
    if direction is None:
        offset=coords(data.get('delta'))
    else:
        require(direction in ('NORMAL','X','Y','Z'),"挤出方向无效")
        amount=numeric(data.get('distance'),-1000,1000)
        matrix=ob.matrix_world.to_3x3()
        require(all(math.isfinite(x) for row in matrix for x in row) and matrix.determinant()>1e-12,
                "不支持翻转或不可逆的变换")
        inverse=matrix.inverted()
        normal=None
        if direction=='NORMAL':
            require(mode=='f',"沿法线挤出需选择面")
            bm.normal_update()
            normal=picked[0].normal
            require(normal.length_squared>.99 and all(f.normal.dot(normal)>.99999 for f in picked),
                    "沿法线挤出首版仅支持朝向一致的面")
            world=(inverse.transposed()@normal).normalized()
        else:
            world=Vector(tuple(1 if direction==x else 0 for x in 'XYZ'))
        offset=coords(list(inverse@(world*amount)))
        if mode=='e':
            require(all(len(e.link_faces)<=1 for e in picked),
                    "仅支持裸边或网格边界；内部边挤出会造成非流形")
        if mode=='f':
            faces=set(picked)
            boundary={e for f in picked for e in f.edges if sum(n in faces for n in e.link_faces)==1}
            require(boundary and all(e.calc_length()>1e-7 for e in boundary),"面区域没有可挤出的有效边界")
    require(offset.length>1e-6,"挤出距离不能为零")
    if mode=='f':
        edges=sorted({e for f in picked for e in f.edges},key=lambda e:e.index)
        extruded=bmesh.ops.extrude_face_region(bm,geom=[*picked,*edges],use_keep_orig=False)['geom']
        keep=[f for f in extruded if isinstance(f,bmesh.types.BMFace)]
    else:
        extruded=bmesh.ops.extrude_edge_only(bm,edges=picked)['geom']
        keep=[e for e in extruded if isinstance(e,bmesh.types.BMEdge)]
    new=[v for v in extruded if isinstance(v,bmesh.types.BMVert)]
    require(new,"未生成挤出顶点")
    planes=clip_planes(ob) if direction is not None else []
    new_points=set(new)
    for v in new:
        v.co=coords(list(mirror_clip(v.co,v.co+offset,planes)))
    if direction is not None:
        require(all(e.calc_length()>1e-7 for v in new for e in v.link_edges),
                "挤出在镜像裁剪或当前位置形成零长度边，未修改")
        touched={f for v in new_points for f in v.link_faces}
        require(all(f.calc_area()>1e-10 for f in touched),
                "挤出方向会产生零面积面，未修改")
    return keep,new_points


def inset_from_request(ob,bm,data):
    require(isinstance(data,dict) and data.get('mode')=='f',"请先切到面选择模式")
    require(ob.visible_get(),"不能内插隐藏对象")
    bm.faces.ensure_lookup_table()
    faces=pick(bm.faces,data.get('ids'),1,32)
    thickness=numeric(data.get('thickness'),1e-5,1000)
    return [inset_single_face(bm,faces[0],thickness)] if len(faces)==1 else inset_connected_region(bm,faces,thickness)


def bevel_from_request(ob,bm,data):
    require(isinstance(data,dict) and data.get('mode')=='e',"请切到边选择模式")
    require(ob.visible_get(),"无法倒角隐藏对象")
    bm.edges.ensure_lookup_table()
    edge,=pick(bm.edges,data.get('ids'),1,1)
    width=numeric(data.get('width'),1e-5,1000)
    count=data.get('segments',1)
    require(type(count) is int and 1<=count<=4,"倒角段数必须为 1–4 的整数")
    # This first tool intentionally accepts only one small closed, convex
    # component. Reject unsupported cases rather than partially beveling.
    require(4<=len(bm.faces)<=128 and len(bm.verts)<=128 and len(bm.edges)<=256,
            "单边倒角仅支持小型封闭凸网格")
    require(all(not v.hide and v.link_faces for v in bm.verts) and
            all(not e.hide and e.is_manifold and e.is_contiguous for e in bm.edges) and
            all(not f.hide for f in bm.faces),
            "单边倒角需要无隐藏元素、无边界且绕序一致的封闭网格")
    require(edge.is_convex and all(len(v.link_edges)==3 and len(v.link_faces)==3 for v in edge.verts),
            "仅支持两端各连接三条边的凸棱")
    seen={edge.link_faces[0]}
    stack=list(seen)
    while stack:
        for e in stack.pop().edges:
            for f in e.link_faces:
                if f not in seen:
                    seen.add(f)
                    stack.append(f)
    require(len(seen)==len(bm.faces),"单边倒角不支持多岛网格")
    bm.normal_update()
    a,b=(v.co.copy() for v in edge.verts)
    axis=b-a
    tol=max(1e-7,max((v.co-a).length for v in bm.verts)*2e-6)
    require(axis.length>tol and width>tol,"倒角宽度过小或原边已退化")
    axis.normalize()
    tolerance=tol*4

    def check_convex(faces, vertices):
        for f in faces:
            n=f.normal
            p=f.verts[0].co
            require(n.length_squared>.99 and f.calc_area()>tol*tol and
                    all(abs((v.co-p).dot(n))<=tolerance for v in f.verts) and
                    all((v.co-p).dot(n)<=tolerance for v in vertices),"倒角要求网格保持封闭凸形，且各面共平面")
            for lp in f.loops:
                z,w=lp.vert,lp.link_loop_next.vert
                d=w.co-z.co
                require(d.length>tol and all((v.co-z.co).dot(n.cross(d.normalized()))>tol
                        for v in f.verts if v not in (z,w)), "倒角会产生退化边或非凸面")

    check_convex(bm.faces,bm.verts)
    incident=list(edge.link_faces)
    normals=[f.normal.copy() for f in incident]
    require(-.9999<normals[0].dot(normals[1])<.9999,"两侧面夹角太小或几乎共面")
    def radial(p):
        v=p-a
        return (v-axis*v.dot(axis)).length
    require(all(radial(v.co)>width+tolerance for f in incident for v in f.verts if v not in edge.verts),
            "倒角宽度超出这条边的可用范围")
    untouched={f:{tuple(v.co) for v in f.verts} for f in bm.faces if not any(v in f.verts for v in edge.verts)}
    before=bm.calc_volume(signed=True)
    require(before>tol**3,"原网格法线朝内或体积不足")
    output=bmesh.ops.bevel(bm,geom=[edge],offset=width,offset_type='OFFSET',segments=count,
                         affect='EDGES',profile=.5,clamp_overlap=False,loop_slide=True)
    created=output['faces']
    require(len(created)==count and all(len(f.verts)==4 for f in created),"没有生成预期数量的四边形倒角面")
    bm.normal_update()
    require(all(e.is_manifold and e.is_contiguous for e in bm.edges),"倒角结果不是封闭网格")
    check_convex(bm.faces,bm.verts)
    require(0<bm.calc_volume(signed=True)<before and
            all(f.is_valid and {tuple(v.co) for v in f.verts}==points for f,points in untouched.items()),
            "倒角变更了非相邻几何，或结果体积异常")
    region=set(created)
    strip_edges={e for f in created for e in f.edges}
    strip_verts={v for f in created for v in f.verts}
    joints={e for e in strip_edges if all(f in region for f in e.link_faces)}
    require(len(joints)==count-1 and len(strip_verts)==2*(count+1),"倒角段之间没有形成连续的连接边")
    rim=[]
    for n in normals:
        points=[v for v in strip_verts if abs((v.co-a).dot(n))<=tolerance]
        require(len(points)==2 and all(abs(radial(v.co)-width)<=tolerance for v in points),
                "实际倒角偏移量与输入不同")
        e=bm.edges.get(points)
        require(e in strip_edges and e not in joints and
                any(f not in region and all(abs((v.co-a).dot(n))<=tolerance for v in f.verts)
                    for f in e.link_faces),"倒角边未连接到原支撑面")
        rim.append(e)
    require(len(set(rim))==2,"倒角未形成两条预期的外沿")
    longitudinal=set(rim)|joints
    spokes=strip_edges-longitudinal
    require(len(spokes)==2*count and all(len(set(f.edges)&longitudinal)==2 for f in created) and
            all((e.verts[1].co-e.verts[0].co).cross(axis).length<=tolerance for e in longitudinal),
            "倒角没有形成平行且连续的四边形带")
    seen={next(f for f in rim[0].link_faces if f in region)}
    stack=list(seen)
    while stack:
        for e in stack.pop().edges:
            if e not in joints:
                continue
            for f in e.link_faces:
                if f not in seen:
                    seen.add(f)
                    stack.append(f)
    require(seen==region,"倒角带不连通")
    def edge_key(e):
        return sorted(tuple(v.co) for v in e.verts)
    return created, sorted(longitudinal,key=edge_key), sorted(spokes,key=edge_key)


def slide_one_vertex(bm, start, tip, ratio, clipped=None):
    def require(ok,msg):
        if not ok: raise ValueError(msg)
    require(type(ratio) in (int,float) and math.isfinite(ratio) and 1e-5<=ratio<=.99,
            '滑移比例必须在 0.001% 至 99% 之间')
    require(start.is_valid and tip.is_valid and start!=tip and not start.hide and not tip.hide,
            '请选择一个顶点和可见的相邻端点')
    e=bm.edges.get((start,tip))
    require(e is not None and not e.hide and len(e.link_faces)<=2,'滑移必须沿一条真实可见相邻边')
    affected=list(start.link_faces)
    require(all(not f.hide and len(f.verts) in (3,4) for f in affected) and
            all(not e.hide and not e.other_vert(start).hide for e in start.link_edges),
            '此点关联隐藏几何或复杂多边形，未滑移')
    before=start.co.copy()
    desired=before.lerp(tip.co,ratio)
    span=max((e.other_vert(start).co-before).length for e in start.link_edges)
    require(span>1e-8 and (desired-before).length>span*1e-8,'滑移边长不足')
    if clipped is not None:
        require((clipped(before,desired)-desired).length<=span*1e-7,'镜像限制会使滑移偏离原边')
    bm.normal_update()
    normals={f:f.normal.copy() for f in affected}
    min_area=span*span*1e-8
    require(all(f.calc_area()>min_area for f in affected),'顶点连接已有退化面')
    start.co=desired
    bm.normal_update()
    require(all(f.calc_area()>min_area and f.normal.dot(normals[f])>1e-5 for f in affected) and
            all(ed.calc_length()>span*1e-7 for ed in start.link_edges),
            '滑移会翻转或压塌相邻面，已取消')
    # For a quad, reject concavity/self-intersection that could invalidate triangulation.
    for f in affected:
        v=list(f.verts)
        require(all((v[i].co-v[i-1].co).cross(v[(i+1)%len(v)].co-v[i].co).dot(f.normal)>min_area
                    for i in range(len(v))),'滑移会让相邻面产生凹折或退化')
    return desired


def vertex_slide_from_request(ob,bm,data):
    require(isinstance(data,dict) and data.get('mode')=='v',"仅支持单顶点滑移")
    require(ob.visible_get(),"不能滑移隐藏网格")
    bm.verts.ensure_lookup_table()
    start,=pick(bm.verts,data.get('ids'),1,1)
    tip,=pick(bm.verts,[data.get('tip')],1,1)
    planes=clip_planes(ob)
    count=list(map(len,(bm.verts,bm.edges,bm.faces)))
    before=list(start.co)
    co=slide_one_vertex(bm,start,tip,data.get('factor'),lambda a,b:mirror_clip(a,b,planes))
    coords(list(co))
    return start,{'from':before,'to':list(co),'tip':list(tip.co),'count':count}

def merge_to(bm, picked, dest, clip=None, target=None):
    import bmesh
    def require(condition,message):
        if not condition:
            raise ValueError(message)
    require(len(picked)>=2 and len(set(picked))==len(picked),"至少需要两个不同的选中顶点")
    require(all(not v.hide and all(not e.hide for e in v.link_edges) and all(not f.hide for f in v.link_faces)
                for v in picked),"选择接触隐藏几何，未合并")
    if clip:
        require(all((clip(v.co,dest)-dest).length<=1e-6 for v in picked),"目标与镜像裁剪冲突")
    before=tuple(map(len,(bm.verts,bm.edges,bm.faces)))
    scope=set(picked)
    protected={v:tuple(v.co) for v in bm.verts if v not in scope}
    vectors=[[list(v.co),list(dest)] for v in picked]
    if target is None:
        bmesh.ops.pointmerge(bm,verts=picked,merge_co=dest)
    else:
        require(target in scope and (target.co-dest).length<=1e-6,"合并目标不在选区")
        bmesh.ops.weld_verts(bm,targetmap={v:target for v in picked if v!=target})
        require(target.is_valid,"选择顺序所指定的目标点未保留")
    retained=[v for v in picked if v.is_valid]
    after=tuple(map(len,(bm.verts,bm.edges,bm.faces)))
    require(len(retained)==1 and (retained[0].co-dest).length<=1e-6 and
            before[0]-after[0]==len(picked)-1 and
            all(v.is_valid and tuple(v.co)==old for v,old in protected.items()),
            "合并会改变未选点，已取消")
    return retained,vectors,before,after


def merge_target_from_request(ob,bm,data):
    require(isinstance(data,dict) and data.get('mode')=='v' and
            data.get('kind') in ('CENTER','CURSOR','FIRST','LAST'),"无效的顶点合并目标")
    require(ob.visible_get(),"无法合并隐藏对象")
    bm.verts.ensure_lookup_table()
    picked=pick(bm.verts,data.get('ids'),2,2000)
    kind=data.get('kind')
    target=None
    if kind=='CENTER':
        dest=sum((v.co for v in picked),Vector())/len(picked)
    elif kind=='CURSOR':
        mat=ob.matrix_world
        require(abs(mat.to_3x3().determinant())>1e-12,"物体变换不可逆，无法定位游标")
        dest=mat.inverted() @ bpy.context.scene.cursor.location
    else:
        try:
            order=pick(bm.verts,data.get('order'),2,2000)
        except ValueError:
            raise ValueError("需要每个选中顶点的明确选点顺序") from None
        require(set(order)==set(picked),"选点顺序与当前选择不一致")
        target=order[0] if kind=='FIRST' else order[-1]
        dest=target.co
    dest=coords(list(dest))
    planes=clip_planes(ob)
    return merge_to(bm,picked,dest,lambda a,b:mirror_clip(a,b,planes),target)


def weld_from_request(ob,bm,data):
    require(isinstance(data,dict) and data.get('mode')=='v' and data.get('kind') in (None,'DISTANCE'),"无效距离合并方式或选择模式")
    require(ob.visible_get(),"无法合并隐藏对象")
    bm.verts.ensure_lookup_table()
    picked=pick(bm.verts,data.get('ids'),2,2000)
    dist=numeric(data.get('distance'),1e-6,10)
    require(all(not v.hide and all(not e.hide for e in v.link_edges) and
                all(not f.hide for f in v.link_faces) for v in picked),
            "选择包含隐藏点、边或面，未合并")
    before=tuple(map(len,(bm.verts,bm.edges,bm.faces)))
    selected=set(picked)
    target=bmesh.ops.find_doubles(bm,verts=picked,dist=dist)['targetmap']
    require(target,"此距离下没有可合并的选中点")
    require(set(target)<=selected and set(target.values())<=selected and
            not set(target).intersection(target.values()),"原生合并映射无效或超出选择")
    moves=[[list(a.co),list(b.co)] for a,b in sorted(target.items(),key=lambda pair:pair[0].index)]
    protected={v:tuple(v.co) for v in bm.verts if v not in selected}
    bmesh.ops.weld_verts(bm,targetmap=target)
    after=tuple(map(len,(bm.verts,bm.edges,bm.faces)))
    require(before[0]-after[0]==len(moves) and
            all(v.is_valid and tuple(v.co)==co for v,co in protected.items()),
            "未选顶点有变化，已拒绝写入")
    return [v for v in picked if v.is_valid],moves,before,after


def edit_face_winding(ob,bm,data):
    require(isinstance(data,dict) and data.get('method','OUTSIDE') in {'OUTSIDE','FLIP'},
            "法线操作无效")
    if data.get('method','OUTSIDE')=='OUTSIDE':
        return scoped_normals(ob,bm,data)
    require(data.get('mode')=='f' and ob.visible_get() and not ob.data.has_custom_normals
            and not any(m.type=='MULTIRES' for m in ob.modifiers),
            "翻转仅支持普通可见网格的选中面，不支持自定义法线或多级细分")
    for seq in (bm.verts,bm.edges,bm.faces):
        seq.ensure_lookup_table()
        seq.index_update()
    wanted=pick(bm.faces,data.get('ids'),1,2000)
    require(all(all(not v.hide for v in f.verts) and all(not e.hide for e in f.edges)
                for f in wanted),"选中面含隐藏边或顶点")
    def winding(f):
        return frozenset((l.vert.index,l.link_loop_next.vert.index) for l in f.loops)
    whole=list(bm.faces)
    initial=[winding(f) for f in whole]
    chosen=set(wanted)
    bmesh.ops.reverse_faces(bm,faces=wanted,flip_multires=True)
    require(all(winding(f)==(frozenset((b,a) for a,b in was) if f in chosen else was)
                for f,was in zip(whole,initial)),"面绕向核对失败，未保存")
    bm.normal_update()
    return wanted,{'method':'FLIP','selected':len(wanted),
                   'changed':[f.index for f in wanted],'count':sizes(ob.data)}


def scoped_normals(ob,bm,data):
    require(isinstance(data,dict) and data.get('mode')=='f',"请选择一个完整封闭壳的全部面")
    require(ob.visible_get() and not ob.data.has_custom_normals,"隐藏网格或自定义法线暂不支持重算")
    for seq in (bm.verts,bm.edges,bm.faces):
        seq.ensure_lookup_table()
        seq.index_update()
    wanted=pick(bm.faces,data.get('ids'),4,2000)
    scope=set(wanted)
    require(all(f.calc_area()>1e-10 and
                all(not v.hide for v in f.verts) and
                all(not e.hide and e.is_manifold and all(g in scope for g in e.link_faces) for e in f.edges)
                for f in wanted),
            "仅支持完整闭合、无隐藏边且无非流形边的选区")
    whole=list(bm.faces)
    def winding(face):
        return frozenset((loop.vert.index,loop.link_loop_next.vert.index) for loop in face.loops)
    signatures=[winding(f) for f in whole]
    remaining=set(scope)
    components=[]
    while remaining:
        seed=remaining.pop()
        group=[seed]
        for f in group:
            for e in f.edges:
                for g in e.link_faces:
                    if g in remaining:
                        remaining.remove(g)
                        group.append(g)
        components.append(group)
    bmesh.ops.recalc_face_normals(bm,faces=wanted)
    bm.normal_update()
    def volume6(group):
        origin=group[0].verts[0].co
        val=0.0
        for f in group:
            vs=[v.co-origin for v in f.verts]
            val+=sum(vs[0].dot(vs[i].cross(vs[i+1])) for i in range(1,len(vs)-1))
        return val
    require(all(all(all(e.is_contiguous for e in f.edges) for f in group) and
                volume6(group)>1e-10 for group in components),
            "壳体绕向或体积无法确认，未重算法线")
    changed=[f for f,was in zip(whole,signatures) if winding(f)!=was]
    require(all(f in scope for f in changed),"未选面的绕向出现变化，未保存")
    require(changed,"选中的壳已经朝外，没有写入")
    return wanted,{'selected':len(wanted),'shells':len(components),
                   'changed':[f.index for f in changed],'count':sizes(ob.data)}


def mesh_visibility_from_request(bm,data):
    require(isinstance(data,dict),"无效隐藏操作")
    mode,action=data.get('mode'),data.get('action')
    require(type(mode) is str and mode in ('v','e','f') and
            type(action) is str and action in ('HIDE','ISOLATE','REVEAL'),"无效隐藏模式")
    all_seqs=(bm.verts,bm.edges,bm.faces)
    chosen={'v':bm.verts,'e':bm.edges,'f':bm.faces}[mode]
    chosen.ensure_lookup_table()
    have=data.get('ids',[])
    picked=pick(chosen,have) if have or action!='REVEAL' else []
    def hidden():
        return tuple(tuple(el for el in seq if el.hide) for seq in all_seqs)
    before=hidden()
    if action=='REVEAL':
        previously=before[('v','e','f').index(mode)]
        for seq in all_seqs:
            for el in seq:
                if el.hide:el.hide=False
        return_keep=list(dict.fromkeys([*picked,*previously]))
    else:
        selected=set(picked)
        targets=picked if action=='HIDE' else [el for el in chosen if el not in selected and not el.hide]
        for el in targets:
            if not el.hide:el.hide_set(True)
        return_keep=[el for el in picked if not el.hide]
    after=hidden()
    require(before!=after,"没有可隐藏或显示的网格元素")
    for seq in all_seqs:
        for el in seq:
            if el.hide:el.select=False
    return return_keep


def dissolve_planar_edge(bm,edge):
    def require(condition,message):
        if not condition:
            raise ValueError(message)
    require(edge.is_manifold and edge.is_contiguous and not edge.hide,
            '选边须连接两个绕序一致的可见面')
    a,b=edge.link_faces
    faces=(a,b)
    require(all(not f.hide and 3<=len(f.verts)<=4 for f in faces),'仅支持三角面或四边面')
    require(a.material_index==b.material_index and a.smooth==b.smooth and not edge.seam and edge.smooth,
            '不能跨材质、UV 缝或锐边')
    ring_edges={e for f in faces for e in f.edges}
    require(len(set(a.edges)&set(b.edges))==1 and all(not e.hide for e in ring_edges),
            '相邻面只能共享一条边')
    boundary=set(a.verts)|set(b.verts)
    require(all(not v.hide for v in boundary),'需保留隐藏顶点')
    bm.normal_update()
    normal=a.normal.copy()
    origin=edge.verts[0].co.copy()
    span=max((v.co-origin).length for v in boundary)
    area=a.calc_area()+b.calc_area()
    require(span>0 and min(a.calc_area(),b.calc_area())>span*span*1e-8 and normal.dot(b.normal)>1-1e-6 and
            all(abs(normal.dot(v.co-origin))<=span*1e-6 for v in boundary),'仅支持有效的共平面面片')
    uv_original=[]
    uv_layers=list(bm.loops.layers.uv.values())
    if uv_layers:
        x=(edge.verts[1].co-origin).normalized()
        require(x.length>0,'内边长度必须大于零')
        y=normal.cross(x).normalized()
        axis_pt=max((v for v in a.verts if v not in edge.verts),
                    key=lambda v:abs(y.dot(v.co-origin)))
        loc_x,loc_y=x.dot(axis_pt.co-origin),y.dot(axis_pt.co-origin)
        require(abs(loc_y)>span*1e-8,'原面 UV 不能可靠校验')
        for layer in uv_layers:
            def uv(v):
                return next(l[layer].uv.copy() for l in a.loops if l.vert==v)
            uv0=uv(edge.verts[0])
            du=(uv(edge.verts[1])-uv0)/(edge.verts[1].co-origin).length
            dv=(uv(axis_pt)-uv0-loc_x*du)/loc_y
            uv_coords={}
            uv_original.append((layer,uv_coords))
            for f in faces:
                for loop in f.loops:
                    uv_coords.setdefault(loop.vert,loop[layer].uv.copy())
                    d=loop.vert.co-origin
                    expected=uv0+x.dot(d)*du+y.dot(d)*dv
                    require((loop[layer].uv-expected).length<=1e-6,
                            '两面 UV 不连续或映射比例不同')
    # Preflight succeeded; the caller must discard this temporary BMesh on any postcondition failure.
    material=a.material_index
    smooth=a.smooth
    counts=len(bm.verts),len(bm.edges),len(bm.faces)
    expected_boundary={e for e in ring_edges if e!=edge}
    bmesh.ops.dissolve_edges(bm,edges=[edge],use_verts=False,use_face_split=False)
    bm.normal_update()
    active=next((f for f in next(iter(expected_boundary)).link_faces if set(f.edges)==expected_boundary),None)
    require(active is not None and set(active.verts)==boundary
            and (len(bm.verts),len(bm.edges),len(bm.faces))==(counts[0],counts[1]-1,counts[2]-1)
            and abs(active.calc_area()-area)<=span*span*1e-6 and active.normal.dot(normal)>1-1e-6,
            '结果未能完整保留原面边界，已取消')
    ring=list(active.verts)
    require(all((ring[i].co-ring[i-1].co).cross(ring[(i+1)%len(ring)].co-ring[i].co).dot(normal)
                >=-span*span*1e-6 for i in range(len(ring))),'首版只接受凸面结果')
    require(active.material_index==material and active.smooth==smooth and
            all((l[layer].uv-original[l.vert]).length<=1e-6
                for layer,original in uv_original for l in active.loops),
            '结果改变了材质或 UV，已取消')
    return active


def dissolve_from_request(ob,bm,data):
    require(isinstance(data,dict) and data.get('mode')=='e','溶解边仅支持边选择模式')
    require(ob.visible_get() and editable(ob),'此网格无法溶解边')
    # The first version protects face/corner data it cannot prove lossless.
    uv_names={layer.name for layer in ob.data.uv_layers}
    allowed=uv_names|{'material_index','sharp_face','.hide_poly','.select_poly'}
    require(not ob.data.has_custom_normals and
            not any(attr.domain in ('FACE','CORNER') and not attr.is_required and
                attr.name not in allowed and not any(attr.name==prefix+name
                    for prefix in ('.vs.','.es.','.pn.') for name in uv_names)
                for attr in ob.data.attributes),'此网格带自定义面角数据，暂不支持溶解')
    bm.edges.ensure_lookup_table()
    edges=pick(bm.edges,data.get('ids'),1,8)
    # Keep the lossless planar proof valid for every selected edge. Shared
    # rings must use Blender's dedicated loop/limited-dissolve tools instead.
    occupied=set()
    for edge in edges:
        footprint=set(edge.verts)|set(edge.link_faces)|{v for face in edge.link_faces for v in face.verts}
        require(not occupied.intersection(footprint),'多边溶解只支持彼此独立的面片边')
        occupied.update(footprint)
    removed=[[list(v.co) for v in edge.verts] for edge in edges]
    before=tuple(map(len,(bm.verts,bm.edges,bm.faces)))
    results=[dissolve_planar_edge(bm,edge) for edge in edges]
    return {'removed':removed,
            'boundary':[[list(v.co) for v in e.verts] for result in results for e in result.edges],
            'before':before,'after':tuple(map(len,(bm.verts,bm.edges,bm.faces)))}


def dissolve_faces_from_request(ob,bm,data):
    require(isinstance(data,dict) and data.get('mode')=='f','溶解面仅支持面选择模式')
    require(ob.visible_get() and editable(ob),'此网格无法溶解面')
    # First native scope is deliberately conservative: UV/corner data and
    # non-planar regions are refused rather than silently inventing an n-gon UV.
    require(not list(bm.loops.layers.uv),'带 UV 图层的面暂不支持溶解面')
    bm.faces.ensure_lookup_table()
    faces=pick(bm.faces,data.get('ids'),2,8)
    require(all(not f.hide and 3<=len(f.verts)<=4 for f in faces),'仅支持可见三角面或四边面')
    material=faces[0].material_index; smooth=faces[0].smooth
    require(all(f.material_index==material and f.smooth==smooth for f in faces),'选面材质或平滑状态不一致')
    bm.normal_update(); normal=faces[0].normal.copy(); selected=set(faces)
    require(all(normal.dot(f.normal)>1-1e-6 for f in faces),'选面必须共面')
    # The selected region must be one connected patch with no hidden/marked
    # internal edges. Boundary edges are kept verbatim by the native operator.
    seen={faces[0]}; stack=[faces[0]]
    while stack:
        face=stack.pop()
        for edge in face.edges:
            for other in edge.link_faces:
                if other in selected and other not in seen:
                    seen.add(other); stack.append(other)
    require(seen==selected,'选面必须是一个连续区域')
    require(all(len(e.link_faces)<=2 for e in bm.edges if e.link_faces),'非流形邻接暂不支持溶解面')
    internal=[e for e in bm.edges if sum(f in selected for f in e.link_faces)==2]
    require(internal and all(not e.hide and not e.seam and e.smooth for e in internal),'内部边不能隐藏、锐化或设为 UV 缝')
    boundary=[e for e in bm.edges if sum(f in selected for f in e.link_faces)==1]
    before=tuple(map(len,(bm.verts,bm.edges,bm.faces)))
    removed=[[list(v.co) for v in f.verts] for f in faces]
    source_vertex_count=len(set(v for f in faces for v in f.verts))
    boundary_pairs={tuple(sorted(v.index for v in e.verts)) for e in boundary}
    result=bmesh.ops.dissolve_faces(bm,faces=faces,use_verts=False)
    region=[f for f in result.get('region',[]) if f.is_valid]
    require(len(region)==1 and len(region[0].verts)<=source_vertex_count,'原生溶解未生成单一面')
    after=tuple(map(len,(bm.verts,bm.edges,bm.faces)))
    require(after==(before[0],before[1]-len(internal),before[2]-len(faces)+1),'拓扑计数不符合原生面溶解')
    require(all(e.is_valid and tuple(sorted(v.index for v in e.verts)) in boundary_pairs for e in boundary),'边界被意外改变')
    require(region[0].material_index==material and region[0].smooth==smooth,'材质或平滑状态被意外改变')
    return {'removed':removed,
            'boundary':[[list(v.co) for v in e.verts] for e in boundary],
            'before':before,'after':after}


def delete_from_request(ob,bm,data,preview=False):
    require(isinstance(data,dict) and ob.visible_get(),"此网格无法删除")
    mode=data.get('mode')
    default={'v':'vertices','e':'edges','f':'only_faces'}
    scopes={
        'vertices':('v','VERTS'),
        'edges':('e','EDGES'),
        'only_edges_faces':('e','EDGES_FACES'),
        'faces':('f','FACES'),
        'only_faces':('f','FACES_ONLY'),
    }
    require(type(mode) is str and mode in default,'无效删除选择模式')
    kind=data.get('kind',default[mode])
    require(type(kind) is str and kind in scopes and scopes[kind][0]==mode,'当前选择模式不支持此删除方式')
    seq={'v':bm.verts,'e':bm.edges,'f':bm.faces}[mode]
    seq.ensure_lookup_table()
    picked=pick(seq,data.get('ids'))
    before=tuple(map(len,(bm.verts,bm.edges,bm.faces)))
    protected=[el for seq in (bm.verts,bm.edges,bm.faces) for el in seq if el.hide]
    edges={e:[list(v.co) for v in e.verts] for e in bm.edges} if preview else {}
    verts={v:list(v.co) for v in bm.verts} if preview else {}
    triangles=[(triplet[0].face,[list(l.vert.co) for l in triplet])
               for triplet in bm.calc_loop_triangles()] if preview else []
    bmesh.ops.delete(bm,geom=picked,context=scopes[kind][1])
    require(all(el.is_valid for el in protected),'删除会影响隐藏几何，已取消')
    after=tuple(map(len,(bm.verts,bm.edges,bm.faces)))
    require(after!=before,'未匹配到可删除的几何')
    result={'before':before,'after':after,'kind':kind}
    if preview:
        removed=[line for e,line in edges.items() if not e.is_valid]
        points=[at for v,at in verts.items() if not v.is_valid]
        faces=[points for f,points in triangles if not f.is_valid]
        result.update({'removedEdges':removed[:2048],'removedPoints':points[:2048],'removedTriangles':faces[:2048],
                       'markersTruncated':max(len(removed),len(points),len(faces))>2048})
    return result


def sizes(me):
    return [len(me.vertices), len(me.edges), len(me.polygons)]

def input_measure(ob, ignore_web=False):
    me=ob.data
    count=sizes(me)
    require(max(count)<=LIMIT and len(me.loops)<=LIMIT*4,"布尔输入超出诊断大小上限")
    points=[ob.matrix_world @ v.co for v in me.vertices]
    bounds=None
    if points:
        require(all(math.isfinite(x) for v in points for x in v), "输入包含非有限坐标")
        bounds=[[min(v[i] for v in points) for i in range(3)],
                [max(v[i] for v in points) for i in range(3)]]
    bm=bmesh.new()
    try:
        bm.from_mesh(me)
        return {"name":ob.name,"count":count,"bounds":bounds,
                "boundary":sum(e.is_boundary for e in bm.edges),
                "nonManifold":sum(not e.is_manifold and not e.is_boundary for e in bm.edges),
                "inconsistent":sum(e.is_manifold and not e.is_contiguous for e in bm.edges),
                "isolated":sum(not v.link_edges for v in bm.verts),
                "degenerate":sum(f.calc_area()<=1e-12 for f in bm.faces),
                "noFaces":not bool(bm.faces),
                "hasModifiers":any(m.show_viewport for m in ob.modifiers if not ignore_web or m.name!="Web Boolean"),
                "hidden":ob.hide_get() or ob.hide_viewport}
    finally:
        bm.free()

def boolean_readonly(target,cutter,operation,measure=False):
    """Evaluate only independent native input bodies in a temporary scene."""
    require(type(operation) is str and operation in {'DIFFERENCE','UNION','INTERSECT'},'布尔模式无效')
    require(target!=cutter and editable(target) and target.visible_get(),'布尔预览必须针对另一个有效网格')
    require((not target.modifiers or (len(target.modifiers)==1 and
                 target.modifiers[0].name=='Web Boolean' and target.modifiers[0].type=='BOOLEAN')) and
                not cutter.modifiers and not cutter.data.shape_keys,
            '只读预览暂不覆盖带额外修改器或形态键的网格')
    for obj in (target,cutter):
        detail=input_measure(obj)
        require(not detail['noFaces'] and not any(detail[k] for k in
                    ('boundary','nonManifold','inconsistent','isolated','degenerate')),
                '只读布尔预览需要闭合且拓扑有效的输入网格')
        require(all(math.isfinite(n) for row in obj.matrix_world for n in row)
                and abs(obj.matrix_world.to_3x3().determinant())>1e-12,'物体变换无效')
    created=[]
    scene=bpy.data.scenes.new('Blender Link Preview Sandbox')
    try:
        for src in (target,cutter):
            clone=bpy.data.objects.new('Preview Mesh',src.data)
            created.append(clone)
            scene.collection.objects.link(clone)
            clone.matrix_world=src.matrix_world.copy()
        a,b=created
        mod=a.modifiers.new('Exact Preview','BOOLEAN')
        mod.operation=operation
        mod.solver='EXACT'
        mod.object=b
        layer=scene.view_layers[0]
        with bpy.context.temp_override(scene=scene,view_layer=layer):
            layer.update()
            require(all(math.isclose(src.matrix_world[i][j],clone.matrix_world[i][j],rel_tol=1e-6,abs_tol=1e-6)
                        for src,clone in ((target,a),(cutter,b)) for i in range(4) for j in range(4)),
                    '物体带预览暂不支持的剪切变换')
            ev=a.evaluated_get(bpy.context.evaluated_depsgraph_get())
            count=sizes(ev.data)
            require(max(count)<=LIMIT and len(ev.data.loops)<=LIMIT*4,'布尔预览输出超过大小上限')
            result={'object':target.name,'operand':cutter.name,'operation':operation,'count':count,
                    'mesh':bits(ev.data,Matrix.Identity(4))}
            if measure:
                def volume(mesh):
                    bm=bmesh.new()
                    try:
                        bm.from_mesh(mesh)
                        return bm.calc_volume(signed=False)
                    finally:
                        bm.free()
                before,after=volume(a.data),volume(ev.data)
                cutter_world_ratio=abs(b.matrix_world.to_3x3().determinant()/a.matrix_world.to_3x3().determinant())
                cutter_in_target_units=volume(b.data)*cutter_world_ratio
                eps=max(1e-10,before*1e-6)
                require(all(math.isfinite(x) for x in (before,after,cutter_in_target_units)) and
                        before>eps and cutter_in_target_units>eps,"快速布尔需要有效封闭实体")
                if operation=='UNION':
                    require(before+eps<after<before+cutter_in_target_units-eps,
                            "快速并集必须有相交体积且增加目标体积")
                else:
                    require(eps<after<before-eps,
                            "快速布尔不能无变化、无相交实体或完全清空结果")
                result['volumeDeltaFraction']=(after-before)/before
                if operation=='DIFFERENCE':
                    result['removedFraction']=(before-after)/before
            return result
    finally:
        for obj in created:
            bpy.data.objects.remove(obj,do_unlink=True)
        bpy.data.scenes.remove(scene,do_unlink=True)


def open_local_seam(target,modifier):
    """The open cage must have one ring on its enabled local mirror axis."""
    axes=[i for i,on in enumerate(modifier.use_axis) if on]
    require(len(axes)==1 and modifier.use_mirror_merge and
            not any(a and b for a,b in zip(modifier.use_axis,modifier.use_bisect_axis)) and modifier.merge_threshold>0,
            "开放半网格仅支持单个本地轴镜像并启用焊缝合并")
    axis=axes[0]
    axis_label="XYZ"[axis]
    eps=min(1e-4,max(1e-7,modifier.merge_threshold*.01))
    bm=bmesh.new()
    try:
        bm.from_mesh(target.data)
        edge_set=[e for e in bm.edges if e.is_boundary]
        require(len(edge_set)>=3,"半网格至少需要一个封闭的 "+axis_label+"=0 边界环")
        graph={}
        for e in edge_set:
            v,w=e.verts
            require(abs(v.co[axis])<=eps and abs(w.co[axis])<=eps,
                    "开口不全在本地 "+axis_label+"=0 镜像平面，未写入")
            graph.setdefault(v,set()).add(w)
            graph.setdefault(w,set()).add(v)
        require(all(len(neighbors)==2 for neighbors in graph.values()),"镜像焊缝需要一条连续的闭合边界环")
        remaining=set(graph);stack=[remaining.pop()]
        while stack:
            new=graph[stack.pop()]&remaining
            remaining-=new;stack.extend(new)
        require(not remaining,"暂只支持一条开放镜像焊缝")
        side={1 if v.co[axis]>0 else -1 for v in bm.verts if abs(v.co[axis])>eps}
        require(len(side)==1,"半网格必须位于 "+axis_label+"=0 平面一侧")
        return len(edge_set),axis_label
    finally:
        bm.free()

def preview_difference_after_mirror(target,cutter,operation):
    from mathutils import Matrix
    require(operation=='DIFFERENCE' and target!=cutter and len(target.modifiers)==1 and
            target.modifiers[0].type=='MIRROR' and not cutter.modifiers,
            "已有镜像时仅支持一个镜像后一条 EXACT 差集")
    mirror=target.modifiers[0]
    require(mirror.show_render and mirror.show_viewport and not mirror.mirror_object and
            (not mirror.use_mirror_vertex_groups or not len(target.vertex_groups)) and
            not mirror.use_mirror_u and not mirror.use_mirror_v,
            "该镜像设置暂不支持差集预览")
    require(target.visible_get() and not target.hide_select and all(
        editable(q) and q.mode=='OBJECT' and not q.parent and not q.constraints and not q.animation_data and
        not q.rigid_body and not q.particle_systems and not q.hide_viewport
        for q in (target,cutter)), "仅支持普通本地网格与无外部依赖的切割体")
    require(max(sizes(target.data)+sizes(cutter.data))<=6000,"堆栈布尔输入过大")
    seam_edges,seam_axis=0,None
    for q in (target,cutter):
        m=input_measure(q)
        require(not m['noFaces'] and not any(m[k] for k in ('nonManifold','inconsistent','isolated','degenerate')),
                "镜像后的差集需要拓扑有效的源网格")
        if m['boundary']:
            require(q==target,"切割体需要闭合，不能带开放边界")
            seam_edges,seam_axis=open_local_seam(target,mirror)
    scene=bpy.data.scenes.new('Blender Link Mirror Difference Preview')
    copies=[]
    def closed_volume(mesh):
        require(max(sizes(mesh))<=LIMIT and len(mesh.loops)<=LIMIT*4,"镜像或布尔求值超过网格预算")
        bm=bmesh.new()
        try:
            bm.from_mesh(mesh)
            require(bool(bm.faces) and all(e.is_manifold and e.is_contiguous for e in bm.edges) and
                    not any(not v.link_edges for v in bm.verts) and not any(f.calc_area()<=1e-12 for f in bm.faces),
                    "镜像或布尔求值不是有效闭合实体，未写入")
            return bm.calc_volume()
        finally:
            bm.free()
    try:
        for q in (target,cutter):
            c=q.copy();copies.append(c)
            scene.collection.objects.link(c)
            c.matrix_world=q.matrix_world.copy()
        a,b=copies
        layer=scene.view_layers[0]
        with bpy.context.temp_override(scene=scene,view_layer=layer):
            layer.update()
            require(all(math.isclose(src.matrix_world[i][j],copy.matrix_world[i][j],rel_tol=1e-6,abs_tol=1e-6)
                        for src,copy in zip((target,cutter),copies) for i in range(4) for j in range(4)),
                    "镜像后的差集预览不支持剪切变换")
            live_layer=bpy.context.evaluated_depsgraph_get()
            old=a.evaluated_get(live_layer).data
            before=sizes(old)
            before_vol=closed_volume(old)
            mod=a.modifiers.new('Web Boolean','BOOLEAN')
            mod.object=b;mod.operation='DIFFERENCE';mod.solver='EXACT'
            layer.update()
            new=a.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
            after_vol=closed_volume(new)
            eps=max(1e-10,before_vol*1e-6)
            require(math.isfinite(before_vol) and math.isfinite(after_vol) and eps<after_vol<before_vol-eps,
                    "差集预览为空、没有相交体积或没有删去实体")
            return {"object":target.name,"operand":cutter.name,"operation":operation,
                    "mirrorInput":mirror.name,"before":before,"count":sizes(new),"seamEdges":seam_edges,"seamAxis":seam_axis,
                    "volumeDeltaFraction":(after_vol-before_vol)/before_vol,"mesh":bits(new,Matrix.Identity(4))}
    finally:
        for q in reversed(copies): bpy.data.objects.remove(q,do_unlink=True)
        bpy.data.scenes.remove(scene)

def reorder_pair_inputs(ob,data):
    require(isinstance(data,dict) and isinstance(data.get('order'),list) and
            all(isinstance(x,str) and 0<len(x)<=63 for x in data['order']) and
            len(data['order'])==2,"无效的修改器顺序")
    require(len(ob.modifiers)==2 and [m.name for m in ob.modifiers]==data['order'] and
            {m.type for m in ob.modifiers}=={'MIRROR','BOOLEAN'},
            "仅支持一个镜像和一个布尔，且已读取的顺序不能过期")
    a,b=ob.modifiers
    mirror=a if a.type=='MIRROR' else b
    boolean=b if a.type=='MIRROR' else a
    require(all(m.show_viewport and m.show_render for m in (a,b)) and not mirror.mirror_object and
            (not mirror.use_mirror_vertex_groups or not len(ob.vertex_groups)) and not mirror.use_mirror_u and not mirror.use_mirror_v and
            boolean.solver=='EXACT' and boolean.operation=='DIFFERENCE' and boolean.operand_type=='OBJECT' and
            not boolean.use_self and not boolean.use_hole_tolerant and boolean.object and boolean.object!=ob,
            "暂只支持内部镜像轴、普通 EXACT 差集及两个启用的修改器")
    cutter=boolean.object
    require(cutter.type=='MESH' and not cutter.modifiers and editable(ob) and editable(cutter) and
            ob.visible_get() and not ob.hide_select and all(
                q.mode=='OBJECT' and not q.parent and not q.constraints and not q.animation_data and
                not q.rigid_body and not q.particle_systems and not q.hide_viewport
                for q in (ob,cutter)),
            "仅支持普通本地物体、无外部变换依赖与原生几何刀具")
    require(max(sizes(ob.data)+sizes(cutter.data))<=6000,"堆栈输入过大")
    for q in (ob,cutter):
        m=input_measure(q)
        require(not m['boundary'],
                "原笼子或切割体仍有开口；开放半网格必须先镜像，再计算布尔")
        require(not m['noFaces'] and not any(m[k] for k in ('nonManifold','inconsistent','isolated','degenerate')),
                "调换只支持两个拓扑有效的闭合输入，未写入")
    return ob,cutter,b

def reorder_pair_preview(ob,data):
    from mathutils import Matrix
    ob,cutter,second=reorder_pair_inputs(ob,data)
    def solid_count(mesh):
        count=sizes(mesh)
        require(max(count)<=LIMIT and len(mesh.loops)<=LIMIT*4,"堆栈求值超过展示预算")
        bm=bmesh.new()
        try:
            bm.from_mesh(mesh)
            require(bool(bm.faces) and all(e.is_manifold and e.is_contiguous for e in bm.edges) and
                    not any(not v.link_edges for v in bm.verts) and not any(f.calc_area()<=1e-12 for f in bm.faces),
                    "两个顺序都必须得到闭合且拓扑有效的实体，未写入")
            vol=bm.calc_volume()
            require(math.isfinite(vol) and vol>1e-10,"调换的求值没有可验证体积，未写入")
            return count
        finally:
            bm.free()
    current=bpy.context.evaluated_depsgraph_get()
    before=solid_count(ob.evaluated_get(current).data)
    scene=bpy.data.scenes.new('Blender Link Stack Preview')
    copies=[]
    try:
        for q in (ob,cutter):
            copy=q.copy();copies.append(copy)
            scene.collection.objects.link(copy)
            copy.matrix_world=q.matrix_world.copy()
        target,tool=copies
        next(m for m in target.modifiers if m.type=='BOOLEAN').object=tool
        layer=scene.view_layers[0]
        with bpy.context.temp_override(scene=scene,view_layer=layer,object=target,active_object=target,
                                       selected_objects=[target],selected_editable_objects=[target]):
            layer.objects.active=target
            target.select_set(True)
            layer.update()
            require(all(math.isclose(src.matrix_world[i][j],copy.matrix_world[i][j],rel_tol=1e-6,abs_tol=1e-6)
                        for src,copy in zip((ob,cutter),copies) for i in range(4) for j in range(4)),
                    "堆栈预览不支持变化或剪切的世界变换")
            require(bpy.ops.object.modifier_move_to_index(modifier=second.name,index=0)=={'FINISHED'},
                    "Blender 未能调换修改器")
            layer.update()
            mesh=target.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
            after=solid_count(mesh)
            return {"object":ob.name,"operand":cutter.name,"before":before,"after":after,
                    "order":data['order'],"next":list(reversed(data['order'])),"mesh":bits(mesh,Matrix.Identity(4))}
    finally:
        for obj in reversed(copies):
            bpy.data.objects.remove(obj,do_unlink=True)
        bpy.data.scenes.remove(scene)

def commit_reorder_pair(ob,data):
    from mathutils import Matrix
    plan=reorder_pair_preview(ob,data)
    _,cutter,second=reorder_pair_inputs(ob,data)
    before_mesh=ob.data; before_matrix=ob.matrix_world.copy()
    with bpy.context.temp_override(object=ob,active_object=ob,selected_objects=[ob],selected_editable_objects=[ob]):
        require(bpy.ops.object.modifier_move_to_index(modifier=second.name,index=0)=={'FINISHED'},
                "Blender 未能实际调换修改器")
    bpy.context.view_layer.update()
    ev=ob.evaluated_get(bpy.context.evaluated_depsgraph_get())
    require(ob.data==before_mesh and ob.matrix_world==before_matrix and [m.name for m in ob.modifiers]==plan['next']
            and next(m for m in ob.modifiers if m.type=='BOOLEAN').object==cutter
            and bits(ev.data,Matrix.Identity(4))==plan['mesh'],"确实写入的几何与预览不同，未保存")

def reorder_selected_mirror(ob,data):
    require(isinstance(data,dict) and set(data)=={'modifier','order','direction'} and
            type(data['modifier']) is str and data['direction'] in ('UP','DOWN'),"镜像顺序参数无效")
    require(editable(ob) and ob.visible_get() and not ob.hide_select,"只支持可见、可选的本地网格")
    slots,mirror,array,array_before=bounded_selected_pair(ob,data['modifier'],LIMIT)
    names=[m.name for m in slots]
    require(data['order']==names,"修改器顺序已变化，请重新选择")
    current=slots.index(mirror)
    dest=current+(-1 if data['direction']=='UP' else 1)
    require(0<=dest<len(slots),"所选镜像已位于该边界")
    layer=bpy.context.view_layer
    identity=[m.as_pointer() for m in slots]
    original_mesh=ob.data
    original_matrix=ob.matrix_world.copy()
    original_mirror=mirror_settings(mirror)
    selected=[o.name for o in layer.objects if o.select_get()]
    old_active=layer.objects.active
    with bpy.context.temp_override(object=ob,active_object=ob,selected_objects=[ob],selected_editable_objects=[ob]):
        require(bpy.ops.object.modifier_move_to_index(modifier=mirror.name,index=dest)=={'FINISHED'},
                "Blender 未能移动所选镜像")
    layer.update()
    require([m.as_pointer() for m in ob.modifiers]==list(reversed(identity)) and ob.data==original_mesh and
            ob.matrix_world==original_matrix and mirror_settings(mirror)==original_mirror and
            array_signature(array)==array_before and layer.objects.active==old_active and
            selected==[o.name for o in layer.objects if o.select_get()],
            "修改器顺序以外的状态发生变化，未保存")


def prepare_mirror_bake(ob,data):
    require(isinstance(data,dict) and type(data.get('modifier')) is str,"镜像应用参数无效")
    require(editable(ob) and ob.visible_get() and not ob.hide_select and ob.mode=='OBJECT',
            "只支持可见、可选并可编辑的本地目标")
    require(len(ob.modifiers)>0,"没有可应用的镜像")
    mod=ob.modifiers[0]
    require(mod.type=='MIRROR' and mod.show_viewport and mod.name==data['modifier'] and
            mod.mirror_object is None and any(mod.use_axis),
            "镜像设置已变化，或使用了当前不支持的独立参考对象")
    require(max(sizes(ob.data))<=LIMIT and len(ob.data.loops)<=LIMIT*4,"镜像输入超过编辑上限")
    def describe(target):
        result=sizes(target)
        require(0<result[0] and max(result)<=LIMIT and len(target.loops)<=LIMIT*4,"镜像结果为空或超过编辑上限")
        on_plane=[sum(abs(v.co[i])<1e-6 for v in target.vertices) if active else None
                  for i,active in enumerate(mod.use_axis)]
        return {'object':ob.name,'modifier':mod.name,'settings':mirror_settings(mod),
                'before':sizes(ob.data),'after':result,'onPlane':on_plane,
                'retained':[m.name for m in list(ob.modifiers)[1:]],'mesh':bits(target,Matrix.Identity(4))}
    if len(ob.modifiers)>1:
        return read_mirror_only(ob,mod.name,describe,limit=LIMIT),mod
    return describe(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).data),mod


def bake_mirror(ob,data):
    plan,mod=prepare_mirror_bake(ob,data)
    tail=list(ob.modifiers)[1:]
    saved_tail=[(m.as_pointer(),array_signature(m)) for m in tail]
    full_before=bits(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).data,Matrix.Identity(4)) if tail else None
    matrix=ob.matrix_world.copy()
    layer=bpy.context.view_layer
    selected=[obj.name for obj in layer.objects if obj.select_get()]
    active_name=layer.objects.active.name if layer.objects.active else None
    with bpy.context.temp_override(object=ob,active_object=ob,selected_objects=[ob],selected_editable_objects=[ob]):
        require(bpy.ops.object.modifier_apply(modifier=mod.name)=={'FINISHED'},"Blender 无法应用当前镜像")
    layer.update()
    require([(m.as_pointer(),array_signature(m)) for m in ob.modifiers]==saved_tail and
            (not tail or bits(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).data,Matrix.Identity(4))==full_before) and
            sizes(ob.data)==plan['after'] and
            bits(ob.data,Matrix.Identity(4))==plan['mesh'] and ob.matrix_world==matrix and
            selected==[obj.name for obj in layer.objects if obj.select_get()] and
            active_name==(layer.objects.active.name if layer.objects.active else None),
            "实际结果与镜像预览不同，未保存")
    return plan


def prepare_boolean_bake(ob,data):
    require(isinstance(data,dict) and type(data.get('operand')) is str and
            type(data.get('operation')) is str and data.get('modifier')=='Web Boolean',"应用布尔参数无效")
    require(editable(ob) and ob.visible_get() and not ob.hide_select and ob.mode=='OBJECT',
            "只支持可见、可选并可编辑的本地目标")
    require(len(ob.modifiers)==1,"应用预览只支持目标上唯一一个网页布尔修改器")
    mod=ob.modifiers[0]
    require(mod.name==data['modifier'] and mod.type=='BOOLEAN' and mod.solver=='EXACT' and mod.show_viewport and
            mod.operand_type=='OBJECT' and mod.operation==data['operation'] and mod.object is not None and
            mod.object.name==data['operand'] and not mod.use_self and not mod.use_hole_tolerant,
            "布尔设置已变化，或使用了当前不支持的选项")
    cutter=obj_named(data['operand'])
    require(cutter.visible_get() and not cutter.hide_select and cutter.mode=='OBJECT',"切割体或参与物体已经隐藏")
    preview=boolean_readonly(ob,cutter,mod.operation)
    require(preview['count'][2]>0,"求值结果为空，不会烘焙到原网格")
    live=ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
    require(sizes(live)==preview['count'] and bits(live,Matrix.Identity(4))==preview['mesh'],
            "实际求值与可写入预览不同，未应用")
    return {'object':ob.name,'operand':cutter.name,'operation':mod.operation,'modifier':mod.name,
            'before':sizes(ob.data),'after':preview['count'],'mesh':preview['mesh']},mod,cutter


def bake_boolean(ob,data):
    plan,mod,cutter=prepare_boolean_bake(ob,data)
    matrix=ob.matrix_world.copy()
    cutter_matrix=cutter.matrix_world.copy()
    cutter_mesh=cutter.data
    layer=bpy.context.view_layer
    selected=[o.name for o in layer.objects if o.select_get()]
    active_name=layer.objects.active.name if layer.objects.active else None
    with bpy.context.temp_override(object=ob,active_object=ob,selected_objects=[ob],selected_editable_objects=[ob]):
        require(bpy.ops.object.modifier_apply(modifier=mod.name)=={'FINISHED'},"Blender 无法应用当前修改器")
    layer.update()
    require(not ob.modifiers and sizes(ob.data)==plan['after'] and
            bits(ob.data,Matrix.Identity(4))==plan['mesh'] and ob.matrix_world==matrix and
            cutter.data==cutter_mesh and cutter.matrix_world==cutter_matrix and cutter.visible_get() and
            active_name==(layer.objects.active.name if layer.objects.active else None) and
            selected==[o.name for o in layer.objects if o.select_get()],
            "实际结果与预览不一致或相邻物体被改变，未保存")
    return plan


def quick_boolean_plan(target,cutter,picked,operation):
    require(isinstance(picked,list) and len(picked)==2 and all(type(x) is str for x in picked) and
            set(picked)=={target.name,cutter.name} and target!=cutter,
            "请选择两个不同的网格：活动物体为目标")
    require(all(o.visible_get() and not o.hide_select and o.mode=='OBJECT' and not o.modifiers and
                not o.library and not o.override_library and not o.data.library and
                not o.parent and not o.children and not o.constraints and not o.animation_data and
                not o.rigid_body and not o.particle_systems for o in (target,cutter)),
            "快速布尔只支持两个可见可选、无修改器与复杂依赖的本地网格")
    return boolean_readonly(target,cutter,operation,measure=True)


def boolean_diagnostics(target, cutter):
    require(target!=cutter,"布尔对象不能引用自身")
    a,b=input_measure(target,True),input_measure(cutter)
    relation="NO_BOUNDS"
    if a["bounds"] and b["bounds"]:
        amin,amax=a["bounds"]; bmin,bmax=b["bounds"]
        overlap=[min(amax[i], bmax[i])-max(amin[i], bmin[i]) for i in range(3)]
        unit=max(1.0,*[max(amax[i]-amin[i],bmax[i]-bmin[i]) for i in range(3)])
        eps=unit*1e-6
        ainb=all(bmin[i]-eps<=amin[i] and amax[i]<=bmax[i]+eps for i in range(3))
        bina=all(amin[i]-eps<=bmin[i] and bmax[i]<=amax[i]+eps for i in range(3))
        relation=("DISJOINT" if min(overlap)<-eps else "TOUCHING" if min(overlap)<=eps else
                  "SAME_BOUNDS" if ainb and bina else "CUTTER_BOUNDS_INSIDE" if bina else
                  "TARGET_BOUNDS_INSIDE" if ainb else "OVERLAP")
    return {"target":a,"cutter":b,"boundsRelation":relation}

def native_edge_marker_values(me, name):
    """Read only well-formed original FLOAT/EDGE attributes for visual marks."""
    attr = me.attributes.get(name)
    if attr is None:
        return []
    if attr.domain != 'EDGE' or attr.data_type != 'FLOAT' or len(attr.data) != len(me.edges):
        return None
    values = []
    for i, item in enumerate(attr.data):
        value = float(item.value)
        if not math.isfinite(value) or not 0.0 <= value <= 1.0:
            return None
        if value > 0.0:
            values.append([i, value])
    return values


def native_vertex_crease_values(me):
    """Read original, strict POINT/FLOAT crease; never assume absent values."""
    attr = me.attributes.get('crease_vert')
    if attr is None:
        return []
    if attr.domain != 'POINT' or attr.data_type != 'FLOAT' or len(attr.data) != len(me.vertices):
        return None
    values = []
    for i, item in enumerate(attr.data):
        value = float(item.value)
        if not math.isfinite(value) or not 0.0 <= value <= 1.0:
            return None
        if value > 0.0:
            values.append([i, value])
    return values


def visible_mesh_diagnostics(me):
    """Blender Select by Trait categories on the original cage."""
    bm = bmesh.new()
    try:
        bm.from_mesh(me)
        for seq in (bm.verts, bm.edges, bm.faces):
            seq.index_update()
        hidden_edges = {e.index for e in me.edges if e.hide}
        hidden_verts = {v.index for v in me.vertices if v.hide}
        def edge_visible(e):
            return e.index not in hidden_edges and not any(v.index in hidden_verts for v in e.verts)
        return {
            "edgeFaceCounts":[len(e.link_faces) if edge_visible(e) else None for e in bm.edges],
            "nonManifoldEdges":[e.index for e in bm.edges if edge_visible(e)
                                and (not e.is_manifold or not e.is_contiguous)],
            "looseGeometry":{
                "v":[v.index for v in bm.verts if v.index not in hidden_verts and not v.link_edges],
                "e":[e.index for e in bm.edges if edge_visible(e) and e.is_wire],
                "f":[f.index for f in bm.faces if not me.polygons[f.index].hide
                     and all(edge_visible(e) and e.is_boundary for e in f.edges)],
            },
        }
    finally:
        bm.free()


def bits(me, matrix):
    count = sizes(me)
    require(max(count) <= LIMIT and len(me.loops) <= LIMIT * 4,
            "当前视口仅支持每个网格至多 30000 点、边或面")
    me.calc_loop_triangles()
    return {
        "vertices": [[round(x, 7) for x in matrix @ v.co] for v in me.vertices],
        "edges": [list(e.vertices) for e in me.edges],
        "faces": [list(p.vertices) for p in me.polygons],
        "hidden": {k:[x.index for x in seq if x.hide]
                   for k,seq in [('v',me.vertices),('e',me.edges),('f',me.polygons)]},
        "tri": [[*list(t.vertices), t.polygon_index] for t in me.loop_triangles],
    }

def display_bits(me):
    """Snapshot-only corner normals. Keep geometry-equivalence comparisons unchanged."""
    from mathutils import Matrix
    result = bits(me, Matrix.Identity(4))
    if me.has_custom_normals or any(p.use_smooth for p in me.polygons):
        normals = [tuple(round(float(x), 7) for x in n.vector) for n in me.corner_normals]
        result["triNormals"] = [[normals[i] for i in t.loops] for t in me.loop_triangles]
    return result

def native_face_normal_vectors(me):
    """Read original native face centers/normals only; omit hidden/degenerate data."""
    try:
        result = []
        for face in me.polygons:
            if face.hide or not math.isfinite(face.area) or face.area <= 0:
                result.append(None)
                continue
            center = [float(x) for x in face.center]
            normal = [float(x) for x in face.normal]
            length_squared = sum(x*x for x in normal)
            result.append([center, normal] if
                          all(math.isfinite(x) for x in center + normal) and
                          abs(length_squared - 1) < 1e-5 else None)
        return result
    except (AttributeError, ReferenceError, RuntimeError, TypeError, ValueError, OverflowError):
        return None


def native_vertex_normal_vectors(me):
    """Read original MeshVertex.normal, not custom/split corner normals."""
    try:
        result = []
        for vertex in me.vertices:
            if vertex.hide:
                result.append(None)
                continue
            position = [float(x) for x in vertex.co]
            normal = [float(x) for x in vertex.normal]
            length_squared = sum(x*x for x in normal)
            result.append([position, normal] if
                          all(math.isfinite(x) for x in position + normal) and
                          abs(length_squared - 1) < 1e-5 else None)
        return result
    except (AttributeError, ReferenceError, RuntimeError, TypeError, ValueError, OverflowError):
        return None


def native_split_normal_vectors(me):
    """Original per-loop native corner normals; never infer from triangulation."""
    try:
        loops, normals = me.loops, me.corner_normals
        if len(loops) != len(normals):
            return None
        result = [None] * len(loops)
        seen = set()
        for face in me.polygons:
            if len(face.loop_indices) != len(face.vertices):
                return None
            for loop_id, vertex_id in zip(face.loop_indices, face.vertices):
                if not 0 <= loop_id < len(loops) or loop_id in seen:
                    return None
                seen.add(loop_id)
                if loops[loop_id].vertex_index != vertex_id or not 0 <= vertex_id < len(me.vertices):
                    return None
                vertex = me.vertices[vertex_id]
                if face.hide or vertex.hide:
                    continue
                position = [float(x) for x in vertex.co]
                normal = [float(x) for x in normals[loop_id].vector]
                length_squared = sum(x*x for x in normal)
                if all(math.isfinite(x) for x in position + normal) and abs(length_squared - 1) < 1e-5:
                    result[loop_id] = [face.index, vertex_id, position, normal]
        return result if len(seen) == len(loops) else None
    except (AttributeError, ReferenceError, RuntimeError, TypeError, ValueError, OverflowError, IndexError):
        return None


def protect_direct_mesh_transform(ob):
    require(editable(ob) and ob.visible_get() and not ob.hide_select and ob.mode=='OBJECT',
            "只支持可选、可见、本地独立网格的物体模式")
    require(not ob.parent and not ob.children and not ob.animation_data and not ob.constraints and
            not ob.modifiers and not ob.rigid_body and not ob.particle_systems,
            "父子层级、动画、约束及修改器暂不进行应用")
    require(not (bpy.data.user_map(subset={ob}).get(ob,set())-{bpy.context.scene,*ob.users_collection}),
            "另有对象引用该网格对象，未应用变换")
    require(ob.rotation_mode in ('XYZ','XZY','YXZ','YZX','ZXY','ZYX') and
            all(x==0 for x in (*ob.delta_location,*ob.delta_rotation_euler)) and
            all(x==1 for x in ob.delta_scale),"此版本仅处理普通欧拉旋转和无增量变换")
    require(max(sizes(ob.data))<=LIMIT and len(ob.data.loops)<=LIMIT*4 and len(ob.data.vertices)>0,
            "空网格或大小超过视口编辑限制")
    require(all(math.isfinite(x) for row in ob.matrix_world for x in row) and
            all(math.isfinite(x) and 1e-5<=x<=10000 for x in ob.scale),
            "负缩放或不可逆变换未应用")


def object_grab_block(ob):
    try:
        protect_direct_mesh_transform(ob)
        require(not any(ob.lock_location), "物体位置通道已锁定")
        coords(list(ob.location))
    except ValueError as e:
        return str(e)
    return None


def apply_object_grab(ob, data):
    reason=object_grab_block(ob)
    require(reason is None, reason or "物体不支持 G 移动")
    require(isinstance(data,dict) and set(data)=={'axis','delta'} and
            data['axis'] in (None,'X','Y','Z'), "物体移动参数无效")
    axis=data['axis']
    delta=coords(data['delta'])
    require(axis is None or all(axis==a or v==0 for a,v in zip('XYZ',delta)), "轴约束与移动值不一致")
    before=ob.location.copy()
    expected=before+delta
    coords(list(expected))
    require(expected!=before, "位置没有变化，未写入")
    rotation=ob.rotation_euler.copy()
    scale=ob.scale.copy()
    others=[o for o in bpy.context.selected_objects if o!=ob]
    try:
        for other in others: other.select_set(False)
        active(ob)
        require(list(bpy.context.selected_editable_objects)==[ob], "无法隔离当前对象，未移动")
        result=bpy.ops.transform.translate('EXEC_DEFAULT',value=delta,orient_type='GLOBAL',
            orient_matrix_type='GLOBAL',constraint_axis=tuple(axis==a for a in 'XYZ'),
            use_proportional_edit=False,snap=False,release_confirm=False)
        require(result=={'FINISHED'} and ob.location==expected and ob.rotation_euler==rotation and
                ob.scale==scale, "Blender 未完成指定移动，未保存")
    finally:
        for other in others: other.select_set(True)


def object_rotate_block(ob):
    try:
        protect_direct_mesh_transform(ob)
        require(not any(ob.lock_rotation), "物体旋转通道已锁定")
        coords(list(ob.location))
        require(bpy.context.scene.tool_settings.transform_pivot_point in
            ('MEDIAN_POINT','INDIVIDUAL_ORIGINS','ACTIVE_ELEMENT','BOUNDING_BOX_CENTER'),
            "物体 R 首版仅绕物体原点旋转，不支持游标枢轴")
    except ValueError as e:
        return str(e)
    return None


def apply_object_rotate(ob,data):
    reason=object_rotate_block(ob)
    require(reason is None,reason or "物体不支持 R 旋转")
    require(isinstance(data,dict) and set(data)=={'axis','angle','view'} and
            data['axis'] in ('X','Y','Z','VIEW'),"物体旋转参数无效")
    angle=data['angle'];axis=data['axis']
    require(type(angle) in (int,float) and math.isfinite(angle) and abs(angle)<=36000 and
        math.fmod(angle,360)!=0,"旋转角度无效或没有变化")
    if axis=='VIEW':
        n=coords(data['view'])
        require(math.isclose(n.length,1,rel_tol=1e-6,abs_tol=1e-6),"视角轴无效")
        n.normalize()
        up=Vector((0,0,1)) if abs(n.z)<.9 else Vector((0,1,0))
        x=up.cross(n).normalized();y=n.cross(x).normalized()
        orientation={'orient_axis':'Z','orient_type':'VIEW','orient_matrix_type':'VIEW',
            'orient_matrix':Matrix((x,y,n)).transposed(),'constraint_axis':(False,False,True)}
    else:
        require(data['view'] is None,"世界轴不需要视角轴")
        n=Vector(tuple(int(axis==a) for a in 'XYZ'))
        orientation={'orient_axis':axis,'orient_type':'GLOBAL','orient_matrix_type':'GLOBAL',
            'constraint_axis':tuple(axis==a for a in 'XYZ')}
    before=ob.rotation_euler.copy();loc=ob.location.copy();scale=ob.scale.copy()
    bpy.context.view_layer.update()
    expected=Matrix.Rotation(math.radians(angle),3,n)@ob.matrix_world.to_3x3()
    others=[o for o in bpy.context.selected_objects if o!=ob]
    try:
        for other in others:other.select_set(False)
        active(ob)
        require(list(bpy.context.selected_editable_objects)==[ob],"无法隔离当前对象，未旋转")
        result=bpy.ops.transform.rotate('EXEC_DEFAULT',value=math.radians(angle),center_override=loc,
            use_proportional_edit=False,snap=False,release_confirm=False,**orientation)
        bpy.context.view_layer.update()
        actual=ob.matrix_world.to_3x3()
        tolerance=2e-6*max(1,max(abs(v) for row in expected for v in row))
        require(result=={'FINISHED'} and ob.rotation_euler!=before and ob.location==loc and ob.scale==scale and
            all(abs(actual[i][j]-expected[i][j])<=tolerance for i in range(3) for j in range(3)),
            "Blender 未完成指定旋转，未保存")
    finally:
        for other in others:other.select_set(True)


def object_scale_block(ob):
    try:
        protect_direct_mesh_transform(ob)
        require(not any(ob.lock_scale), "物体缩放通道已锁定")
        coords(list(ob.location))
        require(bpy.context.scene.tool_settings.transform_pivot_point in
            ('MEDIAN_POINT','INDIVIDUAL_ORIGINS','ACTIVE_ELEMENT','BOUNDING_BOX_CENTER'),
            "物体 S 首版仅绕物体原点缩放，不支持游标枢轴")
    except ValueError as e:
        return str(e)
    return None


def object_scale_axis_map(ob):
    # A single global axis may scale one local TRS channel only if the
    # corresponding local basis column lies along that global axis.
    # Otherwise the world-space product can shear; do not fake that preview.
    matrix=ob.matrix_world.to_3x3()
    directions=[matrix.col[j].normalized() for j in range(3)]
    result={}
    for i,axis in enumerate('XYZ'):
        matches=[j for j,v in enumerate(directions) if abs(v[i])>1-1e-6 and
            all(abs(v[k])<=1e-6 for k in range(3) if k!=i)]
        if len(matches)==1:result[axis]=matches[0]
    return result


def apply_object_scale(ob,data):
    reason=object_scale_block(ob)
    require(reason is None,reason or "物体不支持 S 缩放")
    require(isinstance(data,dict) and set(data)=={'axis','factor'} and
            data['axis'] in ('UNIFORM','X','Y','Z'),"物体缩放参数无效")
    factor=data['factor'];axis=data['axis']
    require(type(factor) in (int,float) and math.isfinite(factor) and .0001<=factor<=1000 and factor!=1,
            "缩放仅支持正倍数 0.0001–1000 且必须改变大小")
    bpy.context.view_layer.update()
    axes=object_scale_axis_map(ob)
    require(axis=='UNIFORM' or axis in axes,"世界轴与局部轴不对齐；此版本仅允许均匀缩放或对齐轴，避免剪切误差")
    loc=ob.location.copy();rot=ob.rotation_euler.copy();scale=ob.scale.copy()
    local_index=axes.get(axis)
    target=[v*factor if axis=='UNIFORM' or i==local_index else v for i,v in enumerate(scale)]
    require(all(1e-5<=v<=10000 for v in target),"缩放后的本地通道超出允许范围")
    # Headless resize takes an explicit XYZ factor vector. Passing (f,f,f)
    # together with a constraint is NOT sufficient for nonuniform scaling.
    factors=Vector(tuple(factor if axis=='UNIFORM' or axis==a else 1 for a in 'XYZ'))
    expected=Matrix.Diagonal(factors)@ob.matrix_world.to_3x3()
    others=[o for o in bpy.context.selected_objects if o!=ob]
    try:
        for other in others:other.select_set(False)
        active(ob)
        require(list(bpy.context.selected_editable_objects)==[ob],"无法隔离当前对象，未缩放")
        result=bpy.ops.transform.resize('EXEC_DEFAULT',value=factors,orient_type='GLOBAL',
            orient_matrix_type='GLOBAL',constraint_axis=tuple(axis==a for a in 'XYZ'),
            center_override=loc,use_proportional_edit=False,snap=False,release_confirm=False)
        bpy.context.view_layer.update()
        actual=ob.matrix_world.to_3x3()
        tolerance=2e-6*max(1,max(abs(v) for row in expected for v in row))
        require(result=={'FINISHED'} and ob.scale!=scale and ob.location==loc and ob.rotation_euler==rot and
            all(math.isclose(a,b,rel_tol=2e-6,abs_tol=1e-7) for a,b in zip(ob.scale,target)) and
            all(abs(actual[i][j]-expected[i][j])<=tolerance for i in range(3) for j in range(3)),
            "Blender 未完成指定缩放，未保存")
    finally:
        for other in others:other.select_set(True)


def dimensions_edit_block(ob, display):
    try:
        protect_direct_mesh_transform(ob)
        require(display and all(x > 1e-6 for x in display["raw"]),
                "只调整三轴尺寸均为正值的网格")
        require(not all(ob.lock_scale), "三个缩放轴均已锁定")
    except ValueError as e:
        return str(e)
    return None


def apply_object_dimensions(ob,data):
    protect_direct_mesh_transform(ob)
    require(isinstance(data,dict),"尺寸参数无效")
    requested=coords(data.get('size'))
    actual=list(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).dimensions)
    require(all(math.isfinite(v) and v>1e-6 for v in actual) and all(v>1e-6 for v in requested),
            "首版只调整三轴尺寸均为正值的网格")
    old_scale=list(ob.scale)
    near=lambda a,b: math.isclose(a,b,rel_tol=1e-7,abs_tol=1e-7)
    changed=[not near(a,b) for a,b in zip(actual,requested)]
    require(any(changed),"尺寸没有变化")
    require(not any(move and lock for move,lock in zip(changed,ob.lock_scale)),"所设尺寸会改变锁定的缩放轴")
    next_scale=[old_scale[i]*requested[i]/actual[i] if changed[i] else old_scale[i] for i in range(3)]
    require(all(math.isfinite(v) and 1e-5<=v<=10000 for v in next_scale),"新尺寸对应的缩放超出范围")
    ob.scale=next_scale
    bpy.context.view_layer.update()
    evaluated=ob.evaluated_get(bpy.context.evaluated_depsgraph_get())
    require(all(math.isclose(a,b,rel_tol=2e-6,abs_tol=1e-6) for a,b in zip(evaluated.dimensions,requested)),
            "Blender 求值未达到所设尺寸，未保存")


def apply_transform_plan(ob,data):
    kind=data.get('kind') if isinstance(data,dict) else None
    require(kind in ('ROTATION','SCALE','ROTATION_SCALE'),"请选择应用旋转、缩放或两者")
    protect_direct_mesh_transform(ob)
    rotation=kind!='SCALE'
    scale=kind!='ROTATION'
    old_rotation=list(ob.rotation_euler);old_scale=list(ob.scale)
    need_rotation=rotation and any(abs(x)>1e-7 for x in old_rotation)
    need_scale=scale and any(abs(x-1)>1e-7 for x in old_scale)
    require(need_rotation or need_scale,"变换已经归一，没有写入")
    return {'object':ob.name,'kind':kind,'count':sizes(ob.data),
            'oldRotation':[math.degrees(x) for x in old_rotation],
            'oldScale':old_scale,
            'rotation':[0,0,0] if rotation else [math.degrees(x) for x in old_rotation],
            'scale':[1,1,1] if scale else old_scale}


def apply_mesh_transform(ob,data):
    plan=apply_transform_plan(ob,data)
    matrix=ob.matrix_world.copy()
    before=[matrix@v.co for v in ob.data.vertices]
    locations=ob.location.copy()
    layer=bpy.context.view_layer
    selected=[o for o in layer.objects if o.select_get()]
    active_before=layer.objects.active
    try:
        for other in selected:
            other.select_set(False)
        ob.select_set(True)
        layer.objects.active=ob
        require(bpy.ops.object.transform_apply(location=False,rotation=plan['kind']!='SCALE',
                                               scale=plan['kind']!='ROTATION',properties=False)=={'FINISHED'},
                "Blender 未完成应用变换")
    finally:
        ob.select_set(False)
        for other in selected:
            other.select_set(True)
        layer.objects.active=active_before
    layer.update()
    require(sizes(ob.data)==plan['count'] and ob.location==locations and
            all(abs(math.degrees(x)-y)<1e-5 for x,y in zip(ob.rotation_euler,plan['rotation'])) and
            all(abs(x-y)<1e-5 for x,y in zip(ob.scale,plan['scale'])) and
            all((ob.matrix_world@v.co-p).length<=max(2e-5,5e-7*p.length) for v,p in zip(ob.data.vertices,before)),
            "应用变换改变了世界几何或没有归一，未保存")
    return plan


def origin_to_cursor_plan(ob):
    protect_direct_mesh_transform(ob)
    require(not any(ob.lock_location), "对象锁定了位置，未移动原点")
    scene=bpy.context.scene
    old=ob.matrix_world.translation.copy()
    target=scene.cursor.location.copy()
    require(all(math.isfinite(v) and abs(v)<=10000 for v in (*old,*target)),
            "当前原点或 3D 游标超出编辑范围")
    require((old-target).length>1e-6,"原点已在 3D 游标处，没有写入")
    return {'object':ob.name,'oldOrigin':list(old),'origin':list(target),'count':sizes(ob.data)}


def origin_to_cursor(ob):
    plan=origin_to_cursor_plan(ob)
    scene=bpy.context.scene
    layer=bpy.context.view_layer
    pos=scene.cursor.location.copy()
    cursor_rot=scene.cursor.rotation_quaternion.copy()
    matrix=ob.matrix_world.copy()
    before=[matrix@v.co for v in ob.data.vertices]
    selected=[o for o in layer.objects if o.select_get()]
    active_before=layer.objects.active
    try:
        for other in selected:
            other.select_set(False)
        ob.select_set(True)
        layer.objects.active=ob
        require(bpy.ops.object.origin_set(type='ORIGIN_CURSOR')=={'FINISHED'},
                "Blender 未完成原点设置")
    finally:
        ob.select_set(False)
        for other in selected:
            other.select_set(True)
        layer.objects.active=active_before
    layer.update()
    require(sizes(ob.data)==plan['count'] and scene.cursor.location==pos and
            scene.cursor.rotation_quaternion==cursor_rot and (ob.matrix_world.translation-pos).length<1e-5 and
            all(abs(matrix[i][j]-ob.matrix_world[i][j])<1e-6 for i in range(3) for j in range(3)) and
            all((ob.matrix_world@v.co-p).length<=max(2e-5,5e-7*p.length) for v,p in zip(ob.data.vertices,before)),
            "原点、世界几何或 3D 游标未保持预期，未保存")
    return plan


def origin_geometry_guard(ob):
    protect_direct_mesh_transform(ob)
    require(bpy.context.mode=='OBJECT' and origin_local_id(ob) and origin_local_id(ob.data) and
            not ob.data.animation_data and not ob.data.has_custom_normals and
            ob.instance_type=='NONE' and not any(ob.lock_location),
            "仅支持可移动原点的普通本地独占网格")
    require(all(math.isfinite(x) and abs(x)<=10000 for v in ob.data.vertices for x in v.co) and
            all(math.isfinite(x) and abs(x)<=10000 for x in ob.matrix_world.translation),
            "原始几何或原点超出编辑范围")
    # This existing signature covers native topology, non-position attributes,
    # UV roles, materials, hidden/selected bits and vertex group weights.
    return origin_mesh_signature(ob)


def origin_surface_guard(ob,for_volume=False):
    signature=origin_geometry_guard(ob)
    mesh=ob.data
    label="体积质心" if for_volume else "表面积重心"
    require(len(mesh.polygons)>0,f"原生{label}需要至少一个有效面")
    # Blender4.3.2 mesh_evaluate.cc face_area_centroid_calc uses a signed
    # triangle fan and falls back to vertex median if a zero-area face
    # leads to non-finite accumulated centroid. Do not advertise that as
    # a surface result. Check local native areas and planarity only;
    # the center is calculated exclusively by the Blender operator.
    for face in mesh.polygons:
        area=float(face.area);normal=face.normal.copy()
        points=[mesh.vertices[i].co.copy() for i in face.vertices]
        require(len(points)>=3 and math.isfinite(area) and area>1e-8 and
                all(math.isfinite(x) for x in normal) and abs(normal.length-1)<1e-5,
                "每个原始面必须具有有限正面积，避免原生重心退化" if for_volume else "每个原始面必须具有有限正面积，避免原生回退顶点中点")
        offsets=[p-points[0] for p in points]
        extent=max(p.length for p in offsets)
        require(all(abs(p.dot(normal))<=max(1e-6,2e-6*extent) for p in offsets),
                f"{label}首版只支持平面原始面")
        signed=[.5*offsets[i].cross(offsets[i+1]).dot(normal) for i in range(1,len(offsets)-1)]
        total=math.fsum(signed)
        require(all(math.isfinite(x) for x in signed) and total>1e-8 and
                abs(total-area)<=max(1e-6,area*1e-5) and
                math.fsum(abs(x) for x in signed)<=max(1e-6,area*16),
                "原始面的原生有符号面积不可信，未计算重心")
    return signature


def origin_volume_guard(ob):
    mesh=ob.data
    require(4<=len(mesh.vertices)<=256 and 4<=len(mesh.polygons)<=512 and
            len(mesh.vertices)*len(mesh.polygons)<=65536,
            "体积质心首版只支持有限大小的单个凸封闭网格")
    signature=origin_surface_guard(ob,for_volume=True)
    points=[v.co.copy() for v in mesh.vertices]
    extent=math.sqrt(math.fsum((max(v[i] for v in points)-min(v[i] for v in points))**2 for i in range(3)))
    tolerance=max(1e-6,2e-6*extent)
    require(math.isfinite(extent) and extent>tolerance and
            all((a-b).length>tolerance for i,a in enumerate(points) for b in points[i+1:]),
            "体积质心不支持重合或退化顶点")
    bm=bmesh.new()
    try:
        bm.from_mesh(mesh)
        bm.normal_update()
        require(len(bm.verts)==len(mesh.vertices) and len(bm.edges)==len(mesh.edges) and len(bm.faces)==len(mesh.polygons) and
                all(v.is_manifold and len(v.link_edges)>=3 for v in bm.verts) and
                all(e.is_manifold and e.is_contiguous and len(e.link_faces)==2 for e in bm.edges),
                "体积质心需要封闭有向一致的流形壳体，不支持开放、翻面或非流形网格")
        # One connected shell, no handles, with actual native outward signed volume.
        bm.faces.ensure_lookup_table()
        visited={bm.faces[0]};pending=[bm.faces[0]]
        while pending:
            face=pending.pop()
            for edge in face.edges:
                for adjacent in edge.link_faces:
                    if adjacent not in visited:visited.add(adjacent);pending.append(adjacent)
        require(len(visited)==len(bm.faces) and len(bm.verts)-len(bm.edges)+len(bm.faces)==2,
                "体积质心首版仅支持单个无孔凸封闭壳体，不支持多壳")
        volume=float(bm.calc_volume(signed=True))
        require(math.isfinite(volume) and volume>max(1e-8,extent**3*1e-8),
                "需要外向一致且原生有符号体积为正的非退化壳体")
        # Convex half-space witness, not a substitute center calculation.
        # Restrict unresolved self-intersecting/concave shells rather than
        # returning Blender's non-manifold median fallback as a volume result.
        for face in bm.faces:
            normal=face.normal.copy();loop=[v.co.copy() for v in face.verts]
            require(abs(normal.length-1)<1e-5 and len(loop)>=3,
                    "体积质心需要有效的外向平面")
            plane=[(v-loop[0]).dot(normal) for v in points]
            require(all(d<=tolerance for d in plane) and any(d < -tolerance for d in plane),
                    "体积质心首版不支持凹壳、自交或不可证凸闭壳")
            for i,p in enumerate(loop):
                edge=loop[(i+1)%len(loop)]-p
                edge_tol=max(1e-10,edge.length*tolerance)
                sides=[edge.cross(q-p).dot(normal) for j,q in enumerate(loop)
                       if j not in (i,(i+1)%len(loop))]
                require(all(side>edge_tol for side in sides),
                        "体积质心首版只支持严格凸的简单多边面")
        return signature,volume
    finally:
        bm.free()


def native_origin_geometry(ob,scene,layer,signature,move_geometry=False,surface=False,volume=False):
    matrix=ob.matrix_world.copy()
    local_before=[v.co.copy() for v in ob.data.vertices]
    before=[matrix@v for v in local_before]
    require(all(math.isfinite(v) for point in before for v in point),"世界几何非有限")
    cursor=scene.cursor.matrix.copy()
    rotation=cursor_rotation_signature(scene.cursor)
    pivot=scene.tool_settings.transform_pivot_point
    location=ob.location.copy()
    channels=(ob.rotation_mode,tuple(ob.rotation_euler),tuple(ob.scale))
    selected={o:o.select_get(view_layer=layer) for o in layer.objects}
    active_before=layer.objects.active
    try:
        for other,flag in selected.items():
            if flag!=(other==ob):other.select_set(other==ob,view_layer=layer)
        layer.objects.active=ob
        require(layer.objects.active==ob and [o for o in layer.objects if o.select_get(view_layer=layer)]==[ob],
                "无法隔离原生物体选区")
        # In the disposable scene there is no matching window view layer.
        # Explicit context entries describe the actual isolated layer selection.
        overrides={} if scene==bpy.context.scene else dict(active_object=ob,object=ob,
                    selected_objects=[ob],selected_editable_objects=[ob])
        with bpy.context.temp_override(scene=scene,view_layer=layer,**overrides):
            require(bpy.context.scene==scene and bpy.context.view_layer==layer and
                    bpy.context.active_object==ob and list(bpy.context.selected_editable_objects)==[ob] and
                    bpy.ops.object.origin_set.poll(),"无法隔离原生设置原点上下文")
            # Leave center UNSET: Blender4.3.2 object_transform.cc uses
            # Bounding Box only for native BOUNDING_BOX_CENTER, otherwise Median.
            require(bpy.ops.object.origin_set(type='ORIGIN_CENTER_OF_VOLUME' if volume else 'ORIGIN_CENTER_OF_MASS' if surface else 'GEOMETRY_ORIGIN' if move_geometry else 'ORIGIN_GEOMETRY')=={'FINISHED'},
                    "Blender 未完成原生设置原点")
    finally:
        for other,flag in selected.items():
            if other.select_get(view_layer=layer)!=flag:other.select_set(flag,view_layer=layer)
        layer.objects.active=active_before
    layer.update()
    target=ob.matrix_world.translation.copy()
    if not move_geometry:
        require((ob.location-location).length>1e-6 and (target-matrix.translation).length>1e-6,
                "原点已在原生几何中心，没有写入")
    require(all(math.isfinite(x) and abs(x)<=10000 for x in target) and
            channels==(ob.rotation_mode,tuple(ob.rotation_euler),tuple(ob.scale)) and
            scene.cursor.matrix==cursor and cursor_rotation_signature(scene.cursor)==rotation and
            scene.tool_settings.transform_pivot_point==pivot and layer.objects.active==active_before and
            all(o.select_get(view_layer=layer)==flag for o,flag in selected.items()) and
            signature==origin_mesh_signature(ob) and
            all(matrix[i][j]==ob.matrix_world[i][j] for i in range(3) for j in range(3)),
            "设置原点改变了受保护的属性或原生选区，未保存")
    result={'oldOrigin':list(matrix.translation),'origin':list(target),'count':sizes(ob.data),
            'center':'VOLUME' if volume else 'SURFACE' if surface else 'BOUNDS' if pivot=='BOUNDING_BOX_CENTER' else 'MEDIAN'}
    if move_geometry:
        # Native GEOMETRY_TO_ORIGIN skips the object's inverse offset. Prove
        # one rigid translation from actual resulting original vertex coordinates.
        # This is a witness of the native result, not a calculated center.
        local_shift=ob.data.vertices[0].co-local_before[0]
        world_shift=matrix.to_3x3() @ local_shift
        require(local_shift.length>1e-6 and world_shift.length>1e-6,
                "几何体已在原生原点，没有写入")
        require(ob.location==location and ob.matrix_world==matrix and
                all(math.isfinite(x) and abs(x)<=10000 for v in ob.data.vertices for x in v.co) and
                all(((v.co-old)-local_shift).length<=max(2e-5,5e-7*old.length) and
                    ((ob.matrix_world@v.co-world)-world_shift).length<=max(2e-5,5e-7*world.length)
                    for v,old,world in zip(ob.data.vertices,local_before,before)),
                "几何体到原点改变了对象矩阵或几何相对形状，未保存")
        result.update(localShift=list(local_shift),worldShift=list(world_shift))
    else:
        require(all((ob.matrix_world@v.co-p).length<=max(2e-5,5e-7*p.length) for v,p in zip(ob.data.vertices,before)),
                "原点到几何体改变了受保护的世界几何，未保存")
    return result


def origin_to_geometry_plan(ob,move_geometry=False,surface=False,volume=False):
    if volume:signature,volume_witness=origin_volume_guard(ob)
    else:signature=origin_surface_guard(ob) if surface else origin_geometry_guard(ob)
    source_coordinates=tuple(tuple(v.co) for v in ob.data.vertices)
    source_matrix=ob.matrix_world.copy()
    context=bpy.context;scene=context.scene;layer=context.view_layer
    scratch=mesh=probe=None
    try:
        scratch=bpy.data.scenes.new("Web Origin Geometry Preview")
        mesh=ob.data.copy();probe=ob.copy();probe.data=mesh
        scratch.collection.objects.link(probe)
        scratch_layer=scratch.view_layers[0]
        scratch.tool_settings.transform_pivot_point=scene.tool_settings.transform_pivot_point
        scratch_layer.update()
        require(probe.matrix_world==ob.matrix_world,"隔离预览的原始变换无法核验")
        plan=native_origin_geometry(probe,scratch,scratch_layer,origin_mesh_signature(probe),move_geometry,surface,volume)
        if volume:plan["localVolume"]=volume_witness
        return {'object':ob.name,**plan}
    finally:
        if probe is not None:bpy.data.objects.remove(probe,do_unlink=True)
        if mesh is not None:bpy.data.meshes.remove(mesh)
        if scratch is not None:bpy.data.scenes.remove(scratch)
        layer.update()
        require(origin_mesh_signature(ob)==signature and tuple(tuple(v.co) for v in ob.data.vertices)==source_coordinates and
                ob.matrix_world==source_matrix,"隔离原点预览改变了原始网格")


def origin_to_geometry(ob,data):
    require(isinstance(data,dict) and not data,"原点到几何体不接受额外参数")
    plan=origin_to_geometry_plan(ob)
    signature=origin_geometry_guard(ob)
    result=native_origin_geometry(ob,bpy.context.scene,bpy.context.view_layer,signature)
    require(result=={k:v for k,v in plan.items() if k!='object'},
            "原生原点提交与隔离预览不一致，未保存")
    return result


def geometry_to_origin(ob,data):
    require(isinstance(data,dict) and not data,"几何体到原点不接受额外参数")
    plan=origin_to_geometry_plan(ob,True)
    signature=origin_geometry_guard(ob)
    result=native_origin_geometry(ob,bpy.context.scene,bpy.context.view_layer,signature,True)
    require(result=={k:v for k,v in plan.items() if k!='object'},
            "原生几何体提交与隔离预览不一致，未保存")
    return result


def origin_to_surface(ob,data):
    require(isinstance(data,dict) and not data,"原点到表面积重心不接受额外参数")
    plan=origin_to_geometry_plan(ob,surface=True)
    signature=origin_surface_guard(ob)
    result=native_origin_geometry(ob,bpy.context.scene,bpy.context.view_layer,signature,surface=True)
    require(result=={k:v for k,v in plan.items() if k!='object'},
            "原生表面积重心提交与隔离预览不一致，未保存")
    return result


def origin_to_volume(ob,data):
    require(isinstance(data,dict) and not data,"原点到体积质心不接受额外参数")
    plan=origin_to_geometry_plan(ob,volume=True)
    signature,volume_witness=origin_volume_guard(ob)
    result=native_origin_geometry(ob,bpy.context.scene,bpy.context.view_layer,signature,volume=True)
    result["localVolume"]=volume_witness
    require(result=={k:v for k,v in plan.items() if k!='object'},
            "原生体积质心提交与隔离预览不一致，未保存")
    return result


def rename_mesh(ob,data):
    require(isinstance(data,dict) and type(data.get('name')) is str,"对象名称无效")
    raw=data['name']
    require(not any(ord(c)<32 or ord(c)==127 for c in raw) and len(raw.encode('utf-8'))<=63,
            "新名称须在 63 字节以内且不含控制字符")
    name=raw.strip()
    require(name,"请输入新名称")
    require(ob.mode=='OBJECT' and ob.visible_get() and not ob.hide_select and
            not ob.library and not ob.override_library,
            "只可重命名可选的本地网格对象")
    require(ob.name!=name,"名称没有变化，未写入")
    require(bpy.data.objects.get(name) is None,"对象名称已经被占用")
    mesh=ob.data
    ob.name=name
    require(ob.name==name and ob.data==mesh,"Blender 未能保留对象身份，已取消")
    return ob


def shared_transform_allowed(ob):
    mesh=ob.data
    if not (ob.library is None and not ob.override_library and mesh.library is None and
            mesh.users-int(mesh.use_fake_user)>1 and not mesh.shape_keys and ob.visible_get() and
            not ob.hide_select and ob.mode=='OBJECT' and not ob.parent and not ob.children and
            not ob.constraints and not ob.animation_data and not ob.rigid_body and not ob.modifiers and
            not ob.particle_systems and len(ob.users_collection)==1 and not ob.users_collection[0].library and
            not ob.users_collection[0].override_library and
            not any((*ob.lock_location,*ob.lock_rotation,*ob.lock_scale))):
        return False
    collection=ob.users_collection[0]
    return (not any(scene!=bpy.context.scene and
                    (collection==scene.collection or collection in set(scene.collection.children_recursive))
                    for scene in bpy.data.scenes) and
            not (bpy.data.user_map(subset={ob}).get(ob,set())-{bpy.context.scene,collection}))


def duplicate_mesh_plan(ob,data,linked=False):
    require(isinstance(data,dict),"复制参数无效")
    require(editable(ob) and ob.visible_get() and not ob.hide_select and ob.mode=='OBJECT',
            "只支持可选、可见的本地独立网格")
    require(not ob.parent and not ob.children and not ob.constraints and not ob.animation_data and
            not ob.rigid_body and not ob.modifiers and not ob.particle_systems and
            len(ob.users_collection)==1 and not ob.users_collection[0].library and
            not ob.users_collection[0].override_library and not any(ob.lock_location),
            "首版不支持带层级、动画、修改器、位置锁或复杂集合的对象")
    collection=ob.users_collection[0]
    require(not any(scene!=bpy.context.scene and
                    (collection==scene.collection or collection in set(scene.collection.children_recursive))
                    for scene in bpy.data.scenes),
            "集合被其他场景共享，未复制")
    matrix=ob.matrix_world.copy()
    require(all(math.isfinite(v) for row in matrix for v in row) and
            abs(matrix.to_3x3().determinant())>1e-12,"物体变换不可逆")
    count=sizes(ob.data)
    require(0<count[0] and max(count)<=LIMIT and len(ob.data.loops)<=LIMIT*4,"空网格或网格超出复制上限")
    offset=coords(data.get('offset'))
    name=data.get('name','')
    require(type(name) is str and len(name.encode('utf-8'))<=63 and
            not any(ord(c)<32 or ord(c)==127 for c in name),"新对象名称须在 63 字节以内且不含控制字符")
    name=name.strip()
    if not name:
        for index in range(1,len(bpy.data.objects)+2):
            suffix=f'.{index:03d}'
            prefix=ob.name.encode('utf-8')[:63-len(suffix)].decode('utf-8','ignore')
            name=prefix+suffix
            if bpy.data.objects.get(name) is None:
                break
    require(bpy.data.objects.get(name) is None,"对象名称已经被占用")
    destination=matrix.copy()
    destination.translation=matrix.translation+offset
    return {'object':ob.name,'name':name,'offset':list(offset),'linked':linked,
            'origin':list(destination.translation),'count':count},destination


def duplicate_mesh(ob,data,linked=False):
    plan,dest=duplicate_mesh_plan(ob,data,linked)
    layer=bpy.context.view_layer
    mesh=ob.data
    original=ob.matrix_world.copy()
    new=ob.copy()
    if not linked:
        new.data=mesh.copy()
    new.name=plan['name']
    ob.users_collection[0].objects.link(new)
    new.location=ob.location + Vector(plan['offset'])
    layer.update()
    mesh_ok=(new.data==mesh and mesh.users==2) if linked else (new.data!=mesh and mesh.users==new.data.users==1)
    require(new.name==plan['name'] and mesh_ok and
            sizes(new.data)==plan['count'] and
            all(math.isclose(new.matrix_world[r][c],dest[r][c],rel_tol=2e-7,abs_tol=2e-5) and
                ob.matrix_world[r][c]==original[r][c] for r in range(4) for c in range(4)),
            "复制未保留原件与预览位姿，已取消")
    for other in layer.objects:
        if other.select_get():
            other.select_set(False)
    new.select_set(True)
    layer.objects.active=new
    return new


def single_user_mesh_plan(ob):
    require(shared_transform_allowed(ob),"只支持分离可编辑的本地共享网格，未执行")
    count=sizes(ob.data)
    require(0<count[0] and max(count)<=LIMIT and len(ob.data.loops)<=LIMIT*4,"空网格或网格超出编辑上限")
    return {'object':ob.name,'dataName':ob.data.name,'users':ob.data.users-int(ob.data.use_fake_user),'count':count}


def make_single_user_mesh(ob):
    plan=single_user_mesh_plan(ob)
    source=ob.data
    matrix=ob.matrix_world.copy()
    copy=source.copy()
    copy.use_fake_user=False
    ob.data=copy
    bpy.context.view_layer.update()
    require(ob.data==copy and copy!=source and copy.users==1 and
            source.users-int(source.use_fake_user)==plan['users']-1 and sizes(copy)==plan['count'] and
            matrix==ob.matrix_world,
            "未保留对象位置或未断开网格共享，已取消")
    return plan


def join_meshes_plan(target,data):
    require(isinstance(data,dict) and type(data.get('source')) is str,"选择一个要合并的来源网格")
    source=obj_named(data['source'])
    require(source!=target,"不能把对象合并到自身")
    for ob in (target,source):
        require(editable(ob) and ob.visible_get() and ob.mode=='OBJECT',"只支持可见、独立且处于物体模式的网格")
        require(not ob.modifiers and ob.parent is None and not ob.constraints and not ob.animation_data and
                not ob.rigid_body and not ob.vertex_groups and len(ob.users_collection)==1 and not ob.users_collection[0].library,
                "首版仅支持无修改器、父级、约束、动画和顶点组的本地网格")
        require(ob.matrix_world.to_3x3().determinant()>1e-12 and
                all(math.isfinite(x) for row in ob.matrix_world for x in row),"暂不支持翻转或不可逆物体变换")
    require(set(source.users_collection)==set(target.users_collection),"来源和目标必须属于同一集合")
    require([u.name for u in target.data.uv_layers]==[u.name for u in source.data.uv_layers],
            "首版要求两对象的 UV 层同名且顺序一致")
    allowed={bpy.context.scene,*source.users_collection}
    incoming=bpy.data.user_map(subset={source}).get(source,set())
    require(not (incoming-allowed),"来源仍被场景中的其他数据引用，未合并")
    target_count=sizes(target.data)
    source_count=sizes(source.data)
    total=[a+b for a,b in zip(target_count,source_count)]
    require(max(total)<=LIMIT and len(source.data.loops)+len(target.data.loops)<=LIMIT*4,"合并结果超过网格大小上限")
    return source,{'object':target.name,'source':source.name,'targetCount':target_count,'sourceCount':source_count,'total':total}


def join_meshes(target,data):
    source,plan=join_meshes_plan(target,data)
    target_name,source_name=target.name,source.name
    matrix=target.matrix_world.copy()
    local=matrix.inverted()@source.matrix_world
    expected=[v.co.copy() for v in target.data.vertices]+[local@v.co for v in source.data.vertices]
    layer=bpy.context.view_layer
    before={o.name for o in layer.objects if o.select_get()}
    for ob in layer.objects:
        if ob.select_get():ob.select_set(False)
    source.select_set(True)
    target.select_set(True)
    layer.objects.active=target
    try:
        require(bpy.ops.object.join()=={'FINISHED'},"Blender 未完成网格合并")
    finally:
        for ob in layer.objects:
            ob.select_set(ob.name in before or ob.name==target_name)
        layer.objects.active=target
    layer.update()
    require(bpy.data.objects.get(source_name) is None and sizes(target.data)==plan['total']
            and all(abs(matrix[r][c]-target.matrix_world[r][c])<=2e-6 for r in range(4) for c in range(4))
            and all((v.co-co).length<=2e-5 for v,co in zip(target.data.vertices,expected)),
            "合并未保留活动对象基准或原位置，已取消")
    return plan


def separate_islands_plan(ob,data):
    require(isinstance(data,dict) and data.get('mode')=='v',"首版分离仅支持点模式下选中的完整岛")
    require(editable(ob) and ob.visible_get(),"不能分离隐藏、共享或链接的对象")
    require(not ob.modifiers and ob.parent is None and not ob.constraints and not ob.animation_data
            and not ob.rigid_body and len(ob.users_collection)==1 and not ob.users_collection[0].library,
            "此版本仅支持无父级、修改器、约束、动画的单集合网格")
    name=data.get('name','')
    require(type(name) is str and len(name.encode())<=63 and not any(ord(c)<32 for c in name),
            "新对象名称须在 63 字节以内")
    name=name.strip()
    require(not name or bpy.data.objects.get(name) is None,"对象名称已经被占用")
    require(max(sizes(ob.data))<=LIMIT and len(ob.data.loops)<=LIMIT*4,"网格超过分离上限")
    bm=bmesh.new()
    try:
        bm.from_mesh(ob.data)
        bm.verts.ensure_lookup_table()
        found=pick(bm.verts,data.get('ids'))
        chosen=set(found)
        require(len(chosen)<len(bm.verts),"要保留原对象，不能分离全部顶点")
        attached=[]
        for e in bm.edges:
            n=sum(v in chosen for v in e.verts)
            require(n!=1,"仍有边连着未选点，请先选完整相连部件")
            if n==2:
                require(not e.hide,"所选部件有隐藏边，未分离")
                attached.append(e)
        faces=[f for f in bm.faces if all(v in chosen for v in f.verts)]
        require(not any(f.hide for f in faces),"所选部件有隐藏面，未分离")
        count=(len(chosen),len(attached),len(faces))
        return {'object':ob.name,'name':name,'selected':sorted(v.index for v in chosen),
                'separated':count,'remaining':tuple(a-b for a,b in zip(sizes(ob.data),count))}
    finally:
        bm.free()


def separate_islands(ob,data):
    plan=separate_islands_plan(ob,data)
    layer=bpy.context.view_layer
    previous=layer.objects.active
    old_selected={o for o in layer.objects if o.select_get()}
    previous_mode=tuple(bpy.context.tool_settings.mesh_select_mode)
    before=set(bpy.data.objects)
    for obj in old_selected:obj.select_set(False)
    ob.select_set(True)
    layer.objects.active=ob
    bpy.context.tool_settings.mesh_select_mode=(True,False,False)
    try:
        bpy.ops.object.mode_set(mode='EDIT')
        bpy.ops.mesh.select_all(action='DESELECT')
        bm=bmesh.from_edit_mesh(ob.data)
        bm.verts.ensure_lookup_table()
        for vid in plan['selected']:bm.verts[vid].select_set(True)
        bm.select_flush_mode()
        bmesh.update_edit_mesh(ob.data)
        require(bpy.ops.mesh.separate(type='SELECTED')=={'FINISHED'},"原生 Blender 未完成分离")
    finally:
        if ob.mode=='EDIT':bpy.ops.object.mode_set(mode='OBJECT')
        bpy.context.tool_settings.mesh_select_mode=previous_mode
        for obj in layer.objects:
            obj.select_set(obj in old_selected)
        layer.objects.active=previous
    made=list(set(bpy.data.objects)-before)
    require(len(made)==1 and made[0].type=='MESH',"没有找到唯一的新网格，未保存")
    copied=made[0]
    if plan['name']:copied.name=plan['name']
    require(not plan['name'] or copied.name==plan['name'],"Blender 未接受此对象名称")
    layer.update()
    require(tuple(sizes(copied.data))==plan['separated'] and tuple(sizes(ob.data))==plan['remaining']
            and {c.name for c in copied.users_collection}=={c.name for c in ob.users_collection}
            and all(abs(copied.matrix_world[r][c]-ob.matrix_world[r][c])<=2e-6 for r in range(4) for c in range(4)),
            "分离后的网格计数或空间变换没有保持，未保存")
    return copied.name


def save_viewport_pose(data):
    require(isinstance(data,dict),"视口输入无效")
    ws_name,sc_name=data.get('workspace'),data.get('screen')
    require(type(ws_name) is str and len(ws_name)<=256 and type(sc_name) is str and len(sc_name)<=256,
            "工作区不再可用")
    work=bpy.data.workspaces.get(ws_name)
    require(work is not None and len(work.screens)==1 and work.screens[0].name==sc_name,
            "只支持一个明确的原生工作区画面")
    candidates=[a.spaces.active for a in work.screens[0].areas if a.type=='VIEW_3D']
    require(len(candidates)==1 and candidates[0].region_3d and len(candidates[0].region_quadviews)==0,
            "工作区有多个 3D 视口或四分视图，未写入")
    sp=candidates[0]
    r=sp.region_3d
    projection=data.get('projection')
    require(type(projection) is str and projection in ('PERSP','ORTHO'),"只可保存普通透视或正交")
    target=coords(data.get('target'))
    raw=data.get('rotation')
    require(isinstance(raw,list) and len(raw)==4 and all(type(x) in (int,float) and math.isfinite(x) for x in raw),
            "视口旋转无效")
    q=Quaternion(raw)
    require(abs(q.magnitude-1)<=1e-5,"视口旋转必须归一化")
    q.normalize()
    def bound(field,lo,hi):
        v=data.get(field)
        require(type(v) in (int,float) and math.isfinite(v) and lo<=v<=hi,"视口距离、焦距或裁剪范围无效")
        return v
    distance=bound('distance',.0001,100000)
    lens=bound('lens',1,250)
    start=bound('clipStart',.000001,1000)
    end=bound('clipEnd',.001,1000000)
    require(start<end,"裁剪起点必须小于终点")
    near=lambda a,b: math.isclose(a,b,rel_tol=2e-6,abs_tol=2e-6)
    require(not (r.view_perspective==projection and abs(r.view_rotation.dot(q))>=1-1e-7
                 and (r.view_location-target).length<=2e-6 and near(r.view_distance,distance) and
                 near(sp.lens,lens) and near(sp.clip_start,start) and near(sp.clip_end,end)),"视角没有变化")
    r.view_perspective=projection
    r.view_rotation=q
    r.view_location=target
    r.view_distance=distance
    sp.lens=lens
    sp.clip_start=start
    sp.clip_end=end
    require(r.view_perspective==projection and abs(r.view_rotation.dot(q))>=1-1e-6
            and (r.view_location-target).length<=.00001 and near(r.view_distance,distance)
            and near(sp.lens,lens) and near(sp.clip_start,start) and near(sp.clip_end,end),
            "原生 Blender 未精确接受视角参数，未保存")


def ui_layout():
    layouts = []
    # Select Active Camera uses exactly this VIEW_3D's local camera (even
    # when unset) or the scene camera, not the preview projection fallback.
    # Publish only a proven visible/selectable original camera name; native
    # selection of a hidden/locked object cannot be represented by this web UI.
    scene = bpy.context.scene
    scene_ids = {item.as_pointer() for item in scene.objects}
    selectable_ids = {item.as_pointer() for item in bpy.context.selectable_objects}
    name_counts = {}
    for item in bpy.context.view_layer.objects:
        name_counts[item.name] = name_counts.get(item.name, 0) + 1
    def selection_camera(sp):
        local = bool(sp.use_local_camera)
        camera = sp.camera if local else scene.camera
        if camera is None or camera.type != 'CAMERA' or sp.local_view:
            return None
        identity = camera.as_pointer()
        if identity not in scene_ids or identity not in selectable_ids or name_counts.get(camera.name) != 1:
            return None
        return {"name": camera.name, "source": "LOCAL" if local else "SCENE"}
    for ws in bpy.data.workspaces:
        for sc in list(ws.screens)[:1]:
            areas = [{"kind": a.type, "ui": a.ui_type, "x": a.x, "y": a.y,
                      "w": a.width, "h": a.height} for a in sc.areas]
            viewport = next((a for a in sc.areas if a.type=="VIEW_3D"),None)
            view = None
            if viewport and viewport.spaces.active.region_3d:
                sp=viewport.spaces.active
                r=sp.region_3d
                view={"rotation":list(r.view_rotation),"target":list(r.view_location),"distance":r.view_distance,
                      "projection":r.view_perspective,"shading":sp.shading.type,"lens":sp.lens,"clipStart":sp.clip_start,"clipEnd":sp.clip_end,
                      "localCamera":scene_camera(sp.camera) if sp.use_local_camera and sp.camera else None,
                      "selectionCamera":selection_camera(sp),
                      "regions":{"sidebar":bool(sp.show_region_ui),"toolbar":bool(sp.show_region_toolbar),
                                 "sidebarWidth":next((r.width for r in viewport.regions if r.type=='UI'),None),
                                 "toolbarWidth":next((r.width for r in viewport.regions if r.type=='TOOLS'),None)}}
            layouts.append({"name": ws.name, "screen": sc.name, "areas": areas,"view":view})
    return layouts

def scene_camera(ob=None):
    scene=bpy.context.scene
    ob=ob if ob is not None else scene.camera
    if not ob or ob.type!='CAMERA':
        return None
    dg=bpy.context.evaluated_depsgraph_get()
    ev=ob.evaluated_get(dg)
    data=ev.data
    result={"name":ob.name,"type":data.type,"lens":data.lens,
            "shift":[data.shift_x,data.shift_y],"clip":[data.clip_start,data.clip_end],"orthoScale":data.ortho_scale if data.type=="ORTHO" else None}
    if data.type not in {'PERSP','ORTHO'}:
        return result
    r=scene.render
    width,height=max(1,r.resolution_x),max(1,r.resolution_y)
    proj=ev.calc_matrix_camera(dg,x=width,y=height,scale_x=r.pixel_aspect_x,scale_y=r.pixel_aspect_y)
    matrix=[x for row in ev.matrix_world.normalized() for x in row]
    flat=[x for row in proj for x in row]
    if not all(math.isfinite(x) for x in matrix+flat):
        return result
    result.update(matrix=matrix,projection=flat,
                  aspect=(width*r.pixel_aspect_x)/(height*r.pixel_aspect_y),frame=scene.frame_current)
    return result

def timeline_metadata(scene):
    return {
        "first":scene.frame_start, "last":scene.frame_end,
        "preview":[scene.frame_preview_start,scene.frame_preview_end] if scene.use_preview_range else None,
        "frame":scene.frame_current, "subframe":scene.frame_subframe,
        "fps":scene.render.fps, "fpsBase":scene.render.fps_base,
        "markers":[{"frame":m.frame,"name":m.name} for m in sorted(scene.timeline_markers,key=lambda m:m.frame)[:256]],
    }

INSPECTABLE={'CAMERA','LIGHT','EMPTY'}

def inspect_scene_object(ob, scene, *, preview=False):
    if ob.type not in INSPECTABLE:
        return None
    props={"location":list(ob.location), "scale":list(ob.scale)}
    data=ob.data
    if ob.type=='CAMERA':
        props.update(type=data.type,sceneCamera=ob==scene.camera,lens=data.lens,orthoScale=data.ortho_scale,
                     shift=[data.shift_x,data.shift_y],clip=[data.clip_start,data.clip_end])
    elif ob.type=='LIGHT':
        props.update(type=data.type,energy=data.energy,color=list(data.color))
        if data.type=='AREA':
            props["area"]={"shape":data.shape,"size":data.size,
                           "sizeY":data.size_y if data.shape in {'RECTANGLE','ELLIPSE'} else None}
    else:
        props.update(type=ob.empty_display_type,size=ob.empty_display_size)
        if os.environ.get("MODELER_DISABLE_REFERENCE_IMAGE")!="1":
            reference=reference_image_state(ob,preview=preview)
            if reference is not None: props["referenceImage"]=reference
            if os.environ.get("MODELER_DISABLE_REFERENCE_VIEWPORT")!="1":
                ref_view=reference_viewport_state(ob,reference_image_state,preview=preview)
                if ref_view is not None: props["referenceViewport"]=ref_view
                if os.environ.get("MODELER_DISABLE_REFERENCE_MANAGEMENT")!="1":
                    ref_manage=reference_management_state(ob,reference_image_state,preview=preview)
                    if ref_manage is not None: props["referenceManagement"]=ref_manage
    return props

def mixed_array_subsurf(ob, limit, *, target=None, patch=None, adding_kind=None):
    return mixed_array_subsurf_preview(
        ob, limit, max_count=ARRAY_MAX_COUNT, max_levels=SUBDIVISION_MAX_LEVELS,
        subdivide=subdivided_upper_bound, target=target, patch=patch, adding_kind=adding_kind)


def array_with_subsurf_block(ob, limit, *, target=None, patch=None, adding=False):
    mixed = mixed_array_subsurf(ob, limit, target=target, patch=patch,
                               adding_kind='ARRAY' if adding else None)
    return (mixed[1] if mixed is not None else
            array_preview_block(ob, limit, target=target, patch=patch, adding=adding))


def subsurf_with_array_block(ob, limit, *, target=None, patch=None, adding=False):
    mixed = mixed_array_subsurf(ob, limit, target=target, patch=patch,
                               adding_kind='SUBSURF' if adding else None)
    return (mixed[1] if mixed is not None else
            subdivision_preview_block(ob, limit, target=target, patch=patch, adding=adding))


def small_context_modifier_stack(ob):
    """Bound object-mode context evaluation to small ordinary modeling stacks."""
    if ob.type != 'MESH':
        return False
    if sum(sizes(ob.data)) > 3000 or len(ob.data.loops) > 4000:
        return False
    mixed = mixed_array_subsurf(ob, 3000)
    if mixed is not None:
        return mixed[1] is None
    if not (1 <= len(ob.modifiers) <= 2):
        return False
    if any(m.type == 'WELD' and m.show_viewport for m in ob.modifiers):
        return weld_preview_block(ob, 3000) is None
    if any(m.type == 'TRIANGULATE' and m.show_viewport for m in ob.modifiers):
        return triangulate_preview_block(ob, 3000) is None
    if any(m.type == 'SUBSURF' and m.show_viewport for m in ob.modifiers):
        return subdivision_preview_block(ob, 3000) is None
    if any(m.type == 'ARRAY' and m.show_viewport for m in ob.modifiers):
        return array_preview_block(ob, 3000) is None
    extended_modifier_stack=any(m.type in {'SOLIDIFY','BEVEL'} for m in ob.modifiers)
    for m in ob.modifiers:
        if extended_modifier_stack and not m.show_viewport:
            continue
        if m.type == 'BOOLEAN':
            cutter=m.object
            if (m.operand_type != 'OBJECT' or cutter is None or cutter.type != 'MESH'
                or len(cutter.modifiers) or sum(sizes(cutter.data)) > 3000
                or len(cutter.data.loops) > 4000):
                return False
        elif m.type not in {'MIRROR','SOLIDIFY','BEVEL'}:
            return False
    return True

def snapshot_evaluated_colors(original, evaluated, mesh, budget, *, preview=False):
    owner=evaluated_material_object(original,evaluated,mesh,preview=preview)
    if owner is None:
        return None
    colors,_=budget.try_colors(owner,mesh,source="EVALUATED",verified_evaluated=True,
        read=lambda obj,face_limit: exact_mesh_material_colors(obj,mesh,face_limit=face_limit))
    return {**colors,"surfaceSource":"EVALUATED"} if colors is not None else None


def snapshot_context(ob,preview,dg,color_budget):
    context=[]
    budget=12000
    eval_budget=6
    context_dg=None
    for other in bpy.context.view_layer.objects:
        if other==ob or other.hide_get() or other.hide_viewport: continue
        if other.type not in {'MESH','CAMERA','LIGHT','EMPTY'}: continue
        target=other.evaluated_get(dg) if preview else other
        ref={"name":other.name,"kind":other.type,"matrix":[x for row in target.matrix_world for x in row]}
        if (os.environ.get("MODELER_DISABLE_REFERENCE_IMAGE")!="1" and os.environ.get("MODELER_DISABLE_REFERENCE_VIEWPORT")!="1"
                and other.type=='EMPTY' and other.empty_display_type=='IMAGE' and other.data is not None):
            ref["referenceViewportImage"]=True
        if other.type=='MESH':
            display_mesh=target.data
            viewport_evaluated=target if preview else None
            surface_source="EVALUATED" if preview else "ORIGINAL"
            if not preview and eval_budget and budget and small_context_modifier_stack(other):
                eval_budget-=1
                if context_dg is None:
                    context_dg=bpy.context.evaluated_depsgraph_get()
                evaluated=other.evaluated_get(context_dg)
                candidate=evaluated.data
                if candidate is not None and sum(sizes(candidate)) <= budget and len(candidate.loops) <= 18000:
                    display_mesh=candidate
                    viewport_evaluated=evaluated
                    surface_source="EVALUATED"
            nv,ne,nf=sizes(display_mesh)
            if nv+ne+nf>budget or len(display_mesh.loops)>18000:continue
            ref.update(display_bits(display_mesh))
            ref["surfaceSource"]=surface_source
            if os.environ.get("MODELER_DISABLE_MATERIAL_TEXTURES")!="1" and not preview:
                ref["materialTextures"]=material_texture_snapshot(other,evaluated=viewport_evaluated if surface_source=="EVALUATED" else None,
                    displayed=display_mesh,loop_limit=18000)
            if surface_source=="EVALUATED":
                colors=snapshot_evaluated_colors(other,viewport_evaluated,display_mesh,color_budget,preview=preview)
            elif unknown_instance_domain(other):
                colors=None
            else:
                colors,_=color_budget.try_colors(other,display_mesh,source=surface_source,read=original_material_colors)
            if colors is not None:
                ref["materialColors"]=colors
            budget-=nv+ne+nf
        context.append(ref)
        if len(context)>=24:break
    return context


def object_box_eligible(ob, selectable, preview=False):
    """Read-only source identity for Object B raster picking; no mesh edits."""
    return bool(not preview and selectable and ob.type == 'MESH' and ob.mode == 'OBJECT'
                and ob.visible_get() and editable(ob) and ob.display_type in {'SOLID','TEXTURED'}
                and not ob.modifiers and not unknown_instance_domain(ob)
                and not ob.parent and not ob.constraints and not ob.animation_data
                and ob.data.shape_keys is None and len(ob.data.polygons) > 0
                and not any(v.hide for v in ob.data.vertices)
                and not any(e.hide for e in ob.data.edges)
                and not any(f.hide for f in ob.data.polygons)
                and all(math.isfinite(v) for row in ob.matrix_world for v in row))


def active_snap_view():
    # The native operator requires a genuine VIEW_3D area. Never substitute
    # a coordinate formula when an imported screen lacks that context.
    screen=bpy.context.screen
    if screen is None:
        return None
    area=next((a for a in screen.areas if a.type=='VIEW_3D'),None)
    if area is None:
        return None
    sp=area.spaces.active
    region=next((r for r in area.regions if r.type=='WINDOW'),None)
    if not region or not sp.region_3d or sp.local_view or getattr(sp,'use_local_collections',False):
        return None
    return area,region

def native_cursor_origin_available(scene,preview=False,view=None):
    if preview or scene is None or scene.library or scene.override_library or bpy.context.mode!='OBJECT':
        return False
    if view is None:view=active_snap_view()
    matrix=scene.cursor.matrix
    return bool(view and all(math.isfinite(v) for row in matrix for v in row) and matrix!=Matrix.Identity(4))

def cursor_scene_protection(scene,layer):
    # The native operation only updates the cursor; retain scene selection,
    # identities, transform channels, topology counts and pivot context.
    return (layer.objects.active,tuple((o.as_pointer(),o.data.as_pointer() if o.data else None,
             bool(o.select_get()),tuple(tuple(row) for row in o.matrix_world),
             tuple(o.location),o.rotation_mode,tuple(o.rotation_euler),tuple(o.rotation_quaternion),
             tuple(o.rotation_axis_angle),tuple(o.scale)) for o in layer.objects),
             tuple((m.as_pointer(),m.users,len(m.vertices),len(m.edges),len(m.polygons),len(m.loops))
                   for m in bpy.data.meshes),
             scene.tool_settings.transform_pivot_point,tuple(scene.tool_settings.mesh_select_mode))

def native_cursor_to_world_origin(data):
    # Blender 4.3.2 snap_curs_to_center_exec calls cursor.set_matrix(identity).
    # Ordinary cursor_place requests remain translation-only.
    require(type(data) is dict and not data,"无效的原生世界原点吸附请求")
    context=bpy.context;scene=context.scene;layer=context.view_layer;view=active_snap_view()
    require(native_cursor_origin_available(scene,view=view),
            "游标已在世界原点且旋转为零，或当前没有可用原生 3D 视口")
    cursor=scene.cursor;rotation_mode=cursor.rotation_mode
    before=cursor_scene_protection(scene,layer);area,region=view
    with context.temp_override(area=area,region=region):
        require(context.scene==scene and context.view_layer==layer and
                bpy.ops.view3d.snap_cursor_to_center.poll(),"原生 Cursor to World Origin 在此视口不可用")
        require('FINISHED' in bpy.ops.view3d.snap_cursor_to_center(),"原生世界原点吸附未完成")
    require(context.scene==scene and context.view_layer==layer and cursor_scene_protection(scene,layer)==before and
            cursor.matrix==Matrix.Identity(4) and cursor.rotation_mode==rotation_mode,
            "原生游标位置、旋转或受保护场景异常，未保存")

def native_cursor_grid_step(scene,preview=False,view=None,allow_edit=False):
    # Blender 4.3.2 view3d_draw.cc ED_view3d_grid_view_scale:
    # raw is_persp must be true (axis orthographic uses zoom/winmat).
    # RNA rna_space.cc binds is_perspective to is_persp and
    # overlay.grid_scale to v3d.grid. ED_scene_grid_scale returns 1
    # for NONE; unit.cc metric length base is meter (scalar 1),
    # so METRIC / scale_length=1 is also exactly one world unit.
    # Do not extrapolate to other releases or native orthographic views.
    if (preview or tuple(bpy.app.version)!=(4,3,2) or scene is None or
            scene.library or scene.override_library or
            not (bpy.context.mode=='OBJECT' or allow_edit and bpy.context.mode=='EDIT_MESH')):
        return None
    if view is None:view=active_snap_view()
    if not view:return None
    area,region=view;space=area.spaces.active;rv=space.region_3d
    unit=scene.unit_settings
    if (rv.view_perspective!='PERSP' or rv.is_perspective is not True or
            rv.is_orthographic_side_view or space.overlay.grid_scale!=1.0 or
            not (unit.system=='NONE' or unit.system=='METRIC' and unit.scale_length==1.0)):
        return None
    return 1

def native_unit_grid_target(values):
    # C float32 floorf(0.5f + value/gridf) for certified gridf=1.
    # This is only a postcondition witness for the actual native operator.
    import struct
    source=coords(list(values))
    return Vector([math.floor(struct.unpack('f',struct.pack('f',float(v)+0.5))[0]) for v in source])

def native_cursor_to_grid(data):
    require(type(data) is dict and not data,"无效原生栅格游标吸附请求")
    context=bpy.context;scene=context.scene;layer=context.view_layer;view=active_snap_view()
    require(native_cursor_grid_step(scene,view=view)==1,
            "仅支持原生4.3.2非轴透视、固定1单位步长；正交动态栅格尚未对齐")
    cursor=scene.cursor;before=cursor.matrix.copy();rotation=cursor_rotation_signature(cursor)
    source=coords(list(cursor.location));protected=cursor_scene_protection(scene,layer)
    # Native C uses floorf(0.5f + value/gridf). For certified gridf=1
    # verify the actual output with float32 addition, never replace the op.
    expected=native_unit_grid_target(source)
    require(source!=expected,"3D 游标已在单位栅格，未生成存档")
    area,region=view;rv=area.spaces.active.region_3d
    with context.temp_override(area=area,region=region):
        require(context.scene==scene and context.view_layer==layer and context.region_data==rv and
                native_cursor_grid_step(scene,view=view)==1 and bpy.ops.view3d.snap_cursor_to_grid.poll(),
                "原生透视栅格上下文无法确认")
        require('FINISHED' in bpy.ops.view3d.snap_cursor_to_grid(),"原生 Cursor to Grid 未完成")
    target=before.copy();target.translation=expected
    require(context.scene==scene and context.view_layer==layer and cursor.matrix==target and
            cursor_rotation_signature(cursor)==rotation and cursor_scene_protection(scene,layer)==protected,
            "原生单位栅格结果、旋转或受保护场景异常，未保存")

CURSOR_SELECTED_PIVOTS={'BOUNDING_BOX_CENTER','MEDIAN_POINT','INDIVIDUAL_ORIGINS','ACTIVE_ELEMENT','CURSOR'}

def native_cursor_selected_context(scene,preview=False,view=None,selectable=None):
    if (preview or scene is None or scene.library or scene.override_library or
            bpy.context.mode!='OBJECT' or scene.tool_settings.transform_pivot_point not in CURSOR_SELECTED_PIVOTS):
        return False
    if view is None:view=active_snap_view()
    if selectable is None:selectable={o.name for o in bpy.context.selectable_objects}
    return bool(view and all(not o.select_get() or o.name in selectable for o in bpy.context.view_layer.objects) and
                all(math.isfinite(v) for row in scene.cursor.matrix for v in row))

def object_cursor_selected_eligible(o,selectable,context_available):
    return bool(context_available and selectable and o.type=='MESH' and o.mode=='OBJECT' and
                editable(o) and o.visible_get() and not o.hide_select and o.instance_type=='NONE' and
                all(math.isfinite(v) for row in o.matrix_world for v in row))

def native_cursor_to_objects_selected(data):
    # Blender 4.3.2 snap_curs_to_sel_exec uses the *native* scene pivot.
    # BOUNDING_BOX_CENTER uses min/max midpoint, other modes use centroid.
    # Do not compute the target ourselves or silently change the pivot.
    require(type(data) is dict and set(data)=={'objects'},"无效的物体游标吸附参数")
    names=data['objects']
    require(type(names) is list and 0<len(names)<=64 and
            all(type(n) is str and 0<len(n)<=256 and '\x00' not in n for n in names) and
            len(set(names))==len(names),"无效或重复的选中对象")
    context=bpy.context;scene=context.scene;layer=context.view_layer;view=active_snap_view()
    require(native_cursor_selected_context(scene,view=view),"当前没有可用原生选区吸附视口或无法恢复存档选区")
    all_objects=list(layer.objects)
    chosen=[layer.objects.get(n) for n in names]
    require(all(o is not None for o in chosen),"选中对象不在当前视图层")
    before=cursor_scene_protection(scene,layer)
    selected_before={o:bool(o.select_get()) for o in all_objects};active_before=layer.objects.active
    cursor=scene.cursor;matrix_before=cursor.matrix.copy();rotation_before=cursor_rotation_signature(cursor)
    area,region=view
    with context.temp_override(area=area,region=region):
        selectable={o.name for o in context.selectable_objects}
        require(native_cursor_selected_context(scene,view=view,selectable=selectable) and
                all(object_cursor_selected_eligible(o,o.name in selectable,True) for o in chosen),
                "仅支持当前原生视口可见可选的普通本地网格")
        require(bpy.ops.view3d.snap_cursor_to_selected.poll(),"原生 Cursor to Selected 在此视口不可用")
        try:
            # Native selection loop reads evaluated selected bases, not a
            # Python context override. Active object is not a target in Object mode.
            for o in all_objects:
                want=o in chosen
                if bool(o.select_get())!=want:o.select_set(want)
            layer.update()
            expected={o.as_pointer() for o in chosen}
            require(context.mode=='OBJECT' and context.scene==scene and context.view_layer==layer and
                    {o.as_pointer() for o in context.selected_objects}==expected and
                    {o.as_pointer() for o in context.selected_editable_objects}==expected,
                    "无法建立精确原生物体选区")
            require('FINISHED' in bpy.ops.view3d.snap_cursor_to_selected(),"原生游标到选中项未完成")
        finally:
            for o,was in selected_before.items():
                if bool(o.select_get())!=was:o.select_set(was)
            layer.objects.active=active_before
            layer.update()
    target=coords(list(cursor.location));expected_matrix=matrix_before.copy();expected_matrix.translation=target
    require(context.scene==scene and context.view_layer==layer and cursor_scene_protection(scene,layer)==before and
            cursor.matrix==expected_matrix and cursor_rotation_signature(cursor)==rotation_before,
            "原生游标吸附改变旋转或受保护场景，未保存")
    require(cursor.location!=matrix_before.translation,"3D 游标位置没有变化，未生成存档")

def active_snap_settings():
    tool=bpy.context.scene.tool_settings
    return not (tool.use_transform_skip_children or tool.use_transform_data_origin or tool.use_keyframe_insert_auto)

def active_snap_eligible(ob,selectable,preview=False,context_available=True):
    return bool(not preview and context_available and selectable and ob.type=='MESH' and ob.mode=='OBJECT'
                and editable(ob) and ob.visible_get() and not ob.hide_select and ob.parent is None and not ob.children
                and not ob.constraints and ob.animation_data is None and ob.rigid_body is None
                and not any(ob.lock_location) and not ob.modifiers and not ob.particle_systems
                and ob.instance_type=='NONE'
                and all(math.isfinite(v) for row in ob.matrix_world for v in row))

def object_grid_snap_needs_move(ob,selectable,context_available):
    if not active_snap_eligible(ob,selectable,context_available=context_available):
        return None
    try:
        source=coords(list(ob.matrix_world.translation));target=native_unit_grid_target(source)
        coords(list(ob.location));coords(list(ob.location+(target-source)))
        return tuple(source)!=tuple(target)
    except ValueError:
        return None

def edit_grid_snap_flags(obj,grid_step,block):
    # Read-only per-original-vertex proof; unknown/out-of-range is null.
    if grid_step!=1 or block is not None:return None
    linear=obj.matrix_world.to_3x3();translation=obj.matrix_world.translation
    flags=[]
    for v in obj.data.vertices:
        try:
            world,target=grid_vertex_witness(linear,translation,v.co,native_unit_grid_target)
            flags.append(tuple(world)!=tuple(target))
        except ValueError:
            flags.append(None)
    return flags

def snapshot(name=None, preview=False):
    obs = sorted((ob for ob in bpy.context.view_layer.objects if ob.type == 'MESH'), key=lambda ob: ob.name)
    ob = next((x for x in obs if x.name == name), None)
    if ob is None:
        active = bpy.context.view_layer.objects.active
        ob = active if active in obs else next(iter(obs), None)
    scene=bpy.context.scene
    active_object=bpy.context.view_layer.objects.active
    native_selection={"active":active_object.name if active_object else None,
                      "selected":[o.name for o in bpy.context.view_layer.objects if o.select_get()]}
    dg=bpy.context.evaluated_depsgraph_get() if preview else None
    selectable_objects = {o.name for o in bpy.context.selectable_objects}
    visible_identities = {o.as_pointer() for o in bpy.context.visible_objects}
    active_snap_context=bool(active_snap_view()) and active_snap_settings()
    grid_step=native_cursor_grid_step(scene,preview=preview)
    grid_object_context=grid_step==1 and active_snap_context and all(
        not o.select_get() or o.name in selectable_objects for o in bpy.context.view_layer.objects)
    cursor_selected_context=native_cursor_selected_context(scene,preview=preview,selectable=selectable_objects)
    view_objects = sorted(bpy.context.view_layer.objects, key=lambda item: item.name)
    # Native OBDATA selection compares Mesh ID pointers. Publish only anonymous
    # equivalence groups within this one snapshot, never pointer addresses or
    # a token claimed to be stable across loads/worker generations.
    mesh_groups, mesh_identities = {}, {}
    for item in view_objects:
        if item.type == 'MESH' and item.data is not None:
            identity = item.data.as_pointer()
            if identity:
                group = mesh_groups.setdefault(identity, 'mesh-' + str(len(mesh_groups) + 1))
                mesh_identities[item.name] = group
    # Native Select Linked Material uses the active effective material of
    # the seed, and every effective slot (even unused slots) of candidates.
    # RNA getters on original Objects call BKE_object_material_get directly.
    # Keep group IDs anonymous and local to one snapshot, as for Mesh IDs.
    material_groups = {}
    def material_group(material):
        if material is None:
            return None
        identity = material.as_pointer()
        if not identity:
            raise ValueError("Unavailable material identity")
        return material_groups.setdefault(identity, 'material-' + str(len(material_groups) + 1))
    def linked_material_info(item):
        try:
            slots = item.material_slots
            data_slots = getattr(item.data, "materials", None)
            count = len(slots)
            # BKE's getter can repair stale object/data slot lengths. Avoid
            # invoking it on an inconsistent slot domain in this read path.
            if count != (len(data_slots) if data_slots is not None else 0):
                return None
            if not count:
                return {"active": None, "slots": []}
            index = item.active_material_index
            if not 0 <= index < count:
                return None
            effective = [material_group(slot.material) for slot in slots]
            active = material_group(item.active_material)
            if active != effective[index]:
                return None
            return {"active": active, "slots": effective}
        except (AttributeError, ReferenceError, RuntimeError, TypeError, ValueError):
            return None
    build_hash = bpy.app.build_hash
    if isinstance(build_hash, bytes):
        build_hash = build_hash.decode("ascii", errors="replace")
    if not isinstance(build_hash, str) or not (7 <= len(build_hash) <= 40
            and all(c in "0123456789abcdefABCDEF" for c in build_hash)):
        build_hash = None
    result = {"version": bpy.app.version_string, "buildHash": build_hash, "scene": scene.name,
              "nativeFreestyleEdgeAvailable":native_freestyle_available("EDGE_FREESTYLE"),
              "nativeFreestyleFaceAvailable":native_freestyle_available("FACE_FREESTYLE"),
              "timeline":timeline_metadata(scene), "objectSelection":native_selection,
              "cursorOriginSnapAvailable":native_cursor_origin_available(scene,preview=preview),
              "cursorGridSnapStep":grid_step,
              "cursorObjectSelectedAvailable":cursor_selected_context,
              "transformPivot": {"mode": scene.tool_settings.transform_pivot_point,
                                 "cursorWorld": list(scene.cursor.location)},
              "objects": [{"name": x.name, "kind": x.type, "collections": [c.name for c in x.users_collection],
                           "parent": x.parent.name if x.parent else None, "hidden":x.hide_get() or x.hide_viewport,
                           "selectableInView":x.name in selectable_objects,
                           "visibleInView":x.as_pointer() in visible_identities,
                           "snapToActiveEligible":active_snap_eligible(x,x.name in selectable_objects,preview,active_snap_context),
                           "gridSnapNeedsMove":object_grid_snap_needs_move(x,x.name in selectable_objects,grid_object_context),
                           "cursorSnapSelectedEligible":object_cursor_selected_eligible(x,x.name in selectable_objects,cursor_selected_context),
                           "meshDataIdentity":mesh_identities.get(x.name),
                           "linkedMaterialIdentity":linked_material_info(x),
                           "objectBoxEligible":object_box_eligible(x,x.name in selectable_objects,preview),
                           "viewportHidden":x.hide_get(), "viewportGloballyHidden":x.hide_viewport,
                           "renderHidden":x.hide_render, "renderVisibilityEditable":editable_render_visibility(x),
                           "inspection":inspect_scene_object(x,scene,preview=preview),
                           "count": sizes(x.data) if x.type == 'MESH' else None,
                           "editable": bool(editable(x)) if x.type == 'MESH' else False}
                          for x in view_objects],
              "frame": bpy.context.scene.frame_current, "layout": ui_layout(), "sceneCamera":scene_camera(),
              "mesh": None}
    from mathutils import Matrix
    color_budget=ContextColorBudget()
    active_colors=None
    if ob is not None:
        raw=ob.data
        if preview:
            active_colors=original_material_colors(ob,preview=True,face_limit=LIMIT)
        elif unknown_instance_domain(ob):
            active_colors=material_display_block("不能确定实例的显示材质，保持灰色")
        elif max(sizes(raw)) > LIMIT or len(raw.loops) > LIMIT*4:
            active_colors=material_display_block("原始网格超过材质显示色读取上限")
        else:
            active_colors=original_material_colors(ob,face_limit=LIMIT)
            if not active_colors["block"]:
                # The current original cage has priority, even if solved geometry
                # is temporarily visible; its display can switch without a reread.
                color_budget.try_colors(ob,raw,source="ORIGINAL",read=lambda *_a,**_kw: active_colors)
    if ob is None:
        result["context"] = snapshot_context(ob,preview,dg,color_budget)
        return result
    target=ob.evaluated_get(dg) if preview else ob
    # Like Blender Item > Dimensions, read Blender's evaluated object dimensions,
    # not the world-axis box used to frame the Three.js viewport.
    units=scene.unit_settings
    mixed=mixed_array_subsurf(ob, LIMIT)
    if mixed is not None:
        array_block=subdivision_block=mixed[1]
    else:
        array_block=array_preview_block(ob, LIMIT)
        subdivision_block=subdivision_preview_block(ob, LIMIT)
    triangulate_block=triangulate_preview_block(ob, LIMIT)
    weld_block=weld_preview_block(ob, LIMIT)
    edge_split_block=edge_split_preview_block(ob, LIMIT)
    planar_decimate_block=planar_decimate_preview_block(ob, LIMIT)
    raw_dims=list(ob.evaluated_get(dg if preview else bpy.context.evaluated_depsgraph_get()).dimensions) if not (array_block or subdivision_block or triangulate_block or weld_block or edge_split_block or planar_decimate_block) else None
    dimension_display={"raw":raw_dims,"system":units.system,"lengthUnit":units.length_unit,
                       "scaleLength":float(units.scale_length)} if raw_dims is not None and all(math.isfinite(x) and x>=0 for x in raw_dims) else None
    material_slot_info = ({"slots":[],"activeIndex":None,"block":"预览帧不读取原始材质槽"} if preview else material_slot_state(ob))
    # These two eligibility checks share the same original mesh and synchronous
    # full MAT-17 proof. MAT-18 additionally reserves one project ID and checksdef _execute_existing(p):
    # native slot writeability; neither write operation trusts the snapshot.
    material_bind_block = material_slot_bind_block(ob,LIMIT,material_slot_state=material_slot_state,state=material_slot_info,preview=preview,full=True)
    material_create_bind_block = material_slot_create_bind_block(ob,LIMIT,material_slot_state=material_slot_state,state=material_slot_info,preview=preview,full=True,verified_bind_block=material_bind_block)
    knife_reason=knife_block(ob,editable=editable,selectable=ob.name in selectable_objects,limit=LIMIT,preview=preview)
    extrude_normals_reason,extrude_normals_distance=extrude_normals_state(ob,editable=editable,selectable=ob.name in selectable_objects,limit=LIMIT,preview=preview)
    outset_reason,outset_thickness=outset_state(ob,editable=editable,selectable=ob.name in selectable_objects,limit=LIMIT,preview=preview)
    degenerate_reason,degenerate_candidates=degenerate_dissolve_state(ob,editable=editable,selectable=ob.name in selectable_objects,limit=LIMIT,preview=preview)
    shrink_reason,shrink_range=shrink_fatten_state(ob,editable=editable,selectable=ob.name in selectable_objects,limit=LIMIT,preview=preview)
    delete_loop_reason,delete_loop_candidates=loop_state(ob,editable=editable,selectable=ob.name in selectable_objects,limit=LIMIT,preview=preview)
    tris_enabled=os.environ.get("MODELER_DISABLE_TRIS_TO_QUADS")!="1"
    tris_reason=("预览状态下不能合并三角面" if preview else
                 tris_to_quads_state(ob,editable=editable,selectable=ob.name in selectable_objects,limit=LIMIT)) if tris_enabled else None
    bridge_edge_loops_enabled=os.environ.get("MODELER_DISABLE_BRIDGE_EDGE_LOOPS")!="1"
    bridge_edge_loops_reason=bridge_edge_loops_state(ob,editable=editable,selectable=ob.name in selectable_objects,limit=LIMIT,preview=preview) if bridge_edge_loops_enabled else None
    subdivide_wire_enabled=os.environ.get("MODELER_DISABLE_SUBDIVIDE_WIRE")!="1"
    subdivide_wire_reason,subdivide_wire_candidates=subdivide_wire_state(ob,editable=editable,selectable=ob.name in selectable_objects,limit=LIMIT,preview=preview) if subdivide_wire_enabled else (None,[])
    subdivide_mesh_enabled=os.environ.get("MODELER_DISABLE_SUBDIVIDE_MESH")!="1"
    subdivide_mesh_reason=subdivide_mesh_state(ob,editable=editable,selectable=ob.name in selectable_objects,limit=LIMIT,preview=preview) if subdivide_mesh_enabled else None
    extrude_vertex_enabled=os.environ.get("MODELER_DISABLE_EXTRUDE_VERTEX")!="1"
    extrude_vertex_reason,extrude_vertex_candidates=extrude_vertex_state(ob,editable=editable,selectable=ob.name in selectable_objects,limit=LIMIT,preview=preview) if extrude_vertex_enabled else (None,[])
    mesh_too_large = max(sizes(target.data)) > LIMIT or len(target.data.loops) > LIMIT * 4
    scale_reason="预览状态下不能缩放物体" if preview else object_scale_block(ob)
    edit_snap_block=edit_cursor_snap_block(ob,editable=editable,selectable=ob.name in selectable_objects,limit=LIMIT,view=active_snap_view(),preview=preview)
    base = {
        "name": ob.name, "count": sizes(target.data), "editable": not preview and bool(editable(ob)),
        "meshWriteBlock": mesh_write_block(ob,editable=editable,preview=preview,too_large=mesh_too_large),
        "gridFillBlock":grid_fill_block(ob,editable=editable,selectable=ob.name in selectable_objects,limit=LIMIT,preview=preview),
        "vertexBevelBlock":vertex_bevel_block(ob,editable=editable,selectable=ob.name in selectable_objects,limit=LIMIT,preview=preview),
        "shrinkFattenBlock":shrink_reason,
        "shrinkFattenRange":shrink_range,
        "bisectBlock":bisect_block(ob,editable=editable,selectable=ob.name in selectable_objects,limit=LIMIT,preview=preview),
        "planarizeFacesBlock":planarize_faces_block(ob,editable=editable,selectable=ob.name in selectable_objects,limit=LIMIT,preview=preview),
        "splitNonplanarBlock":split_nonplanar_block(ob,editable=editable,selectable=ob.name in selectable_objects,limit=LIMIT,preview=preview),
        "degenerateDissolveBlock":degenerate_reason,
        "degenerateDissolveThreshold":degenerate_candidates,
        "solidifyFacesBlock":solidify_block(ob,editable=editable,selectable=ob.name in selectable_objects,limit=LIMIT,preview=preview),
        "outsetBlock":outset_reason,"outsetThickness":outset_thickness,
        "individualExtrudeBlock":individual_extrude_block(ob,editable=editable,selectable=ob.name in selectable_objects,limit=LIMIT,preview=preview),
        "individualInsetBlock":individual_inset_block(ob,editable=editable,selectable=ob.name in selectable_objects,limit=LIMIT,preview=preview),
        "extrudeNormalsBlock":extrude_normals_reason,"extrudeNormalsDistance":extrude_normals_distance,
        "deleteLooseBlock":delete_loose_block(ob,editable=editable,selectable=ob.name in selectable_objects,limit=LIMIT,preview=preview),
        "spinWireBlock":spin_wire_block(ob,editable=editable,selectable=ob.name in selectable_objects,limit=LIMIT,preview=preview),
        "collapseWireBlock":collapse_block(ob,editable=editable,selectable=ob.name in selectable_objects,limit=LIMIT,preview=preview),
        "deleteEdgeLoopBlock":delete_loop_reason, "deleteEdgeLoopCandidates":delete_loop_candidates,
        **({"trisToQuadsBlock":tris_reason} if tris_enabled else {}),
        **({"bridgeEdgeLoopsBlock":bridge_edge_loops_reason} if bridge_edge_loops_enabled else {}),
        **({"subdivideWireBlock":subdivide_wire_reason,"subdivideWireCandidates":subdivide_wire_candidates} if subdivide_wire_enabled else {}),
        **({"subdivideMeshBlock":subdivide_mesh_reason} if subdivide_mesh_enabled else {}),
        **({"extrudeVertexBlock":extrude_vertex_reason,"extrudeVertexCandidates":extrude_vertex_candidates} if extrude_vertex_enabled else {}),
        "proportionalMoveBlock":proportional_move_block(ob,editable=editable,selectable=ob.name in selectable_objects,limit=LIMIT,preview=preview),
        "editSnapCursorBlock":edit_snap_block,
        "editGridSnapNeedsMove":edit_grid_snap_flags(ob,grid_step,edit_snap_block),
        "knifeBlock":knife_reason,
        "knifePathBlock":knife_reason,
        "knifeFoldedPathBlock":knife_reason,
        "meshUsers":ob.data.users-int(ob.data.use_fake_user),
        "sharedObjectTransform":not preview and shared_transform_allowed(ob),
        "matrix": [x for row in target.matrix_world for x in row],
        "position": list(ob.location), "scale": list(ob.scale), "dimensions":dimension_display,
        "dimensionsEditBlock": dimensions_edit_block(ob,dimension_display) if not preview else "预览状态下不能写入尺寸",
        "transformLocks":{"position":list(ob.lock_location),"rotation":list(ob.lock_rotation),"scale":list(ob.lock_scale)},
        "objectHidden":ob.hide_get(),
        "objectGrabBlock":object_grab_block(ob) if not preview else "预览状态下不能移动物体",
        "objectRotateBlock":object_rotate_block(ob) if not preview else "预览状态下不能旋转物体",
        "objectScaleBlock":scale_reason,
        "objectScaleAxes":object_scale_axis_map(ob) if scale_reason is None else {},
        "rotation": [math.degrees(x) for x in ob.rotation_euler]
                    if ob.rotation_mode not in {'QUATERNION','AXIS_ANGLE'} else None,
        "mirror": any(m.type == "MIRROR" for m in ob.modifiers),
        "vertexGroupInfo": ({"groups":[],"block":"预览状态下不能编辑顶点组"} if preview else vertex_group_state(ob,LIMIT)),
        "uvInfo": ({"maps":[],"active":None,"block":"预览帧不读取原始 UV 图层"} if preview else uv_metadata(ob,LIMIT*4)),
        "materialSlotBindBlock": material_bind_block,
        "materialSlotCreateBindBlock": material_create_bind_block,
        "materialSlotEmptyAddBlock": material_slot_empty_add_block(ob,LIMIT,material_slot_state=material_slot_state,state=material_slot_info,preview=preview),
        "materialSlotLinkModeBlock": ("预览帧不可切换材质链接模式" if preview else material_slot_link_mode_block(ob,LIMIT,material_slot_state=material_slot_state,state=material_slot_info,full=True)),
        "materialSlotMoveBlock": material_slot_move_block(ob,LIMIT,material_slot_state=material_slot_state,state=material_slot_info,preview=preview),
        "materialSlotRenameBlock": ("预览帧不可重命名材质" if preview else material_slot_rename_block(ob,LIMIT,material_slot_state=material_slot_state,state=material_slot_info)),
        "materialSlotRemoveBlock": material_slot_remove_block(ob,LIMIT,material_slot_state=material_slot_state,state=material_slot_info,preview=preview,full=True),
        "materialSlotAttachBlock": material_slot_attach_block(ob,LIMIT,material_slot_state=material_slot_state,state=material_slot_info,preview=preview),
        "materialSlotSelectionBlock": material_slot_faces_block(ob,limit=LIMIT,preview=preview),
        "materialSlotColorBlock": ("预览帧不可修改材质颜色" if preview else material_slot_color_block(ob,LIMIT,material_slot_state=material_slot_state,state=material_slot_info)),
        "materialSlotCreateBlock": ("预览帧不可新建材质" if preview else material_slot_create_block(ob,LIMIT,material_slot_state=material_slot_state,state=material_slot_info)),
        "materialSlotAssignBlock": ("预览帧不可分配面材质" if preview else material_slot_assign_block(ob,LIMIT,material_slot_state=material_slot_state,state=material_slot_info)),
        "materialSlotActivateBlock": ("预览帧不可切换活动材质槽" if preview else material_slot_activate_block(ob,material_slot_state=material_slot_state,state=material_slot_info)),
        "materialSlotInfo": material_slot_info,
        "uvResetBlock": ("预览帧不可重置 UV" if preview else uv_reset_block(ob,LIMIT,uv_metadata=uv_metadata)),
        "uvPinBlock": ("预览帧不可设置 UV 固定点" if preview else uv_pin_block(ob,LIMIT,uv_metadata=uv_metadata)),
        "uvRenameBlock": ("预览帧不可重命名 UV 图层" if preview else uv_rename_block(ob,LIMIT,uv_metadata=uv_metadata)),
        "uvAverageBlock": ("预览帧不可统一活动 UV 岛比例" if preview else uv_average_block(ob,LIMIT,uv_metadata=uv_metadata)),
        "uvPackBlock": ("预览帧不可打包活动 UV" if preview else uv_pack_block(ob,LIMIT,uv_metadata=uv_metadata)),
        "uvActivateBlock": ("预览帧不可切换活动 UV" if preview else uv_activate_block(ob,LIMIT,uv_metadata=uv_metadata)),
        "uvRoleInfo": ({"render":None,"clone":None} if preview else uv_layer_roles(ob,LIMIT,uv_metadata=uv_metadata)),
        "uvCreateBlock": ("预览帧不可新建 UV 图层" if preview else uv_create_block(ob,LIMIT,uv_metadata=uv_metadata)),
        "uvSmartProjectBlock": ("预览帧不可智能投影" if preview else smart_project_block(ob,LIMIT,uv_metadata=uv_metadata,uv_tools=uv_tools)),
        "uvSmartProjectLimit": LIMIT,
        "uvUnwrapBlock": ("预览帧不可展开 UV" if preview else uv_unwrap_block(ob,LIMIT,uv_metadata=uv_metadata)),
        "nativeProjectionBlock": ("预览帧不可原生投影 UV" if preview else native_projection_block(ob,LIMIT,uv_metadata=uv_metadata,uv_tools=uv_tools)),
        "nativeProjectionLimit": LIMIT,
        "lightmapPackBlock": ("预览帧不可光照贴图打包" if preview else lightmap_pack_block(ob,LIMIT,uv_metadata=uv_metadata,uv_tools=uv_tools)),
        "lightmapPackLimit": LIMIT,
        "followActiveQuadsBlock": ("预览帧不可沿活动四边面展开" if preview else follow_active_quads_block(ob,LIMIT,uv_metadata=uv_metadata,uv_tools=uv_tools)),
        "followActiveQuadsLimit": LIMIT,
        "projectFromViewBlock": ("预览帧不可从视角投影 UV" if preview else project_from_view_block(ob,LIMIT,uv_metadata=uv_metadata,uv_tools=uv_tools)),
        "projectFromViewLimit": LIMIT,
        "uvTransformBlock": ("预览帧不可编辑 UV" if preview else uv_transform_block(ob,LIMIT,uv_metadata=uv_metadata,uv_tools=uv_tools)),
        "modifierStackOrderBlock": ("预览状态下不能调整修改器" if preview else modifier_reorder_block(
            ob, LIMIT, max_count=ARRAY_MAX_COUNT, max_levels=SUBDIVISION_MAX_LEVELS,
            subdivide=subdivided_upper_bound)),
        "modifiers": [m.type for m in ob.modifiers],
        "modifierInfo": [
            {"name": m.name, "kind": m.type,
             "showViewport":bool(m.show_viewport),"showRender":bool(m.show_render),
             "solver":m.solver if m.type=='BOOLEAN' else None,
             "operation": m.operation if m.type == 'BOOLEAN' else None,
             "operand": m.object.name if m.type == 'BOOLEAN' and m.object else None,
             "mirror":mirror_settings(m) if m.type=='MIRROR' else None,
             **({"solidify": {"thickness":m.thickness,"offset":m.offset,"rim":bool(m.use_rim)}}
                if m.type=='SOLIDIFY' else {}),
             **({"bevel": {"width":m.width_pct if m.offset_type=='PERCENT' else m.width,
                          "segments":m.segments,"clampOverlap":bool(m.use_clamp_overlap),
                          "offsetType":m.offset_type,"limitMethod":m.limit_method,
                          "vertexGroup":m.vertex_group,"invertVertexGroup":bool(m.invert_vertex_group),
                          "angleLimit":max(0.0,min(180.0,math.degrees(m.angle_limit))),
                          "affect":m.affect,"edgeWeight":m.edge_weight,"vertexWeight":m.vertex_weight,
                          "profileType":m.profile_type,"profile":m.profile,"hardenNormals":bool(m.harden_normals),
                          "markSeam":bool(m.mark_seam),"markSharp":bool(m.mark_sharp)}}
                if m.type=='BEVEL' else {}),
             **({"array": {"fitType":m.fit_type,"count":m.count,"useRelativeOffset":bool(m.use_relative_offset),
                          "relativeOffset":list(m.relative_offset_displace),"useConstantOffset":bool(m.use_constant_offset),
                          "constantOffset":list(m.constant_offset_displace)}}
                if m.type=='ARRAY' else {}),
             **({"subdivision": {"algorithm":m.subdivision_type,"levels":m.levels,
                                 "renderLevels":m.render_levels}}
                if m.type=='SUBSURF' else {}),
             **({"triangulate": {"quadMethod":m.quad_method,"ngonMethod":m.ngon_method,
                                "minVertices":m.min_vertices}}
                if m.type=='TRIANGULATE' else {}),
             **({'weld':{'mode':m.mode,'mergeThreshold':m.merge_threshold}} if m.type=='WELD' else {}),
             **({'planarDecimate':{'angleDegrees':min(180,round(math.degrees(m.angle_limit),5)),
                                    'allBoundaries':m.use_dissolve_boundaries,
                                    'delimit':sorted(m.delimit)}}
                if m.type=='DECIMATE' and m.decimate_type=='DISSOLVE' else {}),
             **({'edgeSplit':{'angleDegrees':min(180, round(math.degrees(m.split_angle), 5)),
                              'useAngle':m.use_edge_angle,'useSharp':m.use_edge_sharp}} if m.type=='EDGE_SPLIT' else {})}
            for m in ob.modifiers
        ],
        "evaluated": None,
        **({"planarDecimatePreviewBlock":planar_decimate_block} if planar_decimate_block else {}),
        **({"arrayPreviewBlock":array_block} if array_block else {}),
        **({"subdivisionPreviewBlock":subdivision_block} if subdivision_block else {}),
        **({"triangulatePreviewBlock":triangulate_block} if triangulate_block else {}),
        **({"weldPreviewBlock":weld_block} if weld_block else {}),
        **({"edgeSplitPreviewBlock":edge_split_block} if edge_split_block else {}),
    }
    base["materialColors"] = active_colors
    if mesh_too_large:
        base["tooLarge"] = True
    else:
        from mathutils import Matrix
        base.update(display_bits(target.data))
        if os.environ.get("MODELER_DISABLE_MATERIAL_TEXTURES")!="1" and not preview:
            base["materialTextures"]=material_texture_snapshot(ob,displayed=target.data)
        if base["editable"]:
            base.update(visible_mesh_diagnostics(target.data))
            base["sharpEdges"] = [e.index for e in target.data.edges if e.use_edge_sharp]
            base["seamEdges"] = [e.index for e in target.data.edges if e.use_seam]
            base["edgeCreases"] = native_edge_marker_values(target.data, 'crease_edge')
            base["vertexCreases"] = native_vertex_crease_values(target.data)
            base["edgeBevelWeights"] = native_edge_marker_values(target.data, 'bevel_weight_edge')
            if not preview:
                base["faceNormalVectors"] = native_face_normal_vectors(target.data)
                base["vertexNormalVectors"] = native_vertex_normal_vectors(target.data)
                base["splitNormalVectors"] = native_split_normal_vectors(target.data)
                try:
                    measure_view = active_snap_view()
                    measure_grid = float(measure_view[0].spaces.active.overlay.grid_scale) if measure_view else 1.0
                except (AttributeError, ReferenceError, RuntimeError, TypeError, ValueError):
                    measure_grid = 1.0
                base["edgeMeasureOverlay"] = read_edge_measurement(target.data, target.matrix_world,
                    units, measure_grid, bpy.utils.units.to_string)
                base["faceAreaOverlay"] = read_face_measurement(target.data, target.matrix_world,
                    units, measure_grid, bpy.utils.units.to_string)
                base["edgeAngleOverlay"] = read_edge_angle_measurement(target.data, target.matrix_world, units)
                base["faceAngleOverlay"] = read_face_angle_measurement(target.data, target.matrix_world, units)
                base["elementIndexOverlay"] = native_element_indices(target.data)
            # Map identical resolved materials to the same transient ordinal.
            # Native FACE_MATERIAL reads the mesh material array, not object overrides.
            # No pointer is serialized.
            ordinal = {}
            slot_keys = []
            for material in target.data.materials:
                slot_keys.append(None if material is None else
                                 ordinal.setdefault(material.as_pointer(), len(ordinal)))
            base["faceMaterialKeys"] = [slot_keys[p.material_index] if
                                       0 <= p.material_index < len(slot_keys) else None
                                       for p in target.data.polygons]
        # Evaluate small modeling modifiers only, to avoid evaluating arbitrary heavy pipelines.
        extended_modifier_stack=any(m.type in {'SOLIDIFY','BEVEL'} for m in ob.modifiers)
        arrays_active=any(m.type == 'ARRAY' and m.show_viewport for m in ob.modifiers)
        subdivision_active=any(m.type == 'SUBSURF' and m.show_viewport for m in ob.modifiers)
        planar_decimate_active=any(m.type=='DECIMATE' and m.decimate_type=='DISSOLVE' and m.show_viewport for m in ob.modifiers)
        edge_split_active=any(m.type == 'EDGE_SPLIT' and m.show_viewport for m in ob.modifiers)
        weld_active=any(m.type == 'WELD' and m.show_viewport for m in ob.modifiers)
        triangulate_active=any(m.type == 'TRIANGULATE' and m.show_viewport for m in ob.modifiers)
        if not preview and ob.modifiers and not (array_block or subdivision_block or triangulate_block or weld_block or edge_split_block or planar_decimate_block) and (arrays_active or subdivision_active or triangulate_active or weld_active or edge_split_active or planar_decimate_active or all(
                (not m.show_viewport and (extended_modifier_stack or m.type in {'ARRAY','SUBSURF'})) or
                m.type in {'MIRROR','BOOLEAN','SOLIDIFY','BEVEL'} for m in ob.modifiers)):
            ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get())
            solved_mesh=ev.data
            if max(sizes(solved_mesh)) <= LIMIT and len(solved_mesh.loops) <= LIMIT * 4:
                data = display_bits(solved_mesh)
                data["surfaceSource"]="EVALUATED"
                solved_colors=snapshot_evaluated_colors(ob,ev,solved_mesh,color_budget)
                if solved_colors is not None:
                    data["materialColors"]=solved_colors
                if os.environ.get("MODELER_DISABLE_MATERIAL_TEXTURES")!="1":
                    data["materialTextures"]=material_texture_snapshot(ob,evaluated=ev,displayed=solved_mesh)
                base["evaluated"] = data
    result["mesh"] = base
    result["context"] = snapshot_context(ob,preview,dg,color_budget)
    return result

def active(ob):
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)

def save(path):
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=path, compress=True, relative_remap=True)
    require(os.path.getsize(path) > 0, "Blender 未生成存档")

FILL=('NGON','TRIFAN','NOTHING')
def numeric(raw, low, high, whole=False):
    require(type(raw) in (int,float) and math.isfinite(raw) and low<=raw<=high and
            (not whole or type(raw) is int),"基本几何参数超出允许范围")
    return raw

def build_primitive(data):
    kind=data.get('kind')
    specs={
        'cube':('cube',{'size':(2,.0001,1000)}),
        'plane':('plane',{'size':(2,.0001,1000)}),
        'circle':('circle',{'vertices':(32,3,256),'radius':(1.,.0001,1000),'fill_type':('NOTHING',FILL)}),
        'grid':('grid',{'x_subdivisions':(10,2,64),'y_subdivisions':(10,2,64),'size':(2,.0001,1000)}),
        'uv_sphere':('uv_sphere',{'segments':(32,3,96),'ring_count':(16,3,64),'radius':(1.,.0001,1000)}),
        'ico_sphere':('ico_sphere',{'subdivisions':(2,1,5),'radius':(1.,.0001,1000)}),
        'cylinder':('cylinder',{'vertices':(32,3,256),'radius':(1.,.0001,1000),'depth':(2,.0001,1000),'end_fill_type':('NGON',FILL)}),
        'cone':('cone',{'vertices':(32,3,256),'radius1':(1.,0,1000),'radius2':(0.,0,1000),'depth':(2,.0001,1000),'end_fill_type':('NGON',FILL)}),
        'monkey':('monkey',{'size':(2,.0001,1000)}),
        'torus':('torus',{'major_segments':(48,3,96),'minor_segments':(12,3,64),'major_radius':(1.,.0001,1000),'minor_radius':(.25,.0001,1000)}),
    }
    require(isinstance(kind,str) and kind in specs,"不支持的基本几何体")
    prop, schema=specs[kind]
    raw=data.get('params',{})
    require(isinstance(raw,dict),"几何参数名无效")
    box=kind=='cube' and bool(set(raw)&{'width','depth','height'})
    if box:
        require(data.get('geometryMode','object')=='object' or data.get('geometryMode')=='edit' and isinstance(data.get('placement'),str) and data['placement'] in CARDINAL_EDIT_BOX_PLACEMENT,
                "独立宽深高需要物体模式或已验证的编辑拖放")
        schema={axis:(2,.0001,1000) for axis in ('width','depth','height')}
        require(set(schema)<=set(raw),"独立宽深高必须同时提供")
    require(set(raw)<=set(schema)|{'uv'},"几何参数名无效")
    options={}
    for key,spec in schema.items():
        default=spec[0]
        val=raw.get(key,default)
        if len(spec)==2:require(val in spec[1],"封口类型无效")
        else:val=numeric(val,spec[1],spec[2],
                         key in {'vertices','segments','ring_count','subdivisions','x_subdivisions','y_subdivisions','major_segments','minor_segments'})
        options[key]=val
    if kind=='cone':require(options['radius1']>0 or options['radius2']>0,"圆锥两端不能同时为零")
    make_uv=raw.get('uv',True)
    require(type(make_uv) is bool,"UV 选项无效")
    pos=coords(data.get('at',list(bpy.context.scene.cursor.location)))
    rot=coords(data.get('rotation',[0,0,0]))
    fn=getattr(bpy.ops.mesh,'primitive_'+prop+'_add')
    # Native cube scale is applied to mesh geometry by primitive_cube_add,
    # with unit Object scale. Preserve explicit dimensions for F9.
    native_options={'size':2,'scale':tuple(options[k]/2 for k in ('width','depth','height'))} if box else options
    # Native VIEW3D_OT_interactive_add supplies radius=1 and uniform
    # placement scale for UV Spheres. Preserve that exact native path for
    # the new certified cardinal markers, without changing legacy Add.
    if kind=='uv_sphere' and isinstance(data.get('placement'),str) and (data['placement'] in CARDINAL_OBJECT_UV_SPHERE_PLACEMENT or data['placement'] in CARDINAL_EDIT_UV_SPHERE_PLACEMENT):
        native_options={**options,'radius':1,'scale':(options['radius'],)*3}
    # Native modal fixed cylinder likewise uses radius=1, depth=2 and
    # uniform placement scale=physical radius. Keep the existing history
    # parameters and all legacy primitive calls unchanged.
    if kind=='cylinder' and isinstance(data.get('placement'),str) and (data['placement'] in CARDINAL_OBJECT_CYLINDER_PLACEMENT or data['placement'] in CARDINAL_EDIT_CYLINDER_PLACEMENT):
        native_options={**options,'radius':1,'depth':2,'scale':(options['radius'],)*3}
    if kind=='cylinder' and isinstance(data.get('placement'),str) and (data['placement'] in CARDINAL_OBJECT_CYLINDER_DEPTH_PLACEMENT or data['placement'] in CARDINAL_EDIT_CYLINDER_DEPTH_PLACEMENT):
        native_options={**options,'radius':1,'depth':2,'scale':(options['radius'],options['radius'],options['depth']/2)}

    # Native interactive cone uses radius1=1, radius2=0, depth=2 and
    # uniform scale; store the explicit physical parameter values in history.
    if kind=='cone' and isinstance(data.get('placement'),str) and (data['placement'] in CARDINAL_OBJECT_CONE_PLACEMENT or data['placement'] in CARDINAL_EDIT_CONE_PLACEMENT):
        native_options={**options,'radius1':1,'radius2':0,'depth':2,'scale':(options['radius1'],)*3}
    if kind=='cone' and isinstance(data.get('placement'),str) and (data['placement'] in CARDINAL_OBJECT_CONE_DEPTH_PLACEMENT or data['placement'] in CARDINAL_EDIT_CONE_DEPTH_PLACEMENT):
        native_options={**options,'radius1':1,'radius2':0,'depth':2,'scale':(options['radius1'],options['radius1'],options['depth']/2)}

    # Native interactive Ico Sphere uses radius=1 and the placement scale.
    # The explicit physical radius remains in history.
    if kind=='ico_sphere' and isinstance(data.get('placement'),str) and (data['placement'] in CARDINAL_OBJECT_ICO_SPHERE_PLACEMENT or data['placement'] in CARDINAL_EDIT_ICO_SPHERE_PLACEMENT):
        native_options={**options,'radius':1,'scale':(options['radius'],)*3}
    # Native placement is size 2 with uniform placement scale. The
    # cardinal edit path keeps its explicit physical size in history.
    if kind=='cube' and isinstance(data.get('placement'),str) and data['placement'] in CARDINAL_EDIT_CUBE_PLACEMENT:
        native_options={'size':2,'scale':(options['size']/2,)*3}
    status=fn(location=pos,rotation=tuple(math.radians(v) for v in rot),
              **native_options,**{('generate_uvs' if kind=='torus' else 'calc_uvs'):make_uv})
    require('FINISHED' in status,"Blender 未创建几何体")
    ob=bpy.context.object
    require(max(sizes(ob.data))<=LIMIT,"几何数据超过编辑上限")
    return ob, {"kind":kind,"params":{**options,"uv":make_uv},"at":list(pos),"rotation":list(rot)}

# Native automatic global plane-axis choices and towards-view orientation.
# Front +Z,-X,-Y; right +Y,+Z,+X; back +Z,+X,+Y; left +Y,-Z,-X; bottom +X,-Y,-Z.
CARDINAL_OBJECT_CUBE_PLACEMENT={
    'FRONT_ORTHO_OBJECT_CUBE':('前视',1,-1,[90,-90,0],((0,-1,0),(0,0,-1),(1,0,0))),
    'RIGHT_ORTHO_OBJECT_CUBE':('右视',0,1,[90,0,90],((0,0,1),(1,0,0),(0,1,0))),
    'BACK_ORTHO_OBJECT_CUBE':('后视',1,1,[-90,-90,0],((0,1,0),(0,0,1),(1,0,0))),
    'LEFT_ORTHO_OBJECT_CUBE':('左视',0,-1,[-90,0,90],((0,0,-1),(1,0,0),(0,-1,0))),
    'BOTTOM_ORTHO_OBJECT_CUBE':('底视',2,-1,[180,0,0],((1,0,0),(0,-1,0),(0,0,-1))),
}

def validate_cardinal_ortho_object_cube(data):
    label,axis,sign,rotation,_=CARDINAL_OBJECT_CUBE_PLACEMENT[data['placement']]
    require(set(data)=={'kind','geometryMode','selectMode','placement','params','at','rotation'} and
            data.get('kind')=='cube' and data.get('geometryMode')=='object' and data.get('selectMode') in {'v','e','f'} and
            data.get('rotation')==rotation,f"{label}正交固定立方体参数无效")
    params=data.get('params')
    require(isinstance(params,dict) and set(params)=={'size','uv'} and params.get('uv') is True,
            f"{label}正交仅支持固定正方体及原生 UV")
    half=numeric(params['size'],.0001,1000)/2
    position=coords(data.get('at'))
    expected=Vector((bpy.context.scene.cursor.location[axis]+sign*half,0,0)).x
    axis_name='XYZ'[axis]
    direction=('+' if sign>0 else '−')+axis_name
    require(position[axis]==expected,f"{label}正交固定立方体必须从原生游标 {axis_name} 朝 {direction} 放置")
    require(all(abs(v)+half<=10000 and Vector((v-half,0,0)).x!=Vector((v+half,0,0)).x for v in position),
            f"{label}正交立方体超出有效世界范围")

def verify_cardinal_ortho_object_cube(ob,data):
    label,_,_,_,basis_rows=CARDINAL_OBJECT_CUBE_PLACEMENT[data['placement']]
    require(tuple(sizes(ob.data))==(8,12,6) and ob.data.uv_layers.active is not None and
            tuple(ob.scale)==(1,1,1),f"原生{label}立方体几何或 UV 无效")
    bpy.context.view_layer.update()
    basis=Matrix(basis_rows)
    require(all(abs(ob.matrix_world[r][c]-basis[r][c])<=2e-6 for r in range(3) for c in range(3)),
            f"原生{label}立方体朝向不符合放置")
    center=coords(data['at'])
    size=float(data['params']['size'])
    tolerance=min(size*.01,max(4e-6,size*4e-6,max(abs(v) for v in center)*4e-6))
    from itertools import product
    corners=[tuple(float(center[k])+sign[k]*size/2 for k in range(3)) for sign in product((-1,1),repeat=3)]
    points=[tuple(ob.matrix_world@v.co) for v in ob.data.vertices]
    nearest=[min((math.dist(p,q),i) for i,q in enumerate(corners)) for p in points]
    require(len({i for _,i in nearest})==8 and all(error<=tolerance for error,_ in nearest),
            f"原生{label}立方体世界角点不符合放置")

# Independent rectangular placements use the authenticated cardinal
# basis; dimensions are native local X,Y,Z and reordered to world axes.
CARDINAL_OBJECT_BOX_PLACEMENT={
    # Top-view away-depth uses flipped native local Y/Z, not negative size.
    'TOP_ORTHO_OBJECT_BOX_AWAY':(('顶视远向',2,-1,[180,0,0],((1,0,0),(0,-1,0),(0,0,-1))),('width','depth','height')),
    'TOP_ORTHO_OBJECT_BOX_CENTER_DEPTH':(('顶视居中',2,1,[0,0,0],((1,0,0),(0,1,0),(0,0,1))),('width','depth','height')),
    'TOP_ORTHO_OBJECT_BOX_CENTER_AWAY':(('顶视居中远向',2,-1,[180,0,0],((1,0,0),(0,-1,0),(0,0,-1))),('width','depth','height')),
    'TOP_ORTHO_OBJECT_BOX_FIXED_DEPTH':(('顶视定比',2,1,[0,0,0],((1,0,0),(0,1,0),(0,0,1))),('width','depth','height')),
    'TOP_ORTHO_OBJECT_BOX_FIXED_AWAY':(('顶视定比远向',2,-1,[180,0,0],((1,0,0),(0,-1,0),(0,0,-1))),('width','depth','height')),
    'TOP_ORTHO_OBJECT_BOX_FIXED_CENTER_DEPTH':(('顶视居中定比',2,1,[0,0,0],((1,0,0),(0,1,0),(0,0,1))),('width','depth','height')),
    'TOP_ORTHO_OBJECT_BOX_FIXED_CENTER_AWAY':(('顶视居中定比远向',2,-1,[180,0,0],((1,0,0),(0,-1,0),(0,0,-1))),('width','depth','height')),
    'FRONT_ORTHO_OBJECT_BOX':(CARDINAL_OBJECT_CUBE_PLACEMENT['FRONT_ORTHO_OBJECT_CUBE'],('depth','height','width')),
    'RIGHT_ORTHO_OBJECT_BOX':(CARDINAL_OBJECT_CUBE_PLACEMENT['RIGHT_ORTHO_OBJECT_CUBE'],('height','width','depth')),
    'BACK_ORTHO_OBJECT_BOX':(CARDINAL_OBJECT_CUBE_PLACEMENT['BACK_ORTHO_OBJECT_CUBE'],('depth','height','width')),
    'LEFT_ORTHO_OBJECT_BOX':(CARDINAL_OBJECT_CUBE_PLACEMENT['LEFT_ORTHO_OBJECT_CUBE'],('height','width','depth')),
    'BOTTOM_ORTHO_OBJECT_BOX':(CARDINAL_OBJECT_CUBE_PLACEMENT['BOTTOM_ORTHO_OBJECT_CUBE'],('width','depth','height')),
}

# Opposite-view basis implements the native local Y/Z flip.
CARDINAL_OBJECT_BOX_PLACEMENT.update({
    'FRONT_ORTHO_OBJECT_BOX_AWAY':(CARDINAL_OBJECT_CUBE_PLACEMENT['BACK_ORTHO_OBJECT_CUBE'],('depth','height','width')),
    'RIGHT_ORTHO_OBJECT_BOX_AWAY':(CARDINAL_OBJECT_CUBE_PLACEMENT['LEFT_ORTHO_OBJECT_CUBE'],('height','width','depth')),
    'BACK_ORTHO_OBJECT_BOX_AWAY':(CARDINAL_OBJECT_CUBE_PLACEMENT['FRONT_ORTHO_OBJECT_CUBE'],('depth','height','width')),
    'LEFT_ORTHO_OBJECT_BOX_AWAY':(CARDINAL_OBJECT_CUBE_PLACEMENT['RIGHT_ORTHO_OBJECT_CUBE'],('height','width','depth')),
    'BOTTOM_ORTHO_OBJECT_BOX_AWAY':(('底视远向',2,1,[0,0,0],((1,0,0),(0,1,0),(0,0,1))),('width','depth','height')),
})
# The canonical +/- bases already exist. Add only modifier-specific markers;
# geometry and local size ordering remain those of the prevalidated basis.
for _view, _label in (('FRONT','前视'),('RIGHT','右视'),('BACK','后视'),('LEFT','左视'),('BOTTOM','底视')):
    _base=_view+'_ORTHO_OBJECT_BOX'
    for _kind in ('CENTER','FIXED','FIXED_CENTER'):
        for _away in (False,True):
            _basis,_keys=CARDINAL_OBJECT_BOX_PLACEMENT[_base+('_AWAY' if _away else '')]
            _name=_base+'_'+_kind+('_AWAY' if _away else '_DEPTH')
            _tag={'CENTER':'居中','FIXED':'定比','FIXED_CENTER':'居中定比'}[_kind]
            CARDINAL_OBJECT_BOX_PLACEMENT[_name]=((_label+_tag+('远向' if _away else ''),*_basis[1:]),_keys)
CARDINAL_OBJECT_BOX_CENTERED={m for m in CARDINAL_OBJECT_BOX_PLACEMENT if m.endswith(('_CENTER_DEPTH','_CENTER_AWAY'))}
CARDINAL_OBJECT_BOX_FIXED={m for m in CARDINAL_OBJECT_BOX_PLACEMENT if m.endswith(('_FIXED_DEPTH','_FIXED_AWAY','_FIXED_CENTER_DEPTH','_FIXED_CENTER_AWAY'))}

def validate_cardinal_ortho_object_box(data):
    (label,axis,sign,rotation,_),world_keys=CARDINAL_OBJECT_BOX_PLACEMENT[data['placement']]
    require(set(data)=={'kind','geometryMode','selectMode','placement','params','at','rotation'} and
            data.get('kind')=='cube' and data.get('geometryMode')=='object' and data.get('selectMode') in {'v','e','f'} and
            data.get('rotation')==rotation,f"{label}正交长方体参数无效")
    params=data.get('params')
    require(isinstance(params,dict) and set(params)=={'width','depth','height','uv'} and params.get('uv') is True,
            f"{label}正交长方体需要独立局部 XYZ 尺寸及原生 UV")
    half=[numeric(params[k],.0001,1000)/2 for k in world_keys]
    if data['placement'] in CARDINAL_OBJECT_BOX_FIXED:
        require(params['height']==max(params['width'],params['depth']),"固定比例深度必须等于底面最大尺寸")
    position=coords(data.get('at'))
    centered=data['placement'] in CARDINAL_OBJECT_BOX_CENTERED
    expected=Vector((bpy.context.scene.cursor.location[axis]+(0 if centered else sign*half[axis]),0,0)).x
    require(position[axis]==expected,f"{label}正交居中长方体的中心必须是原生游标平面" if centered else f"{label}正交长方体必须从原生游标 {'XYZ'[axis]} 朝 {('+' if sign>0 else '−')+'XYZ'[axis]} 放置")
    require(all(abs(v)+h<=10000 and Vector((v-h,0,0)).x!=Vector((v+h,0,0)).x for v,h in zip(position,half)),
            f"{label}正交长方体超出有效世界范围")

def verify_cardinal_ortho_object_box(ob,data):
    (label,_,_,_,basis_rows),world_keys=CARDINAL_OBJECT_BOX_PLACEMENT[data['placement']]
    require(tuple(sizes(ob.data))==(8,12,6) and ob.data.uv_layers.active is not None and tuple(ob.scale)==(1,1,1),
            f"原生{label}长方体几何或 UV 无效")
    bpy.context.view_layer.update()
    basis=Matrix(basis_rows)
    require(all(abs(ob.matrix_world[r][c]-basis[r][c])<=2e-6 for r in range(3) for c in range(3)),
            f"原生{label}长方体朝向不符合放置")
    center=coords(data['at'])
    p=data['params'];dims=[float(p[k]) for k in world_keys]
    tolerance=min(min(dims)*.01,max(4e-6,max(dims)*4e-6,max(abs(v) for v in center)*4e-6))
    from itertools import product
    corners=[tuple(float(center[k])+sign[k]*dims[k]/2 for k in range(3)) for sign in product((-1,1),repeat=3)]
    points=[tuple(ob.matrix_world@v.co) for v in ob.data.vertices]
    nearest=[min((math.dist(p,q),i) for i,q in enumerate(corners)) for p in points]
    require(len({i for _,i in nearest})==8 and all(error<=tolerance for error,_ in nearest),
            f"原生{label}长方体世界角点不符合放置")

# Only these five non-top UV Sphere pointer placements are enabled. Use
# exactly the corresponding certified native cardinal orientations.
CARDINAL_OBJECT_UV_SPHERE_PLACEMENT={
    'FRONT_ORTHO_OBJECT_UV_SPHERE':CARDINAL_OBJECT_CUBE_PLACEMENT['FRONT_ORTHO_OBJECT_CUBE'],
    'RIGHT_ORTHO_OBJECT_UV_SPHERE':CARDINAL_OBJECT_CUBE_PLACEMENT['RIGHT_ORTHO_OBJECT_CUBE'],
    'BACK_ORTHO_OBJECT_UV_SPHERE':CARDINAL_OBJECT_CUBE_PLACEMENT['BACK_ORTHO_OBJECT_CUBE'],
    'LEFT_ORTHO_OBJECT_UV_SPHERE':CARDINAL_OBJECT_CUBE_PLACEMENT['LEFT_ORTHO_OBJECT_CUBE'],
    'BOTTOM_ORTHO_OBJECT_UV_SPHERE':CARDINAL_OBJECT_CUBE_PLACEMENT['BOTTOM_ORTHO_OBJECT_CUBE'],
}

def validate_cardinal_ortho_object_uv_sphere(data):
    label,axis,sign,rotation,_=CARDINAL_OBJECT_UV_SPHERE_PLACEMENT[data['placement']]
    require(set(data)=={'kind','geometryMode','selectMode','placement','params','at','rotation'} and
            data.get('kind')=='uv_sphere' and data.get('geometryMode')=='object' and data.get('selectMode') in {'v','e','f'} and
            data.get('rotation')==rotation,f"{label}正交固定 UV 球体参数无效")
    params=data.get('params')
    require(isinstance(params,dict) and set(params)=={'radius','segments','ring_count','uv'} and
            type(params['segments']) is int and params['segments']==32 and type(params['ring_count']) is int and params['ring_count']==16 and
            params.get('uv') is True,f"{label}正交 UV 球体仅支持固定 32×16 分段及原生 UV")
    radius=numeric(params['radius'],.0001,1000)
    position=coords(data.get('at'))
    expected=Vector((bpy.context.scene.cursor.location[axis]+sign*radius,0,0)).x
    axis_name='XYZ'[axis]
    direction=('+' if sign>0 else '−')+axis_name
    require(position[axis]==expected,f"{label}正交 UV 球体必须从原生游标 {axis_name} 朝 {direction} 放置")
    require(all(abs(v)+radius<=10000 and Vector((v-radius,0,0)).x!=Vector((v+radius,0,0)).x for v in position),
            f"{label}正交 UV 球体超出有效世界范围")

def verify_cardinal_ortho_object_uv_sphere(ob,data):
    label,axis,_,_,basis_rows=CARDINAL_OBJECT_UV_SPHERE_PLACEMENT[data['placement']]
    require(tuple(sizes(ob.data))==(482,992,512) and ob.data.uv_layers.active is not None and
            tuple(ob.scale)==(1,1,1),f"原生{label} UV 球体几何或 UV 无效")
    bpy.context.view_layer.update()
    basis=Matrix(basis_rows)
    require(all(abs(ob.matrix_world[r][c]-basis[r][c])<=2e-6 for r in range(3) for c in range(3)),
            f"原生{label} UV 球体朝向不符合放置")
    center=coords(data['at'])
    radius=float(data['params']['radius'])
    tolerance=min(radius*.01,max(4e-6,radius*4e-6,max(abs(v) for v in center)*4e-6))
    points=[tuple(ob.matrix_world@v.co) for v in ob.data.vertices]
    poles=[tuple(float(center[k])+(sign*radius if k==axis else 0) for k in range(3)) for sign in (-1,1)]
    require(len(set(points))==482 and all(abs(math.dist(p,center)-radius)<=tolerance for p in points) and
            all(sum(math.dist(p,q)<=tolerance for p in points)==1 for q in poles) and
            all(abs(min(p[k] for p in points)-(float(center[k])-radius))<=tolerance and
                abs(max(p[k] for p in points)-(float(center[k])+radius))<=tolerance for k in range(3)),
            f"原生{label} UV 球体世界半径、极点或范围不符合放置")

# Only the certified non-top standard fixed-cylinder pointer placements.
CARDINAL_OBJECT_CYLINDER_PLACEMENT={
    'FRONT_ORTHO_OBJECT_CYLINDER':CARDINAL_OBJECT_CUBE_PLACEMENT['FRONT_ORTHO_OBJECT_CUBE'],
    'RIGHT_ORTHO_OBJECT_CYLINDER':CARDINAL_OBJECT_CUBE_PLACEMENT['RIGHT_ORTHO_OBJECT_CUBE'],
    'BACK_ORTHO_OBJECT_CYLINDER':CARDINAL_OBJECT_CUBE_PLACEMENT['BACK_ORTHO_OBJECT_CUBE'],
    'LEFT_ORTHO_OBJECT_CYLINDER':CARDINAL_OBJECT_CUBE_PLACEMENT['LEFT_ORTHO_OBJECT_CUBE'],
    'BOTTOM_ORTHO_OBJECT_CYLINDER':CARDINAL_OBJECT_CUBE_PLACEMENT['BOTTOM_ORTHO_OBJECT_CUBE'],
}

# Separately marked free-depth circular base placements.
CARDINAL_OBJECT_CYLINDER_DEPTH_PLACEMENT={
    **{k+'_DEPTH':v for k,v in CARDINAL_OBJECT_CYLINDER_PLACEMENT.items()},
    'TOP_ORTHO_OBJECT_CYLINDER_AWAY_DEPTH':('顶视远向',2,-1,[180,0,0],((1,0,0),(0,-1,0),(0,0,-1))),
    'FRONT_ORTHO_OBJECT_CYLINDER_AWAY_DEPTH':CARDINAL_OBJECT_CUBE_PLACEMENT['BACK_ORTHO_OBJECT_CUBE'],
    'BACK_ORTHO_OBJECT_CYLINDER_AWAY_DEPTH':CARDINAL_OBJECT_CUBE_PLACEMENT['FRONT_ORTHO_OBJECT_CUBE'],
    'RIGHT_ORTHO_OBJECT_CYLINDER_AWAY_DEPTH':CARDINAL_OBJECT_CUBE_PLACEMENT['LEFT_ORTHO_OBJECT_CUBE'],
    'LEFT_ORTHO_OBJECT_CYLINDER_AWAY_DEPTH':CARDINAL_OBJECT_CUBE_PLACEMENT['RIGHT_ORTHO_OBJECT_CUBE'],
    'BOTTOM_ORTHO_OBJECT_CYLINDER_AWAY_DEPTH':('底视远向',2,1,[0,0,0],((1,0,0),(0,1,0),(0,0,1))),
}

def validate_cardinal_ortho_object_cylinder(data):
    independent=data['placement'] in CARDINAL_OBJECT_CYLINDER_DEPTH_PLACEMENT
    label,axis,sign,rotation,_=(CARDINAL_OBJECT_CYLINDER_DEPTH_PLACEMENT if independent else CARDINAL_OBJECT_CYLINDER_PLACEMENT)[data['placement']]
    require(set(data)=={'kind','geometryMode','selectMode','placement','params','at','rotation'} and
            data.get('kind')=='cylinder' and data.get('geometryMode')=='object' and data.get('selectMode') in {'v','e','f'} and
            data.get('rotation')==rotation,f"{label}正交圆柱体参数无效")
    params=data.get('params')
    require(isinstance(params,dict) and set(params)=={'radius','depth','vertices','end_fill_type','uv'} and
            type(params['vertices']) is int and params['vertices']==32 and params['end_fill_type']=='NGON' and
            params.get('uv') is True,f"{label}正交圆柱体仅支持 32 边、NGON 封口及原生 UV")
    radius=numeric(params['radius'],.0001,1000 if independent else 500)
    depth=numeric(params['depth'],.0001,1000)
    require(independent or depth==radius*2,f"{label}正交圆柱体高度必须等于直径")
    half=depth/2
    position=coords(data.get('at'))
    expected=Vector((bpy.context.scene.cursor.location[axis]+sign*half,0,0)).x
    axis_name='XYZ'[axis]
    direction=('+' if sign>0 else '−')+axis_name
    require(position[axis]==expected,f"{label}正交圆柱体必须从原生游标 {axis_name} 朝 {direction} 放置")
    extents=[half if i==axis else radius for i in range(3)]
    require(all(abs(v)+h<=10000 and Vector((v-h,0,0)).x!=Vector((v+h,0,0)).x for v,h in zip(position,extents)),
            f"{label}正交圆柱体超出有效世界范围")

def verify_cardinal_ortho_object_cylinder(ob,data):
    independent=data['placement'] in CARDINAL_OBJECT_CYLINDER_DEPTH_PLACEMENT
    label,axis,_,_,basis_rows=(CARDINAL_OBJECT_CYLINDER_DEPTH_PLACEMENT if independent else CARDINAL_OBJECT_CYLINDER_PLACEMENT)[data['placement']]
    require(tuple(sizes(ob.data))==(64,96,34) and ob.data.uv_layers.active is not None and
            tuple(ob.scale)==(1,1,1),f"原生{label}圆柱体几何或 UV 无效")
    bpy.context.view_layer.update()
    basis=Matrix(basis_rows)
    require(all(abs(ob.matrix_world[r][c]-basis[r][c])<=2e-6 for r in range(3) for c in range(3)),
            f"原生{label}圆柱体朝向不符合放置")
    center=coords(data['at'])
    radius=float(data['params']['radius'])
    half=float(data['params']['depth'])/2
    tolerance=min(min(radius,half)*.01,max(4e-6,max(radius,half)*4e-6,max(abs(v) for v in center)*4e-6))
    points={v.index:tuple(ob.matrix_world@v.co) for v in ob.data.vertices}
    rings=[{i for i,p in points.items() if abs(p[axis]-(float(center[axis])+sign*half))<=tolerance}
           for sign in (-1,1)]
    u,v=(axis+1)%3,(axis+2)%3
    require(len(set(points.values()))==64 and len(rings[0])==len(rings[1])==32 and rings[0].isdisjoint(rings[1]) and
            all(abs(math.hypot(p[u]-center[u],p[v]-center[v])-radius)<=tolerance for p in points.values()),
            f"原生{label}圆柱体世界底顶环或半径不符合放置")
    faces=[set(f.vertices) for f in ob.data.polygons]
    caps=[f for f in faces if len(f)==32]
    sides=[f for f in faces if len(f)==4]
    require(len(faces)==34 and len(caps)==2 and all(ring in caps for ring in rings) and
            len(sides)==32 and all(all(len(f&ring)==2 for ring in rings) for f in sides),
            f"原生{label}圆柱体 NGON 封口或侧面不符合放置")

# Certified non-top fixed cone directions share the native automatic
# base-plane orientation; only cone-specific markers reach this native path.
CARDINAL_OBJECT_CONE_PLACEMENT={
    'FRONT_ORTHO_OBJECT_CONE':CARDINAL_OBJECT_CUBE_PLACEMENT['FRONT_ORTHO_OBJECT_CUBE'],
    'RIGHT_ORTHO_OBJECT_CONE':CARDINAL_OBJECT_CUBE_PLACEMENT['RIGHT_ORTHO_OBJECT_CUBE'],
    'BACK_ORTHO_OBJECT_CONE':CARDINAL_OBJECT_CUBE_PLACEMENT['BACK_ORTHO_OBJECT_CUBE'],
    'LEFT_ORTHO_OBJECT_CONE':CARDINAL_OBJECT_CUBE_PLACEMENT['LEFT_ORTHO_OBJECT_CUBE'],
    'BOTTOM_ORTHO_OBJECT_CONE':CARDINAL_OBJECT_CUBE_PLACEMENT['BOTTOM_ORTHO_OBJECT_CUBE'],
}

# Separate free-depth marker keeps all existing fixed Cone dimensions strict.
CARDINAL_OBJECT_CONE_DEPTH_PLACEMENT={
    **{k+'_DEPTH':v for k,v in CARDINAL_OBJECT_CONE_PLACEMENT.items()},
    'TOP_ORTHO_OBJECT_CONE_AWAY_DEPTH':('顶视远向',2,-1,[180,0,0],((1,0,0),(0,-1,0),(0,0,-1))),
    'FRONT_ORTHO_OBJECT_CONE_AWAY_DEPTH':CARDINAL_OBJECT_CUBE_PLACEMENT['BACK_ORTHO_OBJECT_CUBE'],
    'BACK_ORTHO_OBJECT_CONE_AWAY_DEPTH':CARDINAL_OBJECT_CUBE_PLACEMENT['FRONT_ORTHO_OBJECT_CUBE'],
    'RIGHT_ORTHO_OBJECT_CONE_AWAY_DEPTH':CARDINAL_OBJECT_CUBE_PLACEMENT['LEFT_ORTHO_OBJECT_CUBE'],
    'LEFT_ORTHO_OBJECT_CONE_AWAY_DEPTH':CARDINAL_OBJECT_CUBE_PLACEMENT['RIGHT_ORTHO_OBJECT_CUBE'],
    'BOTTOM_ORTHO_OBJECT_CONE_AWAY_DEPTH':('底视远向',2,1,[0,0,0],((1,0,0),(0,1,0),(0,0,1))),
}

def validate_cardinal_ortho_object_cone(data):
    independent=data['placement'] in CARDINAL_OBJECT_CONE_DEPTH_PLACEMENT
    label,axis,sign,rotation,_=(CARDINAL_OBJECT_CONE_DEPTH_PLACEMENT if independent else CARDINAL_OBJECT_CONE_PLACEMENT)[data['placement']]
    require(set(data)=={'kind','geometryMode','selectMode','placement','params','at','rotation'} and
            data.get('kind')=='cone' and data.get('geometryMode')=='object' and data.get('selectMode') in {'v','e','f'} and
            data.get('rotation')==rotation,f"{label}正交圆锥体参数无效")
    params=data.get('params')
    require(isinstance(params,dict) and set(params)=={'radius1','radius2','depth','vertices','end_fill_type','uv'} and
            type(params['vertices']) is int and params['vertices']==32 and params['end_fill_type']=='NGON' and
            params.get('uv') is True and numeric(params['radius2'],0,0)==0,
            f"{label}正交圆锥体仅支持顶半径0、32边、NGON 封口及原生 UV")
    radius=numeric(params['radius1'],.0001,1000 if independent else 500)
    depth=numeric(params['depth'],.0001,1000)
    require(independent or depth==radius*2,f"{label}正交圆锥体高度必须等于底直径")
    half=depth/2
    position=coords(data.get('at'))
    expected=Vector((bpy.context.scene.cursor.location[axis]+sign*half,0,0)).x
    axis_name='XYZ'[axis]
    direction=('+' if sign>0 else '−')+axis_name
    require(position[axis]==expected,f"{label}正交圆锥体必须从原生游标 {axis_name} 朝 {direction} 放置")
    extents=[half if i==axis else radius for i in range(3)]
    require(all(abs(v)+h<=10000 and Vector((v-h,0,0)).x!=Vector((v+h,0,0)).x for v,h in zip(position,extents)),
            f"{label}正交圆锥体超出有效世界范围")

def verify_cardinal_ortho_object_cone(ob,data):
    independent=data['placement'] in CARDINAL_OBJECT_CONE_DEPTH_PLACEMENT
    label,axis,sign,_,basis_rows=(CARDINAL_OBJECT_CONE_DEPTH_PLACEMENT if independent else CARDINAL_OBJECT_CONE_PLACEMENT)[data['placement']]
    require(tuple(sizes(ob.data))==(33,64,33) and ob.data.uv_layers.active is not None and
            tuple(ob.scale)==(1,1,1),f"原生{label}圆锥体几何或 UV 无效")
    bpy.context.view_layer.update()
    basis=Matrix(basis_rows)
    require(all(abs(ob.matrix_world[r][c]-basis[r][c])<=2e-6 for r in range(3) for c in range(3)),
            f"原生{label}圆锥体朝向不符合放置")
    center=coords(data['at'])
    radius=float(data['params']['radius1'])
    half=float(data['params']['depth'])/2
    tolerance=min(min(radius,half)*.01,max(4e-6,max(radius,half)*4e-6,max(abs(v) for v in center)*4e-6))
    points={v.index:tuple(ob.matrix_world@v.co) for v in ob.data.vertices}
    ring={i for i,p in points.items() if abs(p[axis]-(float(center[axis])-sign*half))<=tolerance}
    apex=tuple(float(center[k])+(sign*half if k==axis else 0) for k in range(3))
    tip={i for i,p in points.items() if math.dist(p,apex)<=tolerance}
    u,v=(axis+1)%3,(axis+2)%3
    require(len(set(points.values()))==33 and len(ring)==32 and len(tip)==1 and ring.isdisjoint(tip) and
            all(abs(math.hypot(points[i][u]-center[u],points[i][v]-center[v])-radius)<=tolerance for i in ring),
            f"原生{label}圆锥体世界底环、半径或顶尖不符合放置")
    faces=[set(f.vertices) for f in ob.data.polygons]
    caps=[f for f in faces if len(f)==32]
    sides=[f for f in faces if len(f)==3]
    require(len(faces)==33 and caps==[ring] and len(sides)==32 and
            all(tip<=f and len(f&ring)==2 for f in sides),f"原生{label}圆锥体 NGON 封口或侧面不符合放置")

# Only certified non-top standard cardinal Ico Spheres; the other native
# primitives and the existing top Ico Sphere retain their own routes.
CARDINAL_OBJECT_ICO_SPHERE_PLACEMENT={
    'FRONT_ORTHO_OBJECT_ICO_SPHERE':CARDINAL_OBJECT_CUBE_PLACEMENT['FRONT_ORTHO_OBJECT_CUBE'],
    'RIGHT_ORTHO_OBJECT_ICO_SPHERE':CARDINAL_OBJECT_CUBE_PLACEMENT['RIGHT_ORTHO_OBJECT_CUBE'],
    'BACK_ORTHO_OBJECT_ICO_SPHERE':CARDINAL_OBJECT_CUBE_PLACEMENT['BACK_ORTHO_OBJECT_CUBE'],
    'LEFT_ORTHO_OBJECT_ICO_SPHERE':CARDINAL_OBJECT_CUBE_PLACEMENT['LEFT_ORTHO_OBJECT_CUBE'],
    'BOTTOM_ORTHO_OBJECT_ICO_SPHERE':CARDINAL_OBJECT_CUBE_PLACEMENT['BOTTOM_ORTHO_OBJECT_CUBE'],
}

def validate_cardinal_ortho_object_ico_sphere(data):
    label,axis,sign,rotation,_=CARDINAL_OBJECT_ICO_SPHERE_PLACEMENT[data['placement']]
    require(set(data)=={'kind','geometryMode','selectMode','placement','params','at','rotation'} and
            data.get('kind')=='ico_sphere' and data.get('geometryMode')=='object' and data.get('selectMode') in {'v','e','f'} and
            data.get('rotation')==rotation,f"{label}正交固定棱角球参数无效")
    params=data.get('params')
    require(isinstance(params,dict) and set(params)=={'radius','subdivisions','uv'} and
            type(params['subdivisions']) is int and params['subdivisions']==2 and params.get('uv') is True,
            f"{label}正交棱角球仅支持细分2和原生 UV")
    radius=numeric(params['radius'],.0001,1000)
    position=coords(data.get('at'))
    expected=Vector((bpy.context.scene.cursor.location[axis]+sign*radius,0,0)).x
    axis_name='XYZ'[axis]
    direction=('+' if sign>0 else '−')+axis_name
    require(position[axis]==expected,f"{label}正交棱角球必须从原生游标 {axis_name} 朝 {direction} 放置")
    require(all(abs(v)+radius<=10000 and Vector((v-radius,0,0)).x!=Vector((v+radius,0,0)).x for v in position),
            f"{label}正交棱角球超出有效世界范围")

def verify_cardinal_ortho_object_ico_sphere(ob,data):
    label,axis,_,_,basis_rows=CARDINAL_OBJECT_ICO_SPHERE_PLACEMENT[data['placement']]
    require(tuple(sizes(ob.data))==(42,120,80) and ob.data.uv_layers.active is not None and
            tuple(ob.scale)==(1,1,1) and all(len(f.vertices)==3 for f in ob.data.polygons),
            f"原生{label}棱角球几何或 UV 无效")
    bpy.context.view_layer.update()
    basis=Matrix(basis_rows)
    require(all(abs(ob.matrix_world[r][c]-basis[r][c])<=2e-6 for r in range(3) for c in range(3)),
            f"原生{label}棱角球朝向不符合放置")
    center=coords(data['at'])
    radius=float(data['params']['radius'])
    tolerance=min(radius*.01,max(4e-6,radius*4e-6,max(abs(v) for v in center)*4e-6))
    points=[tuple(ob.matrix_world@v.co) for v in ob.data.vertices]
    poles=[tuple(float(center[k])+(sign*radius if k==axis else 0) for k in range(3)) for sign in (-1,1)]
    # Its nominal circumscribed radius is not the faceted XY silhouette.
    # Native subdivision 2 has two actual depth-axis poles.
    require(len(set(points))==42 and all(abs(math.dist(p,center)-radius)<=tolerance for p in points) and
            all(sum(math.dist(p,q)<=tolerance for p in points)==1 for q in poles),
            f"原生{label}棱角球世界半径或极点不符合放置")

CARDINAL_EDIT_CUBE_PLACEMENT={
    'FRONT_ORTHO_EDIT_CUBE':CARDINAL_OBJECT_CUBE_PLACEMENT['FRONT_ORTHO_OBJECT_CUBE'],
    'RIGHT_ORTHO_EDIT_CUBE':CARDINAL_OBJECT_CUBE_PLACEMENT['RIGHT_ORTHO_OBJECT_CUBE'],
    'BACK_ORTHO_EDIT_CUBE':CARDINAL_OBJECT_CUBE_PLACEMENT['BACK_ORTHO_OBJECT_CUBE'],
    'LEFT_ORTHO_EDIT_CUBE':CARDINAL_OBJECT_CUBE_PLACEMENT['LEFT_ORTHO_OBJECT_CUBE'],
    'BOTTOM_ORTHO_EDIT_CUBE':CARDINAL_OBJECT_CUBE_PLACEMENT['BOTTOM_ORTHO_OBJECT_CUBE'],
}

CARDINAL_EDIT_UV_SPHERE_PLACEMENT={
    'FRONT_ORTHO_EDIT_UV_SPHERE':CARDINAL_OBJECT_CUBE_PLACEMENT['FRONT_ORTHO_OBJECT_CUBE'],
    'RIGHT_ORTHO_EDIT_UV_SPHERE':CARDINAL_OBJECT_CUBE_PLACEMENT['RIGHT_ORTHO_OBJECT_CUBE'],
    'BACK_ORTHO_EDIT_UV_SPHERE':CARDINAL_OBJECT_CUBE_PLACEMENT['BACK_ORTHO_OBJECT_CUBE'],
    'LEFT_ORTHO_EDIT_UV_SPHERE':CARDINAL_OBJECT_CUBE_PLACEMENT['LEFT_ORTHO_OBJECT_CUBE'],
    'BOTTOM_ORTHO_EDIT_UV_SPHERE':CARDINAL_OBJECT_CUBE_PLACEMENT['BOTTOM_ORTHO_OBJECT_CUBE'],
}

CARDINAL_EDIT_ICO_SPHERE_PLACEMENT={
    'FRONT_ORTHO_EDIT_ICO_SPHERE':CARDINAL_OBJECT_CUBE_PLACEMENT['FRONT_ORTHO_OBJECT_CUBE'],
    'RIGHT_ORTHO_EDIT_ICO_SPHERE':CARDINAL_OBJECT_CUBE_PLACEMENT['RIGHT_ORTHO_OBJECT_CUBE'],
    'BACK_ORTHO_EDIT_ICO_SPHERE':CARDINAL_OBJECT_CUBE_PLACEMENT['BACK_ORTHO_OBJECT_CUBE'],
    'LEFT_ORTHO_EDIT_ICO_SPHERE':CARDINAL_OBJECT_CUBE_PLACEMENT['LEFT_ORTHO_OBJECT_CUBE'],
    'BOTTOM_ORTHO_EDIT_ICO_SPHERE':CARDINAL_OBJECT_CUBE_PLACEMENT['BOTTOM_ORTHO_OBJECT_CUBE'],
}

CARDINAL_EDIT_CYLINDER_PLACEMENT={
    'FRONT_ORTHO_EDIT_CYLINDER':CARDINAL_OBJECT_CUBE_PLACEMENT['FRONT_ORTHO_OBJECT_CUBE'],
    'RIGHT_ORTHO_EDIT_CYLINDER':CARDINAL_OBJECT_CUBE_PLACEMENT['RIGHT_ORTHO_OBJECT_CUBE'],
    'BACK_ORTHO_EDIT_CYLINDER':CARDINAL_OBJECT_CUBE_PLACEMENT['BACK_ORTHO_OBJECT_CUBE'],
    'LEFT_ORTHO_EDIT_CYLINDER':CARDINAL_OBJECT_CUBE_PLACEMENT['LEFT_ORTHO_OBJECT_CUBE'],
    'BOTTOM_ORTHO_EDIT_CYLINDER':CARDINAL_OBJECT_CUBE_PLACEMENT['BOTTOM_ORTHO_OBJECT_CUBE'],
}

CARDINAL_EDIT_CONE_PLACEMENT={
    'FRONT_ORTHO_EDIT_CONE':CARDINAL_OBJECT_CUBE_PLACEMENT['FRONT_ORTHO_OBJECT_CUBE'],
    'RIGHT_ORTHO_EDIT_CONE':CARDINAL_OBJECT_CUBE_PLACEMENT['RIGHT_ORTHO_OBJECT_CUBE'],
    'BACK_ORTHO_EDIT_CONE':CARDINAL_OBJECT_CUBE_PLACEMENT['BACK_ORTHO_OBJECT_CUBE'],
    'LEFT_ORTHO_EDIT_CONE':CARDINAL_OBJECT_CUBE_PLACEMENT['LEFT_ORTHO_OBJECT_CUBE'],
    'BOTTOM_ORTHO_EDIT_CONE':CARDINAL_OBJECT_CUBE_PLACEMENT['BOTTOM_ORTHO_OBJECT_CUBE'],
}

# Explicitly certified six canonical Edit rectangular placements.
# Native mesh dimensions are specified in the signed local placement basis.
CARDINAL_EDIT_BOX_PLACEMENT={
    'TOP_ORTHO_EDIT_BOX':(('顶视',2,1,[0,0,0],((1,0,0),(0,1,0),(0,0,1))),('width','depth','height')),
    'TOP_ORTHO_EDIT_BOX_AWAY':CARDINAL_OBJECT_BOX_PLACEMENT['TOP_ORTHO_OBJECT_BOX_AWAY'],
    'FRONT_ORTHO_EDIT_BOX':CARDINAL_OBJECT_BOX_PLACEMENT['FRONT_ORTHO_OBJECT_BOX'],
    'RIGHT_ORTHO_EDIT_BOX':CARDINAL_OBJECT_BOX_PLACEMENT['RIGHT_ORTHO_OBJECT_BOX'],
    'BACK_ORTHO_EDIT_BOX':CARDINAL_OBJECT_BOX_PLACEMENT['BACK_ORTHO_OBJECT_BOX'],
    'LEFT_ORTHO_EDIT_BOX':CARDINAL_OBJECT_BOX_PLACEMENT['LEFT_ORTHO_OBJECT_BOX'],
    'BOTTOM_ORTHO_EDIT_BOX':CARDINAL_OBJECT_BOX_PLACEMENT['BOTTOM_ORTHO_OBJECT_BOX'],
    'FRONT_ORTHO_EDIT_BOX_AWAY':CARDINAL_OBJECT_BOX_PLACEMENT['FRONT_ORTHO_OBJECT_BOX_AWAY'],
    'RIGHT_ORTHO_EDIT_BOX_AWAY':CARDINAL_OBJECT_BOX_PLACEMENT['RIGHT_ORTHO_OBJECT_BOX_AWAY'],
    'BACK_ORTHO_EDIT_BOX_AWAY':CARDINAL_OBJECT_BOX_PLACEMENT['BACK_ORTHO_OBJECT_BOX_AWAY'],
    'LEFT_ORTHO_EDIT_BOX_AWAY':CARDINAL_OBJECT_BOX_PLACEMENT['LEFT_ORTHO_OBJECT_BOX_AWAY'],
    'BOTTOM_ORTHO_EDIT_BOX_AWAY':CARDINAL_OBJECT_BOX_PLACEMENT['BOTTOM_ORTHO_OBJECT_BOX_AWAY'],
    'TOP_ORTHO_EDIT_BOX_CENTER_DEPTH':CARDINAL_OBJECT_BOX_PLACEMENT['TOP_ORTHO_OBJECT_BOX_CENTER_DEPTH'],
    'TOP_ORTHO_EDIT_BOX_CENTER_AWAY':CARDINAL_OBJECT_BOX_PLACEMENT['TOP_ORTHO_OBJECT_BOX_CENTER_AWAY'],
    'TOP_ORTHO_EDIT_BOX_FIXED_DEPTH':CARDINAL_OBJECT_BOX_PLACEMENT['TOP_ORTHO_OBJECT_BOX_FIXED_DEPTH'],
    'TOP_ORTHO_EDIT_BOX_FIXED_AWAY':CARDINAL_OBJECT_BOX_PLACEMENT['TOP_ORTHO_OBJECT_BOX_FIXED_AWAY'],
    'TOP_ORTHO_EDIT_BOX_FIXED_CENTER_DEPTH':CARDINAL_OBJECT_BOX_PLACEMENT['TOP_ORTHO_OBJECT_BOX_FIXED_CENTER_DEPTH'],
    'TOP_ORTHO_EDIT_BOX_FIXED_CENTER_AWAY':CARDINAL_OBJECT_BOX_PLACEMENT['TOP_ORTHO_OBJECT_BOX_FIXED_CENTER_AWAY'],
    'FRONT_ORTHO_EDIT_BOX_CENTER_DEPTH':CARDINAL_OBJECT_BOX_PLACEMENT['FRONT_ORTHO_OBJECT_BOX_CENTER_DEPTH'],
    'FRONT_ORTHO_EDIT_BOX_CENTER_AWAY':CARDINAL_OBJECT_BOX_PLACEMENT['FRONT_ORTHO_OBJECT_BOX_CENTER_AWAY'],
    'FRONT_ORTHO_EDIT_BOX_FIXED_DEPTH':CARDINAL_OBJECT_BOX_PLACEMENT['FRONT_ORTHO_OBJECT_BOX_FIXED_DEPTH'],
    'FRONT_ORTHO_EDIT_BOX_FIXED_AWAY':CARDINAL_OBJECT_BOX_PLACEMENT['FRONT_ORTHO_OBJECT_BOX_FIXED_AWAY'],
    'FRONT_ORTHO_EDIT_BOX_FIXED_CENTER_DEPTH':CARDINAL_OBJECT_BOX_PLACEMENT['FRONT_ORTHO_OBJECT_BOX_FIXED_CENTER_DEPTH'],
    'FRONT_ORTHO_EDIT_BOX_FIXED_CENTER_AWAY':CARDINAL_OBJECT_BOX_PLACEMENT['FRONT_ORTHO_OBJECT_BOX_FIXED_CENTER_AWAY'],
    'RIGHT_ORTHO_EDIT_BOX_CENTER_DEPTH':CARDINAL_OBJECT_BOX_PLACEMENT['RIGHT_ORTHO_OBJECT_BOX_CENTER_DEPTH'],
    'RIGHT_ORTHO_EDIT_BOX_CENTER_AWAY':CARDINAL_OBJECT_BOX_PLACEMENT['RIGHT_ORTHO_OBJECT_BOX_CENTER_AWAY'],
    'RIGHT_ORTHO_EDIT_BOX_FIXED_DEPTH':CARDINAL_OBJECT_BOX_PLACEMENT['RIGHT_ORTHO_OBJECT_BOX_FIXED_DEPTH'],
    'RIGHT_ORTHO_EDIT_BOX_FIXED_AWAY':CARDINAL_OBJECT_BOX_PLACEMENT['RIGHT_ORTHO_OBJECT_BOX_FIXED_AWAY'],
    'RIGHT_ORTHO_EDIT_BOX_FIXED_CENTER_DEPTH':CARDINAL_OBJECT_BOX_PLACEMENT['RIGHT_ORTHO_OBJECT_BOX_FIXED_CENTER_DEPTH'],
    'RIGHT_ORTHO_EDIT_BOX_FIXED_CENTER_AWAY':CARDINAL_OBJECT_BOX_PLACEMENT['RIGHT_ORTHO_OBJECT_BOX_FIXED_CENTER_AWAY'],
    'BACK_ORTHO_EDIT_BOX_CENTER_DEPTH':CARDINAL_OBJECT_BOX_PLACEMENT['BACK_ORTHO_OBJECT_BOX_CENTER_DEPTH'],
    'BACK_ORTHO_EDIT_BOX_CENTER_AWAY':CARDINAL_OBJECT_BOX_PLACEMENT['BACK_ORTHO_OBJECT_BOX_CENTER_AWAY'],
    'BACK_ORTHO_EDIT_BOX_FIXED_DEPTH':CARDINAL_OBJECT_BOX_PLACEMENT['BACK_ORTHO_OBJECT_BOX_FIXED_DEPTH'],
    'BACK_ORTHO_EDIT_BOX_FIXED_AWAY':CARDINAL_OBJECT_BOX_PLACEMENT['BACK_ORTHO_OBJECT_BOX_FIXED_AWAY'],
    'BACK_ORTHO_EDIT_BOX_FIXED_CENTER_DEPTH':CARDINAL_OBJECT_BOX_PLACEMENT['BACK_ORTHO_OBJECT_BOX_FIXED_CENTER_DEPTH'],
    'BACK_ORTHO_EDIT_BOX_FIXED_CENTER_AWAY':CARDINAL_OBJECT_BOX_PLACEMENT['BACK_ORTHO_OBJECT_BOX_FIXED_CENTER_AWAY'],
    'LEFT_ORTHO_EDIT_BOX_CENTER_DEPTH':CARDINAL_OBJECT_BOX_PLACEMENT['LEFT_ORTHO_OBJECT_BOX_CENTER_DEPTH'],
    'LEFT_ORTHO_EDIT_BOX_CENTER_AWAY':CARDINAL_OBJECT_BOX_PLACEMENT['LEFT_ORTHO_OBJECT_BOX_CENTER_AWAY'],
    'LEFT_ORTHO_EDIT_BOX_FIXED_DEPTH':CARDINAL_OBJECT_BOX_PLACEMENT['LEFT_ORTHO_OBJECT_BOX_FIXED_DEPTH'],
    'LEFT_ORTHO_EDIT_BOX_FIXED_AWAY':CARDINAL_OBJECT_BOX_PLACEMENT['LEFT_ORTHO_OBJECT_BOX_FIXED_AWAY'],
    'LEFT_ORTHO_EDIT_BOX_FIXED_CENTER_DEPTH':CARDINAL_OBJECT_BOX_PLACEMENT['LEFT_ORTHO_OBJECT_BOX_FIXED_CENTER_DEPTH'],
    'LEFT_ORTHO_EDIT_BOX_FIXED_CENTER_AWAY':CARDINAL_OBJECT_BOX_PLACEMENT['LEFT_ORTHO_OBJECT_BOX_FIXED_CENTER_AWAY'],
    'BOTTOM_ORTHO_EDIT_BOX_CENTER_DEPTH':CARDINAL_OBJECT_BOX_PLACEMENT['BOTTOM_ORTHO_OBJECT_BOX_CENTER_DEPTH'],
    'BOTTOM_ORTHO_EDIT_BOX_CENTER_AWAY':CARDINAL_OBJECT_BOX_PLACEMENT['BOTTOM_ORTHO_OBJECT_BOX_CENTER_AWAY'],
    'BOTTOM_ORTHO_EDIT_BOX_FIXED_DEPTH':CARDINAL_OBJECT_BOX_PLACEMENT['BOTTOM_ORTHO_OBJECT_BOX_FIXED_DEPTH'],
    'BOTTOM_ORTHO_EDIT_BOX_FIXED_AWAY':CARDINAL_OBJECT_BOX_PLACEMENT['BOTTOM_ORTHO_OBJECT_BOX_FIXED_AWAY'],
    'BOTTOM_ORTHO_EDIT_BOX_FIXED_CENTER_DEPTH':CARDINAL_OBJECT_BOX_PLACEMENT['BOTTOM_ORTHO_OBJECT_BOX_FIXED_CENTER_DEPTH'],
    'BOTTOM_ORTHO_EDIT_BOX_FIXED_CENTER_AWAY':CARDINAL_OBJECT_BOX_PLACEMENT['BOTTOM_ORTHO_OBJECT_BOX_FIXED_CENTER_AWAY'],
}

# Only independently certified free-depth Edit cylinder markers.
CARDINAL_EDIT_CYLINDER_DEPTH_PLACEMENT={
    'TOP_ORTHO_EDIT_CYLINDER_DEPTH':('顶视',2,1,[0,0,0],((1,0,0),(0,1,0),(0,0,1))),
    'FRONT_ORTHO_EDIT_CYLINDER_DEPTH':CARDINAL_EDIT_CYLINDER_PLACEMENT['FRONT_ORTHO_EDIT_CYLINDER'],
    'RIGHT_ORTHO_EDIT_CYLINDER_DEPTH':CARDINAL_EDIT_CYLINDER_PLACEMENT['RIGHT_ORTHO_EDIT_CYLINDER'],
    'BACK_ORTHO_EDIT_CYLINDER_DEPTH':CARDINAL_EDIT_CYLINDER_PLACEMENT['BACK_ORTHO_EDIT_CYLINDER'],
    'LEFT_ORTHO_EDIT_CYLINDER_DEPTH':CARDINAL_EDIT_CYLINDER_PLACEMENT['LEFT_ORTHO_EDIT_CYLINDER'],
    'BOTTOM_ORTHO_EDIT_CYLINDER_DEPTH':CARDINAL_EDIT_CYLINDER_PLACEMENT['BOTTOM_ORTHO_EDIT_CYLINDER'],
    'TOP_ORTHO_EDIT_CYLINDER_AWAY_DEPTH':CARDINAL_OBJECT_CYLINDER_DEPTH_PLACEMENT['TOP_ORTHO_OBJECT_CYLINDER_AWAY_DEPTH'],
    'FRONT_ORTHO_EDIT_CYLINDER_AWAY_DEPTH':CARDINAL_OBJECT_CYLINDER_DEPTH_PLACEMENT['FRONT_ORTHO_OBJECT_CYLINDER_AWAY_DEPTH'],
    'RIGHT_ORTHO_EDIT_CYLINDER_AWAY_DEPTH':CARDINAL_OBJECT_CYLINDER_DEPTH_PLACEMENT['RIGHT_ORTHO_OBJECT_CYLINDER_AWAY_DEPTH'],
    'BACK_ORTHO_EDIT_CYLINDER_AWAY_DEPTH':CARDINAL_OBJECT_CYLINDER_DEPTH_PLACEMENT['BACK_ORTHO_OBJECT_CYLINDER_AWAY_DEPTH'],
    'LEFT_ORTHO_EDIT_CYLINDER_AWAY_DEPTH':CARDINAL_OBJECT_CYLINDER_DEPTH_PLACEMENT['LEFT_ORTHO_OBJECT_CYLINDER_AWAY_DEPTH'],
    'BOTTOM_ORTHO_EDIT_CYLINDER_AWAY_DEPTH':CARDINAL_OBJECT_CYLINDER_DEPTH_PLACEMENT['BOTTOM_ORTHO_OBJECT_CYLINDER_AWAY_DEPTH'],
}

# Only independently certified free-depth Edit cone markers.
CARDINAL_EDIT_CONE_DEPTH_PLACEMENT={
    'TOP_ORTHO_EDIT_CONE_DEPTH':('顶视',2,1,[0,0,0],((1,0,0),(0,1,0),(0,0,1))),
    'FRONT_ORTHO_EDIT_CONE_DEPTH':CARDINAL_EDIT_CONE_PLACEMENT['FRONT_ORTHO_EDIT_CONE'],
    'RIGHT_ORTHO_EDIT_CONE_DEPTH':CARDINAL_EDIT_CONE_PLACEMENT['RIGHT_ORTHO_EDIT_CONE'],
    'BACK_ORTHO_EDIT_CONE_DEPTH':CARDINAL_EDIT_CONE_PLACEMENT['BACK_ORTHO_EDIT_CONE'],
    'LEFT_ORTHO_EDIT_CONE_DEPTH':CARDINAL_EDIT_CONE_PLACEMENT['LEFT_ORTHO_EDIT_CONE'],
    'BOTTOM_ORTHO_EDIT_CONE_DEPTH':CARDINAL_EDIT_CONE_PLACEMENT['BOTTOM_ORTHO_EDIT_CONE'],
    'TOP_ORTHO_EDIT_CONE_AWAY_DEPTH':CARDINAL_OBJECT_CONE_DEPTH_PLACEMENT['TOP_ORTHO_OBJECT_CONE_AWAY_DEPTH'],
    'FRONT_ORTHO_EDIT_CONE_AWAY_DEPTH':CARDINAL_OBJECT_CONE_DEPTH_PLACEMENT['FRONT_ORTHO_OBJECT_CONE_AWAY_DEPTH'],
    'RIGHT_ORTHO_EDIT_CONE_AWAY_DEPTH':CARDINAL_OBJECT_CONE_DEPTH_PLACEMENT['RIGHT_ORTHO_OBJECT_CONE_AWAY_DEPTH'],
    'BACK_ORTHO_EDIT_CONE_AWAY_DEPTH':CARDINAL_OBJECT_CONE_DEPTH_PLACEMENT['BACK_ORTHO_OBJECT_CONE_AWAY_DEPTH'],
    'LEFT_ORTHO_EDIT_CONE_AWAY_DEPTH':CARDINAL_OBJECT_CONE_DEPTH_PLACEMENT['LEFT_ORTHO_OBJECT_CONE_AWAY_DEPTH'],
    'BOTTOM_ORTHO_EDIT_CONE_AWAY_DEPTH':CARDINAL_OBJECT_CONE_DEPTH_PLACEMENT['BOTTOM_ORTHO_OBJECT_CONE_AWAY_DEPTH'],
}

EDIT_POINTER_PRIMITIVES={
    **{marker:('cone',(33,64,33)) for marker in CARDINAL_EDIT_CONE_DEPTH_PLACEMENT},
    **{marker:('cylinder',(64,96,34)) for marker in CARDINAL_EDIT_CYLINDER_DEPTH_PLACEMENT},
    **{marker:('cube',(8,12,6)) for marker in CARDINAL_EDIT_BOX_PLACEMENT},
    **{marker:('cone',(33,64,33)) for marker in CARDINAL_EDIT_CONE_PLACEMENT},
    **{marker:('cylinder',(64,96,34)) for marker in CARDINAL_EDIT_CYLINDER_PLACEMENT},
    **{marker:('ico_sphere',(42,120,80)) for marker in CARDINAL_EDIT_ICO_SPHERE_PLACEMENT},
    **{marker:('uv_sphere',(482,992,512)) for marker in CARDINAL_EDIT_UV_SPHERE_PLACEMENT},
    **{marker:('cube',(8,12,6)) for marker in CARDINAL_EDIT_CUBE_PLACEMENT},
    'TOP_ORTHO_EDIT_CUBE':('cube',(8,12,6)),
    'TOP_ORTHO_EDIT_UV_SPHERE':('uv_sphere',(482,992,512)),
    'TOP_ORTHO_EDIT_ICO_SPHERE':('ico_sphere',(42,120,80)),
    'TOP_ORTHO_EDIT_CYLINDER':('cylinder',(64,96,34)),
    'TOP_ORTHO_EDIT_CONE':('cone',(33,64,33)),
}

def edit_pointer_cube_similarity(ob):
    scale=tuple(ob.scale)
    if not (all(math.isfinite(v) and 1e-5<=v<=10000 and v==scale[0] for v in scale)):
        return False
    matrix=ob.matrix_world
    if tuple(matrix[3])!=(0,0,0,1) or not all(math.isfinite(x) for row in matrix for x in row):
        return False
    if not all(abs(matrix[r][3])<=10000 for r in range(3)):
        return False
    cols=[[float(matrix[r][i])/scale[0] for r in range(3)] for i in range(3)]
    a,b,c=cols
    det=a[0]*(b[1]*c[2]-b[2]*c[1])-a[1]*(b[0]*c[2]-b[2]*c[0])+a[2]*(b[0]*c[1]-b[1]*c[0])
    return abs(det-1)<=2e-6 and all(
        abs(sum(u*v for u,v in zip(a,b))-float(i==j))<=2e-6
        for i,a in enumerate(cols) for j,b in enumerate(cols))

def verify_transformed_edit_cube(ob,data,original_matrix):
    # Verification only: the primitive itself must have been generated
    # natively. Each new selected vertex must be one intended world corner.
    require(ob.matrix_world==original_matrix,"编辑立方体改变了对象变换，未写入")
    center=coords(data['at'])
    size=float(data['params']['size'])
    tolerance=min(size*.01,max(4e-6,size*4e-6,max(abs(v) for v in (*center,*ob.location))*4e-6))
    from itertools import product
    corners=[tuple(float(center[k])+sign[k]*size/2 for k in range(3)) for sign in product((-1,1),repeat=3)]
    selected=[tuple(ob.matrix_world@v.co) for v in ob.data.vertices if v.select and not v.hide]
    require(len(selected)==8,"编辑立方体新世界顶点选区无效")
    nearest=[min((math.dist(p,q),i) for i,q in enumerate(corners)) for p in selected]
    require(len({i for _,i in nearest})==8 and all(error<=tolerance for error,_ in nearest),
            "原生编辑立方体世界角点不符合放置范围，未写入")

def verify_transformed_edit_box(ob,data,original_matrix):
    require(ob.matrix_world==original_matrix,"编辑长方体改变了对象变换，未写入")
    _,world_keys=CARDINAL_EDIT_BOX_PLACEMENT[data['placement']]
    center=coords(data['at']);params=data['params'];dims=[float(params[k]) for k in world_keys]
    tolerance=min(min(dims)*.01,max(4e-6,max(dims)*4e-6,max(abs(v) for v in (*center,*ob.location))*4e-6))
    from itertools import product
    corners=[tuple(float(center[k])+sign[k]*dims[k]/2 for k in range(3)) for sign in product((-1,1),repeat=3)]
    selected={v.index:tuple(ob.matrix_world@v.co) for v in ob.data.vertices if v.select and not v.hide}
    require(len(selected)==8,"编辑长方体新世界顶点选区无效")
    nearest=[min((math.dist(p,q),i) for i,q in enumerate(corners)) for p in selected.values()]
    require(len({i for _,i in nearest})==8 and all(error<=tolerance for error,_ in nearest),
            "原生编辑长方体世界角点不符合放置范围，未写入")
    faces=[f for f in ob.data.polygons if set(f.vertices)<=selected.keys()]
    require(len(faces)==6 and all(len(f.vertices)==4 for f in faces),"原生编辑长方体必须新增六个四边面")

def verify_transformed_edit_uv_sphere(ob,data,original_matrix,axis=2):
    # Native UV-sphere vertices must occupy the requested world sphere, with
    # two poles on the requested world axis and extents after object compensation.
    require(ob.matrix_world==original_matrix,"编辑 UV 球体改变了对象变换，未写入")
    center=coords(data['at'])
    radius=float(data['params']['radius'])
    tolerance=min(radius*.01,max(4e-6,radius*4e-6,max(abs(v) for v in (*center,*ob.location))*4e-6))
    selected=[tuple(ob.matrix_world@v.co) for v in ob.data.vertices if v.select and not v.hide]
    require(len(selected)==482 and len(set(selected))==482,"编辑 UV 球体新世界顶点选区无效")
    require(all(abs(math.dist(p,center)-radius)<=tolerance for p in selected),
            "原生编辑 UV 球体世界半径不符合放置范围，未写入")
    poles=[tuple(float(center[k])+(sign*radius if k==axis else 0) for k in range(3)) for sign in (-1,1)]
    require(all(sum(math.dist(p,pole)<=tolerance for p in selected)==1 for pole in poles) and
            all(abs(min(p[k] for p in selected)-(float(center[k])-radius))<=tolerance and
                abs(max(p[k] for p in selected)-(float(center[k])+radius))<=tolerance for k in range(3)),
            "原生编辑 UV 球体世界极点或范围不符合放置，未写入")

def verify_transformed_edit_ico_sphere(ob,data,original_matrix,axis=2):
    # The native subdivision-2 icosphere has 42 vertices, including two
    # poles on the placement axis. Transverse extrema need not equal the nominal radius.
    require(ob.matrix_world==original_matrix,"编辑棱角球改变了对象变换，未写入")
    center=coords(data['at'])
    radius=float(data['params']['radius'])
    tolerance=min(radius*.01,max(4e-6,radius*4e-6,max(abs(v) for v in (*center,*ob.location))*4e-6))
    selected=[tuple(ob.matrix_world@v.co) for v in ob.data.vertices if v.select and not v.hide]
    require(len(selected)==42 and len(set(selected))==42,"编辑棱角球新世界顶点选区无效")
    require(all(abs(math.dist(p,center)-radius)<=tolerance for p in selected),
            "原生编辑棱角球世界半径不符合放置范围，未写入")
    poles=[tuple(float(center[k])+(sign*radius if k==axis else 0) for k in range(3)) for sign in (-1,1)]
    require(all(sum(math.dist(p,pole)<=tolerance for p in selected)==1 for pole in poles),
            "原生编辑棱角球世界极点不符合放置，未写入")

def verify_transformed_edit_cylinder(ob,data,original_matrix,axis=2):
    # Native cylinder is aligned along its world placement axis: two 32-vertex radial rings,
    # two NGON caps, and 32 quads connecting the rings.
    require(ob.matrix_world==original_matrix,"编辑圆柱体改变了对象变换，未写入")
    center=coords(data['at'])
    radius=float(data['params']['radius'])
    half=float(data['params']['depth'])/2
    tolerance=min(min(radius,half)*.01,max(4e-6,max(radius,half)*4e-6,max(abs(v) for v in (*center,*ob.location))*4e-6))
    selected={v.index:tuple(ob.matrix_world@v.co) for v in ob.data.vertices if v.select and not v.hide}
    require(len(selected)==64 and len(set(selected.values()))==64,"编辑圆柱体新世界顶点选区无效")
    rings=[{i for i,p in selected.items() if abs(p[axis]-(float(center[axis])+sign*half))<=tolerance}
           for sign in (-1,1)]
    u,v=(axis+1)%3,(axis+2)%3
    require(len(rings[0])==len(rings[1])==32 and rings[0].isdisjoint(rings[1]) and
            all(abs(math.hypot(p[u]-center[u],p[v]-center[v])-radius)<=tolerance for p in selected.values()),
            "原生编辑圆柱体世界底顶环或半径不符合放置，未写入")
    faces=[set(f.vertices) for f in ob.data.polygons if set(f.vertices)<=selected.keys()]
    caps=[f for f in faces if len(f)==32]
    sides=[f for f in faces if len(f)==4]
    require(len(faces)==34 and len(caps)==2 and all(ring in caps for ring in rings) and
            len(sides)==32 and all(all(len(f&ring)==2 for ring in rings) for f in sides),
            "原生编辑圆柱体 NGON 封口或侧面不符合放置，未写入")

def verify_transformed_edit_cone(ob,data,original_matrix,axis=2,sign=1):
    # Native cone follows its signed world placement axis: a radial
    # 32-vertex bottom, one apex, one NGON cap, and 32 triangular sides.
    require(ob.matrix_world==original_matrix,"编辑圆锥体改变了对象变换，未写入")
    center=coords(data['at'])
    radius=float(data['params']['radius1'])
    half=float(data['params']['depth'])/2
    tolerance=min(min(radius,half)*.01,max(4e-6,max(radius,half)*4e-6,max(abs(v) for v in (*center,*ob.location))*4e-6))
    selected={v.index:tuple(ob.matrix_world@v.co) for v in ob.data.vertices if v.select and not v.hide}
    require(len(selected)==33 and len(set(selected.values()))==33,"编辑圆锥体新世界顶点选区无效")
    ring={i for i,p in selected.items() if abs(p[axis]-(float(center[axis])-sign*half))<=tolerance}
    apex=tuple(float(center[k])+(sign*half if k==axis else 0) for k in range(3))
    u,v=(axis+1)%3,(axis+2)%3
    tip={i for i,p in selected.items() if math.dist(p,apex)<=tolerance}
    require(len(ring)==32 and len(tip)==1 and ring.isdisjoint(tip) and
            all(abs(math.hypot(selected[i][u]-center[u],selected[i][v]-center[v])-radius)<=tolerance for i in ring),
            "原生编辑圆锥体世界底环、半径或顶点不符合放置，未写入")
    faces=[set(f.vertices) for f in ob.data.polygons if set(f.vertices)<=selected.keys()]
    caps=[f for f in faces if len(f)==32]
    sides=[f for f in faces if len(f)==3]
    require(len(faces)==33 and caps==[ring] and len(sides)==32 and
            all(tip<=f and len(f&ring)==2 for f in sides),
            "原生编辑圆锥体 NGON 封口或侧面不符合放置，未写入")

def validate_top_ortho_edit_primitive(ob,data):
    marker=data.get('placement')
    require(set(data)=={'kind','geometryMode','selectMode','placement','params','at','rotation'} and
            isinstance(marker,str) and marker in EDIT_POINTER_PRIMITIVES and
            data.get('kind')==EDIT_POINTER_PRIMITIVES[marker][0] and
            data.get('geometryMode')=='edit',"编辑拖放几何体参数无效")
    reason=object_grab_block(ob)
    require(reason is None,reason or "编辑拖放需要普通可写独占网格")
    translated=ob.matrix_world.to_3x3()==Matrix.Identity(3)
    if marker=='TOP_ORTHO_EDIT_CUBE':
        require(translated or edit_pointer_cube_similarity(ob),
                "编辑拖放立方体仅支持平移或旋转＋正均匀缩放，不支持非均匀、负缩放或剪切")
    elif marker=='TOP_ORTHO_EDIT_UV_SPHERE':
        require(translated or edit_pointer_cube_similarity(ob),
                "编辑拖放 UV 球体仅支持平移或旋转＋正均匀缩放，不支持非均匀、负缩放或剪切")
    elif marker=='TOP_ORTHO_EDIT_ICO_SPHERE':
        require(translated or edit_pointer_cube_similarity(ob),
                "编辑拖放棱角球仅支持平移或旋转＋正均匀缩放，不支持非均匀、负缩放或剪切")
    elif marker=='TOP_ORTHO_EDIT_CYLINDER':
        require(translated or edit_pointer_cube_similarity(ob),
                "编辑拖放圆柱体仅支持平移或旋转＋正均匀缩放，不支持非均匀、负缩放或剪切")
    else:
        require(translated or edit_pointer_cube_similarity(ob),
                "编辑拖放圆锥体仅支持平移或旋转＋正均匀缩放，不支持非均匀、负缩放或剪切")
    params=data.get('params')
    require(isinstance(params,dict) and params.get('uv') is True and
            data.get('rotation')==[0,0,0],"编辑拖放仅支持固定比例、无旋转几何体")
    if marker=='TOP_ORTHO_EDIT_CUBE':
        require(set(params)=={'size','uv'},"编辑拖放立方体参数无效")
        half=numeric(params['size'],.0001,1000)/2
    elif marker=='TOP_ORTHO_EDIT_UV_SPHERE':
        require(set(params)=={'radius','segments','ring_count','uv'} and
                type(params['segments']) is int and params['segments']==32 and
                type(params['ring_count']) is int and params['ring_count']==16,
                "编辑拖放 UV 球体仅支持固定 32×16 分段")
        half=numeric(params['radius'],.0001,1000)
    elif marker=='TOP_ORTHO_EDIT_ICO_SPHERE':
        require(set(params)=={'radius','subdivisions','uv'} and
                type(params['subdivisions']) is int and params['subdivisions']==2,
                "编辑拖放棱角球仅支持固定细分 2")
        half=numeric(params['radius'],.0001,1000)
    elif marker=='TOP_ORTHO_EDIT_CYLINDER':
        require(set(params)=={'radius','depth','vertices','end_fill_type','uv'} and
                type(params['vertices']) is int and params['vertices']==32 and params['end_fill_type']=='NGON',
                "编辑拖放圆柱体仅支持 32 边和 NGON 封口")
        half=numeric(params['radius'],.0001,500)
        require(numeric(params['depth'],.0001,1000)==2*half,
                "编辑拖放圆柱体高度必须等于直径")
    else:
        require(set(params)=={'radius1','radius2','depth','vertices','end_fill_type','uv'} and
                type(params['vertices']) is int and params['vertices']==32 and params['end_fill_type']=='NGON',
                "编辑拖放圆锥体仅支持 32 边和 NGON 封口")
        half=numeric(params['radius1'],.0001,500)
        require(type(params['radius2']) in (int,float) and params['radius2']==0,
                "编辑拖放圆锥体顶半径必须为 0")
        require(numeric(params['depth'],.0001,1000)==2*half,
                "编辑拖放圆锥体高度必须等于底直径")
    position=coords(data.get('at'))
    expected_z=Vector((0,0,bpy.context.scene.cursor.location.z+half))[2]
    require(position.z==expected_z,"编辑拖放底面必须位于原生游标 Z")
    require(all(abs(v)+half<=10000 and Vector((v-half,0,0)).x!=Vector((v+half,0,0)).x for v in position),
            "编辑拖放几何体超出有效世界范围")
    return EDIT_POINTER_PRIMITIVES[marker][1]

def validate_cardinal_ortho_edit_box(ob,data):
    marker=data['placement']
    (label,axis,sign,rotation,_),world_keys=CARDINAL_EDIT_BOX_PLACEMENT[marker]
    require(set(data)=={'kind','geometryMode','selectMode','placement','params','at','rotation'} and
            data.get('kind')=='cube' and data.get('geometryMode')=='edit' and data.get('selectMode') in {'v','e','f'} and
            data.get('rotation')==rotation,f"{label}正交编辑长方体参数无效")
    reason=object_grab_block(ob)
    require(reason is None,reason or "编辑拖放需要普通可写独占网格")
    require(ob.matrix_world.to_3x3()==Matrix.Identity(3) or edit_pointer_cube_similarity(ob),
            f"{label}正交编辑长方体仅支持平移或旋转＋正均匀缩放")
    params=data.get('params')
    require(isinstance(params,dict) and set(params)=={'width','depth','height','uv'} and params.get('uv') is True,
            f"{label}正交编辑长方体需要独立局部 XYZ 尺寸和原生 UV")
    half=[numeric(params[k],.0001,1000)/2 for k in world_keys]
    object_marker=marker.replace('_EDIT_','_OBJECT_')
    centered=object_marker in CARDINAL_OBJECT_BOX_CENTERED
    if object_marker in CARDINAL_OBJECT_BOX_FIXED:
        require(params['height']==max(params['width'],params['depth']),"编辑固定比例深度必须等于底面最大尺寸")
    position=coords(data.get('at'))
    expected=Vector((bpy.context.scene.cursor.location[axis]+(0 if centered else sign*half[axis]),0,0)).x
    require(position[axis]==expected,f"{label}正交编辑居中长方体中心必须在原生游标平面" if centered else f"{label}正交编辑长方体必须从游标朝 {('+' if sign>0 else '−')+'XYZ'[axis]} 放置")
    require(all(abs(v)+h<=10000 and Vector((v-h,0,0)).x!=Vector((v+h,0,0)).x for v,h in zip(position,half)),
            f"{label}正交编辑长方体超出有效世界范围")
    return EDIT_POINTER_PRIMITIVES[marker][1]

def validate_cardinal_ortho_edit_cube(ob,data):
    marker=data['placement']
    label,axis,sign,rotation,_=CARDINAL_EDIT_CUBE_PLACEMENT[marker]
    require(set(data)=={'kind','geometryMode','selectMode','placement','params','at','rotation'} and
            data.get('kind')=='cube' and data.get('geometryMode')=='edit' and data.get('selectMode') in {'v','e','f'} and
            data.get('rotation')==rotation,f"{label}正交编辑立方体参数无效")
    reason=object_grab_block(ob)
    require(reason is None,reason or "编辑拖放需要普通可写独占网格")
    require(ob.matrix_world.to_3x3()==Matrix.Identity(3) or edit_pointer_cube_similarity(ob),
            f"{label}正交编辑拖放仅支持平移或旋转＋正均匀缩放，不支持非均匀、负缩放或剪切")
    params=data.get('params')
    require(isinstance(params,dict) and set(params)=={'size','uv'} and params.get('uv') is True,
            f"{label}正交编辑立方体仅支持固定比例和原生 UV")
    half=numeric(params['size'],.0001,1000)/2
    position=coords(data.get('at'))
    expected=Vector((bpy.context.scene.cursor.location[axis]+sign*half,0,0)).x
    axis_name='XYZ'[axis]
    direction=('+' if sign>0 else '−')+axis_name
    require(position[axis]==expected,f"{label}正交编辑立方体必须从原生游标 {axis_name} 朝 {direction} 放置")
    require(all(abs(v)+half<=10000 and Vector((v-half,0,0)).x!=Vector((v+half,0,0)).x for v in position),
            f"{label}正交编辑立方体超出有效世界范围")
    return EDIT_POINTER_PRIMITIVES[marker][1]

def validate_cardinal_ortho_edit_uv_sphere(ob,data):
    marker=data['placement']
    label,axis,sign,rotation,_=CARDINAL_EDIT_UV_SPHERE_PLACEMENT[marker]
    require(set(data)=={'kind','geometryMode','selectMode','placement','params','at','rotation'} and
            data.get('kind')=='uv_sphere' and data.get('geometryMode')=='edit' and data.get('selectMode') in {'v','e','f'} and
            data.get('rotation')==rotation,f"{label}正交编辑 UV 球体参数无效")
    reason=object_grab_block(ob)
    require(reason is None,reason or "编辑拖放需要普通可写独占网格")
    require(ob.matrix_world.to_3x3()==Matrix.Identity(3) or edit_pointer_cube_similarity(ob),
            f"{label}正交编辑拖放仅支持平移或旋转＋正均匀缩放，不支持非均匀、负缩放或剪切")
    params=data.get('params')
    require(isinstance(params,dict) and set(params)=={'radius','segments','ring_count','uv'} and params.get('uv') is True and
            type(params['segments']) is int and params['segments']==32 and type(params['ring_count']) is int and params['ring_count']==16,
            f"{label}正交编辑 UV 球体仅支持固定32×16分段和原生 UV")
    radius=numeric(params['radius'],.0001,1000)
    position=coords(data.get('at'))
    expected=Vector((bpy.context.scene.cursor.location[axis]+sign*radius,0,0)).x
    axis_name='XYZ'[axis]
    direction=('+' if sign>0 else '−')+axis_name
    require(position[axis]==expected,f"{label}正交编辑 UV 球体必须从原生游标 {axis_name} 朝 {direction} 放置")
    require(all(abs(v)+radius<=10000 and Vector((v-radius,0,0)).x!=Vector((v+radius,0,0)).x for v in position),
            f"{label}正交编辑 UV 球体超出有效世界范围")
    return EDIT_POINTER_PRIMITIVES[marker][1]

def validate_cardinal_ortho_edit_ico_sphere(ob,data):
    marker=data['placement']
    label,axis,sign,rotation,_=CARDINAL_EDIT_ICO_SPHERE_PLACEMENT[marker]
    require(set(data)=={'kind','geometryMode','selectMode','placement','params','at','rotation'} and
            data.get('kind')=='ico_sphere' and data.get('geometryMode')=='edit' and data.get('selectMode') in {'v','e','f'} and
            data.get('rotation')==rotation,f"{label}正交编辑棱角球参数无效")
    reason=object_grab_block(ob)
    require(reason is None,reason or "编辑拖放需要普通可写独占网格")
    require(ob.matrix_world.to_3x3()==Matrix.Identity(3) or edit_pointer_cube_similarity(ob),
            f"{label}正交编辑拖放仅支持平移或旋转＋正均匀缩放，不支持非均匀、负缩放或剪切")
    params=data.get('params')
    require(isinstance(params,dict) and set(params)=={'radius','subdivisions','uv'} and params.get('uv') is True and
            type(params['subdivisions']) is int and params['subdivisions']==2,
            f"{label}正交编辑棱角球仅支持固定细分2和原生 UV")
    radius=numeric(params['radius'],.0001,1000)
    position=coords(data.get('at'))
    expected=Vector((bpy.context.scene.cursor.location[axis]+sign*radius,0,0)).x
    axis_name='XYZ'[axis]
    direction=('+' if sign>0 else '−')+axis_name
    require(position[axis]==expected,f"{label}正交编辑棱角球必须从原生游标 {axis_name} 朝 {direction} 放置")
    require(all(abs(v)+radius<=10000 and Vector((v-radius,0,0)).x!=Vector((v+radius,0,0)).x for v in position),
            f"{label}正交编辑棱角球超出有效世界范围")
    return EDIT_POINTER_PRIMITIVES[marker][1]

def validate_cardinal_ortho_edit_cylinder(ob,data):
    marker=data['placement']
    independent=marker in CARDINAL_EDIT_CYLINDER_DEPTH_PLACEMENT
    label,axis,sign,rotation,_=(CARDINAL_EDIT_CYLINDER_DEPTH_PLACEMENT if independent else CARDINAL_EDIT_CYLINDER_PLACEMENT)[marker]
    require(set(data)=={'kind','geometryMode','selectMode','placement','params','at','rotation'} and
            data.get('kind')=='cylinder' and data.get('geometryMode')=='edit' and data.get('selectMode') in {'v','e','f'} and
            data.get('rotation')==rotation,f"{label}正交编辑圆柱体参数无效")
    reason=object_grab_block(ob)
    require(reason is None,reason or "编辑拖放需要普通可写独占网格")
    require(ob.matrix_world.to_3x3()==Matrix.Identity(3) or edit_pointer_cube_similarity(ob),
            f"{label}正交编辑拖放仅支持平移或旋转＋正均匀缩放，不支持非均匀、负缩放或剪切")
    params=data.get('params')
    require(isinstance(params,dict) and set(params)=={'radius','depth','vertices','end_fill_type','uv'} and params.get('uv') is True and
            type(params['vertices']) is int and params['vertices']==32 and params['end_fill_type']=='NGON',
            f"{label}正交编辑圆柱体仅支持32边、NGON封口和原生 UV")
    radius=numeric(params['radius'],.0001,1000 if independent else 500)
    depth=numeric(params['depth'],.0001,1000)
    require(independent or depth==radius*2,f"{label}正交编辑圆柱体高度必须等于直径")
    half=depth/2
    position=coords(data.get('at'))
    expected=Vector((bpy.context.scene.cursor.location[axis]+sign*half,0,0)).x
    axis_name='XYZ'[axis]
    direction=('+' if sign>0 else '−')+axis_name
    require(position[axis]==expected,f"{label}正交编辑圆柱体必须从原生游标 {axis_name} 朝 {direction} 放置")
    extents=[half if i==axis else radius for i in range(3)]
    require(all(abs(v)+h<=10000 and Vector((v-h,0,0)).x!=Vector((v+h,0,0)).x for v,h in zip(position,extents)),
            f"{label}正交编辑圆柱体超出有效世界范围")
    return EDIT_POINTER_PRIMITIVES[marker][1]

def validate_cardinal_ortho_edit_cone(ob,data):
    marker=data['placement']
    independent=marker in CARDINAL_EDIT_CONE_DEPTH_PLACEMENT
    label,axis,sign,rotation,_=(CARDINAL_EDIT_CONE_DEPTH_PLACEMENT if independent else CARDINAL_EDIT_CONE_PLACEMENT)[marker]
    require(set(data)=={'kind','geometryMode','selectMode','placement','params','at','rotation'} and
            data.get('kind')=='cone' and data.get('geometryMode')=='edit' and data.get('selectMode') in {'v','e','f'} and
            data.get('rotation')==rotation,f"{label}正交编辑圆锥体参数无效")
    reason=object_grab_block(ob)
    require(reason is None,reason or "编辑拖放需要普通可写独占网格")
    require(ob.matrix_world.to_3x3()==Matrix.Identity(3) or edit_pointer_cube_similarity(ob),
            f"{label}正交编辑拖放仅支持平移或旋转＋正均匀缩放，不支持非均匀、负缩放或剪切")
    params=data.get('params')
    require(isinstance(params,dict) and set(params)=={'radius1','radius2','depth','vertices','end_fill_type','uv'} and params.get('uv') is True and numeric(params['radius2'],0,0)==0 and
            type(params['vertices']) is int and params['vertices']==32 and params['end_fill_type']=='NGON',
            f"{label}正交编辑圆锥体仅支持顶半径0、32边、NGON封口和原生 UV")
    radius=numeric(params['radius1'],.0001,1000 if independent else 500)
    depth=numeric(params['depth'],.0001,1000)
    require(independent or depth==radius*2,f"{label}正交编辑圆锥体高度必须等于底直径")
    half=depth/2
    position=coords(data.get('at'))
    expected=Vector((bpy.context.scene.cursor.location[axis]+sign*half,0,0)).x
    axis_name='XYZ'[axis]
    direction=('+' if sign>0 else '−')+axis_name
    require(position[axis]==expected,f"{label}正交编辑圆锥体必须从原生游标 {axis_name} 朝 {direction} 放置")
    extents=[half if i==axis else radius for i in range(3)]
    require(all(abs(v)+h<=10000 and Vector((v-h,0,0)).x!=Vector((v+h,0,0)).x for v,h in zip(position,extents)),
            f"{label}正交编辑圆锥体超出有效世界范围")
    return EDIT_POINTER_PRIMITIVES[marker][1]

def edit_cardinal_primitive_prefix(mesh,counts,loop_count,uv_names):
    # Retain every old vertex/edge/face and corner UV, not just counts.
    # Conservatively reject unexpected native reindexing or old UV changes.
    nv,ne,nf=counts
    return (tuple((tuple(v.co),v.hide) for v in mesh.vertices[:nv]),
            tuple((tuple(e.vertices),e.hide) for e in mesh.edges[:ne]),
            tuple((tuple(f.vertices),f.hide) for f in mesh.polygons[:nf]),
            tuple(mesh.loops[i].vertex_index for i in range(loop_count)),
            tuple((name,tuple(tuple(uv.uv) for uv in mesh.uv_layers[name].data[:loop_count]))
                  for name in uv_names))

def primitive_into_edit_mesh(ob, data):
    pointer_placement='placement' in data
    cardinal_box=pointer_placement and data.get('placement') in CARDINAL_EDIT_BOX_PLACEMENT
    cardinal_cube=pointer_placement and data.get('placement') in CARDINAL_EDIT_CUBE_PLACEMENT
    cardinal_uv_sphere=pointer_placement and data.get('placement') in CARDINAL_EDIT_UV_SPHERE_PLACEMENT
    cardinal_ico_sphere=pointer_placement and data.get('placement') in CARDINAL_EDIT_ICO_SPHERE_PLACEMENT
    cylinder_depth=pointer_placement and data.get('placement') in CARDINAL_EDIT_CYLINDER_DEPTH_PLACEMENT
    cardinal_cylinder=cylinder_depth or pointer_placement and data.get('placement') in CARDINAL_EDIT_CYLINDER_PLACEMENT
    cone_depth=pointer_placement and data.get('placement') in CARDINAL_EDIT_CONE_DEPTH_PLACEMENT
    cardinal_cone=cone_depth or pointer_placement and data.get('placement') in CARDINAL_EDIT_CONE_PLACEMENT
    cardinal_pointer=cardinal_box or cardinal_cube or cardinal_uv_sphere or cardinal_ico_sphere or cardinal_cylinder or cardinal_cone
    expected_added=(validate_cardinal_ortho_edit_box(ob,data) if cardinal_box else
                    validate_cardinal_ortho_edit_cube(ob,data) if cardinal_cube else
                    validate_cardinal_ortho_edit_uv_sphere(ob,data) if cardinal_uv_sphere else
                    validate_cardinal_ortho_edit_ico_sphere(ob,data) if cardinal_ico_sphere else
                    validate_cardinal_ortho_edit_cylinder(ob,data) if cardinal_cylinder else
                    validate_cardinal_ortho_edit_cone(ob,data) if cardinal_cone else
                    validate_top_ortho_edit_primitive(ob,data) if pointer_placement else None)
    original_matrix=ob.matrix_world.copy() if cardinal_pointer or pointer_placement and data.get('placement') in {'TOP_ORTHO_EDIT_CUBE','TOP_ORTHO_EDIT_UV_SPHERE','TOP_ORTHO_EDIT_ICO_SPHERE','TOP_ORTHO_EDIT_CYLINDER','TOP_ORTHO_EDIT_CONE'} and ob.matrix_world.to_3x3()!=Matrix.Identity(3) else None
    original_mesh=ob.data
    original_counts=tuple(sizes(original_mesh)) if pointer_placement else None
    require(editable(ob) and not ob.hide_get() and not ob.hide_viewport,"此网格处于只读或隐藏状态")
    require(max(sizes(ob.data))<=LIMIT and len(ob.data.loops)<=LIMIT*4,"网格超过编辑上限")
    require(abs(ob.matrix_world.to_3x3().determinant())>=1e-12,"对象变换不可逆，不能放置几何体")
    mode=data.get('selectMode','v')
    require(mode in {'v','e','f'},"编辑选择模式无效")
    if cardinal_pointer:
        old_loop_count=len(original_mesh.loops)
        old_uv_names=tuple(layer.name for layer in original_mesh.uv_layers)
        old_prefix=edit_cardinal_primitive_prefix(original_mesh,original_counts,old_loop_count,old_uv_names)
    previous=[other for other in bpy.context.selected_objects if other!=ob]
    tool=bpy.context.tool_settings
    mode_before=tuple(tool.mesh_select_mode)
    for other in previous:other.select_set(False)
    active(ob)
    tool.mesh_select_mode=tuple(mode==key for key in 'vef')
    try:
        require('FINISHED' in bpy.ops.object.mode_set(mode='EDIT'),"不能进入该网格的编辑模式")
        bpy.ops.mesh.select_all(action='DESELECT')
        result,settings=build_primitive(data)
        require(result==ob and bpy.context.mode=='EDIT_MESH',"Blender 未在活动网格中创建几何体")
    finally:
        if bpy.context.mode=='EDIT_MESH':bpy.ops.object.mode_set(mode='OBJECT')
        tool.mesh_select_mode=mode_before
        for other in previous:other.select_set(True)
    require(max(sizes(ob.data))<=LIMIT and len(ob.data.loops)<=LIMIT*4,"网格结果超过编辑上限")
    selected_seq={'v':ob.data.vertices,'e':ob.data.edges,'f':ob.data.polygons}[mode]
    selection=[el.index for el in selected_seq if el.select and not el.hide]
    if pointer_placement:
        require(ob.data==original_mesh and tuple(sizes(ob.data))==tuple(a+b for a,b in zip(original_counts,expected_added)) and
                len(selection)==expected_added['vef'.index(mode)],"编辑拖放未生成当前网格中的完整新几何体选区")
        if cardinal_pointer:
            require(all(name in ob.data.uv_layers for name in old_uv_names) and
                    edit_cardinal_primitive_prefix(ob.data,original_counts,old_loop_count,old_uv_names)==old_prefix,
                    "正交编辑几何体改变了已有网格几何或 UV，未写入")
            start=original_counts['vef'.index(mode)]
            require(selection==list(range(start,start+expected_added['vef'.index(mode)])) and
                    [v.index for v in ob.data.vertices if v.select and not v.hide]==list(range(original_counts[0],original_counts[0]+expected_added[0])),
                    "正交编辑几何体必须仅选择新增元素，未写入")
            if cardinal_box:verify_transformed_edit_box(ob,data,original_matrix)
            elif cardinal_cube:verify_transformed_edit_cube(ob,data,original_matrix)
            elif cardinal_uv_sphere:verify_transformed_edit_uv_sphere(ob,data,original_matrix,CARDINAL_EDIT_UV_SPHERE_PLACEMENT[data['placement']][1])
            elif cardinal_ico_sphere:
                require(all(len(f.vertices)==3 for f in ob.data.polygons[original_counts[2]:]),"原生编辑棱角球必须新增三角面")
                verify_transformed_edit_ico_sphere(ob,data,original_matrix,CARDINAL_EDIT_ICO_SPHERE_PLACEMENT[data['placement']][1])
            elif cardinal_cylinder:verify_transformed_edit_cylinder(ob,data,original_matrix,(CARDINAL_EDIT_CYLINDER_DEPTH_PLACEMENT if cylinder_depth else CARDINAL_EDIT_CYLINDER_PLACEMENT)[data['placement']][1])
            else:verify_transformed_edit_cone(ob,data,original_matrix,*(CARDINAL_EDIT_CONE_DEPTH_PLACEMENT if cone_depth else CARDINAL_EDIT_CONE_PLACEMENT)[data['placement']][1:3])
        elif original_matrix is not None:
            if data['placement']=='TOP_ORTHO_EDIT_CUBE':verify_transformed_edit_cube(ob,data,original_matrix)
            elif data['placement']=='TOP_ORTHO_EDIT_UV_SPHERE':verify_transformed_edit_uv_sphere(ob,data,original_matrix)
            elif data['placement']=='TOP_ORTHO_EDIT_ICO_SPHERE':verify_transformed_edit_ico_sphere(ob,data,original_matrix)
            elif data['placement']=='TOP_ORTHO_EDIT_CYLINDER':verify_transformed_edit_cylinder(ob,data,original_matrix)
            else:verify_transformed_edit_cone(ob,data,original_matrix)
    if cardinal_box or cylinder_depth or cone_depth:
        # Generic F9 replay drops native pointer-placement provenance. Protect all three independent-depth lanes.
        settings['f9Disabled']=True
    return settings,selection

def snap_edit_vertices(ob,data):
    require(editable(ob) and ob.visible_get(),"此网格无法吸附")
    mesh=ob.data
    require(max(sizes(mesh))<=LIMIT and len(mesh.loops)<=LIMIT*4,"网格超过编辑上限")
    mode=data.get('mode')
    require(mode in ('v','e','f'),"无效选择模式")
    seq={'v':mesh.vertices,'e':mesh.edges,'f':mesh.polygons}[mode]
    elements=pick(seq,data.get('ids'))
    ids=sorted({e.index for e in elements} if mode=='v' else {i for e in elements for i in e.vertices})
    require(bool(ids) and not any(mesh.vertices[i].hide for i in ids),"没有可用的可见顶点")
    return [mesh.vertices[i] for i in ids], [e.index for e in elements]

def snap_object_set(data):
    names=data.get('objects')
    require(isinstance(names,list) and 0<len(names)<=64 and
            all(isinstance(n,str) and 0<len(n)<=256 for n in names),"无效对象选择")
    objects=[bpy.context.view_layer.objects.get(n) for n in sorted(set(names))]
    require(all(o and o.visible_get() for o in objects),"选中对象不可用或隐藏")
    return objects

def root_object_snap_plan(data):
    objects=snap_object_set(data)
    for o in objects:
        require(o.type=='MESH' and o.library is None and not o.override_library,
                "只支持本地可见网格对象")
        require(o.parent is None and not o.children and not o.constraints and
                o.animation_data is None and o.rigid_body is None and not any(o.lock_location),
                "选中对象含父子关系、约束、动画、刚体或位置锁，未移动整组")
    origins={o:o.matrix_world.translation.copy() for o in objects}
    center=sum(origins.values(),Vector())/len(origins)
    delta=coords(list(bpy.context.scene.cursor.location))-center
    require(delta.length_squared>1e-12,"所选对象已在游标处，未生成存档")
    plan={o:coords(list(o.location+delta)) for o in objects}
    require(any((p-o.location).length_squared>1e-12 for o,p in plan.items()),"对象位置没有变化")
    return plan,delta

def native_objects_to_target(data,kind):
    # Distinct native operations: active, individual cursor, cursor with
    # the native scene pivot and common offset, or individual grid rounding.
    require(kind in ('ACTIVE','CURSOR','CURSOR_KEEP_OFFSET','GRID'), "无效原生吸附目标")
    to_active=kind=='ACTIVE'
    keep_offset=kind=='CURSOR_KEEP_OFFSET'
    to_grid=kind=='GRID'
    require(isinstance(data,dict) and set(data)=={'objects','active'}, "无效的逐对象吸附请求")
    names=data['objects']; active_name=data['active']
    minimum=2 if to_active else 1
    require(isinstance(names,list) and minimum<=len(names)<=64 and all(isinstance(n,str) and 0<len(n)<=256 and
            '\x00' not in n for n in names) and len(set(names))==len(names) and
            isinstance(active_name,str) and active_name in names, "需要有效独立选择及其中的活动网格")
    require(bpy.context.mode=='OBJECT' and active_snap_settings(),
            "请退出编辑模式并关闭自动关键帧、仅原点及跳过子级变换")
    view=active_snap_view()
    require(view is not None, "当前 Blender 存档没有可使用的原生 3D 视口")
    area,region=view
    layer=bpy.context.view_layer
    all_objects=list(layer.objects)
    require(len({o.name for o in all_objects})==len(all_objects), "视图层对象名称不唯一")
    by_name={o.name:o for o in all_objects}
    require(all(n in by_name for n in names), "选择不在当前视图层")
    objects=[by_name[n] for n in names]; active_ob=by_name[active_name]
    selected_before={o:bool(o.select_get()) for o in all_objects}; active_before=layer.objects.active
    layer.update()
    scene=bpy.context.scene
    target=None if to_grid else coords(list(active_ob.matrix_world.translation if to_active else scene.cursor.location))
    grid_targets={}
    grid_locations={}
    grid_original_locations={}
    if to_grid:
        require(native_cursor_grid_step(scene,view=view)==1,"仅支持已证实的原生透视1单位栅格")
        for o in objects:
            origin=coords(list(o.matrix_world.translation));grid_targets[o]=native_unit_grid_target(origin)
            grid_original_locations[o]=coords(list(o.location))
            grid_locations[o]=coords(list(o.location+(grid_targets[o]-origin)))
        require(any(tuple(o.matrix_world.translation)!=tuple(grid_targets[o]) for o in objects),
                "全部选中对象已在单位栅格，未生成存档")
    elif keep_offset:
        require(native_cursor_selected_context(scene,view=view),"当前原生枢轴或存档选区不可用于保留偏移吸附")
    else:
        require(any((o.matrix_world.translation-target).length_squared>1e-12 for o in objects),
                "所有选中对象已在吸附目标，未生成存档")
    require(all(len(o.data.vertices)<=LIMIT and len(o.data.loops)<=LIMIT*4 for o in objects
                if o.type=='MESH'), "原始网格超过吸附保护范围")
    before={o:o.matrix_world.copy() for o in all_objects}
    cursor_before=scene.cursor.matrix.copy();pivot_before=scene.tool_settings.transform_pivot_point
    cursor_rotation_before=cursor_rotation_signature(scene.cursor)
    offset=None

    # Protect original mesh identity, topology, coordinates and face
    # assignments. Native object-only translation must not modify the cage.
    from array import array
    import hashlib
    def geometry_signature(mesh):
        digest=hashlib.sha256()
        for seq,field,width,kind in ((mesh.vertices,'co',3,'f'),(mesh.edges,'vertices',2,'i'),
                (mesh.loops,'vertex_index',1,'i'),(mesh.loops,'edge_index',1,'i'),
                (mesh.polygons,'loop_start',1,'i'),(mesh.polygons,'loop_total',1,'i'),
                (mesh.polygons,'material_index',1,'i')):
            values=array(kind,[0])*(len(seq)*width)
            if values:
                seq.foreach_get(field,values)
            digest.update(str((field,len(seq),width)).encode('ascii'));digest.update(values.tobytes())
        return (mesh.as_pointer(),tuple(m.as_pointer() if m else None for m in mesh.materials),digest.digest())
    def other_channels(o):
        return (o.rotation_mode,tuple(o.rotation_euler),tuple(o.rotation_quaternion),
                tuple(o.rotation_axis_angle),tuple(o.scale),tuple(o.delta_location),
                tuple(o.delta_rotation_euler),tuple(o.delta_rotation_quaternion),tuple(o.delta_scale),
                tuple(o.lock_location),tuple(o.lock_rotation),tuple(o.lock_scale))
    with bpy.context.temp_override(area=area,region=region):
        selectable={o.as_pointer() for o in bpy.context.selectable_objects}
        require(all(active_snap_eligible(o,o.as_pointer() in selectable) for o in objects),
                "只支持独立普通本地网格：须可见可选、无父子、约束、动画、刚体、位置锁或修改器")
        require(all(not was or o.as_pointer() in selectable for o,was in selected_before.items()),
                "存档原选区当前无法安全恢复")
        operator=(bpy.ops.view3d.snap_selected_to_grid if to_grid else
                  bpy.ops.view3d.snap_selected_to_active if to_active else bpy.ops.view3d.snap_selected_to_cursor)
        require(operator.poll(), "对应原生逐对象吸附操作在此视口不可用")
        before_data={o:geometry_signature(o.data) for o in objects}
        before_channels={o:other_channels(o) for o in objects}
        active_location=active_ob.location.copy()
        try:
            # The native loop reads selected editable bases, not a Python
            # selected_objects override; establish the real base selection.
            for o,was in selected_before.items():
                if was:
                    o.select_set(False)
            for o in objects:
                o.select_set(True)
            layer.objects.active=active_ob
            if keep_offset or to_grid:layer.update()
            require(bpy.context.active_object==active_ob and
                    {o.as_pointer() for o in bpy.context.selected_editable_objects}=={o.as_pointer() for o in objects},
                    "无法建立精确的原生选择上下文")
            if to_grid:
                require(bpy.context.region_data==area.spaces.active.region_3d and native_cursor_grid_step(scene,view=view)==1 and
                        {o.as_pointer() for o in bpy.context.selected_objects}=={o.as_pointer() for o in objects},
                        "原生固定栅格视口或实际可见选区无法确认")
            if keep_offset:
                require({o.as_pointer() for o in bpy.context.selected_objects}=={o.as_pointer() for o in objects},
                        "实际原生可见选区与保留偏移请求不一致")
                # Native snap_selected_to_location(use_offset=True) uses
                # the selected active origin for ACTIVE_ELEMENT, otherwise
                # the same snap_curs_to_sel_ex as Cursor to Selected.
                # Obtain independent native center evidence for verification,
                # then restore the cursor before running the actual operation.
                read_center=(bpy.ops.view3d.snap_cursor_to_active if pivot_before=='ACTIVE_ELEMENT'
                             else bpy.ops.view3d.snap_cursor_to_selected)
                require(read_center.poll(),"原生保留偏移中心在当前视口不可用")
                try:
                    require('FINISHED' in read_center(),"无法读取原生保留偏移中心")
                    center=coords(list(scene.cursor.location))
                finally:
                    scene.cursor.location=cursor_before.translation
                    layer.update()
                require(scene.cursor.matrix==cursor_before and cursor_rotation_signature(scene.cursor)==cursor_rotation_before,
                        "原生游标中心见证无法精确还原")
                offset=target-center
                require(offset.length_squared>1e-12,"原生选区枢轴已在游标处，未生成存档")
                for o in objects:
                    coords(list(before[o].translation+offset));coords(list(o.location+offset))
            result=operator() if to_active or to_grid else operator(use_offset=keep_offset)
            require('FINISHED' in result, "原生逐对象吸附未完成")
        finally:
            for o,was in selected_before.items():
                if bool(o.select_get())!=was:
                    o.select_set(was)
            layer.objects.active=active_before
    layer.update()
    require(layer.objects.active==active_before and all(bool(o.select_get())==was for o,was in selected_before.items()),
            "原存档对象选区无法恢复，未保存")
    for o,original in before.items():
        expected=original.copy()
        if o in objects:
            expected.translation=grid_targets[o] if to_grid else original.translation+offset if keep_offset else target
        require(all(abs(o.matrix_world[r][c]-expected[r][c])<=2e-6 for r in range(4) for c in range(4)),
                "选中对象未精确对齐吸附目标或影响非选对象，未保存")
    if to_grid:
        require(all(tuple(o.location)==tuple(grid_locations[o]) and
                    (tuple(before[o].translation)!=tuple(grid_targets[o]) or
                     tuple(o.location)==tuple(grid_original_locations[o])) for o in objects),
                "原生逐对象栅格位置或原本在栅格的对象改变异常，未保存")
    require((not to_active or active_ob.location==active_location) and scene.cursor.matrix==cursor_before and
            cursor_rotation_signature(scene.cursor)==cursor_rotation_before and
            scene.tool_settings.transform_pivot_point==pivot_before and active_snap_settings() and
            all(geometry_signature(o.data)==before_data[o] and other_channels(o)==before_channels[o] and
                o.animation_data is None for o in objects),
            "原始几何、活动对象、游标或非位置通道改变，未保存")

def native_objects_to_active(data):
    native_objects_to_target(data,'ACTIVE')

def native_objects_to_cursor_individual(data):
    native_objects_to_target(data,'CURSOR')

def native_objects_to_cursor_keep_offset(data):
    native_objects_to_target(data,'CURSOR_KEEP_OFFSET')

def native_objects_to_grid(data):
    native_objects_to_target(data,'GRID')

def item_center_move_plan(ob,data):
    require(isinstance(data,dict) and data.get('space') in ('LOCAL','WORLD'),"坐标空间无效")
    vertices,selected=snap_edit_vertices(ob,data)
    local=sum((v.co for v in vertices),Vector())/len(vertices)
    matrix=ob.matrix_world
    linear=matrix.to_3x3()
    world=data['space']=='WORLD'
    require(not world or abs(linear.determinant())>1e-10,"对象变换不可逆")
    center=matrix@local if world else local
    target=coords(data.get('target'))
    delta=target-center
    require(delta.length_squared>1e-12,"选区中心位置没有变化")
    local_delta=linear.inverted()@delta if world else delta
    planes=clip_planes(ob)
    proposed=[]
    for v in vertices:
        next_co=coords(list(v.co+local_delta))
        require((mirror_clip(v.co,next_co,planes)-next_co).length_squared<=1e-12,
                "镜像裁剪会改变选区相对位置，未移动选区")
        proposed.append((v,next_co))
    require(any((v.co-pos).length_squared>1e-12 for v,pos in proposed),"网格没有位移，未生成存档")
    return proposed,selected,list(center),list(target)


def cursor_snap_position(data):
    kind=data.get('target')
    if kind=='ORIGIN':
        return Vector((0,0,0))
    if kind=='EDIT_SELECTION':
        ob=obj_named(data.get('object'))
        vertices,_=snap_edit_vertices(ob,data)
        return sum((ob.matrix_world @ v.co for v in vertices),Vector())/len(vertices)
    if kind=='OBJECT_ACTIVE':
        objects=snap_object_set(data)
        active_name=data.get('active')
        require(isinstance(active_name,str) and 0<len(active_name)<=256,"无效活动对象")
        active=next((o for o in objects if o.name==active_name),None)
        require(active is not None and not active.hide_select,"活动对象未选中或不可选择")
        return active.matrix_world.translation.copy()
    if kind=='OBJECT_SELECTION':
        objects=snap_object_set(data)
        return sum((o.matrix_world.translation for o in objects),Vector())/len(objects)
    raise ValueError("无效的游标吸附目标")

# # INSERT-CHECK
CORE-RENDER-01 shared boundary: call the verified native render leaf only.
_RENDER_LEAF_MODULE = None

def _render_frame_native(p):
    global _RENDER_LEAF_MODULE
    frame = p.get('frame')
    require(type(frame) in (int, float) and not isinstance(frame, bool) and math.isfinite(frame) and abs(frame) <= 1048574,
            "渲染帧参数无效")
    scene_name = p.get('scene')
    require(scene_name is None or (isinstance(scene_name, str) and 0 < len(scene_name) <= 256 and '\x00' not in scene_name),
            "渲染场景参数无效")
    leaf = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'modules', 'render-01', 'headless_render.py')
    if not os.path.isfile(leaf):
        raise RuntimeError('RENDER-01 leaf unavailable; merge #724 first')
    if _RENDER_LEAF_MODULE is None:
        import importlib.util
        spec = importlib.util.spec_from_file_location('render_01_headless_render', leaf)
        if spec is None or spec.loader is None:
            raise RuntimeError('RENDER-01 leaf could not be loaded')
        module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)
        _RENDER_LEAF_MODULE = module
    return _RENDER_LEAF_MODULE.render_frame(frame=frame, scene_name=scene_name)

def execute(p):
    if p.get('op') == 'render_frame':
        return _render_frame_native(p)
    return _execute_existing(p)

def execute(p):
    op = p['op']
    if op == 'load':
        opened = bpy.ops.wm.open_mainfile(filepath=p['path'], use_scripts=False)
        require('FINISHED' in opened, "Blender 无法打开此 .blend 文件")
        if bpy.context.mode != 'OBJECT':
            bpy.ops.object.mode_set(mode='OBJECT')
        result = snapshot(p.get('object'))
        if p.get('importDiagnostics') is True:
            count = unpacked_relative_images(bpy.data.images)
            if count:
                result['importDiagnostics'] = {'unpackedRelativeImages': count}
        return result
    if op == 'read':
        return snapshot(p.get('object'))
    if op == 'read_reference_image':
        require(os.environ.get("MODELER_DISABLE_REFERENCE_IMAGE")!="1","参考图像已停用")
        ob=bpy.context.view_layer.objects.get(p.get('object'))
        require(ob is not None and ob.name==p.get('object'),"参考图像对象无效")
        return reference_image_bytes(ob)
    if op == 'read_material_texture_asset':
        require(os.environ.get("MODELER_DISABLE_MATERIAL_TEXTURES")!="1","原生材质预览已停用")
        ob=obj_named(p.get('object'))
        require(ob.name==p.get('object'),"找不到指定的原始网格对象")
        data=p.get('data')
        require(type(data) is dict and set(data)=={"owner","source","asset"} and data["source"] in {"ORIGINAL","EVALUATED"},
                "原生材质纹理显示范围无效")
        owner=obj_named(data["owner"])
        require(owner.name==data["owner"],"找不到当前显示网格")
        # Rebuild the same committed display snapshot in the same worker and
        # queue. No global asset lookup and no fallback to unrelated DATA/UV.
        snap=snapshot(owner.name)
        if owner==ob:
            surface=snap.get("mesh")
            require(surface is not None and surface.get("name")==ob.name,"当前显示网格与原始对象不一致")
            if data["source"]=="EVALUATED":
                surface=surface.get("evaluated")
            loop_limit=120000
        else:
            surface=next((entry for entry in snap.get("context",[]) if entry.get("name")==ob.name
                          and entry.get("surfaceSource")==data["source"]),None)
            loop_limit=18000
        require(surface and surface.get("materialTextures") and surface["materialTextures"]["block"] is None,
                "当前确切显示表面没有可用的原生纹理布局")
        meta=surface["materialTextures"]
        require(any(m.get("texture") and m["texture"].get("id")==data["asset"] for m in meta["materials"]),
                "当前确切显示材质未引用该打包图像")
        evaluated=ob.evaluated_get(bpy.context.evaluated_depsgraph_get()) if data["source"]=="EVALUATED" else None
        displayed=evaluated.data if evaluated is not None else ob.data
        require(material_texture_snapshot(ob,evaluated=evaluated,displayed=displayed,loop_limit=loop_limit)==meta,
                "原生显示网格与纹理布局已变化")
        return material_texture_bytes(ob,data["asset"],evaluated=evaluated,displayed=displayed,loop_limit=loop_limit)
    if op=='read_image_interpolation':
        require(os.environ.get("MODELER_DISABLE_IMAGE_INTERPOLATION")!="1" and os.environ.get("MODELER_DISABLE_BASE_COLOR_TEXTURE")!="1","原生图像插值已停用")
        ob=obj_named(p.get('object'))
        require(ob.name==p.get('object'),"找不到指定原始网格")
        return {"object":ob.name,**inspect_image_interpolation(ob)}
    if op=='read_image_extension':
        require(os.environ.get("MODELER_DISABLE_IMAGE_EXTENSION")!="1" and os.environ.get("MODELER_DISABLE_BASE_COLOR_TEXTURE")!="1","原生图像延展已停用")
        ob=obj_named(p.get('object'))
        require(ob.name==p.get('object'),"找不到指定原始网格")
        return {"object":ob.name,**inspect_image_extension(ob)}
    if op=='read_image_color_space':
        require(os.environ.get("MODELER_DISABLE_IMAGE_COLOR_SPACE")!="1" and os.environ.get("MODELER_DISABLE_BASE_COLOR_TEXTURE")!="1","原生图像色彩空间已停用")
        ob=obj_named(p.get('object'))
        require(ob.name==p.get('object'),"找不到指定原始网格")
        return {"object":ob.name,**inspect_image_color_space(ob)}
    if op in ('read_base_color_texture','read_base_color_texture_content','validate_base_color_texture_upload'):
        require(os.environ.get("MODELER_DISABLE_BASE_COLOR_TEXTURE")!="1","Base Color 图像功能已停用")
        ob=obj_named(p.get('object'))
        require(ob.name==p.get('object'),"找不到指定的原始网格对象")
        info=inspect_base_color_texture(ob)
        if op=='read_base_color_texture':
            return {"object":ob.name,**info}
        data=p.get('data')
        expected={"index","fromCount","material"}
        require(type(data) is dict and set(data)==(expected if op=='read_base_color_texture_content'
            else expected|{"filename","imageBase64"}) and type(data["index"]) is int and type(data["fromCount"]) is int
            and type(data["material"]) is str,"原始活动材质槽参数无效")
        require(all(data[k]==info[k] for k in expected),"原始活动材质槽或材质已变化")
        if op=='read_base_color_texture_content':
            return base_color_texture_bytes(ob)
        require(info["editable"],info["block"] or "原生活动材质槽不可写")
        _,requested=mat21_still._valid_filename(data["filename"])
        raw=mat21_still._unpack_image(data["imageBase64"])
        fmt,dims=mat21_still._still_header(raw)
        require(fmt==requested,"文件扩展名与实际图像格式不一致")
        return {"filename":data["filename"],"format":fmt,"dimensions":list(dims)}
    if op == 'read_shape_keys':
        require(os.environ.get("MODELER_DISABLE_SHAPE_KEYS")!="1","形态键功能已停用")
        ob=obj_named(p.get('object'))
        require(ob.name==p.get('object'),"找不到指定的原始网格对象")
        value=inspect_shape_keys(ob)
        if max(sizes(ob.data))>LIMIT or len(ob.data.loops)>LIMIT*4:
            value.update(editable=False,block="原始网格超过编辑上限")
        result={"object":ob.name,"shapeKeys":value}
        if os.environ.get("MODELER_DISABLE_SHAPE_PARAMETERS")!="1":
            params=inspect_shape_parameters(ob)
            if max(sizes(ob.data))>LIMIT or len(ob.data.loops)>LIMIT*4:
                params.update(editable=False,block="原始网格超过编辑上限")
            result["shapeParameters"]=params
        return result
    if op in ('read_shape_key_vertices','preview_shape_key_vertices'):
        require(os.environ.get("MODELER_DISABLE_SHAPE_KEYS")!="1" and os.environ.get("MODELER_DISABLE_SHAPE_PARAMETERS")!="1"
                and os.environ.get("MODELER_DISABLE_SHAPE_VERTICES")!="1","形态键顶点功能已停用")
        ob=obj_named(p.get('object'))
        require(ob.name==p.get('object'),"找不到指定的原始网格对象")
        require(max(sizes(ob.data))<=LIMIT and len(ob.data.loops)<=LIMIT*4,"原始网格超过形态键顶点读取或预览上限")
        data=p.get('data')
        if op=='read_shape_key_vertices':
            return {"object":ob.name,**inspect_shape_key_vertices(ob,data)}
        geometry=preview_shape_key_vertices(ob,data)
        return {"object":ob.name,"key":data["key"],**geometry}
    if op in ('evaluate_shape_keys','preview_shape_parameters'):
        require(os.environ.get("MODELER_DISABLE_SHAPE_KEYS")!="1" and os.environ.get("MODELER_DISABLE_SHAPE_PARAMETERS")!="1","形态键参数功能已停用")
        ob=obj_named(p.get('object'))
        require(ob.name==p.get('object'),"找不到指定的原始网格对象")
        require(max(sizes(ob.data))<=LIMIT and len(ob.data.loops)<=LIMIT*4,"原始网格超过求值上限")
        geometry=evaluate_shape_keys(ob) if op=='evaluate_shape_keys' else preview_shape_key_parameters(ob,p.get('data'))
        return {"object":ob.name,**geometry}
    if op in ('read_material_library','read_material_library_bind'):
        ob=obj_named(p.get('object'))
        require(ob.name==p.get('object'),"找不到指定的原始网格对象")
        q=p.get('q')
        read_entries=bind_material_library_entries if op=='read_material_library_bind' else material_library_entries
        value=read_entries(ob,q,LIMIT,material_slot_state=material_slot_state)
        return {"object":ob.name,"q":q, **value}
    if op == 'read_material_slot_faces':
        ob=obj_named(p.get('object'))
        require(ob.name==p.get('object'),"找不到指定的原始网格对象")
        value=material_slot_face_ids(ob,p.get('index'),limit=LIMIT)
        return {"object":ob.name, **value}
    if op == 'read_uv':
        ob=obj_named(p.get('object'))
        require(ob.name==p.get('object'),"找不到指定的网格对象")
        value=read_uv_layout(ob,p.get('map'),LIMIT*4,include_pins=p.get('pins') is True)
        return {"object":ob.name, **value}
    if op == 'preview_linear':
        ob=obj_named(p.get('object'))
        require(editable(ob) and not ob.hide_get() and not ob.hide_viewport,"此网格无法预览")
        require(max(sizes(ob.data))<=LIMIT and len(ob.data.loops)<=LIMIT*4,"网格超过预览上限")
        data=p.get('data')
        require(isinstance(data,dict),"预览参数无效")
        mode=data.get('mode')
        require(mode in ('v','e','f'),"无效选择模式")
        bm=bmesh.new()
        try:
            bm.from_mesh(ob.data)
            elements={'v':bm.verts,'e':bm.edges,'f':bm.faces}[mode]
            elements.ensure_lookup_table()
            picked=pick(elements,data.get('ids'))
            moved=mesh_transform_coords(ob,picked,mode,data)
            return {"object":ob.name,"vertices":[[v.index,list(co)] for v,co in moved.items()],
                    "modifiersOmitted":any(m.show_viewport for m in ob.modifiers)}
        finally:
            bm.free()
    if op == 'preview_bevel':
        ob=obj_named(p.get('object'))
        require(editable(ob) and ob.visible_get(),"此网格无法预览倒角")
        require(max(sizes(ob.data))<=256,"网格超过倒角预览上限")
        bm=bmesh.new(use_operators=True)
        try:
            bm.from_mesh(ob.data)
            _,longitudinal,spokes=bevel_from_request(ob,bm,p.get('data'))
            def segments(edges):
                return [[list(v.co) for v in e.verts] for e in edges]
            return {"object":ob.name,"inner":segments(longitudinal),"spokes":segments(spokes),
                    "modifiersOmitted":any(m.show_viewport for m in ob.modifiers)}
        finally:
            bm.free()
    if op == 'preview_delete':
        ob=obj_named(p.get('object'))
        require(editable(ob) and ob.visible_get(),"此网格无法预览删除")
        require(max(sizes(ob.data))<=LIMIT and len(ob.data.loops)<=LIMIT*4,"网格超过预览上限")
        bm=bmesh.new(use_operators=True)
        try:
            bm.from_mesh(ob.data)
            return {"object":ob.name,**delete_from_request(ob,bm,p.get('data'),True),
                    "modifiersOmitted":any(m.show_viewport for m in ob.modifiers)}
        finally:
            bm.free()
    if op == 'preview_limited_dissolve':
        ob=obj_named(p.get('object'))
        data=p.get('data')
        require(isinstance(data, dict) and data.get('mode')=='f','有限溶解仅支持面选择模式')
        require(editable(ob) and ob.visible_get(),'此网格无法预览有限溶解')
        require(max(sizes(ob.data))<=LIMIT and len(ob.data.loops)<=LIMIT*4,'网格超过预览上限')
        bm=bmesh.new(use_operators=True)
        try:
            bm.from_mesh(ob.data)
            bm.faces.ensure_lookup_table()
            result=preview_limited_dissolve(bm, pick(bm.faces, data.get('ids'), 2),
                                            data.get('angle'), limited_dissolve_faces)
            return {"object":ob.name, **result, "modifiersOmitted":any(m.show_viewport for m in ob.modifiers)}
        finally:
            bm.free()
    if op == 'preview_dissolve_faces':
        ob=obj_named(p.get('object'))
        require(editable(ob) and ob.visible_get(),'此网格无法预览溶解面')
        require(max(sizes(ob.data))<=LIMIT and len(ob.data.loops)<=LIMIT*4,'网格超过预览上限')
        bm=bmesh.new(use_operators=True)
        try:
            bm.from_mesh(ob.data)
            return {"object":ob.name,**dissolve_faces_from_request(ob,bm,p.get('data')),
                    "modifiersOmitted":any(m.show_viewport for m in ob.modifiers)}
        finally:
            bm.free()
    if op == 'preview_dissolve':
        ob=obj_named(p.get('object'))
        require(editable(ob) and ob.visible_get(),"此网格无法预览溶解边")
        require(max(sizes(ob.data))<=LIMIT and len(ob.data.loops)<=LIMIT*4,"网格超过预览上限")
        bm=bmesh.new(use_operators=True)
        try:
            bm.from_mesh(ob.data)
            return {"object":ob.name,**dissolve_from_request(ob,bm,p.get('data')),
                    "modifiersOmitted":any(m.show_viewport for m in ob.modifiers)}
        finally:
            bm.free()
    if op == 'preview_single_user_mesh':
        return single_user_mesh_plan(obj_named(p.get('object')))
    if op == 'preview_origin_to_cursor':
        return origin_to_cursor_plan(obj_named(p.get('object')))
    if op == 'preview_origin_to_geometry':
        return origin_to_geometry_plan(obj_named(p.get('object')))
    if op == 'preview_origin_to_volume':
        return origin_to_geometry_plan(obj_named(p.get('object')),volume=True)
    if op == 'preview_origin_to_surface':
        return origin_to_geometry_plan(obj_named(p.get('object')),surface=True)
    if op == 'preview_geometry_to_origin':
        return origin_to_geometry_plan(obj_named(p.get('object')),True)
    if op == 'preview_apply_transform':
        return apply_transform_plan(obj_named(p.get('object')),p.get('data'))
    if op == 'preview_duplicate':
        ob=obj_named(p.get('object'))
        params=p.get('data')
        require(isinstance(params,dict) and type(params.get('linked',False)) is bool,'复制类型无效')
        plan,dest=duplicate_mesh_plan(ob,params,params.get('linked',False))
        plan['segments']=[[round(v,7) for i in edge.vertices for v in dest@ob.data.vertices[i].co]
                          for edge in ob.data.edges]
        if not plan['segments']:
            plan['points']=[[round(v,7) for v in dest@vertex.co] for vertex in ob.data.vertices]
        return plan
    if op == 'preview_join':
        return join_meshes_plan(obj_named(p.get('object')),p.get('data'))[1]
    if op == 'preview_separate':
        return separate_islands_plan(obj_named(p.get('object')),p.get('data'))
    if op == 'preview_normals':
        ob=obj_named(p.get('object'))
        require(editable(ob) and max(sizes(ob.data))<=LIMIT and len(ob.data.loops)<=LIMIT*4,
                "此网格无法预览法线")
        bm=bmesh.new(use_operators=True)
        try:
            bm.from_mesh(ob.data)
            _,plan=edit_face_winding(ob,bm,p.get('data'))
            return {"object":ob.name,**plan}
        finally:
            bm.free()
    if op == 'preview_vertex_slide':
        ob=obj_named(p.get('object'))
        require(editable(ob) and ob.visible_get(),"此网格无法预览顶点滑移")
        require(max(sizes(ob.data))<=LIMIT and len(ob.data.loops)<=LIMIT*4,"网格超过预览上限")
        bm=bmesh.new(use_operators=True)
        try:
            bm.from_mesh(ob.data)
            _,result=vertex_slide_from_request(ob,bm,p.get('data'))
            return {'object':ob.name,**result}
        finally:
            bm.free()
    if op == 'preview_delete_edge_loop':
        ob=obj_named(p.get('object'))
        require(ob.name==p.get('object'),"找不到指定网格")
        return preview_delete_loop(ob,p.get('data'),editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
    if op == 'preview_subdivide_wire':
        require(os.environ.get('MODELER_DISABLE_SUBDIVIDE_WIRE')!='1',"细分独立裸边已禁用")
        ob=obj_named(p.get('object'))
        require(ob.name==p.get('object'),"找不到指定网格")
        return preview_subdivide_wire(ob,p.get('data'),editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
    if op == 'preview_tris_to_quads':
        require(os.environ.get('MODELER_DISABLE_TRIS_TO_QUADS')!='1',"三角面转四边面已禁用")
        ob=obj_named(p.get('object'))
        require(ob.name==p.get('object'),"找不到指定网格")
        return tris_to_quads_in_source_context(preview_tris_to_quads,ob,p.get('data'))
    if op == 'preview_bridge_edge_loops':
        require(os.environ.get('MODELER_DISABLE_BRIDGE_EDGE_LOOPS')!='1',"桥接边环已禁用")
        ob=obj_named(p.get('object'))
        require(ob.name==p.get('object'),"找不到指定网格")
        return preview_bridge_edge_loops(ob,p.get('data'),editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
    if op == 'preview_subdivide_mesh':
        require(os.environ.get('MODELER_DISABLE_SUBDIVIDE_MESH')!='1',"原生网格细分已禁用")
        ob=obj_named(p.get('object'))
        require(ob.name==p.get('object'),"找不到指定网格")
        return preview_subdivide_mesh(ob,p.get('data'),editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
    if op == 'preview_extrude_vertex':
        require(os.environ.get('MODELER_DISABLE_EXTRUDE_VERTEX')!='1',"挤出独立顶点已禁用")
        ob=obj_named(p.get('object'))
        require(ob.name==p.get('object'),"找不到指定网格")
        return preview_extrude_vertex(ob,p.get('data'),editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
    if op == 'preview_collapse':
        ob=obj_named(p.get('object'))
        require(ob.name==p.get('object'),"找不到指定网格")
        return preview_collapse(ob,p.get('data'),editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
    if op == 'preflight_preserve_material_delete':
        require(os.environ.get('MODELER_DISABLE_MATERIAL_PRESERVE')!='1' and os.environ.get('MODELER_DISABLE_OBJECT_DELETE')!='1',
                '独占材质保留删除已禁用，未启用')
        ob=obj_named(p.get('object'))
        return preflight_preserve_material(ob,p.get('data'),editable=editable,limit=LIMIT)
    if op == 'preflight_object_delete':
        ob=obj_named(p.get('object'))
        return preflight_object_delete(ob,p.get('data'),editable=editable,limit=LIMIT)
    if op == 'preview_weld':
        ob=obj_named(p.get('object'))
        require(editable(ob) and ob.visible_get(),"此网格无法预览按距离合并")
        require(max(sizes(ob.data))<=LIMIT and len(ob.data.loops)<=LIMIT*4,"网格超过预览上限")
        bm=bmesh.new(use_operators=True)
        try:
            bm.from_mesh(ob.data)
            data=p.get('data')
            processor=merge_target_from_request if isinstance(data,dict) and data.get('kind') in ('CENTER','CURSOR','FIRST','LAST') else weld_from_request
            _,moves,before,after=processor(ob,bm,data)
            return {"object":ob.name,"moves":moves,"before":before,"after":after,
                    "modifiersOmitted":any(m.show_viewport for m in ob.modifiers)}
        finally:
            bm.free()
    if op == 'proportional_preview':
        ob=obj_named(p.get('object'))
        require(ob.name==p.get('object'),"找不到指定的网格对象")
        return proportional_preview(ob,p.get('data'),editable=editable,
                                    selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
    if op == 'select_object_mirror_query':
        # object_select_mirror_exec in Blender 4.3.2 uses the initial
        # selected_bases in view-layer order, BLI_string_flip_side_name
        # with strip_digits=true, then selects the target and (unless
        # extend) deselects the source in that exact sequence.
        # bpy.utils.flip_name is the actual native BLI binding, not a
        # replacement naming heuristic. This query never changes selection.
        data=p.get('data')
        require(isinstance(data,dict) and set(data)=={'selected','extend'}, "镜像选择请求无效")
        selected=data['selected']
        require(type(data['extend']) is bool and isinstance(selected,list) and 0<len(selected)<=2048 and
                all(isinstance(n,str) and n and len(n)<=256 and '\x00' not in n for n in selected) and
                len(set(selected))==len(selected), "镜像选择参数无效")
        require(bpy.context.mode=='OBJECT' and callable(getattr(bpy.utils,'flip_name',None)),
                "当前Blender不支持此物体镜像名称查询")
        view=list(bpy.context.view_layer.objects)
        require(len({item.name for item in view})==len(view), "视图层对象名称不唯一，选区未改变")
        view_names={item.name for item in view}
        require(all(n in view_names for n in selected), "原选择不在当前视图层，未改变选区")
        visible=list(bpy.context.visible_objects) # same base order as selected_objects
        selectable={item.as_pointer() for item in bpy.context.selectable_objects}
        seeds=[item for item in visible if item.name in selected]
        supported={'MESH','CAMERA','LIGHT','EMPTY'}
        require(seeds and all(item.type in supported and item.as_pointer() in selectable for item in seeds),
                "镜像选择仅支持可见、可选的普通物体")
        # The C operator's MAXBONENAME buffer is 64 bytes. The Python binding
        # allocates source byte length + 2. Admit only inputs where a Left->Right
        # growth cannot truncate in either buffer.
        require(all(len(item.name.encode('utf-8'))<=62 for item in seeds),
                "名称超过62个UTF-8字节，不能精确映射原生镜像名称")
        main_names={}
        for item in bpy.data.objects:
            main_names.setdefault(item.name,[]).append(item)
        steps=[]
        for item in seeds:
            flip=bpy.utils.flip_name(item.name,strip_digits=True)
            require(len(flip.encode('utf-8'))<=63, "原生镜像名称可能截断，选区未改变")
            target=None
            if flip!=item.name:
                candidates=main_names.get(flip,[])
                require(len(candidates)<=1, "镜像目标名称存在歧义，选区未改变")
                if candidates and candidates[0].as_pointer() in selectable:
                    match=candidates[0]
                    require(match.type in supported, "镜像目标为网页尚不支持选择的对象类型，选区未改变")
                    target=match.name
            steps.append({"source":item.name,"flipped":flip,"target":target})
        return {"selected":selected,"extend":data['extend'],"visible":[item.name for item in visible],"steps":steps}
    if op == 'select_grouped_query':
        # Blender 4.3.2 object_select.cc select_grouped_* reads actual Object
        # pointers and recurses only through selectable bases. The web seed is
        # its current selected/active object, not the archived native active.
        # No select_set, activation, parenting, operator execution or save.
        data=p.get('data')
        require(isinstance(data,dict) and set(data)=={'seed','type','extend'}, "成组选择请求无效")
        seed_name=data['seed']; kind=data['type']
        require(isinstance(seed_name,str) and seed_name and len(seed_name)<=256 and '\x00' not in seed_name and
                kind in ('CHILDREN_RECURSIVE','CHILDREN','PARENT','SIBLINGS','COLLECTION') and type(data['extend']) is bool,
                "成组选择参数无效")
        require(bpy.context.mode=='OBJECT', "成组选择只支持物体模式")
        view=list(bpy.context.view_layer.objects)
        require(len({item.name for item in view})==len(view), "视图层对象名称不唯一，无法安全映射选区")
        visible=list(bpy.context.visible_objects)
        selectable=list(bpy.context.selectable_objects)
        by_pointer={item.as_pointer():item for item in selectable}
        def pointer(obj):
            return obj.as_pointer() if obj is not None else None
        seed=next((item for item in visible if item.name==seed_name),None)
        supported={'MESH','CAMERA','LIGHT','EMPTY'}
        require(seed is not None and seed.type in supported, "活动对象不在当前支持的可见物体范围")
        if kind=='COLLECTION':
            # Native select_grouped_collection iterates Main.collections, not
            # the scene master collection or an Outliner active collection.
            # BKE_collection_has_object tests direct ID membership, not nested
            # children or instances. Keep all actual choices, never infer one.
            collections=list(bpy.data.collections)
            name_counts={}
            for collection in collections:
                name_counts[collection.name]=name_counts.get(collection.name,0)+1
            seed_id=pointer(seed)
            choices=[]
            for collection in collections:
                members={pointer(item) for item in collection.objects}
                if seed_id not in members:
                    continue
                require(len(choices)<24, "活动物体属于超过24个集合，未改变选区")
                require(name_counts[collection.name]==1, "集合名称存在歧义，未改变选区")
                found=[item for item in selectable if pointer(item) in members]
                supported_match=all(item.type in supported for item in found)
                # Snapshot-local ordinal only. No pointer values or native
                # selection operators/archives are exposed by this query.
                choices.append({"id":len(choices)+1,"name":collection.name,
                                "matches":sorted(item.name for item in found) if supported_match else None})
            return {"seed":seed_name,"type":kind,"extend":data['extend'],"active":seed.name,
                    "visible":sorted(item.name for item in visible),"collectionChoices":choices}
        matches=[]; active_name=seed.name
        if kind=='PARENT':
            parent=by_pointer.get(pointer(seed.parent))
            if parent is not None:
                matches=[parent]
                active_name=parent.name
        elif kind=='SIBLINGS':
            parent=pointer(seed.parent)
            matches=[item for item in selectable if pointer(item.parent)==parent]
        else:
            children={}
            for item in selectable:
                children.setdefault(pointer(item.parent),[]).append(item)
            # Stop at a hidden / unselectable intermediate parent exactly as
            # the native recursion over selectable_bases does.
            seen={pointer(seed)}; queue=[pointer(seed)]
            while queue:
                parent=queue.pop()
                for child in children.get(parent,[]):
                    child_id=pointer(child)
                    require(child_id not in seen, "父子层级存在循环，选区未改变")
                    seen.add(child_id);matches.append(child)
                    if kind=='CHILDREN_RECURSIVE':
                        queue.append(child_id)
        require(all(item.type in supported for item in matches),
                "层级匹配到网页尚不支持选择的对象类型，选区未改变")
        return {"seed":seed_name,"type":kind,"extend":data['extend'],"active":active_name,
                "visible":sorted(item.name for item in visible),"matches":sorted(item.name for item in matches)}
    if op == 'select_pattern_query':
        # Blender 4.3.2 bl_operators.object.SelectPattern.execute uses
        # fnmatchcase and, by default, Python upper() on both strings.
        # Compute only the result names in the original view layer; never
        # call select_set, execute the operator, or save the project.
        import fnmatch
        data=p.get('data')
        require(isinstance(data,dict) and set(data)=={'pattern','caseSensitive','extend'}, "名称模式请求无效")
        pattern=data['pattern']
        require(isinstance(pattern,str) and '\x00' not in pattern and len(pattern.encode('utf-8'))<=64 and
                type(data['caseSensitive']) is bool and type(data['extend']) is bool, "名称模式参数无效")
        require(bpy.context.mode=='OBJECT', "名称模式只支持物体模式")
        visible=list(bpy.context.visible_objects)
        selectable={item.name for item in bpy.context.selectable_objects}
        case=data['caseSensitive']
        compare=pattern if case else pattern.upper()
        matches=[item for item in visible if item.name in selectable and
                 fnmatch.fnmatchcase(item.name if case else item.name.upper(),compare)]
        require(all(item.type in {'MESH','CAMERA','LIGHT','EMPTY'} for item in matches),
                "模式匹配到网页尚不支持选择的对象类型，选区未改变")
        return {"pattern":pattern,"caseSensitive":case,"extend":data['extend'],
                "visible":sorted(item.name for item in visible),"matches":sorted(item.name for item in matches)}
    if op == 'select_checker':
        ob=obj_named(p.get('object'))
        require(ob.name==p.get('object'),"找不到指定的网格对象")
        return checker_deselect(ob,p.get('data'),editable=editable,
                                selectable=ob in bpy.context.selectable_objects)
    if op == 'select_region':
        ob=obj_named(p.get('object'))
        data=p.get('data')
        if isinstance(data,dict) and data.get('kind')=='SIMILAR_FACE_REGIONS':
            return native_select_similar_face_regions(ob,data,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
        if isinstance(data,dict) and data.get('kind')=='SIMILAR_FACE_FREESTYLE':
            return native_select_similar_face_freestyle(ob,data,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
        if isinstance(data,dict) and data.get('kind')=='SIMILAR_EDGE_FREESTYLE':
            return native_select_similar_edge_freestyle(ob,data,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
        if isinstance(data,dict) and data.get('kind')=='SIMILAR_VERT_GROUPS':
            return native_select_similar_vertex_groups(ob,data,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
        if isinstance(data,dict) and data.get('kind')=='SIMILAR_VERT_CREASE':
            return native_select_similar_vertex_crease(ob,data,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
        if isinstance(data,dict) and data.get('kind')=='SIMILAR_EDGE_BEVEL':
            return native_select_similar_edge_bevel(ob,data,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
        if isinstance(data,dict) and data.get('kind')=='SIMILAR_EDGE_CREASE':
            return native_select_similar_edge_crease(ob,data,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
        if isinstance(data,dict) and data.get('kind')=='SIMILAR_EDGE_FACE_ANGLE':
            return native_select_similar_edge_angle(ob,data,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
        if isinstance(data,dict) and data.get('kind')=='SIMILAR_FACE_COPLANAR':
            return native_select_similar_coplanar(ob,data,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
        if isinstance(data,dict) and data.get('kind')=='SIMILAR_FACE_SMOOTH':
            return native_select_similar_face_smooth(ob,data,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
        if isinstance(data,dict) and data.get('kind')=='SIMILAR_EDGE_SHARPNESS':
            return native_select_similar_edge_sharpness(ob,data,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
        if isinstance(data,dict) and data.get('kind')=='SIMILAR_EDGE_SEAM':
            return native_select_similar_edge_seam(ob,data,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
        if isinstance(data,dict) and data.get('kind')=='SIMILAR_VERT_NORMAL':
            return native_select_similar_vertex_normal(ob,data,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
        if isinstance(data,dict) and data.get('kind')=='SIMILAR_VERT_FACES':
            return native_select_similar_vertex_faces(ob,data,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
        if isinstance(data,dict) and data.get('kind')=='SIMILAR_VERT_EDGES':
            return native_select_similar_vertex_edges(ob,data,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
        if isinstance(data,dict) and data.get('kind')=='SIMILAR_FACE_SIDES':
            return native_select_similar_face_sides(ob,data,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
        if isinstance(data,dict) and data.get('kind')=='SIMILAR_FACE_MATERIAL':
            return native_select_similar_material(ob,data,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
        if isinstance(data,dict) and data.get('kind')=='SIMILAR_FACE_NORMAL':
            return native_select_similar_normal(ob,data,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
        if isinstance(data,dict) and data.get('kind')=='SIMILAR_FACE_PERIMETER':
            return native_select_similar_perimeter(ob,data,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
        if isinstance(data,dict) and data.get('kind')=='SIMILAR_EDGE_FACES':
            return native_select_similar_edge_faces(ob,data,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
        if isinstance(data,dict) and data.get('kind')=='SIMILAR_EDGE_DIRECTION':
            return native_select_similar_direction(ob,data,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
        if isinstance(data,dict) and data.get('kind')=='SIMILAR_FACE_AREA':
            return native_select_similar_area(ob,data,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
        if isinstance(data,dict) and data.get('kind')=='SIMILAR_EDGE_LENGTH':
            return native_select_similar_length(ob,data,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
        if isinstance(data,dict) and data.get('kind')=='FACES_BY_SIDES':
            return native_select_by_sides(ob,data,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
        if isinstance(data,dict) and data.get('kind')=='INTERIOR_FACES':
            return native_select_interior(ob,data,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
        if isinstance(data,dict) and data.get('kind')=='LOOSE':
            return native_select_loose(ob,data,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
        if isinstance(data,dict) and data.get('kind')=='NON_MANIFOLD':
            return native_select_nonmanifold(ob,data,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
        if isinstance(data,dict) and data.get('kind')=='SHORTEST_PATH':
            return native_shortest_path(ob,data,editable=editable,selectable=ob in bpy.context.selectable_objects)
        return native_select_region(ob,data)
    if op == 'preview_item_center':
        ob=obj_named(p.get('object'))
        proposed,_,center,target=item_center_move_plan(ob,p.get('data'))
        updated={v.index:pos for v,pos in proposed}
        vertices=ob.data.vertices
        def edge_points(edge):
            return [list(updated[i] if i in updated else vertices[i].co) for i in edge.vertices]
        visible_edges=[e for e in ob.data.edges if not e.hide and
                       any(i in updated for i in e.vertices) and
                       all(not vertices[i].hide for i in e.vertices)]
        return {'object':ob.name,'moves':[[list(v.co),list(pos)] for v,pos in proposed],
                'resultEdges':[edge_points(e) for e in visible_edges],
                'center':center,'target':target,'count':len(proposed),
                'modifiersOmitted':any(m.show_viewport for m in ob.modifiers)}
    if op == 'preview_join_tri_pair':
        ob=obj_named(p.get('object'))
        require(editable(ob) and ob.visible_get(),"无法合并隐藏、共享或链接的网格")
        require(max(sizes(ob.data))<=LIMIT and len(ob.data.loops)<=LIMIT*4,"原网格超过预览上限")
        bm=bmesh.new(use_operators=True)
        try:
            bm.from_mesh(ob.data)
            for seq in (bm.verts,bm.edges,bm.faces):seq.index_update()
            _,seam,before,count=join_tri_pair_from_request(ob,bm,p.get('data'))
            return {'object':ob.name,'removedEdges':[seam],'removedTriangles':[],'removedPoints':[],
                    'before':before,'count':count,'modifiersOmitted':any(m.show_viewport for m in ob.modifiers)}
        finally:
            bm.free()
    if op == 'preview_triangulate_faces':
        ob=obj_named(p.get('object'))
        require(editable(ob) and ob.visible_get(),"无法三角化隐藏、共享或链接的网格")
        require(max(sizes(ob.data))<=LIMIT and len(ob.data.loops)<=LIMIT*4,"原网格超过预览上限")
        bm=bmesh.new(use_operators=True)
        try:
            bm.from_mesh(ob.data)
            for seq in (bm.verts,bm.edges,bm.faces):seq.index_update()
            faces,edges,before,count,targets=triangulate_faces_from_request(ob,bm,p.get('data'))
            return {'object':ob.name,'inner':[[list(v.co) for v in e.verts] for e in edges],'spokes':[],
                    'before':before,'count':count,'trianglesMade':len(faces),'targets':targets,
                    'modifiersOmitted':any(m.show_viewport for m in ob.modifiers)}
        finally:
            bm.free()
    if op == 'preview_fill_rim':
        ob=obj_named(p.get('object'))
        require(editable(ob) and ob.visible_get(),"无法补面隐藏、共享或链接的网格")
        require(max(sizes(ob.data))<=LIMIT and len(ob.data.loops)<=LIMIT*4,"原网格超过预览上限")
        bm=bmesh.new(use_operators=True)
        try:
            bm.from_mesh(ob.data)
            for seq in (bm.verts,bm.edges,bm.faces):seq.index_update()
            edges,face,before,count,area=fill_rim_from_request(ob,bm,p.get('data'))
            triangles=[[list(loop.vert.co) for loop in tri] for tri in bm.calc_loop_triangles() if tri[0].face==face]
            require(len(triangles)==len(face.verts)-2,"无法计算补面三角预览")
            return {'object':ob.name,'inner':[[list(v.co) for v in e.verts] for e in edges],'spokes':[],
                    'triangles':triangles,'before':before,'count':count,'sides':len(face.verts),'area':area,
                    'modifiersOmitted':any(m.show_viewport for m in ob.modifiers)}
        finally:
            bm.free()
    if op == 'preview_bridge_rims':
        ob=obj_named(p.get('object'))
        require(editable(ob) and ob.visible_get(),"无法桥接隐藏、共享或链接的网格")
        require(max(sizes(ob.data))<=LIMIT and len(ob.data.loops)<=LIMIT*4,"原网格超过预览上限")
        bm=bmesh.new(use_operators=True)
        try:
            bm.from_mesh(ob.data)
            for seq in (bm.verts,bm.edges,bm.faces):seq.index_update()
            new,faces,before,count=bridge_rims_from_request(ob,bm,p.get('data'))
            return {'object':ob.name,'inner':[[list(v.co) for v in e.verts] for e in new],
                    'spokes':[],'before':before,'count':count,'faces':len(faces),
                    'modifiersOmitted':any(m.show_viewport for m in ob.modifiers)}
        finally:
            bm.free()
    if op == 'preview_split_faces':
        ob=obj_named(p.get('object'))
        require(editable(ob) and ob.visible_get(),"无法拆分隐藏、共享或链接的网格")
        require(max(sizes(ob.data))<=LIMIT and len(ob.data.loops)<=LIMIT*4,"原网格超过预览上限")
        bm=bmesh.new(use_operators=True)
        try:
            bm.from_mesh(ob.data)
            for seq in (bm.verts,bm.edges,bm.faces):seq.index_update()
            keep,seam,before,count=split_faces_from_request(ob,bm,p.get('data'))
            return {'object':ob.name,'inner':seam,'spokes':[],'before':before,'count':count,
                    'faces':len(keep),'modifiersOmitted':any(m.show_viewport for m in ob.modifiers)}
        finally:
            bm.free()
    if op == 'preview_duplicate_elements':
        ob=obj_named(p.get('object'))
        require(editable(ob) and ob.visible_get(),"无法复制隐藏、共享或链接的网格")
        require(max(sizes(ob.data))<=LIMIT and len(ob.data.loops)<=LIMIT*4,"原网格超过预览上限")
        bm=bmesh.new(use_operators=True)
        try:
            bm.from_mesh(ob.data)
            _,(verts,edges,faces)=duplicate_elements_from_request(ob,bm,p.get('data'))
            wires={v for e in edges for v in e.verts}
            world=lambda v:list(ob.matrix_world@v.co)
            return {'object':ob.name,'before':sizes(ob.data),'count':list(map(len,(bm.verts,bm.edges,bm.faces))),
                    'added':list(map(len,(verts,edges,faces))),
                    'segments':[[*world(e.verts[0]),*world(e.verts[1])] for e in edges],
                    'points':[world(v) for v in verts if v not in wires],
                    'modifiersOmitted':any(m.show_viewport for m in ob.modifiers)}
        finally:
            bm.free()
    if op == 'preview_extrude':
        ob=obj_named(p.get('object'))
        require(editable(ob) and ob.visible_get(),"无法挤出隐藏、共享或链接的网格")
        require(max(sizes(ob.data))<=LIMIT and len(ob.data.loops)<=LIMIT*4,"原网格超过预览上限")
        bm=bmesh.new(use_operators=True)
        try:
            bm.from_mesh(ob.data)
            for seq in (bm.verts,bm.edges,bm.faces):
                seq.ensure_lookup_table()
            keep,new=extrude_from_request(ob,bm,p.get('data'))
            count=[len(bm.verts),len(bm.edges),len(bm.faces)]
            require(max(count)<=LIMIT and sum(len(f.verts) for f in bm.faces)<=LIMIT*4,"结果超过编辑上限")
            new_edges={e for v in new for e in v.link_edges}
            line=lambda e:[list(v.co) for v in e.verts]
            return {'object':ob.name,'count':count,'before':sizes(ob.data),
                    'inner':[line(e) for e in bm.edges if e in new_edges and all(v in new for v in e.verts)],
                    'spokes':[line(e) for e in bm.edges if e in new_edges and any(v not in new for v in e.verts)],
                    'modifiersOmitted':any(m.show_viewport for m in ob.modifiers)}
        finally:
            bm.free()
    if op == 'preview_inset':
        ob=obj_named(p.get('object'))
        require(editable(ob) and ob.visible_get(),"此网格无法预览内插")
        require(max(sizes(ob.data))<=LIMIT and len(ob.data.loops)<=LIMIT*4,"网格超过预览上限")
        bm=bmesh.new(use_operators=True)
        try:
            bm.from_mesh(ob.data)
            inner=inset_from_request(ob,bm,p.get('data'))
            inner_edges={e for f in inner for e in f.edges}
            spokes={e for f in inner for v in f.verts for e in v.link_edges}-inner_edges
            def segments(edges):
                return [[list(v.co) for v in e.verts] for e in edges]
            return {"object":ob.name,"inner":segments(inner_edges),"spokes":segments(spokes),
                    "modifiersOmitted":any(m.show_viewport for m in ob.modifiers)}
        finally:
            bm.free()
    if op == 'preview_frame':
        frame=numeric(p.get('frame'),-1048574,1048574)
        whole=math.floor(frame)
        scene=bpy.context.scene
        saved=(scene.frame_current,scene.frame_subframe)
        try:
            scene.frame_set(whole,subframe=frame-whole)
            return snapshot(p.get('object'), preview=True)
        finally:
            scene.frame_set(saved[0],subframe=saved[1])
    if op == 'preview_bake_mirror':
        return prepare_mirror_bake(obj_named(p.get('object')),p.get('data'))[0]
    if op == 'preview_reorder_pair':
        return reorder_pair_preview(obj_named(p.get('object')),p.get('data'))
    if op == 'preview_bake_boolean':
        return prepare_boolean_bake(obj_named(p.get('object')),p.get('data'))[0]
    if op == 'preview_pair_boolean':
        return quick_boolean_plan(obj_named(p.get('object')),obj_named(p.get('operand')),p.get('selected'),p.get('operation'))
    if op == 'preview_boolean':
        target=obj_named(p.get('object'))
        cutter=obj_named(p.get('operand'))
        if len(target.modifiers)==1 and target.modifiers[0].type=='MIRROR':
            return preview_difference_after_mirror(target,cutter,p.get('operation'))
        return boolean_readonly(target,cutter,p.get('operation'))
    if op == 'boolean_diagnostics':
        return boolean_diagnostics(obj_named(p.get('object')),obj_named(p.get('operand')))
    if op == 'save':
        save(p['output'])
        return None
    data = p.get('data', {})
    if op=='shape_key_vertices':
        require(os.environ.get("MODELER_DISABLE_SHAPE_KEYS")!="1" and os.environ.get("MODELER_DISABLE_SHAPE_PARAMETERS")!="1"
                and os.environ.get("MODELER_DISABLE_SHAPE_VERTICES")!="1","形态键顶点功能已停用")
        ob=obj_named(p.get('object'))
        require(ob.name==p.get('object'),"找不到指定的原始网格对象")
        require(max(sizes(ob.data))<=LIMIT and len(ob.data.loops)<=LIMIT*4,"原始网格超过形态键顶点编辑上限")
        receipt=update_shape_key_vertices(ob,data)
        bpy.context.view_layer.update()
        result=snapshot(ob.name)
        result["shapeKeyVertices"]=receipt
        save(p['output'])
        return result
    if op in ('shape_key_create','shape_key_rename','shape_key_parameters'):
        # Dedicated original-ID path; generic editable(ob) stays unchanged.
        require(os.environ.get("MODELER_DISABLE_SHAPE_KEYS")!="1","形态键功能已停用")
        ob=obj_named(p.get('object'))
        require(ob.name==p.get('object'),"找不到指定的原始网格对象")
        require(max(sizes(ob.data))<=LIMIT and len(ob.data.loops)<=LIMIT*4,"原始网格超过编辑上限")
        if op=='shape_key_parameters':
            require(os.environ.get("MODELER_DISABLE_SHAPE_PARAMETERS")!="1","形态键参数功能已停用")
            receipt=update_shape_key_parameters(ob,data)
        else:
            receipt=(create_shape_key if op=='shape_key_create' else rename_shape_key)(ob,data)
        bpy.context.view_layer.update()
        result=snapshot(ob.name)
        result["shapeKeys"]=receipt
        save(p['output'])
        return result
    if op=='reference_manage':
        require(os.environ.get("MODELER_DISABLE_REFERENCE_IMAGE")!="1" and os.environ.get("MODELER_DISABLE_REFERENCE_VIEWPORT")!="1"
                and os.environ.get("MODELER_DISABLE_REFERENCE_MANAGEMENT")!="1","参考图管理功能已停用")
        target_name=p.get('object')
        require(type(target_name) is str and target_name,"参考图对象名称无效")
        ob=bpy.context.view_layer.objects.get(target_name)
        require(ob is not None and ob.name==target_name,"参考图管理对象无效")
        receipt=manage_reference(ob,data,reference_image_state)
        bpy.context.view_layer.update()
        result=snapshot()
        result["referenceManagement"]=receipt
        save(p['output'])
        return result
    if op=='reference_viewport_update':
        require(os.environ.get("MODELER_DISABLE_REFERENCE_IMAGE")!="1" and os.environ.get("MODELER_DISABLE_REFERENCE_VIEWPORT")!="1","参考图视口功能已停用")
        ob=bpy.context.view_layer.objects.get(p.get('object'))
        require(ob is not None and ob.name==p.get('object'),"参考图视口对象无效")
        receipt=update_reference_viewport(ob,data,reference_image_state)
        bpy.context.view_layer.update()
        result=snapshot()
        result["referenceViewport"]=receipt
        save(p['output'])
        return result
    if op in ('reference_image_create','reference_image_update'):
        require(os.environ.get("MODELER_DISABLE_REFERENCE_IMAGE")!="1","参考图像已停用")
        if op=='reference_image_create':
            require(p.get('object') is None,"参考图像上传不接收已有对象")
            receipt=create_reference_image(data)
        else:
            ob=bpy.context.view_layer.objects.get(p.get('object'))
            require(ob is not None and ob.name==p.get('object'),"参考图像对象无效")
            receipt=update_reference_image(ob,data)
        bpy.context.view_layer.update()
        result=snapshot()
        result["referenceImage"]=receipt
        save(p['output'])
        return result
    if op=='material_image_interpolation':
        require(os.environ.get("MODELER_DISABLE_IMAGE_INTERPOLATION")!="1" and os.environ.get("MODELER_DISABLE_BASE_COLOR_TEXTURE")!="1","原生图像插值已停用")
        ob=obj_named(p.get('object')); require(ob.name==p.get('object'),"找不到指定原始网格对象")
        receipt=set_image_interpolation(ob,data); bpy.context.view_layer.update(); result=snapshot(ob.name); result["imageInterpolation"]=receipt; save(p['output']); return result
    if op=='material_image_extension':
        require(os.environ.get("MODELER_DISABLE_IMAGE_EXTENSION")!="1" and os.environ.get("MODELER_DISABLE_BASE_COLOR_TEXTURE")!="1","原生图像延展已停用")
        ob=obj_named(p.get('object')); require(ob.name==p.get('object'),"找不到指定原始网格对象")
        receipt=set_image_extension(ob,data); bpy.context.view_layer.update(); result=snapshot(ob.name); result["imageExtension"]=receipt; save(p['output']); return result
    if op=='material_image_color_space':
        require(os.environ.get("MODELER_DISABLE_IMAGE_COLOR_SPACE")!="1" and os.environ.get("MODELER_DISABLE_BASE_COLOR_TEXTURE")!="1","原生图像色彩空间已停用")
        ob=obj_named(p.get('object')); require(ob.name==p.get('object'),"找不到指定原始网格对象")
        receipt=set_image_color_space(ob,data); bpy.context.view_layer.update(); result=snapshot(ob.name); result["imageColorSpace"]=receipt; save(p['output']); return result
    if op=='material_slot_base_color_texture':
        require(os.environ.get("MODELER_DISABLE_BASE_COLOR_TEXTURE")!="1","Base Color 图像功能已停用")
        ob=obj_named(p.get('object'))
        require(ob.name==p.get('object'),"找不到指定的原始网格对象")
        receipt=set_base_color_texture(ob,data)
        bpy.context.view_layer.update()
        result=snapshot(ob.name)
        result["baseColorTexture"]=receipt
        save(p['output'])
        return result
    if op=='mirror_bake':
        ob=obj_named(p.get('object'))
        bake_mirror(ob,data)
        result=snapshot(ob.name)
        save(p['output'])
        return result
    if op=='boolean_bake':
        ob=obj_named(p.get('object'))
        bake_boolean(ob,data)
        result=snapshot(ob.name)
        save(p['output'])
        return result
    if op in ('boolean_pair_difference','boolean_pair_operation'):
        require(isinstance(data,dict),"快速布尔参数无效")
        ob=obj_named(p.get('object'))
        cutter=obj_named(data.get('operand'))
        operation='DIFFERENCE' if op=='boolean_pair_difference' else data.get('operation')
        quick_boolean_plan(ob,cutter,data.get('selected'),operation)
        modifier=ob.modifiers.new('Web Boolean','BOOLEAN')
        modifier.solver='EXACT'
        modifier.operation=operation
        modifier.object=cutter
        bpy.context.view_layer.update()
        result=snapshot(ob.name)
        save(p['output'])
        return result
    if op=='make_single_user_mesh':
        ob=obj_named(p.get('object'))
        make_single_user_mesh(ob)
        result=snapshot(ob.name)
        save(p['output'])
        return result
    if op=='origin_to_cursor':
        ob=obj_named(p.get('object'))
        origin_to_cursor(ob)
        result=snapshot(ob.name)
        save(p['output'])
        return result
    if op=='origin_to_volume':
        ob=obj_named(p.get('object'))
        origin_to_volume(ob,data)
        result=snapshot(ob.name)
        save(p['output'])
        return result
    if op=='origin_to_surface':
        ob=obj_named(p.get('object'))
        origin_to_surface(ob,data)
        result=snapshot(ob.name)
        save(p['output'])
        return result
    if op=='geometry_to_origin':
        ob=obj_named(p.get('object'))
        geometry_to_origin(ob,data)
        result=snapshot(ob.name)
        save(p['output'])
        return result
    if op=='origin_to_geometry':
        ob=obj_named(p.get('object'))
        origin_to_geometry(ob,data)
        result=snapshot(ob.name)
        save(p['output'])
        return result
    if op=='apply_mesh_transform':
        ob=obj_named(p.get('object'))
        apply_mesh_transform(ob,data)
        result=snapshot(ob.name)
        save(p['output'])
        return result
    if op=='rename_mesh':
        ob=rename_mesh(obj_named(p.get('object')),data)
        result=snapshot(ob.name)
        save(p['output'])
        return result
    if op in ('duplicate_mesh','duplicate_linked_mesh'):
        ob=duplicate_mesh(obj_named(p.get('object')),data,op=='duplicate_linked_mesh')
        result=snapshot(ob.name)
        save(p['output'])
        return result
    if op=='delete_mesh_object_preserve_material':
        require(os.environ.get('MODELER_DISABLE_MATERIAL_PRESERVE')!='1' and os.environ.get('MODELER_DISABLE_OBJECT_DELETE')!='1',
                '独占材质保留删除已禁用，未启用')
        deleted,expected_selection,expected_mesh,archive=apply_preserve_material(
            obj_named(p.get('object')),data,editable=editable,limit=LIMIT)
        save(p['output'])
        # Verify the genuine native archive before server publication or reply.
        require(bpy.ops.wm.open_mainfile(filepath=p['output'],use_scripts=False)=={'FINISHED'},
                "无法重开独占材质保留存档")
        verify_preserved_archive(archive)
        result=snapshot(None)
        require(len(result['objects'])==deleted['remainingObjectCount'] and
                all(o['name']!=deleted['object'] for o in result['objects']) and
                result['objectSelection']['active']==expected_selection['active'] and
                sorted(result['objectSelection']['selected'])==expected_selection['selected'] and
                all(o['name']!=deleted['object'] for o in result['context']) and
                (result['mesh']['name'] if result['mesh'] else None)==expected_mesh,
                "原生独占材质保留删除回执无法核验，未提交")
        result['objectDeletion']=deleted
        result['selected']=[]
        return result
    if op=='delete_mesh_object':
        deleted,expected_selection,expected_mesh=apply_object_delete(obj_named(p.get('object')),data,editable=editable,limit=LIMIT)
        result=snapshot(None)
        require(len(result['objects'])==deleted['remainingObjectCount'] and
                all(o['name']!=deleted['object'] for o in result['objects']) and
                result['objectSelection']['active']==expected_selection['active'] and
                sorted(result['objectSelection']['selected'])==expected_selection['selected'] and
                all(o['name']!=deleted['object'] for o in result['context']) and
                (result['mesh']['name'] if result['mesh'] else None)==expected_mesh,
                "原生删除回执无法核验，未保存")
        result['objectDeletion']=deleted
        result['selected']=[]
        save(p['output'])
        return result
    if op=='join_meshes':
        ob=obj_named(p.get('object'))
        join_meshes(ob,data)
        result=snapshot(ob.name)
        save(p['output'])
        return result
    if op=='separate_islands':
        ob=obj_named(p.get('object'))
        new_name=separate_islands(ob,data)
        result=snapshot(ob.name)
        result['separatedObject']=new_name
        save(p['output'])
        return result
    if op=='viewport_pose':
        save_viewport_pose(data)
        result=snapshot(p.get('object'))
        save(p['output'])
        return result
    if op=='boolean_visibility':
        ob=obj_named(p.get('object'))
        require(isinstance(data,dict) and set(data)=={'modifier','channel','enabled'} and
                data['modifier']=='Web Boolean' and isinstance(data['channel'],str) and data['channel'] in {'viewport','render'} and
                type(data['enabled']) is bool, "无效的布尔显示开关")
        require(editable(ob) and ob.visible_get() and ob.mode=='OBJECT' and
                not ob.animation_data and not ob.constraints and not ob.parent,
                "普通本地可见网格才支持修改器显示开关")
        mod=ob.modifiers.get(data['modifier'])
        require(mod is not None and mod.type=='BOOLEAN' and mod.operation=='DIFFERENCE' and mod.solver=='EXACT'
                and mod.operand_type=='OBJECT' and mod.object is not None and mod.object.type=='MESH'
                and len(ob.modifiers)<=2 and all(m==mod or m.type=='MIRROR' for m in ob.modifiers),
                "仅支持一个网页 EXACT 差集，可带一个镜像")
        prop='show_viewport' if data['channel']=='viewport' else 'show_render'
        require(not mod.is_property_readonly(prop) and getattr(mod,prop)!=data['enabled'],
                "显示开关没有变化或为只读")
        if data['enabled']:
            raw=input_measure(ob)
            if raw['boundary']:
                stack=list(ob.modifiers)
                upstream=stack[:stack.index(mod)]
                mirror=next((m for m in upstream if m.type=='MIRROR' and getattr(m,prop) and not m.mirror_object),None)
                require(mirror is not None,"原笼子仍开放；须先启用该通道的上游镜像，才能恢复布尔")
                require(not raw['noFaces'] and not any(raw[key] for key in ('nonManifold','inconsistent','isolated','degenerate')),
                        "开放笼子拓扑异常，不能恢复布尔")
                open_local_seam(ob,mirror)
        setattr(mod,prop,data['enabled'])
        bpy.context.view_layer.update()
        result=snapshot(ob.name)
        save(p['output'])
        return result
    if op=='solidify':
        ob=obj_named(p.get('object'))
        require(editable(ob) and ob.visible_get() and ob.mode=='OBJECT' and not ob.animation_data,
                "实体化仅支持普通本地可见网格的物体模式")
        require(max(sizes(ob.data))<=LIMIT and len(ob.data.loops)<=LIMIT*4,"网格超过编辑上限")
        configured=configure_solidify(ob,data)
        bpy.context.view_layer.update()
        result=snapshot(ob.name)
        result['configuredSolidify']=configured.name
        save(p['output'])
        return result
    if op=='weld_modifier':
        ob=obj_named(p.get('object'))
        require(editable(ob) and ob.visible_get() and ob.mode=='OBJECT' and not ob.animation_data,
                "焊接修改器仅支持普通本地可见网格的物体模式")
        require(max(sizes(ob.data))<=LIMIT and len(ob.data.loops)<=LIMIT*4,"网格超过编辑上限")
        configured=configure_weld(ob,data,evaluate_limit=LIMIT)
        bpy.context.view_layer.update()
        result=snapshot(ob.name)
        if configured.show_viewport:
            require(result.get('mesh',{}).get('evaluated') is not None,"焊接结果超过视口上限，未写入")
        result['configuredWeld']=configured.name
        save(p['output'])
        return result
    if op=='planar_decimate_modifier':
        ob=obj_named(p.get('object'))
        require(editable(ob) and ob.visible_get() and ob.mode=='OBJECT' and not ob.animation_data,
                "平面简化修改器仅支持普通本地可见网格的物体模式")
        require(max(sizes(ob.data))<=LIMIT and len(ob.data.loops)<=LIMIT*4,"网格超过编辑上限")
        configured=configure_planar_decimate(ob,data,evaluate_limit=LIMIT)
        bpy.context.view_layer.update()
        result=snapshot(ob.name)
        if configured.show_viewport:
            require(result.get('mesh',{}).get('evaluated') is not None,"平面简化结果超过视口上限，未写入")
        result['configuredPlanarDecimate']=configured.name
        save(p['output'])
        return result
    if op=='edge_split_modifier':
        ob=obj_named(p.get('object'))
        require(editable(ob) and ob.visible_get() and ob.mode=='OBJECT' and not ob.animation_data,
                "拆边修改器仅支持普通本地可见网格的物体模式")
        require(max(sizes(ob.data))<=LIMIT and len(ob.data.loops)<=LIMIT*4,"网格超过编辑上限")
        configured=configure_edge_split(ob,data,evaluate_limit=LIMIT)
        bpy.context.view_layer.update()
        result=snapshot(ob.name)
        if configured.show_viewport:
            require(result.get('mesh',{}).get('evaluated') is not None,"拆边结果超过视口上限，未写入")
        result['configuredEdgeSplit']=configured.name
        save(p['output'])
        return result
    if op=='triangulate_modifier':
        ob=obj_named(p.get('object'))
        require(editable(ob) and ob.visible_get() and ob.mode=='OBJECT' and not ob.animation_data,
                "三角化仅支持普通本地可见网格的物体模式")
        require(max(sizes(ob.data))<=LIMIT and len(ob.data.loops)<=LIMIT*4,"网格超过编辑上限")
        configured=configure_triangulate(ob,data,evaluate_limit=LIMIT)
        bpy.context.view_layer.update()
        result=snapshot(ob.name)
        result['configuredTriangulate']=configured.name
        save(p['output'])
        return result
    if op=='subdivision_modifier':
        ob=obj_named(p.get('object'))
        require(editable(ob) and ob.visible_get() and ob.mode=='OBJECT' and not ob.animation_data,
                "细分曲面仅支持普通本地可见网格的物体模式")
        require(max(sizes(ob.data))<=LIMIT and len(ob.data.loops)<=LIMIT*4,"网格超过编辑上限")
        configured=configure_subdivision(ob,data,evaluate_limit=LIMIT,preview_guard=subsurf_with_array_block)
        bpy.context.view_layer.update()
        result=snapshot(ob.name)
        result['configuredSubdivision']=configured.name
        save(p['output'])
        return result
    if op=='array_modifier':
        ob=obj_named(p.get('object'))
        require(editable(ob) and ob.visible_get() and ob.mode=='OBJECT' and not ob.animation_data,
                "阵列修改器仅支持普通本地可见网格的物体模式")
        require(max(sizes(ob.data))<=LIMIT and len(ob.data.loops)<=LIMIT*4,"网格超过编辑上限")
        configured=configure_array(ob,data,evaluate_limit=LIMIT,preview_guard=array_with_subsurf_block)
        bpy.context.view_layer.update()
        result=snapshot(ob.name)
        result['configuredArray']=configured.name
        save(p['output'])
        return result
    if op=='bevel_modifier':
        ob=obj_named(p.get('object'))
        require(editable(ob) and ob.visible_get() and ob.mode=='OBJECT' and not ob.animation_data,
                "倒角修改器仅支持普通本地可见网格的物体模式")
        require(max(sizes(ob.data))<=LIMIT and len(ob.data.loops)<=LIMIT*4,"网格超过编辑上限")
        configured=configure_bevel_vgroup(ob,data,LIMIT,configure_base=configure_bevel_base,
                                         validate_old=validate_bevel_profile,group_state=vertex_group_state)
        bpy.context.view_layer.update()
        result=snapshot(ob.name)
        result['configuredBevel']=configured.name
        save(p['output'])
        return result
    if op=='mirror_visibility':
        ob=obj_named(p.get('object'))
        require(isinstance(data,dict) and set(data)=={'modifier','channel','enabled'} and
                isinstance(data['modifier'],str) and isinstance(data['channel'],str) and
                data['channel'] in {'viewport','render'} and type(data['enabled']) is bool,
                "无效的镜像显示开关")
        require(editable(ob) and ob.visible_get() and ob.mode=='OBJECT' and
                not ob.animation_data and not ob.constraints and not ob.parent,
                "普通本地可见网格才支持镜像显示开关")
        mod=ob.modifiers.get(data['modifier'])
        require(mod is not None and mod.type=='MIRROR' and not mod.mirror_object and
                len(ob.modifiers)<=2 and all(m==mod or m.type=='BOOLEAN' and m.solver=='EXACT'
                                             and m.operation=='DIFFERENCE' and m.object for m in ob.modifiers),
                "仅支持一个普通内部镜像，可带一个 EXACT 差集")
        prop='show_viewport' if data['channel']=='viewport' else 'show_render'
        require(not mod.is_property_readonly(prop) and getattr(mod,prop)!=data['enabled'],
                "显示开关没有变化或为只读")
        if not data['enabled'] and any(m.type=='BOOLEAN' and getattr(m,prop) for m in ob.modifiers):
            raw=input_measure(ob)
            require(not raw['boundary'] and not raw['nonManifold'] and not raw['inconsistent'],
                    "此通道的布尔需要镜像封口；先暂停该通道的布尔，不能直接关闭镜像")
        setattr(mod,prop,data['enabled'])
        bpy.context.view_layer.update()
        result=snapshot(ob.name)
        save(p['output'])
        return result
    if op=='material_slot_create_bind':
        ob=obj_named(p.get('object'))
        require(ob.name==p.get('object'),"找不到指定的网格对象")
        summary=create_bind_material_slot(ob,data,LIMIT,material_slot_state=material_slot_state)
        bpy.context.view_layer.update()
        result=snapshot(ob.name)
        result["materialSlotCreateBind"]=summary
        save(p['output'])
        return result
    if op=='material_slot_bind':
        ob=obj_named(p.get('object'))
        require(ob.name==p.get('object'),"找不到指定的网格对象")
        summary=bind_material_slot(ob,data,LIMIT,material_slot_state=material_slot_state)
        bpy.context.view_layer.update()
        result=snapshot(ob.name)
        result["materialSlotBind"]=summary
        save(p['output'])
        return result
    if op=='material_slot_add_empty':
        ob=obj_named(p.get('object'))
        require(ob.name==p.get('object'),"找不到指定的网格对象")
        summary=add_empty_material_slot(ob,data,LIMIT,material_slot_state=material_slot_state)
        bpy.context.view_layer.update()
        result=snapshot(ob.name)
        result["materialSlotEmptyAdd"]=summary
        save(p['output'])
        return result
    if op=='material_slot_link_mode':
        ob=obj_named(p.get('object'))
        require(ob.name==p.get('object'),"找不到指定的网格对象")
        summary=set_material_slot_link_mode(ob,data,LIMIT,material_slot_state=material_slot_state)
        bpy.context.view_layer.update()
        result=snapshot(ob.name)
        result["materialSlotLinkMode"]=summary
        save(p['output'])
        return result
    if op=='material_slot_move':
        ob=obj_named(p.get('object'))
        require(ob.name==p.get('object'),"找不到指定的网格对象")
        summary=move_material_slot(ob,data,LIMIT,material_slot_state=material_slot_state)
        bpy.context.view_layer.update()
        result=snapshot(ob.name)
        result["materialSlotMove"]=summary
        save(p['output'])
        return result
    if op=='material_slot_rename':
        ob=obj_named(p.get('object'))
        require(ob.name==p.get('object'),"找不到指定的网格对象")
        summary=rename_material_slot(ob,data,LIMIT,material_slot_state=material_slot_state)
        bpy.context.view_layer.update()
        result=snapshot(ob.name)
        result["materialSlotRename"]=summary
        save(p['output'])
        return result
    if op=='material_slot_remove':
        ob=obj_named(p.get('object'))
        require(ob.name==p.get('object'),"找不到指定的网格对象")
        summary=remove_material_slot(ob,data,LIMIT,material_slot_state=material_slot_state)
        bpy.context.view_layer.update()
        result=snapshot(ob.name)
        result["materialSlotRemove"]=summary
        save(p['output'])
        return result
    if op=='material_slot_attach':
        ob=obj_named(p.get('object'))
        require(ob.name==p.get('object'),"找不到指定的网格对象")
        summary=attach_material_slot(ob,data,LIMIT,material_slot_state=material_slot_state)
        bpy.context.view_layer.update()
        result=snapshot(ob.name)
        result["materialSlotAttach"]=summary
        save(p['output'])
        return result
    if op=='material_slot_color':
        ob=obj_named(p.get('object'))
        require(ob.name==p.get('object'),"找不到指定的网格对象")
        summary=color_material_slot(ob,data,LIMIT,material_slot_state=material_slot_state)
        bpy.context.view_layer.update()
        result=snapshot(ob.name)
        result["materialSlotColor"]=summary
        save(p['output'])
        return result
    if op=='material_slot_create':
        ob=obj_named(p.get('object'))
        require(ob.name==p.get('object'),"找不到指定的网格对象")
        summary=create_material_slot(ob,data,LIMIT,material_slot_state=material_slot_state)
        bpy.context.view_layer.update()
        result=snapshot(ob.name)
        result["materialSlotCreate"]=summary
        save(p['output'])
        return result
    if op=='material_slot_assign':
        ob=obj_named(p.get('object'))
        require(ob.name==p.get('object'),"找不到指定的网格对象")
        summary=assign_material_slot(ob,data,LIMIT,material_slot_state=material_slot_state)
        bpy.context.view_layer.update()
        result=snapshot(ob.name)
        result["materialSlotAssign"]=summary
        save(p['output'])
        return result
    if op=='material_slot_activate':
        ob=obj_named(p.get('object'))
        require(ob.name==p.get('object'),"找不到指定的网格对象")
        summary=activate_material_slot(ob,data,material_slot_state=material_slot_state)
        bpy.context.view_layer.update()
        result=snapshot(ob.name)
        result["materialSlotActivate"]=summary
        save(p['output'])
        return result
    if op=='uv_reset':
        ob=obj_named(p.get('object'))
        require(ob.name==p.get('object'),"找不到指定的网格对象")
        summary=reset_uv_faces(ob,data,LIMIT,uv_metadata=uv_metadata)
        bpy.context.view_layer.update()
        result=snapshot(ob.name)
        result["uvReset"]=summary
        result["selected"]=sorted(data["ids"])
        save(p['output'])
        return result
    if op=='uv_pin':
        ob=obj_named(p.get('object'))
        require(ob.name==p.get('object'),"找不到指定的网格对象")
        summary=pin_uv_corners(ob,data,LIMIT,uv_metadata=uv_metadata)
        bpy.context.view_layer.update()
        result=snapshot(ob.name)
        result["uvPin"]=summary
        save(p['output'])
        return result
    if op=='uv_rename':
        ob=obj_named(p.get('object'))
        require(ob.name==p.get('object'),"找不到指定的网格对象")
        summary=rename_uv_layer(ob,data,LIMIT,uv_metadata=uv_metadata)
        bpy.context.view_layer.update()
        result=snapshot(ob.name)
        result["uvRename"]=summary
        save(p['output'])
        return result
    if op=='uv_average':
        ob=obj_named(p.get('object'))
        require(ob.name==p.get('object'),"找不到指定的网格对象")
        summary=average_uv_islands(ob,data,LIMIT,uv_metadata=uv_metadata)
        bpy.context.view_layer.update()
        result=snapshot(ob.name)
        result["uvAverage"]=summary
        save(p['output'])
        return result
    if op=='uv_pack':
        ob=obj_named(p.get('object'))
        require(ob.name==p.get('object'),"找不到指定的网格对象")
        summary=pack_uv_islands(ob,data,LIMIT,uv_metadata=uv_metadata)
        bpy.context.view_layer.update()
        result=snapshot(ob.name)
        result["uvPack"]=summary
        save(p['output'])
        return result
    if op=='uv_activate':
        ob=obj_named(p.get('object'))
        require(ob.name==p.get('object'),"找不到指定的网格对象")
        summary=activate_uv_layer(ob,data,LIMIT,uv_metadata=uv_metadata)
        bpy.context.view_layer.update()
        result=snapshot(ob.name)
        result["uvActivate"]=summary
        save(p['output'])
        return result
    if op=='uv_create':
        ob=obj_named(p.get('object'))
        require(ob.name==p.get('object'),"找不到指定的网格对象")
        summary=create_uv_layer(ob,data,LIMIT,uv_metadata=uv_metadata)
        bpy.context.view_layer.update()
        result=snapshot(ob.name)
        result["uvCreate"]=summary
        save(p['output'])
        return result
    if op=='uv_smart_project':
        ob=obj_named(p.get('object'))
        require(ob.name==p.get('object'),"找不到指定的网格对象")
        block=smart_project_block(ob,LIMIT,uv_metadata=uv_metadata,uv_tools=uv_tools)
        require(block is None,block or "当前 UV 不可写")
        summary=smart_project(ob,data,LIMIT,uv_metadata=uv_metadata,uv_tools=uv_tools)
        bpy.context.view_layer.update()
        result=snapshot(ob.name)
        result["uvSmartProject"]=summary
        result["selected"]=sorted(data["ids"])
        save(p['output'])
        return result
    if op=='uv_native_projection':
        ob=obj_named(p.get('object'))
        require(ob.name==p.get('object'),"找不到指定的网格对象")
        block=native_projection_block(ob,LIMIT,uv_metadata=uv_metadata,uv_tools=uv_tools)
        require(block is None, block or "原生 UV 投影不可用")
        summary=native_projection(ob,data,LIMIT,uv_metadata=uv_metadata,uv_tools=uv_tools)
        bpy.context.view_layer.update()
        result=snapshot(ob.name)
        result["uvNativeProjection"]=summary
        result["selected"]=sorted(data["ids"])
        save(p['output'])
        return result
    if op=='uv_lightmap_pack':
        ob=obj_named(p.get('object'))
        require(ob.name==p.get('object'),"找不到指定的网格对象")
        block=lightmap_pack_block(ob,LIMIT,uv_metadata=uv_metadata,uv_tools=uv_tools)
        require(block is None, block or "原生光照贴图打包不可用")
        summary=lightmap_pack(ob,data,LIMIT,uv_metadata=uv_metadata,uv_tools=uv_tools)
        bpy.context.view_layer.update()
        result=snapshot(ob.name)
        result["uvLightmapPack"]=summary
        result["selected"]=sorted(data["ids"])
        save(p['output'])
        return result
    if op=='uv_follow_active_quads':
        ob=obj_named(p.get('object'))
        require(ob.name==p.get('object'),"找不到指定的网格对象")
        block=follow_active_quads_block(ob,LIMIT,uv_metadata=uv_metadata,uv_tools=uv_tools)
        require(block is None, block or "原生沿活动四边面展开不可用")
        summary=follow_active_quads(ob,data,LIMIT,uv_metadata=uv_metadata,uv_tools=uv_tools)
        bpy.context.view_layer.update()
        result=snapshot(ob.name)
        result["uvFollowActiveQuads"]=summary
        result["selected"]=sorted(data["ids"])
        save(p['output'])
        return result
    if op=='uv_project_from_view':
        ob=obj_named(p.get('object'))
        require(ob.name==p.get('object'),"找不到指定的网格对象")
        block=project_from_view_block(ob,LIMIT,uv_metadata=uv_metadata,uv_tools=uv_tools)
        require(block is None, block or "原生从视角投影不可用")
        summary=project_from_view(ob,data,LIMIT,uv_metadata=uv_metadata,uv_tools=uv_tools)
        bpy.context.view_layer.update()
        result=snapshot(ob.name)
        result["uvProjectFromView"]=summary
        result["selected"]=sorted(data["ids"])
        save(p['output'])
        return result
    if op=='uv_transform_selected':
        ob=obj_named(p.get('object'))
        require(ob.name==p.get('object'),"找不到指定的网格对象")
        block=uv_transform_block(ob,LIMIT,uv_metadata=uv_metadata,uv_tools=uv_tools)
        require(block is None, block or "原生 UV 角点不可编辑")
        summary=uv_transform_selected(ob,data,LIMIT,uv_metadata=uv_metadata,uv_tools=uv_tools)
        bpy.context.view_layer.update()
        result=snapshot(ob.name)
        result["uvTransform"]=summary
        save(p['output'])
        return result
    if op=='uv_unwrap':
        ob=obj_named(p.get('object'))
        require(ob.name==p.get('object'),"找不到指定的网格对象")
        summary=unwrap_selected_faces(ob,data,LIMIT,uv_metadata=uv_metadata)
        bpy.context.view_layer.update()
        result=snapshot(ob.name)
        result["uvUnwrap"]=summary
        result["selected"]=sorted(data["ids"])
        save(p['output'])
        return result
    if op=='inset_individual_faces':
        ob=obj_named(p.get('object'))
        require(ob.name==p.get('object'),"找不到指定的网格对象")
        receipt=apply_individual_inset(ob,data,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
        bpy.context.view_layer.update()
        result=snapshot(ob.name)
        result["individualInset"]=receipt
        result["selected"]=receipt["faces"]
        save(p['output'])
        return result
    if op=='shrink_fatten':
        ob=obj_named(p.get('object'))
        require(ob.name==p.get('object'),"找不到指定的网格对象")
        receipt=apply_shrink_fatten(ob,data,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
        bpy.context.view_layer.update()
        result=snapshot(ob.name)
        result["shrinkFatten"]=receipt
        result["selected"]=receipt["ids"]
        save(p['output'])
        return result
    if op=='bisect_mesh':
        ob=obj_named(p.get('object'))
        receipt=apply_bisect(ob,data,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
        bpy.context.view_layer.update()
        result=snapshot(ob.name)
        result["bisect"]=receipt
        result["selected"]=receipt["edges"]
        save(p['output'])
        return result
    if op=='extrude_along_normals':
        ob=obj_named(p.get('object'))
        require(ob.name==p.get('object'),"找不到指定的网格对象")
        receipt=apply_extrude_normals(ob,data,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
        bpy.context.view_layer.update()
        result=snapshot(ob.name)
        result["extrudeNormals"]=receipt
        result["selected"]=receipt["faces"]
        save(p['output'])
        return result
    if op=='planarize_faces':
        ob=obj_named(p.get('object'))
        require(ob.name==p.get('object'),"找不到指定的网格对象")
        receipt=apply_planarize_faces(ob,data,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
        bpy.context.view_layer.update()
        result=snapshot(ob.name)
        result["planarizeFaces"]=receipt
        result["selected"]=receipt["ids"]
        save(p['output'])
        return result
    if op=='split_nonplanar_faces':
        ob=obj_named(p.get('object'))
        require(ob.name==p.get('object'),"找不到指定的网格对象")
        receipt=apply_split_nonplanar(ob,data,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
        bpy.context.view_layer.update()
        result=snapshot(ob.name)
        result["splitNonplanar"]=receipt
        result["selected"]=receipt["faces"]
        save(p['output'])
        return result
    if op=='delete_loose':
        ob=obj_named(p.get('object'))
        require(ob.name==p.get('object'),"找不到指定的网格对象")
        receipt=apply_delete_loose(ob,data,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
        bpy.context.view_layer.update()
        result=snapshot(ob.name)
        result["deleteLoose"]=receipt
        result["selected"]=[]
        save(p['output'])
        return result
    if op=='dissolve_degenerate':
        ob=obj_named(p.get('object'))
        require(ob.name==p.get('object'),"找不到指定的网格对象")
        receipt=apply_degenerate_dissolve(ob,data,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
        bpy.context.view_layer.update()
        result=snapshot(ob.name)
        result["degenerateDissolve"]=receipt
        result["selected"]=receipt["selected"]
        save(p['output'])
        return result
    if op=='solidify_faces':
        ob=obj_named(p.get('object'))
        require(ob.name==p.get('object'),"找不到指定的网格对象")
        receipt=apply_solidify(ob,data,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
        bpy.context.view_layer.update()
        result=snapshot(ob.name)
        result["solidifyFaces"]=receipt
        result["selected"]=receipt["faces"]
        save(p['output'])
        return result
    if op=='delete_edge_loop':
        ob=obj_named(p.get('object'))
        require(ob.name==p.get('object'),"找不到指定网格")
        receipt=apply_delete_loop(ob,data,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
        bpy.context.view_layer.update()
        result=snapshot(ob.name)
        result["deleteEdgeLoop"]=receipt
        result["selected"]=receipt["selected"]
        save(p['output'])
        return result
    if op=='subdivide_wire':
        require(os.environ.get('MODELER_DISABLE_SUBDIVIDE_WIRE')!='1',"细分独立裸边已禁用")
        ob=obj_named(p.get('object'))
        require(ob.name==p.get('object'),"找不到指定网格")
        receipt=apply_subdivide_wire(ob,data,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
        bpy.context.view_layer.update()
        result=snapshot(ob.name)
        result["subdivideWire"]=receipt
        result["selected"]=receipt["selected"]
        save(p['output'])
        return result
    if op=='tris_to_quads':
        require(os.environ.get('MODELER_DISABLE_TRIS_TO_QUADS')!='1',"三角面转四边面已禁用")
        ob=obj_named(p.get('object'))
        require(ob.name==p.get('object'),"找不到指定网格")
        receipt=tris_to_quads_in_source_context(apply_tris_to_quads,ob,data)
        bpy.context.view_layer.update()
        result=snapshot(ob.name)
        result["trisToQuads"]=receipt
        result["selected"]=receipt["selected"]
        save(p['output'])
        return result
    if op=='bridge_edge_loops_native':
        require(os.environ.get('MODELER_DISABLE_BRIDGE_EDGE_LOOPS')!='1',"桥接边环已禁用")
        ob=obj_named(p.get('object'))
        require(ob.name==p.get('object'),"找不到指定网格")
        receipt=apply_bridge_edge_loops(ob,data,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
        bpy.context.view_layer.update()
        result=snapshot(ob.name)
        result["bridgeEdgeLoops"]=receipt
        result["selected"]=receipt["selected"]
        save(p['output'])
        return result
    if op=='subdivide_mesh':
        require(os.environ.get('MODELER_DISABLE_SUBDIVIDE_MESH')!='1',"原生网格细分已禁用")
        ob=obj_named(p.get('object'))
        require(ob.name==p.get('object'),"找不到指定网格")
        receipt=apply_subdivide_mesh(ob,data,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
        bpy.context.view_layer.update()
        result=snapshot(ob.name)
        result["subdivideMesh"]=receipt
        result["selected"]=receipt["selected"]
        save(p['output'])
        return result
    if op=='extrude_vertex_wire':
        require(os.environ.get('MODELER_DISABLE_EXTRUDE_VERTEX')!='1',"挤出独立顶点已禁用")
        ob=obj_named(p.get('object'))
        require(ob.name==p.get('object'),"找不到指定网格")
        receipt=apply_extrude_vertex(ob,data,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
        bpy.context.view_layer.update()
        result=snapshot(ob.name)
        result["extrudeVertex"]=receipt
        result["selected"]=receipt["selected"]
        save(p['output'])
        return result
    if op=='collapse_wire':
        ob=obj_named(p.get('object'))
        require(ob.name==p.get('object'),"找不到指定网格")
        receipt=apply_collapse(ob,data,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
        bpy.context.view_layer.update()
        result=snapshot(ob.name)
        result["collapseWire"]=receipt
        result["selected"]=receipt["selected"]
        save(p['output'])
        return result
    if op=='spin_wire':
        ob=obj_named(p.get('object'))
        require(ob.name==p.get('object'),"找不到指定的网格对象")
        receipt=apply_spin_wire(ob,data,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
        bpy.context.view_layer.update()
        result=snapshot(ob.name)
        result["spinWire"]=receipt
        result["selected"]=receipt["selected"]
        save(p['output'])
        return result
    if op=='outset_faces':
        ob=obj_named(p.get('object'))
        receipt=apply_outset(ob,data,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
        bpy.context.view_layer.update()
        result=snapshot(ob.name)
        result["outset"]=receipt
        result["selected"]=receipt["faces"]
        save(p['output'])
        return result
    if op=='extrude_individual_faces':
        ob=obj_named(p.get('object'))
        require(ob.name==p.get('object'),"找不到指定的网格对象")
        receipt=apply_individual_extrude(ob,data,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
        bpy.context.view_layer.update()
        result=snapshot(ob.name)
        result["individualExtrude"]=receipt
        result["selected"]=receipt["faces"]
        save(p['output'])
        return result
    if op=='vertex_bevel':
        ob=obj_named(p.get('object'))
        require(ob.name==p.get('object'),"找不到指定的网格对象")
        receipt=apply_vertex_bevel(ob,data,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
        bpy.context.view_layer.update()
        result=snapshot(ob.name)
        result["vertexBevel"]=receipt
        result["selected"]=receipt["vertices"]
        save(p['output'])
        return result
    if op=='grid_fill':
        ob=obj_named(p.get('object'))
        require(ob.name==p.get('object'),"找不到指定的网格对象")
        receipt=apply_grid_fill(ob,data,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
        bpy.context.view_layer.update()
        result=snapshot(ob.name)
        result["gridFill"]=receipt
        result["selected"]=receipt["faces"]
        save(p['output'])
        return result
    if op=='knife_folded_path':
        ob=obj_named(p.get('object'))
        receipt=apply_knife_folded_path_request(ob,data,editable=editable,
            selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
        bpy.context.scene.tool_settings.mesh_select_mode=(False,True,False)
        active(ob)
        bpy.context.view_layer.update()
        result=snapshot(ob.name)
        result["selected"]=receipt["edges"]
        result["knifeFoldedPathResult"]=receipt
        save(p['output'])
        return result
    if op=='knife_path':
        ob=obj_named(p.get('object'))
        receipt=apply_knife_path_request(ob,data,editable=editable,
            selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
        bpy.context.scene.tool_settings.mesh_select_mode=(False,True,False)
        active(ob)
        bpy.context.view_layer.update()
        result=snapshot(ob.name)
        result["selected"]=receipt["edges"]
        result["knifePathResult"]=receipt
        save(p['output'])
        return result
    if op=='to_sphere':
        ob=obj_named(p.get('object'))
        require(ob.name==p.get('object'),"找不到指定的网格对象")
        receipt=to_sphere(ob,data,editable=editable,selectable=ob in bpy.context.selectable_objects)
        bpy.context.view_layer.update()
        result=snapshot(ob.name)
        result["toSphere"]=receipt
        result["selected"]=receipt["ids"]
        save(p['output'])
        return result
    if op=='proportional_move':
        ob=obj_named(p.get('object'))
        require(ob.name==p.get('object'),"找不到指定的网格对象")
        summary=proportional_move(ob,data,editable=editable,
                                  selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
        bpy.context.view_layer.update()
        result=snapshot(ob.name)
        result["proportionalMove"]=summary
        result["selected"]=data["ids"]
        save(p['output'])
        return result
    if op=='knife_segment':
        ob=obj_named(p.get('object'))
        receipt=apply_knife_request(ob,data,editable=editable,
            selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
        bpy.context.scene.tool_settings.mesh_select_mode=(False,True,False)
        active(ob)
        bpy.context.view_layer.update()
        result=snapshot(ob.name)
        result["selected"]=[receipt["edge"]]
        result["knifeResult"]=receipt
        save(p['output'])
        return result
    if op=='vertex_group':
        ob=obj_named(p.get('object'))
        configure_vertex_group(ob,data,LIMIT)
        bpy.context.view_layer.update()
        result=snapshot(ob.name)
        save(p['output'])
        return result
    if op=='modifier_stack_move':
        ob=obj_named(p.get('object'))
        planned=reorder_modifier(ob,data,LIMIT,max_count=ARRAY_MAX_COUNT,
                                 max_levels=SUBDIVISION_MAX_LEVELS,subdivide=subdivided_upper_bound)
        bpy.context.view_layer.update()
        result=snapshot(ob.name)
        require(result['mesh']['evaluated'] is not None and
                [m['name'] for m in result['mesh']['modifierInfo']]==planned,
                "修改器求值或顺序验证失败，未保存")
        save(p['output'])
        return result
    if op=='mirror_reorder':
        ob=obj_named(p.get('object'))
        reorder_selected_mirror(ob,data)
        result=snapshot(ob.name)
        save(p['output'])
        return result
    if op=='reorder_pair':
        ob=obj_named(p.get('object'))
        commit_reorder_pair(ob,data)
        result=snapshot(ob.name)
        save(p['output'])
        return result
    if op=='object_hide_unselected':
        require(isinstance(data,dict) and set(data)=={'keep','active'},"无效的隐藏未选网格设置")
        names=data['keep']
        require(isinstance(names,list) and 1<=len(names)<=64 and
                all(type(n) is str and 0<len(n)<=63 for n in names) and len(set(names))==len(names)
                and (data['active'] is None or data['active'] in names),
                "请保留 1–64 个不同且可选的网格")
        selected=set(bpy.context.selectable_objects)
        keep={obj_named(n) for n in names}
        require(all(o in selected and editable(o) for o in keep),
                "传入网格包含隐藏、禁选或只读对象，未修改任何对象")
        layer=bpy.context.view_layer
        targets=[o for o in bpy.context.visible_objects if o.type=='MESH' and editable(o) and o not in keep]
        require(1<=len(targets)<=64,"需要 1–64 个可隐藏的未选本地网格")
        for target in targets:
            target.hide_set(True)
        for o in keep:
            o.select_set(True,view_layer=layer)
        if data['active'] is not None:
            layer.objects.active=layer.objects[data['active']]
        result=snapshot(p.get('object'))
        save(p['output'])
        return result
    if op=='object_reveal_hidden':
        require(data=={},"无效的显示隐藏对象设置")
        layer=bpy.context.view_layer
        targets=[o for o in layer.objects if o.type=='MESH' and editable(o) and o.hide_get()
                 and not o.hide_viewport]
        require(1<=len(targets)<=64,"需要 1–64 个仅在当前视图层隐藏的本地网格")
        for target in targets:
            target.hide_set(False)
        layer.update()
        revealed=[o for o in targets if o.visible_get(view_layer=layer)]
        for target in targets:
            if target not in revealed:
                target.hide_set(True)
        require(revealed,"没有可恢复显示的网格")
        layer.update()
        selectable=set(bpy.context.selectable_objects)
        select_names=[]
        for target in revealed:
            if target in selectable:
                target.select_set(True,view_layer=layer)
                select_names.append(target.name)
        result=snapshot(p.get('object'))
        result['revealedSelection']=select_names
        save(p['output'])
        return result
    if op=='object_hide_selected':
        require(isinstance(data,dict) and set(data)=={'targets'},"无效的隐藏对象设置")
        names=data['targets']
        require(isinstance(names,list) and 1<=len(names)<=64 and
                all(type(n) is str and 0<len(n)<=63 for n in names) and len(set(names))==len(names),
                "请选择 1–64 个不同的网格对象")
        targets=[obj_named(n) for n in names]
        selectable=set(bpy.context.selectable_objects)
        require(all(t in selectable and editable(t) and not t.hide_get() and not t.hide_viewport
                    for t in targets), "选择包含隐藏、禁选或只读网格，未修改任何对象")
        for target in targets:
            target.hide_set(True)
        result=snapshot(p.get('object'))
        save(p['output'])
        return result
    if op=='visibility':
        require(isinstance(data,dict) and set(data) in ({'hidden'},{'target','hidden'},{'target','hidden','requireSelectable'}) and
                type(data['hidden']) is bool, "无效的视口可见性设置")
        select_intent='requireSelectable' in data
        require(not select_intent or (data['requireSelectable'] is True and data['hidden'] is False),
                "无效的显示并选择设置")
        requested=data.get('target',p.get('object'))
        require(isinstance(requested,str) and 0<len(requested)<=63,"找不到待切换的网格对象")
        target=obj_named(requested)
        require(editable(target) and not target.hide_viewport,
                "只允许切换普通本地且未全局禁用的网格")
        require(target.hide_get()!=data['hidden'],"视口可见性没有改变")
        target.hide_set(data['hidden'])
        if select_intent:
            bpy.context.view_layer.update()
            if not target.visible_get() or target not in bpy.context.selectable_objects:
                target.hide_set(True)
                bpy.context.view_layer.update()
                require(False,"切割体在此视图层不可选，未更改可见性")
        result=snapshot(p.get('object'))
        save(p['output'])
        return result
    if op=='render_visibility':
        require(isinstance(data,dict) and set(data)=={'target','hidden'} and
                isinstance(data['target'],str) and 0<len(data['target'])<=63 and type(data['hidden']) is bool,
                "无效的渲染可见性设置")
        target=obj_named(data['target'])
        require(editable_render_visibility(target),"只允许修改普通本地网格的渲染可见性")
        require(target.hide_render!=data['hidden'],"渲染可见性没有改变")
        target.hide_render=data['hidden']
        result=snapshot(p.get('object'))
        save(p['output'])
        return result
    if op=='cursor_to_objects_selected':
        native_cursor_to_objects_selected(data)
        result=snapshot(p.get('object'))
        save(p['output'])
        return result
    if op=='cursor_to_grid':
        native_cursor_to_grid(data)
        result=snapshot(p.get('object'))
        save(p['output'])
        return result
    if op=='cursor_to_world_origin':
        native_cursor_to_world_origin(data)
        result=snapshot(p.get('object'))
        save(p['output'])
        return result
    if op=='cursor_place':
        require(isinstance(data,dict),"无效的 3D 游标输入")
        raw=list(cursor_snap_position(data)) if 'target' in data else data.get('position')
        pos=coords(raw)
        cursor=bpy.context.scene.cursor
        require((pos-cursor.location).length_squared>1e-12,"3D 游标位置没有变化")
        cursor.location=pos
        result=snapshot(p.get('object'))
        save(p['output'])
        return result
    if op=='objects_to_active':
        native_objects_to_active(data)
        result=snapshot(p.get('object'))
        save(p['output'])
        return result
    if op=='objects_to_grid':
        native_objects_to_grid(data)
        result=snapshot(p.get('object'))
        save(p['output'])
        return result
    if op=='objects_to_cursor_keep_offset':
        native_objects_to_cursor_keep_offset(data)
        result=snapshot(p.get('object'))
        save(p['output'])
        return result
    if op=='objects_to_cursor_individual':
        native_objects_to_cursor_individual(data)
        result=snapshot(p.get('object'))
        save(p['output'])
        return result
    if op=='objects_to_cursor':
        require(isinstance(data,dict),"无效的对象组选区")
        plan,offset=root_object_snap_plan(data)
        view_layer=bpy.context.view_layer
        before={o:o.matrix_world.copy() for o in view_layer.objects}
        for o,location in plan.items():
            o.location=location
        view_layer.update()
        for o,original in before.items():
            expected=original.copy()
            if o in plan:
                expected.translation=original.translation+offset
            actual=o.matrix_world
            require(all(abs(actual[r][c]-expected[r][c])<=2e-6 for r in range(4) for c in range(4)),
                    "组平移未精确生效，或影响到其他对象变换，未保存")
        result=snapshot(p.get('object'))
        save(p['output'])
        return result
    if op=='item_center':
        ob=obj_named(p.get('object'))
        proposed,selected,_,_=item_center_move_plan(ob,data)
        for v,pos in proposed:
            v.co=pos
        ob.data.update()
        bpy.context.view_layer.update()
        result=snapshot(ob.name)
        result['selected']=selected
        save(p['output'])
        return result
    if op in ('selection_to_cursor_individual','selection_to_active','cursor_to_edit_active','cursor_to_edit_selected','selection_to_cursor_keep_offset','selection_to_grid'):
        ob=obj_named(p.get('object'))
        selected=apply_edit_cursor_snap(ob,data,editable=editable,
                                        selectable=ob in bpy.context.selectable_objects,
                                        limit=LIMIT,view=active_snap_view(),to_active=op in ('selection_to_active','cursor_to_edit_active') or
                                        (op=='selection_to_cursor_keep_offset' and bpy.context.scene.tool_settings.transform_pivot_point=='ACTIVE_ELEMENT'),
                                        cursor_only=op in ('cursor_to_edit_active','cursor_to_edit_selected'),
                                        keep_offset=op=='selection_to_cursor_keep_offset',
                                        grid_target=native_unit_grid_target if op=='selection_to_grid' else None,
                                        grid_check=(lambda scene,view:native_cursor_grid_step(scene,view=view,allow_edit=True)==1) if op=='selection_to_grid' else None)
        result=snapshot(ob.name)
        result['selected']=selected
        save(p['output'])
        return result
    if op=='selection_to_cursor':
        require(isinstance(data,dict),"无效的选区输入")
        ob=obj_named(p.get('object'))
        vertices,selected=snap_edit_vertices(ob,data)
        matrix=ob.matrix_world
        linear=matrix.to_3x3()
        require(abs(linear.determinant())>1e-10,"对象变换不可逆")
        center=sum((matrix @ v.co for v in vertices),Vector())/len(vertices)
        cursor=coords(list(bpy.context.scene.cursor.location))
        delta=cursor-center
        require(delta.length_squared>1e-12,"选区已在游标处，未生成存档")
        local_delta=linear.inverted() @ delta
        planes=clip_planes(ob)
        proposed=[]
        for v in vertices:
            next_co=coords(list(v.co+local_delta))
            if planes:
                require((mirror_clip(v.co,next_co,planes)-next_co).length_squared<=1e-12,
                        "镜像裁剪会改变选区相对位置，未移动选区")
            proposed.append((v,next_co))
        require(any((v.co-pos).length_squared>1e-12 for v,pos in proposed),"网格没有位移，未生成存档")
        for v,pos in proposed:
            v.co=pos
        ob.data.update()
        bpy.context.view_layer.update()
        result=snapshot(ob.name)
        result['selected']=selected
        save(p['output'])
        return result
    selected = []
    primitive=None
    cardinal_box=op=='primitive' and isinstance(data.get('placement'),str) and data['placement'] in CARDINAL_OBJECT_BOX_PLACEMENT
    cardinal_cube=op=='primitive' and isinstance(data.get('placement'),str) and data['placement'] in CARDINAL_OBJECT_CUBE_PLACEMENT
    cardinal_uv_sphere=op=='primitive' and isinstance(data.get('placement'),str) and data['placement'] in CARDINAL_OBJECT_UV_SPHERE_PLACEMENT
    cardinal_cylinder=op=='primitive' and isinstance(data.get('placement'),str) and (data['placement'] in CARDINAL_OBJECT_CYLINDER_PLACEMENT or data['placement'] in CARDINAL_OBJECT_CYLINDER_DEPTH_PLACEMENT)
    cardinal_cone=op=='primitive' and isinstance(data.get('placement'),str) and (data['placement'] in CARDINAL_OBJECT_CONE_PLACEMENT or data['placement'] in CARDINAL_OBJECT_CONE_DEPTH_PLACEMENT)
    cardinal_ico_sphere=op=='primitive' and isinstance(data.get('placement'),str) and data['placement'] in CARDINAL_OBJECT_ICO_SPHERE_PLACEMENT
    if op in {'cube','primitive','adjust_primitive'} and 'placement' in data:
        if cardinal_box:
            validate_cardinal_ortho_object_box(data)
        elif cardinal_ico_sphere:
            validate_cardinal_ortho_object_ico_sphere(data)
        elif cardinal_cone:
            validate_cardinal_ortho_object_cone(data)
        elif cardinal_cylinder:
            validate_cardinal_ortho_object_cylinder(data)
        elif cardinal_uv_sphere:
            validate_cardinal_ortho_object_uv_sphere(data)
        elif cardinal_cube:
            validate_cardinal_ortho_object_cube(data)
        else:
            require(op=='primitive' and isinstance(data.get('placement'),str) and data.get('placement') in EDIT_POINTER_PRIMITIVES and data.get('geometryMode')=='edit',
                    "编辑拖放参数只可用于原生编辑网格添加")
    if op in {'primitive','adjust_primitive'} and data.get('geometryMode')=='edit':
        ob=obj_named(p.get('object'))
        primitive,selected=primitive_into_edit_mesh(ob,data)
        primitive.update(name=ob.name,geometryMode='edit',selectMode=data.get('selectMode','v'))
    elif op in {'cube','primitive','adjust_primitive'}:
        require(data.get('geometryMode','object')=='object',"创建模式无效")
        current=obj_named(p.get('object')) if op=='adjust_primitive' else None
        if current:
            require(editable(current) and not current.modifiers and not current.parent,"已更改对象不能继续调整创建参数")
        ob,primitive=build_primitive({**data,**({'kind':'cube'} if op=='cube' else {})})
        if cardinal_box:verify_cardinal_ortho_object_box(ob,data)
        if cardinal_cube:verify_cardinal_ortho_object_cube(ob,data)
        if cardinal_uv_sphere:verify_cardinal_ortho_object_uv_sphere(ob,data)
        if cardinal_cylinder:verify_cardinal_ortho_object_cylinder(ob,data)
        if cardinal_cone:verify_cardinal_ortho_object_cone(ob,data)
        if cardinal_ico_sphere:verify_cardinal_ortho_object_ico_sphere(ob,data)
        if current:
            old=current.data
            current.data=ob.data
            current.location=ob.location
            current.rotation_euler=ob.rotation_euler
            bpy.data.objects.remove(ob,do_unlink=True)
            if old.users==0:bpy.data.meshes.remove(old)
            ob=current
        primitive['name']=ob.name
    elif op=='empty':
        mesh=bpy.data.meshes.new('Web Mesh')
        ob=bpy.data.objects.new('Web Mesh',mesh)
        ob.location=bpy.context.scene.cursor.location
        bpy.context.collection.objects.link(ob)
        active(ob)
    else:
        ob = obj_named(p.get('object'))
        require(editable(ob) or op=='object_transform' and shared_transform_allowed(ob),
                "共享网格、链接及库覆盖几何、形态键暂时只读")
        if op == 'intersect_faces':
            selected=apply_intersect_faces(ob,data,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
        elif op == 'convex_hull':
            selected=apply_convex_hull(ob,data,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
        elif op == 'fill_holes':
            selected=apply_fill_holes(ob,data,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
        elif op == 'fill_grid_native':
            selected=apply_fill_grid(ob,data,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
        elif op == 'normals' and data.get('method') == 'FLIP':
            selected=apply_flip_normals(ob,data,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
        elif op == 'edge_rotate_native':
            selected=apply_edge_rotate_native(ob,data,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
        elif op == 'edge_seam_native':
            selected=apply_seam_native(ob,data,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
        elif op == 'edge_sharp_native':
            selected=apply_sharp_native(ob,data,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
        elif op == 'sharpness_by_angle':
            selected=apply_sharpness_by_angle(ob,data,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
        elif op == 'offset_edge_loops':
            selected=apply_offset_edge_loops(ob,data,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
        elif op == 'freestyle_edge':
            selected=apply_freestyle_edge(ob,data,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
        elif op == 'edge_collapse':
            selected=apply_edge_collapse(ob,data,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
        elif op == 'freestyle_face':
            selected=apply_freestyle_face(ob,data,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
        elif op == 'average_normals':
            selected=apply_average_normals(ob,data,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
        elif op == 'unsubdivide':
            selected=apply_unsubdivide(ob,data,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
        elif op == 'edge_slide':
            selected=apply_edge_slide(ob,data,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
        elif op == 'connect_vertex_pairs':
            selected=apply_connect_vertex_pairs(ob,data,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
        elif op == 'beautify_faces':
            selected=apply_beautify_faces(ob,data,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
        elif op == 'vertex_crease':
            selected=apply_vertex_crease(ob,data,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
        elif op == 'object_dimensions':
            apply_object_dimensions(ob,data)
        elif op == 'object_grab_move':
            apply_object_grab(ob,data)
        elif op == 'object_grab_rotate':
            apply_object_rotate(ob,data)
        elif op == 'object_grab_scale':
            apply_object_scale(ob,data)
        elif op == 'object_transform':
            pos, scale = coords(data.get('position')), coords(data.get('scale'))
            require(all(abs(v) >= 0.0001 for v in scale), "缩放不能为零")
            rotation = data.get('rotation')
            def channels(values,previous,locks,label):
                checked=list(values)
                for i,locked in enumerate(locks):
                    if locked:
                        require(math.isclose(values[i],previous[i],rel_tol=1e-7,abs_tol=1e-7),
                                "此对象的 "+label+" "+"XYZ"[i]+" 轴已锁定")
                        checked[i]=previous[i]
                return checked
            pos=channels(pos,ob.location,ob.lock_location,"位置")
            scale=channels(scale,ob.scale,ob.lock_scale,"缩放")
            pending_rotation=None
            if rotation is not None:
                require(ob.rotation_mode not in {'QUATERNION','AXIS_ANGLE'}, "四元数或轴角对象暂不允许覆盖旋转")
                # Validate the same public degree inputs, but keep their
                # double precision until conversion to native radians. A
                # float32 Vector of degrees can shift untouched Euler axes
                # by one native ULP when the complete transform is saved.
                coords(rotation)
                pending_rotation=channels([math.radians(v) for v in rotation],ob.rotation_euler,ob.lock_rotation,"旋转")
            if pending_rotation is not None:ob.rotation_euler=pending_rotation
            ob.location=pos
            ob.scale=scale
        elif op == 'boolean':
            method=data.get('method')
            name="Web Boolean"
            mod=next((m for m in ob.modifiers if m.name==name and m.type=='BOOLEAN'),None)
            if method in ('configure','configure_mirror_preview'):
                other = obj_named(data.get('operand'))
                require(other != ob, "布尔对象不能引用自身")
                require(max(sizes(ob.data)+sizes(other.data))<=LIMIT, "布尔输入超过大小上限")
                require(data.get('operation') in {'DIFFERENCE','UNION','INTERSECT'}, "布尔模式无效")
                mirror_plan=None
                if method=='configure_mirror_preview':
                    require(mod is None,"镜像差集预览已过期")
                    mirror_plan=preview_difference_after_mirror(ob,other,data.get('operation'))
                    require(data.get('mirrorInput')==mirror_plan['mirrorInput'],"镜像差集预览已过期")
                visited=set()
                check=[other]
                while check:
                    dependency=check.pop()
                    require(dependency!=ob,"布尔对象依赖会形成循环")
                    if dependency in visited:continue
                    visited.add(dependency)
                    check.extend(x.object for x in dependency.modifiers if x.type=='BOOLEAN' and x.object)
                    check.extend(x.mirror_object for x in dependency.modifiers if x.type=='MIRROR' and x.mirror_object)
                require_nonempty_operand(other, bpy.context.evaluated_depsgraph_get())
                if mod is None:
                    require(ob.modifiers.get(name) is None, "已有同名的非布尔修改器")
                    mod=ob.modifiers.new(name,'BOOLEAN')
                mod.solver='EXACT'
                mod.operation=data['operation']
                mod.object=other
                if mirror_plan:
                    from mathutils import Matrix
                    bpy.context.view_layer.update()
                    evaluated=ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
                    require([m.name for m in ob.modifiers]==[mirror_plan['mirrorInput'],name] and
                            bits(evaluated,Matrix.Identity(4))==mirror_plan['mesh'],
                            "原生差集与镜像预览不符，未保存")
            else:
                require(mod is not None, "没有此网页添加的布尔修改器")
                if method=='remove': ob.modifiers.remove(mod)
                elif method=='apply':
                    active(ob)
                    result=bpy.ops.object.modifier_apply(modifier=mod.name)
                    require('FINISHED' in result,"无法应用此布尔修改器")
                else: raise ValueError("无效布尔操作")
        elif op == 'mirror':
            mirrors=[m for m in ob.modifiers if m.type=='MIRROR']
            web=next((m for m in mirrors if m.name=='Web X Mirror'),None)
            method=data.get('method')
            if method=='configure':
                axes=bool_triplet(data.get('axes'))
                bisect=bool_triplet(data.get('bisect'))
                flip=bool_triplet(data.get('flip'))
                require(any(axes),"至少启用一个镜像轴")
                require(type(data.get('clipping')) is bool and type(data.get('merge')) is bool,"镜像焊缝选项格式错误")
                d1=distance(data.get('mergeDistance'))
                d2=distance(data.get('bisectDistance'))
                target=data.get('modifier')
                if target is not None:
                    require(isinstance(target,str),"镜像修改器名称无效")
                    mod=next((m for m in mirrors if m.name==target),None)
                    require(mod is not None,"镜像修改器已变化，请重新选择")
                else:
                    mod=web or ob.modifiers.new("Web X Mirror",'MIRROR')
                mod.use_axis=axes
                # These stored Blender RNA bits are independent. Dormant axes
                # are ignored by Blender during evaluation, not erased on save.
                mod.use_bisect_axis=bisect
                mod.use_bisect_flip_axis=flip
                mod.use_clip=data['clipping'];mod.use_mirror_merge=data['merge']
                mod.merge_threshold=d1;mod.bisect_threshold=d2
            elif method=='apply':
                require(web is not None and len(ob.modifiers)==1,"旧入口只支持唯一一个网页创建的镜像；多项请用预览确认")
                active(ob)
                result=bpy.ops.object.modifier_apply(modifier=web.name)
                require('FINISHED' in result,"无法应用镜像修改器")
            else:
                require(type(data.get('enabled')) is bool,"无效的镜像开关")
                if data['enabled'] and not mirrors:
                    mod=ob.modifiers.new("Web X Mirror",'MIRROR')
                    mod.use_axis=(True,False,False)
                    mod.use_clip=True
                    mod.use_mirror_merge=True
                elif not data['enabled']:
                    require(web is not None,"不会删除原文件中的镜像修改器")
                    ob.modifiers.remove(web)
        else:
            require(max(sizes(ob.data)) <= LIMIT and len(ob.data.loops) <= LIMIT * 4, "网格超过编辑上限")
            seam53_before=(capture_seam53(ob.data) if op=='edge_seam' and bpy.app.version==(5,3,1) else None)
            bm = bmesh.new(use_operators=True)
            try:
                bm.from_mesh(ob.data)
                for seq in (bm.verts, bm.edges, bm.faces):
                    seq.ensure_lookup_table()
                ids = data.get('ids', [])
                mode = data.get('mode', 'v')
                require(mode in ('v','e','f'), "无效选择模式")
                seq = {'v': bm.verts, 'e': bm.edges, 'f': bm.faces}[mode]
                keep = []
                if op == 'add':
                    mode = 'v'
                    keep = [bm.verts.new(coords(data.get('at')))]
                elif op == 'make':
                    require(mode == 'v', "请按顺序选择顶点")
                    vs = pick(bm.verts, ids, 2, 64)
                    if len(vs) == 2:
                        require(bm.edges.get(vs) is None, "这两个点已经有边")
                        bm.edges.new(vs)
                    else:
                        require(bm.faces.get(vs) is None, "这个面已存在")
                        f = bm.faces.new(vs)
                        f.normal_update()
                        require(f.calc_area() > 1e-10, "零面积的面不能建立")
                    keep = vs
                elif op == 'move':
                    picked = pick(seq, ids)
                    vs = set(picked) if mode == 'v' else {v for el in picked for v in el.verts}
                    movement = coords(data.get('delta'))
                    planes=clip_planes(ob)
                    for v in vs:
                        v.co=coords(list(mirror_clip(v.co,v.co+movement,planes)))
                    keep = picked
                elif op == 'mesh_linear':
                    keep=pick(seq,ids)
                    for v,pos in mesh_transform_coords(ob,keep,mode,data).items():v.co=pos
                elif op == 'mesh_visibility':
                    keep=mesh_visibility_from_request(bm,data)
                elif op == 'delete':
                    delete_from_request(ob,bm,data)
                elif op == 'join_tri_pair':
                    keep,_,_,_=join_tri_pair_from_request(ob,bm,data)
                    bm.select_history.clear()
                    for sequence in (bm.faces,bm.edges,bm.verts):
                        for element in sequence:
                            if element.select:element.select_set(False)
                    keep[0].select_set(True)
                    bm.faces.active=keep[0]
                    bpy.context.scene.tool_settings.mesh_select_mode=(False,False,True)
                elif op == 'triangulate_faces':
                    keep,_,_,_,_=triangulate_faces_from_request(ob,bm,data)
                    bm.select_history.clear()
                    for sequence in (bm.faces,bm.edges,bm.verts):
                        for element in sequence:
                            if element.select:element.select_set(False)
                    for face in keep:face.select_set(True)
                    bm.faces.active=keep[-1]
                    bpy.context.scene.tool_settings.mesh_select_mode=(False,False,True)
                elif op == 'fill_rim':
                    keep,_,_,_,_=fill_rim_from_request(ob,bm,data)
                    bm.select_history.clear()
                    for sequence in (bm.faces,bm.edges,bm.verts):
                        for element in sequence:
                            if element.select:element.select_set(False)
                    for edge in keep:edge.select_set(True)
                    bpy.context.scene.tool_settings.mesh_select_mode=(False,True,False)
                elif op == 'bridge_rims':
                    keep,_,_,_=bridge_rims_from_request(ob,bm,data)
                    bm.select_history.clear()
                    for sequence in (bm.faces,bm.edges,bm.verts):
                        for element in sequence:
                            if element.select:element.select_set(False)
                    for edge in keep:edge.select_set(True)
                    bpy.context.scene.tool_settings.mesh_select_mode=(False,True,False)
                elif op == 'split_faces':
                    keep,_,_,_=split_faces_from_request(ob,bm,data)
                    bm.select_history.clear()
                    for sequence in (bm.faces,bm.edges,bm.verts):
                        for element in sequence:
                            if element.select:element.select_set(False)
                    for face in keep:face.select_set(True)
                    bm.faces.active=keep[-1]
                    bpy.context.scene.tool_settings.mesh_select_mode=(False,False,True)
                elif op == 'duplicate_elements':
                    keep,added=duplicate_elements_from_request(ob,bm,data)
                    bm.select_history.clear()
                    for sequence in (bm.faces,bm.edges,bm.verts):
                        for element in sequence:
                            if element.select:
                                element.select_set(False)
                    # Select each new supported domain without promoting
                    # any source elements back into the selection.
                    for group in added:
                        for element in group:
                            element.select_set(True)
                    bm.faces.active=added[2][-1] if added[2] else None
                    bpy.context.scene.tool_settings.mesh_select_mode=tuple(mode==m for m in 'vef')
                elif op == 'extrude':
                    keep,_=extrude_from_request(ob,bm,data)
                elif op == 'face_shading':
                    require(set(data)=={'mode','ids','smooth'} and mode=='f', "面着色仅支持面选择模式")
                    require(ob.visible_get() and not ob.hide_select and editable(ob), "此网格无法设置面着色")
                    keep=pick(bm.faces,ids,1,2000)
                    require(set_face_shading(keep,data['smooth'])>0, "选中面的着色没有变化，未写入")
                    bm.select_history.clear()
                    for sequence in (bm.faces,bm.edges,bm.verts):
                        for element in sequence:
                            if element.select:element.select_set(False)
                    for face in keep:
                        face.select_set(True)
                    bm.faces.active=keep[-1]
                    bpy.context.scene.tool_settings.mesh_select_mode=(False,False,True)
                elif op == 'edge_seam':
                    require(set(data)=={'mode','ids','seam'} and mode=='e', "UV 接缝仅支持边选择模式")
                    require(ob.visible_get() and not ob.hide_select and editable(ob), "此网格无法标记接缝")
                    if seam53_before is None:
                        attribute=ob.data.attributes.get('.uv_seam')
                        require(attribute is None or (attribute.domain=='EDGE' and attribute.data_type=='BOOLEAN'),
                                "原文件的接缝属性类型不匹配")
                    keep=pick(bm.edges,ids,1,2000)
                    require(set_edge_seam(keep,data['seam'])>0, "选中边的接缝标记没有变化，未写入")
                    bm.select_history.clear()
                    for sequence in (bm.faces,bm.edges,bm.verts):
                        for element in sequence:
                            if element.select:element.select_set(False)
                    for edge in keep:
                        edge.select_set(True)
                    bm.select_history.add(keep[-1])
                    bpy.context.scene.tool_settings.mesh_select_mode=(False,True,False)
                elif op == 'edge_sharp':
                    require(set(data)=={'mode','ids','sharp'} and mode=='e', "锐边标记仅支持边选择模式")
                    require(ob.visible_get() and not ob.hide_select and editable(ob), "此网格无法标记锐边")
                    attribute=ob.data.attributes.get('sharp_edge')
                    require(attribute is None or (attribute.domain=='EDGE' and attribute.data_type=='BOOLEAN'),
                            "原文件的锐边属性类型不匹配")
                    keep=pick(bm.edges,ids,1,2000)
                    require(set_edge_sharp(keep,data['sharp'])>0, "选中边的锐边标记没有变化，未写入")
                    bm.select_history.clear()
                    for sequence in (bm.faces,bm.edges,bm.verts):
                        for element in sequence:
                            if element.select:element.select_set(False)
                    for edge in keep:
                        edge.select_set(True)
                    bm.select_history.add(keep[-1])
                    bpy.context.scene.tool_settings.mesh_select_mode=(False,True,False)
                elif op == 'edge_bevel_weight':
                    require(set(data)=={'mode','ids','value'} and mode=='e', "边倒角权重仅支持边选择模式")
                    require(ob.visible_get() and not ob.hide_select and editable(ob), "此网格无法设置边倒角权重")
                    attribute=ob.data.attributes.get('bevel_weight_edge')
                    require(attribute is None or (attribute.domain=='EDGE' and attribute.data_type=='FLOAT'),
                            "原文件的边倒角权重属性类型不匹配")
                    require(set_bevel_weight(bm,pick(bm.edges,ids,1,2000),data['value'])>0,
                            "选中边的倒角权重没有变化，未写入")
                    bm.edges.ensure_lookup_table()
                    keep=pick(bm.edges,ids,1,2000)
                    bm.select_history.clear()
                    for sequence in (bm.faces,bm.edges,bm.verts):
                        for element in sequence:
                            if element.select:element.select_set(False)
                    for edge in keep:
                        edge.select_set(True)
                    bm.select_history.add(keep[-1])
                    bpy.context.scene.tool_settings.mesh_select_mode=(False,True,False)
                elif op == 'edge_crease':
                    require(set(data)=={'mode','ids','value'} and mode=='e', "边折痕仅支持边选择模式")
                    require(ob.visible_get() and not ob.hide_select and editable(ob), "此网格无法设置边折痕")
                    attribute=ob.data.attributes.get('crease_edge')
                    require(attribute is None or (attribute.domain=='EDGE' and attribute.data_type=='FLOAT'),
                            "原文件的边折痕属性类型不匹配")
                    require(set_edge_crease(bm,pick(bm.edges,ids,1,2000),data['value'])>0,
                            "选中边的折痕没有变化，未写入")
                    bm.edges.ensure_lookup_table()
                    keep=pick(bm.edges,ids,1,2000)
                    bm.select_history.clear()
                    for sequence in (bm.faces,bm.edges,bm.verts):
                        for element in sequence:
                            if element.select:element.select_set(False)
                    for edge in keep:
                        edge.select_set(True)
                    bm.select_history.add(keep[-1])
                    bpy.context.scene.tool_settings.mesh_select_mode=(False,True,False)
                elif op == 'blend_shape':
                    selected = apply_blend_shape(ob,data,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
                elif op == 'screw':
                    selected = apply_screw(ob,data,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
                elif op == 'edge_split':
                    selected = apply_edge_split(ob,data,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
                elif op == 'wireframe':
                    selected = apply_wireframe(ob,data,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
                elif op == 'intersect_boolean':
                    selected = apply_intersect_boolean(ob,data,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
                elif op == 'smooth_laplacian':
                    require(mode=='v', '拉普拉斯平滑仅支持顶点选择模式')
                    require(ob.visible_get() and editable(ob), '此网格无法拉普拉斯平滑')
                    selected = apply_smooth_laplacian(ob,data,editable=editable,selectable=ob in bpy.context.selectable_objects,limit=LIMIT)
                elif op == 'smooth_vertices':
                    require(set(data)=={'mode','ids'} and mode=='v', "平滑顶点仅支持顶点选择模式")
                    require(ob.visible_get() and not ob.hide_select and editable(ob), "此网格无法平滑顶点")
                    require(not clip_planes(ob) and not any(getattr(ob.data, "use_mirror_"+a, False) or
                                getattr(ob, "use_mesh_mirror_"+a, False) for a in "xyz"),
                            "平滑顶点暂不支持编辑对称或镜像锁缝")
                    keep=pick(bm.verts,ids,1,2000)
                    require(smooth_visible_vertices(bm,keep)>0, "选中的顶点坐标没有变化，未写入")
                    bm.select_history.clear()
                    for sequence in (bm.faces,bm.edges,bm.verts):
                        for element in sequence:
                            if element.select:element.select_set(False)
                    for vert in keep:
                        vert.select_set(True)
                    bm.select_history.add(keep[-1])
                    bpy.context.scene.tool_settings.mesh_select_mode=(True,False,False)
                elif op == 'poke_faces':
                    require(set(data)=={'mode','ids'} and mode=='f', "面中心细分只支持面选择模式")
                    require(ob.visible_get() and not ob.hide_select and editable(ob), "此网格无法做面中心细分")
                    keep=poke_visible_faces(bm,pick(bm.faces,ids,1,2000),limit=LIMIT)
                    bm.select_history.clear()
                    for sequence in (bm.faces,bm.edges,bm.verts):
                        for element in sequence:
                            if element.select:element.select_set(False)
                    for face in keep:
                        face.select_set(True)
                    bm.faces.active=keep[-1]
                    bpy.context.scene.tool_settings.mesh_select_mode=(False,False,True)
                elif op == 'rotate_edge':
                    require(set(data)=={'mode','ids','ccw'} and mode=='e', "仅支持边选择模式下旋转一条边")
                    require(ob.visible_get() and not ob.hide_select and editable(ob), "此网格无法旋转边")
                    edge,=pick(bm.edges,ids,1,1)
                    rotated=rotate_visible_edge(bm,edge,ccw=data['ccw'])
                    bm.select_history.clear()
                    for sequence in (bm.faces,bm.edges,bm.verts):
                        for element in sequence:
                            if element.select:element.select_set(False)
                    rotated.select_set(True)
                    bm.select_history.add(rotated)
                    bpy.context.scene.tool_settings.mesh_select_mode=(False,True,False)
                    keep=[rotated]
                elif op == 'connect_vertex_path':
                    require(data.get('mode')=='v', '连接顶点路径仅支持顶点选择模式')
                    require(ob.visible_get() and editable(ob), '此网格无法连接顶点路径')
                    keep = connect_vertex_path(bm, pick(bm.verts, ids, 2, 2))
                elif op == 'dissolve_vertices':
                    require(mode=='v', '溶解顶点仅支持顶点选择模式')
                    require(ob.visible_get() and editable(ob), '此网格无法溶解顶点')
                    dissolve_vertices(bm, pick(bm.verts, ids))
                elif op == 'symmetrize':
                    require(mode=='f', '对称化仅支持面选择模式')
                    require(ob.visible_get() and editable(ob), '此网格无法对称化')
                    result = symmetrize_faces(bm, pick(bm.faces, ids, 1, 2000),
                                              data.get('direction'), data.get('distance'))
                    keep = [el for el in result['geom'] if isinstance(el, bmesh.types.BMFace)]
                elif op == 'limited_dissolve':
                    require(mode=='f', '有限溶解仅支持面选择模式')
                    require(ob.visible_get() and editable(ob), '此网格无法有限溶解')
                    limited_dissolve_faces(bm, pick(bm.faces, ids, 2), data.get('angle'))
                elif op == 'dissolve_edge':
                    dissolve_from_request(ob,bm,data)
                elif op == 'dissolve_faces':
                    dissolve_faces_from_request(ob,bm,data)
                elif op == 'vertex_slide':
                    v,_=vertex_slide_from_request(ob,bm,data)
                    keep=[v]
                elif op == 'merge_target':
                    keep,_,_,_=merge_target_from_request(ob,bm,data)
                elif op == 'weld_distance':
                    keep,_,_,_=weld_from_request(ob,bm,data)
                elif op == 'bevel_edge':
                    _,keep,_=bevel_from_request(ob,bm,data)
                elif op == 'inset_face':
                    keep=inset_from_request(ob,bm,data)
                elif op == 'loopcut':
                    require(mode=='e', "请切到边模式并选一条起始边")
                    start, = pick(bm.edges, ids, 1, 1)
                    count=data.get('cuts',1)
                    require(type(count) is int and 1<=count<=4, '环切刀数必须为 1–4 的整数')
                    factor=data.get('factor',.5)
                    require(type(factor) in (int,float) and math.isfinite(factor) and .01<=factor<=.99,
                            "滑移比例必须在 1% 至 99% 之间")
                    require(count==1 or factor==.5, '多刀环切仅支持等距位置')
                    anchor=data.get('anchor',start.verts[0].index)
                    require(type(anchor) is int and any(v.index==anchor for v in start.verts), "起始端点无效")
                    starts={start:next(v for v in start.verts if v.index==anchor)}
                    frontier, seen, routes = [start], set(), {}
                    while frontier:
                        edge = frontier.pop()
                        if edge in seen: continue
                        seen.add(edge)
                        if count>1:
                            require(len(edge.link_faces)<=2 and all(not f.hide for f in edge.link_faces),
                                    '多刀环切不可沿隐藏面边界或非流形边')
                        incident=[f for f in edge.link_faces if not f.hide]
                        require(len(incident)<=2, "环切遇到非流形边，未修改网格")
                        for f in incident:
                            if len(f.verts)!=4: continue
                            ring=list(f.edges)
                            opposite=ring[(ring.index(edge)+2)%4]
                            if opposite.hide:continue
                            if f in routes:
                                require({edge,opposite}==set(routes[f]), "环切路径交叉，未修改网格")
                            else:
                                routes[f]=(edge,opposite)
                            adjacent=[e.other_vert(starts[edge]) for e in ring if e!=edge and starts[edge] in e.verts]
                            require(len(adjacent)==1 and adjacent[0] in opposite.verts,"无法计算环切方向")
                            if opposite in starts:
                                require(starts[opposite]==adjacent[0],"扭转的环无法保持同一滑移方向")
                            else:
                                starts[opposite]=adjacent[0]
                            if opposite not in seen: frontier.append(opposite)
                    require(routes, "起始边必须相邻至少一个四边面")
                    if count>1:
                        require(max(len(bm.verts)+count*len(seen),
                                    len(bm.edges)+count*(len(seen)+len(routes)),
                                    len(bm.faces)+count*len(routes))<=LIMIT,
                                "多刀环切将超过网格编辑上限")
                        mids={}
                        ends={e:e.other_vert(starts[e]) for e in seen}
                        for e in sorted(seen,key=lambda el:el.index):
                            near,end=starts[e],ends[e]
                            remaining=e
                            mids[e]=[]
                            for i in range(count):
                                _,mid=bmesh.utils.edge_split(remaining,near,1/(count+1-i))
                                mids[e].append(mid)
                                near=mid
                                remaining=bm.edges.get((near,end))
                                require(remaining is not None,"无法定位多刀环切剩余边")
                        for base,(ea,eb) in routes.items():
                            f=base
                            for va,vb in zip(mids[ea],mids[eb]):
                                f2,_=bmesh.utils.face_split(f,va,vb)
                                require(f2 is not None,"多刀环切无法划分四边面")
                                edge=bm.edges.get((va,vb))
                                candidates=[z for z in (f,f2) if ends[ea] in z.verts and ends[eb] in z.verts]
                                require(edge is not None and len(candidates)==1,"多刀环切带出现重合或无效面")
                                f=candidates[0]
                                keep.append(edge)
                    else:
                        mids={}
                        # Stable edge order keeps generated indices repeatable for the same edit revision.
                        for edge in sorted(seen,key=lambda e:e.index):
                            _, mid=bmesh.utils.edge_split(edge,starts[edge],factor)
                            mids[edge]=mid
                        for f,(ea,eb) in routes.items():
                            a,b=(mids.get(e) for e in (ea,eb))
                            require(a is not None and b is not None and f.is_valid,"无法精确定位环切中点")
                            split=bmesh.utils.face_split(f,a,b)
                            require(split and split[0] is not None,"环切分面失败")
                            e=bm.edges.get((a,b))
                            require(e is not None,"环切边生成失败")
                            keep.append(e)
                elif op == 'normals':
                    keep,_=edit_face_winding(ob,bm,data)
                else:
                    raise ValueError('不支持的建模操作')
                require(max(len(bm.verts),len(bm.edges),len(bm.faces)) <= LIMIT and
                        sum(len(f.verts) for f in bm.faces) <= LIMIT*4, "结果超过编辑上限")
                bm.normal_update()
                for seq in (bm.verts,bm.edges,bm.faces):
                    seq.index_update()
                selected = [el.index for el in keep if el.is_valid]
                bm.to_mesh(ob.data)
                ob.data.update()
                if seam53_before is not None:
                    verify_seam53(ob.data,seam53_before,ids,data['seam'])
            finally:
                bm.free()
    active(ob)
    bpy.context.view_layer.update()
    result = snapshot(ob.name)
    result["selected"] = selected
    if primitive: result["primitive"] = primitive
    save(p['output'])
    return result

 
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "modules", "core-09"))
try:
    from worker_reply import emit_reply, worker_nonce, ReplyEncodingError
finally:
    sys.path.pop(0)

RPC_NONCE = worker_nonce()
emit_reply({"ready": True}, RPC_NONCE)
for line in sys.stdin:
    req = {}
    try:
        req = json.loads(line)
        answer = {"id": req['id'], "ok": True, "payload": execute(req)}
    except Exception as exc:
        answer = {"id": req.get('id'), "ok": False, "error": str(exc)[:350]}
    try:
        emit_reply(answer, RPC_NONCE)
    except ReplyEncodingError as exc:
        # Serialization failed before any frame bytes were written. Do not
        # re-execute the command; server rollback owns the unpublished output.
        emit_reply({"id": req.get('id'), "ok": False, "error": str(exc)[:350]}, RPC_NONCE)
    # BrokenPipe/OSError can mean a partial frame. Exit rather than write a
    # second reply on a broken stream; the server retires this generation.
