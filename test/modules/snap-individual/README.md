# CORE18 independent genuine native oracle (not run)

Pure source tests: `python -m unittest discover -s test/modules/snap-individual -p test_request.py -v`.
No Blender execution at this checkpoint.

For **each** actual runtime (Linux 4.3.2, official Linux 5.3.1) use a fresh
scratch directory and verified binary. Do NOT reuse 5.3 archives in 4.3.

```sh
F="$PWD/test/modules/snap-individual/native-fixture.py"
C="$PWD/test/modules/snap-individual/compare-native.py"
Q="$(mktemp -d)"
# BLENDER is actual independently verified runtime binary.
for v in median bounds active individual cursor-pivot fractional cancellation-abc cancellation-acb single mixed 64; do
  mkdir -p "$Q/$v"
  "$BLENDER" -b --factory-startup --python-exit-code 1 --python "$F" -- create "$v" "$Q/$v/base.blend"
  "$BLENDER" -b "$Q/$v/base.blend" --python-exit-code 1 --python "$F" -- native "$Q/$v/native.blend" > "$Q/$v/native.log" 2>&1
  req=reverse
  if [ "$v" = single ]; then req=single; elif [ "$v" = 64 ]; then req=64; fi
  "$BLENDER" -b "$Q/$v/base.blend" --python-exit-code 1 --python "$F" -- leaf "$Q/$v/leaf.blend" "$req"
  for n in base native leaf; do
    "$BLENDER" -b "$Q/$v/$n.blend" --python-exit-code 1 --python "$F" -- read "$Q/$v/$n.json"
  done
  python "$C" "$Q/$v/base.json" "$Q/$v/native.json" "$Q/$v/leaf.json" "$v"
done
python test/modules/snap-individual/compare-order-pivots.py "$Q"
```

The oracle calls actual `bpy.ops.view3d.snap_selected_to_cursor(use_offset=False)`
with authentic saved VIEW_3D/WINDOW, poll true and FINISHED. Where native RNA
supports use_rotation (5.3) explicitly send False. Operator path independently
uses Blender only and never imports the leaf; if UI context/poll is unavailable
the gate is BLOCKED, not passed. Candidate path uses certified structural
witness plus own native per-object float32 arithmetic. Each reopened snapshot
compares all protected fields and exact coordinates/bits to actual operator
result; canonical JSON includes signed zero, separate unselected D and all
independent mesh identities prove overlap is not merge. Cross-run compare all
five actual native pivot outputs identical despite different stored pivot,
and source ABC vs ACB native original Base order distinct but per-name output
identical. Actual cancellation source discriminator verifies ±900 X
.00018310546875 instead of cursor .00018000000272877514. No tolerance.
Fractional output always actual operator authority, not candidate formula.
Mixed batch C already cursor, two moved; single and real64 independently
verified. Independent, nonzero Euler/quaternion, positive nonuniform scale,
rotated cursor, UV/color/material/generic attrs provided.

Saved selection mismatch, preflight later must preserve original native
selection/active even where explicit browser set differs. Oracle separately
uses median native A/B/C staged output; leaf operates same explicit A/B/C
but source D active, A unselected/D selected.
```sh
"$BLENDER" -b --factory-startup --python-exit-code 1 --python "$F" -- create saved-selection "$Q/saved.blend"
"$BLENDER" -b "$Q/saved.blend" --python-exit-code 1 --python "$F" -- leaf "$Q/saved-leaf.blend" reverse
for n in saved saved-leaf; do "$BLENDER" -b "$Q/$n.blend" --python-exit-code 1 --python "$F" -- read "$Q/$n.json"; done
python "$C" "$Q/saved.json" "$Q/median/native.json" "$Q/saved-leaf.json" saved-selection
```

No-op expected Web rejection despite native FINISHED; actual origin all at
cursor, positive integer coordinates avoid sign-zero ambiguity in this
specific fixture. Compare native result to original (leaf does not save).
```sh
"$BLENDER" -b --factory-startup --python-exit-code 1 --python "$F" -- create noop "$Q/noop.blend"
"$BLENDER" -b "$Q/noop.blend" --python-exit-code 1 --python "$F" -- native "$Q/noop-native.blend"
"$BLENDER" -b "$Q/noop.blend" --python-exit-code 1 --python "$F" -- reject noop
for n in noop noop-native; do "$BLENDER" -b "$Q/$n.blend" --python-exit-code 1 --python "$F" -- read "$Q/$n.json"; done
python "$C" "$Q/noop.json" "$Q/noop-native.json" "$Q/noop.json" noop
```

Each negative requires exact expected reason and unchanged independent in-memory
native snapshot; external runner additionally compare original archive SHA
before/after refusal. Genuine 65 selection from actual 65-object fixture, not
merely fictional missing names. Instance uses native independent Empty.
```sh
for v in lock parent child constraint incoming driver hidden unselectable shared camera instance modifier custom-normals unknown-int2 delta use_transform_data_origin use_transform_skip_children use_keyframe_insert_auto; do
  "$BLENDER" -b --factory-startup --python-exit-code 1 --python "$F" -- create "$v" "$Q/$v.blend"
  "$BLENDER" -b "$Q/$v.blend" --python-exit-code 1 --python "$F" -- reject "$v"
done
for v in empty duplicates missing outside 65 extra disabled offset-param rotation-param other-target; do
  "$BLENDER" -b "$Q/median/base.blend" --python-exit-code 1 --python "$F" -- reject "$v"
done
"$BLENDER" -b "$Q/64/base.blend" --python-exit-code 1 --python "$F" -- reject 65-real
```

Further required adapter integration tests, NOT claimed: stale scope/ABA,
one-use nonce wrong kind/token, rollback on after-write mutation/injected
failure, exact archive Undo/Redo bytes/revision/history, actual Chrome
individual vs Keep Offset row and legacy Shift+S unaffected, full dual gates.

## Signed-zero mixed native fixture (test-only follow-up; 5.3 actual refusal measured)

A=(-0,-0,-0), C=(+0,+0,+0) both numerically at cursor=(+0,-0,+0);
B=(+0,1,-0) moves on Y. This tests raw signed-zero handling in accepted
mixed batch or precise pre-write refusal if Blender itself normalizes source
evaluated/world origin bits independently of stored location. Do not weaken
the production bitwise root-origin guard. Native output is always genuinely
measured on both runtimes; pure test alone is not evidence.

```sh
v=signed-zero-mixed
mkdir -p "$Q/$v"
"$BLENDER" -b --factory-startup --python-exit-code 1 --python "$F" -- create "$v" "$Q/$v/base.blend"
"$BLENDER" -b "$Q/$v/base.blend" --python-exit-code 1 --python "$F" -- signed-zero-observe "$Q/$v/source-bits.json"
"$BLENDER" -b "$Q/$v/base.blend" --python-exit-code 1 --python "$F" -- native "$Q/$v/native.blend" > "$Q/$v/native.log" 2>&1
for n in base native; do "$BLENDER" -b "$Q/$v/$n.blend" --python-exit-code 1 --python "$F" -- read "$Q/$v/$n.json"; done
# Inspect source-bits.json. If sourceOriginBitsNormalized=false:
"$BLENDER" -b "$Q/$v/base.blend" --python-exit-code 1 --python "$F" -- leaf "$Q/$v/leaf.blend" reverse
"$BLENDER" -b "$Q/$v/leaf.blend" --python-exit-code 1 --python "$F" -- read "$Q/$v/leaf.json"
python "$C" "$Q/$v/base.json" "$Q/$v/native.json" "$Q/$v/leaf.json" "$v"
```

If and only if actual independently observed raw source mismatch is
`sourceOriginBitsNormalized=true`, validate exact pre-write refusal reason
rather than treating normalizing root inputs as supported. The fixture asserts
both positive and negative local zero inputs exist after native reopen. The
refusal itself checks native source bits again, the precise reason, and unchanged
canonical in-memory snapshot; external runner checks identical input archive
SHA. Native-only comparator shows actual native result and all protected data,
not candidate equivalence:
```sh
sha="$(sha256sum "$Q/$v/base.blend")"
"$BLENDER" -b "$Q/$v/base.blend" --python-exit-code 1 --python "$F" -- reject signed-zero-normalized > "$Q/$v/reject.log" 2>&1
test "$sha" = "$(sha256sum "$Q/$v/base.blend")"
python "$C" "$Q/$v/base.json" "$Q/$v/native.json" NATIVE_ONLY "$v" "$Q/$v/source-bits.json" "$Q/$v/reject.log"
```

Any different candidate failure, including post-write RNA normalization, is
blocked/pending adapter rollback proof (not successful equivalence). No
negative fixture may be counted as a positive. Exact native source & after-bit
arrays are preserved in logs for both paths. No other production change.

Actual matching Linux 5.3.1 first bounded probe on source 698a11c: all three
ordinary positives (bounds nonmedian, fractional, cancellation ACB) exact
native/candidate/reopen and byte-identical JSON. Signed-zero source observed
A local (-0,-0,-0) vs source world+evaluated all +0; B local Z -0 vs world+eval +0.
Actual native operator FINISHED, B Y moved to +0. A native after local Y stays -0,
while world Y is +0 (original local/world raw normalization still exists).
Candidate refused before mutation at exact root-origin bits check; input SHA
and snapshot unchanged; no candidate archive. Initial native-only test comparator
itself incorrectly required native local/world sign equality even on this
unsupported case. Test-only comparator repaired: require observed source mismatch
and actual precise refusal, independently check real native local and world bits
against respective coordinates, allow mismatch **only opposite signs of numeric
zero for this already-proved unsupported native-only path**, all protected fields
otherwise exact. Genuine existing archives pass repaired native-only comparator,
not a candidate success. All three existing positive comparisons still exact.
No runtime/schema/guard relaxation. 4.3 and additional dual suite pending.
