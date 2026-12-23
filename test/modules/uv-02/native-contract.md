# UV-02 native regression probe

From the repository root with Blender 4.3.2:

```sh
for case in native invalid islands archive; do
  UV_UNWRAP_TEST="$case" blender --factory-startup -b -t 1 --python-exit-code 1 --python test/modules/uv-02/test_uv_unwrap.py
done
```

UV-02 uses the chosen Angle Based or Conformal method with fixed settings: `correct_aspect=False`, `use_subsurf_data=False`, `use_weights=False`, `fill_holes=True`, `margin_method="SCALED"`, and `margin=.001`. These settings apply to this command, not to Blender's defaults. Native Unwrap arranges the selected islands; it does not globally pack the UV map or prevent overlap with unselected islands.
