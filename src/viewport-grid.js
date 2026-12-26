import { BufferGeometry, Float32BufferAttribute, LineBasicMaterial, LineSegments, Color, CustomBlending, OneFactor } from 'three'

// Break the viewport's world-space grid into short, connected segments.
// A single line extending behind the perspective camera can be lost when
// it straddles the near clipping plane (especially in software WebGL).
// The unit spacing, origin, plane and extent remain the same as GridHelper.
const segmentLength = 4

// Blender's perspective overlay attenuates grazing angles: close to the
// horizon, crowded grid lines should dissolve rather than form bright stripes.
// Evaluate on fragments, not segment endpoints, so adjacent segments keep
// exactly the same fade at their shared world position.
function perspectiveGridMaterial() {
  // Use standard source-alpha blending without moving this background aid
  // to Three's later transparent render list. This preserves the old grid
  // ordering against opaque coplanar meshes and the orthographic alpha=1.
  const material = new LineBasicMaterial({vertexColors:true, blending:CustomBlending, blendSrcAlpha:OneFactor, depthWrite:false})
  material.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `
      #include <common>
      varying vec3 gridEyePosition;
      varying vec3 gridEyeNormal;
    `).replace('#include <project_vertex>', `
      #include <project_vertex>
      gridEyePosition = (modelViewMatrix * vec4(position, 1.0)).xyz;
      gridEyeNormal = normalize(mat3(modelViewMatrix) * vec3(0.0, 1.0, 0.0));
    `)
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `
      #include <common>
      varying vec3 gridEyePosition;
      varying vec3 gridEyeNormal;
    `).replace('#include <color_fragment>', `
      #include <color_fragment>
      if (!isOrthographic) {
        float grazing = 1.0 - clamp(abs(dot(normalize(gridEyePosition),
                                         normalize(gridEyeNormal))), 0.0, 1.0);
        diffuseColor.a *= 1.0 - grazing * grazing * grazing * grazing;
      }
    `)
  }
  material.customProgramCacheKey = () => 'link_grid_perspective_angle_v1'
  return material
}
export const VIEWPORT_GRID_UNIT = 1
export function viewportGrid(half = 100, unit = VIEWPORT_GRID_UNIT) {
  const positions = [], colors = []
  const minor = new Color(0x414141), major = new Color(0x555555)
  for (let k = -half; k <= half; k += unit) {
    if (k === 0) continue // The separately coloured axis passes through zero.
    const color = k % (10 * unit) === 0 ? major : minor
    for (let s = -half; s < half; s += segmentLength * unit) {
      const t = Math.min(half, s + segmentLength * unit)
      positions.push(k, 0, s, k, 0, t, s, 0, k, t, 0, k)
      for (let i = 0; i < 4; i++) colors.push(color.r, color.g, color.b)
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  return new LineSegments(geometry, perspectiveGridMaterial())
}
export function viewportGridAxis(axis, color, half = 100) {
  const positions = []
  for (let s = -half; s < half; s += segmentLength) {
    const a = [0,0,0], b = [0,0,0]
    a[axis] = s; b[axis] = Math.min(half,s+segmentLength)
    positions.push(...a,...b)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  // As with the regular grid, blend within the background/opaque render
  // list so solid mesh faces cover the axes, including coplanar edges.
  return new LineSegments(geometry, new LineBasicMaterial({
    color, opacity:.85, blending:CustomBlending, blendSrcAlpha:OneFactor,
    depthTest:true, depthWrite:false
  }))
}
