# Independent Keep Offset gate plan (v4 not yet run)

Pure request/default-off test: `python -m unittest discover -s test/modules/snap-keep-offset -p test_request.py -v`.

For **each** actual Blender runtime, use a new local scratch directory, e.g.:

```sh
F="$PWD/test/modules/snap-keep-offset/native-fixture.py"
Q="$(mktemp -d)"
# set BLENDER to verified binary for this runtime
"$BLENDER" -b --factory-startup --python-exit-code 1 --python "$F" -- create median "$Q/base.blend"
"$BLENDER" -b "$Q/base.blend" --python-exit-code 1 --python "$F" -- native "$Q/native.blend"
"$BLENDER" -b "$Q/base.blend" --python-exit-code 1 --python "$F" -- leaf "$Q/leaf.blend"
for n in base native leaf; do
  "$BLENDER" -b "$Q/$n.blend" --python-exit-code 1 --python "$F" -- read "$Q/$n.json"
done
python test/modules/snap-keep-offset/compare-native.py "$Q/base.json" "$Q/native.json" "$Q/leaf.json"
```

V2 initial native5.3 operation FINISHED and positions correct, leaf refused pre-write on required native edge endpoints; v3 fixture clears leftover unused factory-startup objects/data before authored assets. V3 then passed real native5.3 median/fractional/cancellation-ACB exact archival comparisons. V4 strengthens signed zero comparison and cross-run distinct order witness; exact comparator includes native generic INT32_2D endpoint payload and still requires all material IDs/colors unchanged.

The fixture uses independently selected A/B/C, active C, unselected D, ordinary meshes,
distinct rotations/nonuniform scales, authored UV/color/material. MEDIAN_CENTER=(2,1,2),
cursor=(8,-3,4), shared delta=(6,-4,2). Expected A=(1,-3,2), B=(7,0,3),
C=(16,-6,7), D unchanged. Comparison is exact reopened independent native serialization,
all raw mesh positions/topology/UV/colors/materials, cursor representations, selection,
active, scene/frame and scale/rotation/world bases unchanged except location translation.
If operator genuine VIEW_3D unavailable or poll false, this is **blocked**, not a pass.

Additional exact oracle pairs **required** on both runtimes:
```sh
for v in fractional cancellation-abc cancellation-acb 64; do
  mkdir -p "$Q/$v"
  "$BLENDER" -b --factory-startup --python-exit-code 1 --python "$F" -- create "$v" "$Q/$v/base.blend"
  "$BLENDER" -b "$Q/$v/base.blend" --python-exit-code 1 --python "$F" -- native "$Q/$v/native.blend"
  req=reverse
  if [ "$v" = 64 ]; then req=64; fi
  "$BLENDER" -b "$Q/$v/base.blend" --python-exit-code 1 --python "$F" -- leaf "$Q/$v/leaf.blend" "$req"
  for n in base native leaf; do
    "$BLENDER" -b "$Q/$v/$n.blend" --python-exit-code 1 --python "$F" -- read "$Q/$v/$n.json"
  done
  python test/modules/snap-keep-offset/compare-native.py "$Q/$v/base.json" "$Q/$v/native.json" "$Q/$v/leaf.json" "$v"
done
python test/modules/snap-keep-offset/compare-cancellation-order.py "$Q"
"$BLENDER" -b "$Q/64/base.blend" --python-exit-code 1 --python "$F" -- reject 65-real
"$BLENDER" -b --factory-startup --python-exit-code 1 --python "$F" -- create saved-selection "$Q/saved.blend"
"$BLENDER" -b "$Q/saved.blend" --python-exit-code 1 --python "$F" -- leaf "$Q/saved-leaf.blend" reverse
"$BLENDER" -b "$Q/saved.blend" --python-exit-code 1 --python "$F" -- read "$Q/saved.json"
"$BLENDER" -b "$Q/saved-leaf.blend" --python-exit-code 1 --python "$F" -- read "$Q/saved-leaf.json"
python test/modules/snap-keep-offset/compare-native.py "$Q/saved.json" "$Q/native.json" "$Q/saved-leaf.json" saved-selection
```
The independent comparator examines exact native float32 coordinate bits, native
Base order and protected generic attribute schema/data, active UV/color/generic
index metadata. Actual native operator is the expectation for fractional/cancellation
coordinates, not the candidate formula. Native .1/.2/.3 fixture must distinguish
old Python-double computation; cancellation writes reveal Base order (small C X
must differ by .00001, ABC .00019999999494757503 vs ACB .0002099999983329326).
Individual cases must have exactly the intended native Base order, and the
cross-run script fails unless actual native C X bits also differ. Leaf deliberately
receives reverse names. Compare all outputs, including canonical JSON signed zero.

Mandatory negatives, fresh isolated archives (each refusal must match its expected
guard reason, and checks unchanged in-memory
independent snapshot; adapter later must check exact input archive/history bytes too):

```sh
for v in bounds active lock parent child constraint incoming driver hidden unselectable shared camera instance modifier custom-normals unknown-int2 delta noop use_transform_data_origin use_transform_skip_children use_keyframe_insert_auto; do
  "$BLENDER" -b --factory-startup --python-exit-code 1 --python "$F" -- create "$v" "$Q/$v.blend"
  "$BLENDER" -b "$Q/$v.blend" --python-exit-code 1 --python "$F" -- reject "$v"
done
for v in one duplicates missing outside 65 extra disabled; do
  "$BLENDER" -b "$Q/base.blend" --python-exit-code 1 --python "$F" -- reject "$v"
done
```

Further required separate witnesses before integration: native BOUNDING_BOX_CENTER and
ACTIVE_ELEMENT actual oracle outputs distinct from median, persisted native selection not
matching explicit browser set and real 64/65 (scripted above), other scene/shared collection, linked/override, aggregate
mesh caps, precision/no-op bounds, late selection/modal/epoch/ABA, revision/auth invalid,
post-write failure rollback, and exact Undo/Redo archive bytes. These are planned, not
claimed. No worker or HTTP tests until shared adapter is authorized and native proof exists.
