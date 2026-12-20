import * as THREE from 'three'

const lamps = {
  port:      0xc1a6db,
  starboard: 0xc1a6db,
  power:     0xffda8a,
  radio:     0x43c6c2,
  alert:     0xff902b,
}

// V runs uphill toward the wall and D measures relief above the casting.
// The ends flare forward slightly. A shallower reverse taper inside the
// lip keeps rows of indicators square when viewed from the bridge.
const rise = .72
const run = Math.sqrt(1 - rise * rise)
function desk(x, v, d) {
  const end = THREE.MathUtils.smoothstep(Math.abs(x), 4.66, 4.96)
  return [x * (1 + (.023 - .056 * end) * v), -3.93 + rise * v + run * d, Math.max(.31, .575 - run * v + rise * d)]
}

function outline([x, v, w, h, radius], inset = 0) {
  const r = radius - inset
  const dx = w / 2 - radius
  const dv = h / 2 - radius
  const points = []
  for (let quarter = 0; quarter < 4; quarter++) {
    const cx = x + (quarter === 0 || quarter === 3 ? dx : -dx)
    const cy = v + (quarter < 2 ? dv : -dv)
    for (let step = 0; step <= 4; step++) {
      const a = (quarter + step / 4) * Math.PI / 2
      points.push(new THREE.Vector2(cx + r * Math.cos(a), cy + r * Math.sin(a)))
    }
  }
  return points
}

export function buildConsole() {
  const group = new THREE.Group()
  group.name = 'Viewscreen indicator desk'
  group.userData.lamps = []
  const batches = new Map()
  function surface(name, roughness, lamp) {
    const material = new THREE.MeshStandardMaterial({ roughness, vertexColors: true })
    material.name = name
    if (lamp) {
      material.userData.lamp = lamp
      material.emissive.setHex(lamps[lamp])
      material.emissiveIntensity = lamp === 'alert' ? .55 : .48
    }
    const batch = { material, positions: [], colors: [], indices: [] }
    batches.set(name, batch)
    return batch
  }
  const enamel = surface('Warm grey enamel', .81)
  const resin = surface('Bakelite', .71)
  const lens = {}
  for (const key of Object.keys(lamps)) lens[key] = surface(key, .54, key)

  // Sections specify depth, inset and the fraction of light reaching a
  // surface. The same tool cuts inward for a well or out for a rounded rim.
  function mold(batch, hex, shape, sections, project = desk, holes = []) {
    const { positions, colors, indices } = batch
    const color = new THREE.Color(hex)
    function vertex(point, d, shade) {
      positions.push(...project(point.x, point.y, d))
      colors.push(shade * color.r, shade * color.g, shade * color.b)
    }
    for (let row = 0; row < sections.length; row++) {
      const [d, inset, shade = 1] = sections[row]
      const ring = outline(shape, inset)
      const n = ring.length
      const offset = positions.length / 3
      for (let i = 0; i < n; i++) {
        vertex(ring[i], d, shade)
        if (row) {
          const a = offset + i - n
          const b = offset + (i + 1) % n - n
          indices.push(a, b, a + n, b, b + n, a + n)
        }
      }
      if (row !== sections.length - 1 || !holes) continue
      if (holes.length) {
        const contours = holes.map(hole => outline(hole))
        for (const loop of contours) for (const p of loop) vertex(p, d, shade)
        for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(ring, contours)) {
          indices.push(offset + a, offset + b, offset + c)
        }
      } else {
        const center = positions.length / 3
        vertex(new THREE.Vector2(shape[0], shape[1]), d, shade)
        for (let i = 0; i < n; i++) indices.push(center, offset + i, offset + (i + 1) % n)
      }
    }
  }

  const wells = [
    [-3.335, .012, 2.595, .52, .084],
    [0, .022, 3.14, .558, .085],
    [3.335, .012, 2.595, .52, .084],
  ]
  const wall = (x, y, z) => [x, y, z]
  mold(enamel, 0x968c82, [0, -4.433, 10.15, .562, .132], [
    [.31, .069, .44], [.56, 0, .58], [.707, .01, .71], [.741, .042, .8],
  ], wall)
  mold(enamel, 0xb0a598, [0, 0, 10.29, .766, .167], [
    [-.128, .069, .45], [-.119, .031, .54], [-.091, .008, .7],
    [-.066, 0, .83], [-.032, .003, .93], [-.011, .016, 1.03], [0, .039],
  ], desk, wells)
  for (const shape of wells) {
    mold(enamel, 0xb0a598, shape, [
      [0, 0], [-.002, .009, 1.09], [-.008, .015, .96], [-.017, .018, .68],
    ], desk, null)
    mold(resin, 0x272427, shape, [
      [-.017, .018, .3], [-.025, .02, .36], [-.035, .026, .48],
      [-.04, .049, .82], [-.04, .075],
    ])
  }

  // Shallow diffusers behind the smoked faceplate, in twin ranks at the
  // ends and a spare row of small amber and aqua status bulbs in the middle.
  function indicator(x, v, w, h, lamp, radius = .012) {
    const color = lamps[lamp]
    mold(resin, 0x141215, [x, v, w + .022, h + .022, radius + .01], [
      [-.04, 0, .58], [-.033, .007, .85],
    ])
    mold(lens[lamp], color, [x, v, w, h, radius], [
      [-.034, 0, .06], [-.027, .003, .13], [-.025, .008, .17],
    ])
    const [u, y, z] = desk(x, v, -.025)
    group.userData.lamps.push({ x: u, y, z, w, h, lamp, color })
  }
  for (const v of [.068, -.058]) {
    indicator(-3.98, v, .59, .092, 'power')
    indicator(2.65, v, .298, .092, 'power')
  }
  indicator(-3.417, .073, .222, .104, 'port')
  indicator(-3.155, .073, .222, .104, 'port')
  indicator(-2.593, .073, .497, .137, 'power')
  indicator(3.536, .031, .51, .151, 'starboard')
  indicator(4.052, .031, .368, .151, 'power')
  for (const x of [-.61, 0, .61]) indicator(x, -.034, .202, .09, x ? 'alert' : 'radio', .032)

  for (const [name, { positions, colors, indices, material }] of batches) {
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
    if (material === enamel.material) {
      const uv = []
      for (let i = 0; i < positions.length; i += 3) {
        const z = positions[i + 2]
        uv.push((positions[i] + z * .72) * .68, (positions[i + 1] - z * .7) * .68)
      }
      geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
    }
    geometry.setIndex(indices)
    geometry.computeVertexNormals()
    const mesh = new THREE.Mesh(geometry, material)
    mesh.name = name
    group.add(mesh)
  }
  return group
}
