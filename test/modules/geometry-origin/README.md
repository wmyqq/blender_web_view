# CORE20 independent real operator oracle (not run)

Source-only. Pure tests:
`python -m unittest discover -s test/modules/geometry-origin -p test_plan.py -v`.

Each actual verified Linux binary (4.3.2 and official 5.3.1) uses independent
new local archive dir. Do not reopen 5.3 archives in 4.3. Native fixture path
does not import leaf. Only genuine actual Blender origin_set object-mode poll
and FINISHED count. Native default and explicit center path separately saved/
reopened and compared to actual candidate operator; independent exact
canonical JSON includes raw position bits/position attributes, all protected
object transform matrix bits, identity/topology/UV/material/color/generic/,
hidden/select/sharp/seam, saved cursor/selection. No formula substitutes for
actual native expected output.

```sh
F="$PWD/test/modules/geometry-origin/native-fixture.py"
C="$PWD/test/modules/geometry-origin/compare-native.py"
Q="$(mktemp -d)"
# BLENDER is actual matching runtime
for v in median bounds active individual cursor-pivot loose-hidden cancel-abc cancel-acb 1024 coincident; do
  mkdir -p "$Q/$v"
  "$BLENDER" -b --factory-startup --python-exit-code 1 --python "$F" -- create "$v" "$Q/$v/base.blend"
  "$BLENDER" -b "$Q/$v/base.blend" --python-exit-code 1 --python "$F" -- native "$Q/$v/native.blend" > "$Q/$v/native.log" 2>&1
  mode=MEDIAN; if [ "$v" = bounds ]; then mode=BOUNDS; fi
  "$BLENDER" -b "$Q/$v/base.blend" --python-exit-code 1 --python "$F" -- native "$Q/$v/explicit.blend" "$mode" > "$Q/$v/explicit.log" 2>&1
  "$BLENDER" -b "$Q/$v/base.blend" --python-exit-code 1 --python "$F" -- leaf "$Q/$v/leaf.blend"
  for n in base native explicit leaf; do "$BLENDER" -b "$Q/$v/$n.blend" --python-exit-code 1 --python "$F" -- read "$Q/$v/$n.json"; done
  python "$C" "$Q/$v/base.json" "$Q/$v/native.json" "$Q/$v/leaf.json" "$v" "$Q/$v/explicit.json"
done
python test/modules/geometry-origin/compare-pivots.py "$Q"
```

Asymmetric tetra c=(3,1,.5) MEDIAN, c=(4,2,1) BOUNDS; nonzero Euler,
nonuniform scale and nonzero location, rotated nonzero cursor, unselected D
separate. Native local geometry moves exactly, origin/basis must not move.
Loose-hidden fixture has fifth isolated hidden vertex at (8,4,2) included
in raw center and translated; actual hidden/selection flags unchanged.
Cancel cases reorder original vertices (native sequential accumulation under
cap); independent true native comparison must match candidate, not double
centroid. 1024 actual original points accepted; one-point mesh optional proof
(case coincident has one point, positive coordinates not already centered).
If native zero-edge attribute schema does not match existing strict witness,
report blocked; do not relax to accept unsupported mesh storage.

Saved native selection differs from explicit command object; preserve original
active D and selected flags; same actual native expected target geometry:
```sh
"$BLENDER" -b --factory-startup --python-exit-code 1 --python "$F" -- create saved-selection "$Q/saved.blend"
"$BLENDER" -b "$Q/saved.blend" --python-exit-code 1 --python "$F" -- leaf "$Q/saved-leaf.blend"
for n in saved saved-leaf; do "$BLENDER" -b "$Q/$n.blend" --python-exit-code 1 --python "$F" -- read "$Q/$n.json"; done
python "$C" "$Q/saved.json" "$Q/median/native.json" "$Q/saved-leaf.json" saved-selection
```

Native all-centered may FINISHED without numeric geometry movement; leaf
rejects as no write. Genuine native oracle and unchanged source hash:
```sh
"$BLENDER" -b --factory-startup --python-exit-code 1 --python "$F" -- create noop "$Q/noop.blend"
"$BLENDER" -b "$Q/noop.blend" --python-exit-code 1 --python "$F" -- native "$Q/noop-native.blend"
"$BLENDER" -b "$Q/noop.blend" --python-exit-code 1 --python "$F" -- reject noop
for n in noop noop-native; do "$BLENDER" -b "$Q/$n.blend" --python-exit-code 1 --python "$F" -- read "$Q/$n.json"; done
python "$C" "$Q/noop.json" "$Q/noop-native.json" "$Q/noop.json" noop
```

Fresh negative fixtures with precise expected reason and exact independent
canonical unchanged in-memory snapshot (external runner must additionally SHA
input archive before/after). No unsupported native operation applied.
```sh
for v in lock-loc lock-rot lock-scale parent child constraint incoming driver shared hidden-object unselectable modifier custom-normals shape-key unknown-int2 delta quaternion camera instance other-scene empty-mesh 1025 1026 signed-zero use_transform_data_origin use_transform_skip_children use_keyframe_insert_auto; do
 "$BLENDER" -b --factory-startup --python-exit-code 1 --python "$F" -- create "$v" "$Q/$v.blend"
 "$BLENDER" -b "$Q/$v.blend" --python-exit-code 1 --python "$F" -- reject "$v"
done
for v in bad-target bad-object extra-center extra-objects disabled; do
 "$BLENDER" -b "$Q/median/base.blend" --python-exit-code 1 --python "$F" -- reject "$v"
done
```

If signed-zero source native storage normalizes during fixture creation, this
case is not a proven refusal; record actual source and repair fixture without
loosening. Unknown/linked/override/native dependent scenes or overbudget global
witness further actual fixtures before release. HTTP nonce/preview/owner stale,
post-write rollback, actual Chrome and Undo/Redo exact bytes not tested.
