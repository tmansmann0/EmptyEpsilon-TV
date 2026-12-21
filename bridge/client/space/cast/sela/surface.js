import * as T from 'three'

// The orthographic model sheet gives us a convenient unit of length for the
// sculpt. Work in those units, with +y down, until writing GPU positions.
export const mix = T.MathUtils.lerp
export const clamp = x => Math.max(0, Math.min(1, x))
export const sample = (n, fn) => Array.from({ length: n }, (_, i) => fn(i, i / (n - 1)))

// Add a single midpoint only on visible bends. Keep endpoints and landmarks
// for the seam, piping, fasteners and lining exactly coincident.
export function soften(path, first, last) {
  const spline = new T.CatmullRomCurve3(path.map(p => new T.Vector3(...p)))
  return path.flatMap((p,i) => i>=first && i<=last
    ? [p,spline.getPoint((i+.5)/(path.length-1)).toArray()] : [p])
}

// Remove the facet slope along a rounded strip only. Changes of slope
// across the strip still catch the light on piping and turned-back edges.
export const curveVertex = `
  attribute vec3 along;
  varying vec3 acrossView;
  void bend() { acrossView = mat3(modelViewMatrix) * along; }
`
export const curveFragment = `
  varying vec3 acrossView;
  vec3 stripNormal(vec3 p) {
    vec3 n = normalize(cross(dFdx(p),dFdy(p)));
    float lean = dot(n,acrossView) / max(.001,dot(acrossView,acrossView));
    return normalize(n - .98 * lean * acrossView);
  }
`

export function joint(parent, name, x, y, z) {
  const bone = new T.Group()
  bone.name = name
  bone.position.set(x, -y, z)
  const body = new T.Group()
  body.position.set(-x, y, -z)
  parent.add(bone)
  bone.add(body)
  return { bone, body }
}

// Indexed strips can be open (lids, folds) or loop around a section (neck,
// braid). A vertex may carry a muscle or joint weight function in slot 6.
export class Surface {
  points = []
  faces = []

  curved(rows, loop = false) {
    for (const row of rows) {
      const step = (a,b) => new T.Vector3(b[0]-a[0],a[1]-b[1],b[2]-a[2]).normalize()
      row.forEach((p,i) => {
        const prev = row[i-1] || (loop ? row.at(-1) : p)
        const next = row[i+1] || (loop ? row[0] : p)
        const tangent = step(prev,p).add(step(p,next)).normalize()
        // A mirrored neckline meets its opposite half on the centerline.
        if ((prev===p || next===p) && Math.abs(p[0])<.001) tangent.set(Math.sign(tangent.x),0,0)
        p.along = tangent
      })
    }
    return this.patch(rows,loop)
  }

  patch(rows, loop = false) {
    const width = rows[0].length
    for (let i = 0; i < rows.length; i++) {
      const start = this.points.length
      this.points.push(...rows[i])
      if (!i) continue
      for (let j = loop ? 0 : 1; j < width; j++) {
        const a = start + (j + width - 1) % width, b = start + j
        this.faces.push(a - width, a, b - width, b - width, a, b)
      }
    }
    return this
  }

  mount(parent, material, name) {
    const positions = [], coords = [], colors = [], muscles = []
    const color = new T.Color()
    for (const [x, y, z, u = x, v = y, shade = 1, move] of this.points) {
      if (move) muscles.push({ offset: positions.length, x, y, z, move })
      positions.push(x, -y, z)
      coords.push(u / 832, 1 - v / 466)
      if (typeof shade === 'number') colors.push(shade, shade, shade)
      else colors.push(...color.set(shade).toArray())
    }
    const geometry = new T.BufferGeometry()
    const position = new T.Float32BufferAttribute(positions, 3)
    if (muscles.length) position.setUsage(T.DynamicDrawUsage)
    geometry.setAttribute('position', position)
    geometry.setAttribute('uv', new T.Float32BufferAttribute(coords, 2))
    geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    if (material.isShaderMaterial) material.defaultAttributeValues.along = [0,0,0]
    if (this.points.some(p => p.along)) {
      const curve = new T.Int8BufferAttribute(this.points.length*3,3,true)
      this.points.forEach((p,i) => {
        if (p.along) curve.setXYZ(i,p.along.x,p.along.y,p.along.z)
      })
      geometry.setAttribute('along',curve)
    }
    geometry.setIndex(this.faces)
    const mesh = new T.Mesh(geometry, material)
    mesh.name = name
    parent.add(mesh)
    const point = new T.Vector3()
    return pose => {
      if (!muscles.length) return
      for (const { offset, x, y, z, move } of muscles) {
        point.set(x, y, z)
        move(point, pose)
        position.setXYZ(offset / 3, point.x, -point.y, point.z)
      }
      position.needsUpdate = true
    }
  }
}
