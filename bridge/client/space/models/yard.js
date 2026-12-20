import * as THREE from 'three'
import { plating } from './plating.js'

// Each finish gets one indexed mesh, including every light, rivet and marking
// that uses it. Pigments live on the vertices so new liveries cost no draws.
const finishes = {
  enamel: { metalness: .19, roughness: .39 },
  metal: { metalness: .54, roughness: .32 },
  glass: { metalness: .36, roughness: .16 },
  light: null,
}

export function paint(hex, finish = 'enamel', intensity = 1) {
  return { finish, rgb: new THREE.Color(hex).multiplyScalar(intensity).toArray() }
}
export const metal = hex => paint(hex, 'metal')
export const glow = (hex, strength = 1.8) => paint(hex, 'light', strength)
export const sides = [-1, 1]
export const tau = 2 * Math.PI
const signedPower = (a, n) => Math.sign(a) * Math.pow(Math.abs(a), n)
const lerp = THREE.MathUtils.lerp

export class Yard {
  layers = new Map()

  // Join consecutive cross sections with shared vertices. Keep the end
  // caps separate so the rims catch a sharp highlight.
  skin(color, rings, close = false, cap = false) {
    const key = color.finish
    if (!this.layers.has(key)) this.layers.set(key, { positions: [], colors: [], indices: [] })
    const { positions, colors, indices } = this.layers.get(key)
    const offset = positions.length / 3
    const n = rings[0].length
    for (let i = 0; i < rings.length; i++) {
      const ring = rings[i]
      for (let j = 0; j < n; j++) {
        const p = ring[j]
        positions.push(p[0], p[1], p[2])
        colors.push(...color.rgb)
        if (i && (j || close)) {
          const a = offset + (i - 1) * n + (j + n - 1) % n
          const b = offset + (i - 1) * n + j
          indices.push(a, a + n, b, b, a + n, b + n)
        }
      }
    }
    if (cap) {
      for (const ring of [rings[0], [...rings.at(-1)].reverse()]) {
        const base = positions.length / 3
        for (const p of ring) {
          positions.push(p[0], p[1], p[2])
          colors.push(...color.rgb)
        }
        for (let j = 1; j < n - 1; j++) indices.push(base, base + j, base + j + 1)
      }
    }
  }

  // Stations run bow to stern. Each gives longitudinal position, half
  // beam, half height and optional Y/X offsets. Power controls how square
  // the section is, from rounded box (.3) to ellipse (1) to lens (1.6).
  hull(color, rows, power = .65, count = 20, transform) {
    const rings = rows.map(([z, w, h, y = 0, x = 0]) =>
      Array.from({ length: count }, (_, i) => {
        const a = i * tau / count
        const px = x + w * signedPower(Math.sin(a), power)
        const py = y + h * signedPower(Math.cos(a), power)
        return transform ? transform(px, py, z) : [px, py, z]
      }))
    this.skin(color, rings, true, true)
    return new Shell(this, rows.map(row => row[0]), rings)
  }

  // Starboard/port airfoils, with stations measured from the centerline
  // outwards. Beam becomes chord and the last coordinate becomes sweep.
  wing(side, color, rows, power = .8, count = 12) {
    return this.hull(color, rows.map(([x, d, h, y, z]) => [x, d, h, y, -side * z]),
      power, count, (u, v, w) => [side * w, v, -side * u])
  }

  // Carry an elliptical cross section along a bent spine. A reference
  // normal keeps the frame from flipping at an inflection in the curve.
  blade(color, points, profile, normal = [0, 1, 0], count = 20, power = 1) {
    const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)))
    const sizes = new THREE.CatmullRomCurve3(profile.map(p => new THREE.Vector3(...p)), false, 'catmullrom')
    const reference = new THREE.Vector3(...normal)
    const rings = Array.from({ length: count + 1 }, (_, i) => {
      const t = i / count
      const center = curve.getPoint(t)
      const tangent = curve.getTangent(t)
      const { x: width, y: height, z: twist } = sizes.getPoint(t)
      const across = new THREE.Vector3().crossVectors(reference, tangent).normalize()
        .applyAxisAngle(tangent, twist)
      const up = new THREE.Vector3().crossVectors(tangent, across)
      return Array.from({ length: 12 }, (_, j) => {
        const a = j * tau / 12
        return center.clone().addScaledVector(across, width * signedPower(Math.sin(a), power))
          .addScaledVector(up, height * signedPower(Math.cos(a), power)).toArray()
      })
    })
    this.skin(color, rings, true, true)
    return new Shell(this, rings.map((_, i) => i / count), rings)
  }

  rod(color, p, q, radius, endRadius = radius, count = 8) {
    const up = new THREE.Vector3(...q).sub(new THREE.Vector3(...p))
    const rotation = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), up.normalize())
    const rings = [p, q].map(([x, y, z], j) => Array.from({ length: count }, (_, i) => {
      const a = i * tau / count
      const r = j ? endRadius : radius
      const v = new THREE.Vector3(r * Math.sin(a), r * Math.cos(a), 0).applyQuaternion(rotation)
      return [x + v.x, y + v.y, z + v.z]
    }))
    this.skin(color, rings, true, true)
  }

  box(color, x, y, z, w, h, d) {
    const axes = [[w / 2, 0, 0], [0, h / 2, 0], [0, 0, d / 2]]
    for (let i = 0; i < 3; i++) {
      for (const s of sides) {
        this.skin(color, sides.map(t => sides.map(u => [x, y, z].map((v, k) =>
          v + s * axes[i][k] + t * axes[(i + 1) % 3][k] + u * s * axes[(i + 2) % 3][k]))))
      }
    }
  }

  build(name, materials) {
    const group = new THREE.Group()
    group.name = name
    const bounds = new THREE.Box3()
    const point = new THREE.Vector3()
    for (const { positions } of this.layers.values()) {
      for (let i = 0; i < positions.length; i += 3) bounds.expandByPoint(point.fromArray(positions, i))
    }
    const center = bounds.getCenter(new THREE.Vector3())
    const scale = 1 / Math.max(...bounds.getSize(point).toArray())
    for (const [key, data] of this.layers) {
      const geometry = new THREE.BufferGeometry()
      const plated = key === 'enamel' || key === 'metal' || (key === 'glass' && name === 'crown')
      const id = plated ? key + '-plated' : key
      if (!materials.has(id)) {
        const material = finishes[key]
          ? new THREE.MeshStandardMaterial({ vertexColors: true, ...finishes[key] })
          : new THREE.MeshBasicMaterial({ vertexColors: true })
        if (plated) {
          material.map = material.bumpMap = plating()
          material.bumpScale = .011
        }
        materials.set(id, material)
      }
      const uv = plated ? new Float32Array(data.positions.length / 3 * 2) : null
      for (let i = 0, j = 0; i < data.positions.length; i += 3) {
        point.fromArray(data.positions, i)
        if (uv) {
          uv[j++] = point.z / 24
          uv[j++] = (point.x + .8 * point.y) / 24
        }
        point.sub(center).multiplyScalar(scale).toArray(data.positions, i)
      }
      if (uv) geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(data.positions, 3))
      geometry.setAttribute('color', new THREE.Float32BufferAttribute(data.colors, 3))
      geometry.setIndex(data.indices)
      geometry.computeVertexNormals()
      geometry.computeBoundingBox()
      geometry.computeBoundingSphere()
      const mesh = new THREE.Mesh(geometry, materials.get(id))
      mesh.name = name + '-' + key
      group.add(mesh)
    }
    return group
  }
}

// Paint a strip on the actual tessellated surface, independent of hull taper.
// Angles are degrees from the dorsal centerline, clockwise toward +X.
class Shell {
  constructor(yard, stations, rings) {
    this.yard = yard
    this.stations = stations
    this.rings = rings
    this.step = 360 / rings[0].length
  }

  strip(color, from, to, a, b, lift = .012) {
    if (from < this.stations[0] || to > this.stations.at(-1) || from >= to) {
      throw new RangeError('Stripe extends outside shell')
    }
    const [start, end] = a < b ? [a, b] : [b, a]
    const angles = [start]
    for (let i = Math.floor(start / this.step) + 1; i * this.step < end; i++) angles.push(i * this.step)
    angles.push(end)
    const zs = [from, ...this.stations.filter(z => z > from && z < to), to]
    const rows = zs.map(z => {
      const i = Math.max(1, this.stations.findIndex(v => v >= z))
      const f = (z - this.stations[i - 1]) / (this.stations[i] - this.stations[i - 1])
      const course = (ring, angle) => {
        const j = Math.floor(angle / this.step)
        const u = angle / this.step - j
        const first = (j + ring.length) % ring.length
        return ring[first].map((v, k) => lerp(v, ring[(first + 1) % ring.length][k], u))
      }
      return angles.map(angle => {
        const p = course(this.rings[i - 1], angle)
        const q = course(this.rings[i], angle)
        const r = course(this.rings[i - 1], angle + 1)
        const normal = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2])
          .cross(new THREE.Vector3(r[0] - p[0], r[1] - p[1], r[2] - p[2])).normalize()
        return [lerp(p[0], q[0], f) + lift * normal.x, lerp(p[1], q[1], f) + lift * normal.y,
          lerp(p[2], q[2], f) + lift * normal.z]
      })
    })
    this.yard.skin(color, rows)
  }

  pair(color, from, to, a, b, lift) {
    for (const s of sides) this.strip(color, from, to, s * a, s * b, lift)
  }
}
