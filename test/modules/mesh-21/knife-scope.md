# Shared Knife owner boundary

Both single-face knife_segment and multi-face knife_path require original,
local, genuinely writable Object and Mesh datablocks. Missing, linked,
linked-library override, evaluated/runtime or noneditable owner IDs refuse
before BMesh conversion. Otherwise an override Mesh can report library=None
and is_editable=True but the edited geometry can be resynchronized from its
native reference after reopening, invalidating a seemingly successful edit.

knife-override.test.mjs builds actual library files and loads the native
Mesh/Object override cases through the real HTTP worker. It verifies the
narrow Object/Mesh flags through Blender, declines the two Knife operations
(if path capability exists) without changing history/download/file list,
then performs local allowed cuts and reopens the resulting native archive
against the same unchanged library. Sibling reopen directories retain the
archive-relative library references. The ordinary operations use the same
existing commit/rollback and scope logic.

The raw API proves exact original native geometry and chain membership,
not screen pixels. It does not receive camera data. Browser visibility
checks must refuse coplanar/other occluders along the selected chord;
geometry away from that chord is not certified globally non-overlapping
or non-self-intersecting. No general Knife or malicious-file sandbox claim.
