import * as T from 'three'

// Model in the portrait's coordinates. Dimensions, including depth, are
// in pixels at the call camera's framing. Z = 0 passes through the ears.
// The albedo and painted key light come from the approved closed-mouth pose.
const sides = [-1, 1]
const mix = T.MathUtils.lerp
const tau = 2 * Math.PI

function pivot(parent, name, [x, y, z]) {
  const joint = new T.Group()
  joint.name = name
  joint.position.set(x - 416, 233 - y, z)
  const bind = new T.Group()
  bind.position.copy(joint.position).negate()
  parent.add(joint)
  joint.add(bind)
  return { joint, bind }
}

// A point is [x, y, z, u, v, gain]. The optional move function updates a
// shared landmark once, even where several strips meet at the same vertex.
class Surface {
  points = []
  index = new Map()
  triangles = []

  point(p) {
    if (!this.index.has(p)) this.index.set(p, this.points.push(p) - 1)
    return this.index.get(p)
  }

  fan(a, ...ring) {
    for (let i = 1; i < ring.length; i++) {
      this.triangles.push(this.point(a), this.point(ring[i - 1]), this.point(ring[i]))
    }
  }

  strips(...rows) {
    for (let i = 1; i < rows.length; i++) {
      const a = rows[i - 1]
      const b = rows[i]
      for (let j = 1; j < a.length; j++) this.fan(a[j - 1], a[j], b[j], b[j - 1])
    }
  }

  mount(rig, parent, name, material) {
    const geometry = new T.BufferGeometry()
    const xyz = new T.BufferAttribute(new Float32Array(3 * this.points.length), 3)
    const uv = []
    const colors = []
    const controls = []
    this.points.forEach((p, i) => {
      const [x, y, z, u = x, v = y, gain = 1] = p
      xyz.setXYZ(i, x - 416, 233 - y, z)
      uv.push(u / 832, 1 - v / 466)
      if (p.color) colors.push(...p.color)
      else colors.push(gain, gain, gain)
      if (p.move) controls.push([i, p])
    })
    geometry.setAttribute('position', xyz)
    geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    geometry.setIndex(this.triangles)
    const mesh = new T.Mesh(geometry, material)
    mesh.name = name
    if (controls.length) {
      xyz.setUsage(T.DynamicDrawUsage)
      mesh.frustumCulled = false
      rig.update.push(pose => {
        for (const [i, p] of controls) {
          p.move(pose)
          xyz.setXYZ(i, p[0] - 416, 233 - p[1], p[2])
        }
        xyz.needsUpdate = true
      })
    }
    parent.add(mesh)
    return mesh
  }
}

function pigment(x, y, z, hex, gain = 1) {
  const p = [x, y, z]
  p.color = new T.Color(hex).multiplyScalar(gain).toArray()
  return p
}

// UV seams use duplicate vertices. A split vertex must still follow
// the same joint deformation as its mate.
function seam(p, q) {
  p.move = () => {
    p[0] = q[0]
    p[1] = q[1]
    p[2] = q[2]
  }
  return p
}

// Retain the painted facets at rest. The change in the normal relative to
// the bridge lamps brings out the cheek planes and the edges of the fins
// when Voss turns. Using triangle normals keeps the low-poly silhouette.
function skin(texture) {
  return new T.ShaderMaterial({
    uniforms: { portrait: { value: texture } },
    vertexColors: true,
    side: T.DoubleSide,
    vertexShader: `
      varying vec3 local, view, gain;
      varying vec2 st;
      void main() {
        local = position;
        view = (modelViewMatrix * vec4(position, 1.)).xyz;
        gain = color;
        st = uv;
        gl_Position = projectionMatrix * vec4(view, 1.);
      }`,
    fragmentShader: `
      uniform sampler2D portrait;
      varying vec3 local, view, gain;
      varying vec2 st;
      vec3 facet(vec3 pos) {
        return normalize(cross(dFdx(pos), dFdy(pos)));
      }
      void main() {
        vec3 a = facet(local), b = facet(view);
        float key = dot(b - a, vec3(-.52, .65, .4));
        float edge = max(0., pow(1. - abs(b.z), 3.) - pow(1. - abs(a.z), 3.));
        vec3 light = vec3(1. + .68 * key) + edge * vec3(.45, .34, .27);
        gl_FragColor = vec4(texture2D(portrait, st).rgb * gain * light, 1.);
        #include <colorspace_fragment>
      }`,
  })
}

// The eyelids ride over a globe. The orbital planes slope back toward
// the temples. Each globe has its own gaze joint and concentric rings for
// pupil, iris, amber sclera and the shadow underneath the brow.
const radius = 23.5
function eye(rig, head, side, face, upper, lower) {
  const cx = side < 0 ? 366 : 466
  const cy = side < 0 ? 162 : 163
  const cz = 88
  const orbit = new T.Group()
  orbit.matrixAutoUpdate = false
  orbit.matrix.makeShear(0, -side * .27, 0, 0, 0, 0)
  orbit.matrix.setPosition(cx - 416, 233 - cy, cz)
  head.add(orbit)

  const sphere = new Surface()
  const rings = [
    [0, 0x211419], [.1, 0x1a1018], [.13, 0x321917], [.18, 0x693716],
    [.22, 0x9c5f21], [.26, 0x8f521c], [.31, 0xb36e25], [.48, 0xc8852c],
    [.72, 0xa46325], [.9, 0x572709], [1.1, 0x261314], [1.5, 0x1d1120],
    [2.0, 0x100f19], [2.5, 0x100f19], [Math.PI, 0x100f19],
  ].map(([angle, hex]) => Array.from({ length: 33 }, (_, i) => {
    const r = Math.sin(angle) * radius
    const dx = r * Math.cos(i * tau / 32)
    const dy = r * Math.sin(i * tau / 32)
    const shade = T.MathUtils.clamp(.33 + .09 * dy, .18, 1)
    return pigment(416 + dx, 233 + dy, radius * Math.cos(angle), hex, shade)
  }))
  sphere.strips(...rings)
  const globe = sphere.mount(rig, orbit, 'Amber globe', rig.paint)
  const glint = new Surface()
  glint.fan(pigment(419, 233.7, 23.58, 0xffc274, .64),
    pigment(418, 232.9, 23.58, 0xe8b173, .21),
    pigment(419.4, 232.5, 23.58, 0xe8b173, .35),
    pigment(419.7, 234.4, 23.58, 0xe8b173, .33),
    pigment(418.7, 234.9, 23.58, 0xe8b173, .28),
    pigment(418, 232.9, 23.58, 0xe8b173, .21))
  glint.mount(rig, globe, 'Corneal reflection', rig.paint)
  rig.update.push(p => {
    globe.rotation.set(-p.gazeY * .21 - .033, p.gazeX * .32 - side * .052, 0, 'YXZ')
  })

  const x = side < 0 ? [383, 379, 375, 370, 366, 361, 357, 353, 349]
    : [451, 455, 459, 463, 467, 471, 475, 479, 482]
  const top = side < 0 ? [166, 164, 162.5, 160.5, 159, 157.6, 156.9, 156.7, 157.5]
    : [166.5, 164.2, 162.6, 160.8, 159.6, 158.3, 157.8, 157.8, 158.1]
  const bottom = side < 0 ? [166, 167, 168, 168.4, 168.2, 167, 165.1, 162.4, 157.5]
    : [166.5, 168, 169, 169.2, 168.9, 167.7, 165.9, 163.4, 158.1]

  // Two lid margins meet at exactly the same curve at full closure.
  function edge(isTop, fold) {
    return x.map((px, i) => {
      const w = Math.sin(Math.PI * i / 8)
      const py = isTop ? top[i] : bottom[i]
      const offset = isTop ? -1 : 1
      const p = [px, py, 0, px, py + offset * (fold ? 3.2 : 1.5), fold ? 1 : .53]
      p.move = pose => {
        const open = isTop ? 5.5 * pose.browRaise - 2.7 * pose.browFurrow - 2.6 * pose.squint
          : -2.5 * pose.squint - 1.4 * pose.smile
        const follow = pose.gazeY * (isTop ? 1.7 : .8)
        const y = py + w * ((isTop ? -open : open) - follow)
        const closed = mix(top[i], bottom[i], .68)
        p[1] = mix(y, closed, pose.blink) + (fold ? offset * 2.4 * w : 0)
        const dx = px - cx
        const dy = p[1] - cy
        p[2] = cz + Math.sqrt(radius ** 2 - dx * dx - dy * dy) - side * dx * .27 + (fold ? 2.6 : 1)
      }
      return p
    })
  }
  face.strips(upper, edge(true, true), edge(true, false))
  face.strips(lower, edge(false, true), edge(false, false))
}

// The mandible rotates about the hinge below the ear. Weight it down
// toward the throat so the jaw blends into the fixed skull.
const hinge = [416, 199, 8]
function mandible([x, y, z], weight = 1) {
  const point = [x, y, z]
  point.move = p => {
    const a = .238 * p.jaw * weight
    point[1] = hinge[1] + (y - hinge[1]) * Math.cos(a) + (z - hinge[2]) * Math.sin(a)
    point[2] = hinge[2] + (z - hinge[2]) * Math.cos(a) - (y - hinge[1]) * Math.sin(a)
  }
  return point
}

function mouth(face, side, muzzle, chin) {
  const line = [249, 249, 249, 249.2, 249.6, 250.5, 252.3, 254.5, 257]
  const upper = [242.5, 241.4, 241, 241.6, 243, 245.7, 249, 252.6, 257]
  const lower = [263, 263, 262.6, 262, 261.4, 260.5, 259.5, 258.5, 257]
  const roll = [254.5, 254.5, 254.5, 254.8, 255, 255.5, 256, 256.5, 257]
  const rows = [upper, line, line, roll, lower].map((row, layer) => row.map((y, i) => {
    const t = i / 8
    const x = 416 + side * 50 * t
    const z = mix([128, 131, 131, 133, 126][layer], 106, t * t)
    const point = [x, y, z, x, y, [1, 1, .74, 1.27, .91][layer]]
    const center = 1 - t ** 2.9
    const bottom = layer >= 2
    point.move = p => {
      const width = 50 - 8 * p.jaw - 15 * p.round + 2 * p.wide + 5 * p.smile
      const lift = (8 * p.jaw + 6 * p.frown - 14 * p.smile) * t * t
      const a = p.jaw * .238
      const drop = (z - hinge[2]) * Math.sin(a) + (y - hinge[1]) * (Math.cos(a) - 1)
      const back = (z - hinge[2]) * (Math.cos(a) - 1) - (y - hinge[1]) * Math.sin(a)
      const open = Math.min(1, p.jaw * 4)
      const raise = (3 * p.jaw + 6 * p.teeth * open) * (1 - .85 * p.round)
      point[0] = 416 + side * t * width
      point[1] = y + lift + 4 * p.wide * open + center * (bottom ? drop : -raise)
      point[2] = z + (bottom ? back * center : 0) + (8 * p.round - 2 * p.wide) * (1 - .5 * t)
    }
    return point
  }))

  // Twin loops around the mouth join at the corners.
  function join(pair, lip) {
    for (let i = 0; i < 4; i++) {
      face.fan(lip[2 * i + 1], lip[2 * i], pair[i], pair[i + 1], lip[2 * i + 2])
    }
  }
  join(muzzle, rows[0])
  face.strips(rows[0], rows[1])
  face.strips(rows[2], rows[3], rows[4])
  join(chin, rows[4])

  // Roll both lips inward and close the palate behind the teeth. This
  // moves with the mouth, keeping it sealed even in three-quarter views.
  const lining = new Surface()
  const throat = []
  for (const lip of [rows[1], rows[2]]) {
    const fold = lip.map((q, i) => {
      const p = pigment(0, 0, 0, 0x140f1a)
      p.move = () => {
        p[0] = q[0] - side * i * .08
        p[1] = q[1] + (lip === rows[1] ? -1 : 1) * (1 - i / 8)
        p[2] = q[2] - 5
      }
      return p
    })
    const back = lip.map((q, i) => {
      const p = pigment(0, 0, 72, lip === rows[1] ? 0x100c13 : 0x1c1014)
      p.move = () => {
        p[0] = mix(416, q[0], .87)
        p[1] = q[1] + (lip === rows[1] ? -4 : 4) * (1 - i / 8)
      }
      return p
    })
    throat.push(back)
    lining.strips(lip.map(q => seam(pigment(...q.slice(0, 3), 0x221928), q)), fold, back)
  }
  lining.strips(...throat)
  return { corner: rows[0].at(-1), lining }
}

// Sweep the temple and jaw contour around the back of the cranium, then
// inward under the chin. UVs on the hidden side sample clean skin.
function occiput(face, side, perimeter) {
  const rows = perimeter.map(([x, y, z], i) => {
    // Inset the UV from the outline. The first texels beyond the head
    // belong to the fins, which turn independently of the temporal plate.
    if (i > 0 && i < perimeter.length - 3) {
      perimeter[i][3] = x - side * 2.5
      perimeter[i][4] = y + (y < 100 ? 2.5 : y > 250 ? -2.5 : 0)
    }
    const low = Math.max(0, y - 225)
    const backY = y - .78 * low
    const depth = Math.min(1, Math.sqrt(Math.max(0, (y - 22) / 108)))
    const rear = -122 * depth + .58 * low
    const u = side < 0 ? 356 : 457
    const v = 94 + y * .1
    const edge = seam([x, y, z, u, v, .53], perimeter[i])
    return [edge, ...[.2, .46, .74, 1].map(t => {
      const angle = t * Math.PI / 2
      const px = mix(x, 414, 1 - Math.cos(angle))
      const py = mix(y, backY, t)
      const pz = mix(z, rear, Math.sin(angle))
      const p = mandible([px, py, pz], (1 - t) * low / 90)
      p[3] = u - side * (t * 18)
      p[4] = v
      p[5] = .53 - .42 * t
      return p
    })]
  })
  face.strips(...rows)
}

function skull(rig, head) {
  const face = new Surface()
  const linings = []
  for (const side of sides) {
    const p = (left, right, y, z, dy = 0) => side < 0 ? [left, y, z] : [right, y + dy, z]
    const brow = (point, w = 1) => {
      const [x, y, z] = point
      const t = Math.abs(x - 416) / 96
      point.move = pose => {
        const lift = (pose.browBias || 0) * side * Math.min(1, Math.abs(point[0] - 416) / 28)
        point[1] = y + w * ((-10 + 6 * t) * pose.browRaise + (5 - 9 * t) * pose.browFurrow + 1.7 * pose.squint - lift * 4.2)
        point[2] = z + w * (3 * pose.browFurrow + 1.5 * pose.browRaise)
      }
      return point
    }
    // The crown narrows to a keel. Paired coordinates retain the subtly
    // different pitch of the scarred brow and the opposite temple.
    const apex = [414, 22, 0]
    const browTop = [
      brow([416, 164, 127], .55), brow(p(407, 430, 164, 129)),
      brow(p(400, 436, 157, 132)), brow(p(392, 444, 154, 131)),
      brow(p(383, 453, 151, 129)), brow(p(367, 467, 147, 122, 2)),
      brow(p(353, 483, 143, 111, 2)), brow(p(334, 499, 139, 94, 3)),
      brow(p(325, 506, 141, 77, 3), .72), brow(p(315, 514, 143, 57, 3), .55),
      brow(p(305, 520, 144, 23, 5), .2),
    ]
    const forehead = [
      [416, 118, 116], p(407, 425, 111, 114), p(397, 435, 102, 111),
      p(387, 445, 95, 107), p(379, 455, 87, 101), p(367, 466, 80, 91),
      p(347, 483, 74, 66), p(331, 494, 81, 48), p(320, 503, 89, 24),
      p(307, 517, 113, 18), p(300, 524, 127, 8, 6),
    ]
    for (const q of forehead.slice(6, 10)) {
      q[3] = q[0] - side * 3
      q[4] = q[1] + 3
    }
    const dome = [
      [416, 40, 76], p(398, 434, 41, 69), p(386, 447, 40, 48, 4),
      p(367, 464, 54, 35, 3), p(348, 482, 68, 18, 3), p(320, 503, 89, -8),
    ]
    face.fan(apex, ...dome)
    face.fan(forehead[0], ...dome.slice(0, 3), forehead[1])
    face.fan(dome[2], ...forehead.slice(1, 5), dome[3])
    face.fan(dome[3], ...forehead.slice(4, 7), dome[4])
    face.fan(dome[4], ...forehead.slice(6, 9), dome[5])
    face.fan(dome[5], ...forehead.slice(8))
    face.strips(forehead, browTop)

    const inner = browTop[1]
    const outer = brow(p(332, 501, 157, 84, 3), .35)
    const orbitTop = [
      inner, brow(p(393, 442, 165, 122)), brow(p(384, 451, 162, 121)),
      brow(p(377, 457, 159, 120)), brow(p(367, 466, 155, 116, 1)),
      brow(p(358, 476, 153, 111, 1)), brow(p(349, 483, 152, 103, 1)),
      brow(p(340, 493, 154, 95, 2)), outer,
    ]
    const orbitBase = [
      inner, p(396, 439, 175, 122), p(386, 449, 178, 119), p(378, 456, 179, 117, 1),
      p(367, 468, 179, 113, 1), p(357, 478, 176, 108, 2), p(348, 487, 172, 102, 2),
      p(339, 495, 166, 93, 1), outer,
    ]
    eye(rig, head, side, face, orbitTop, orbitBase)
    face.strips(browTop.slice(1, 10), orbitTop)
    const temple = p(302, 522, 179, 20, 6)
    face.fan(outer, browTop[9], browTop[10], temple)
    const bridge = [browTop[0], ...orbitBase, temple]
    const nose = [
      [416, 211, 154], p(408, 428, 211, 151), p(391, 441, 212, 131), p(386, 447, 205, 123),
      p(377, 459, 204, 117), p(364, 471, 205, 112), p(352, 482, 207, 104),
      p(341, 488, 201, 95, 2), p(327, 500, 190, 77, 4), p(314, 512, 184, 54, 4), temple,
    ]
    const base = [
      [416, 226, 124], p(404, 429, 222, 124), p(391, 441, 215, 122), p(381, 452, 216, 117),
      p(370, 462, 220, 112), p(360, 473, 222, 105), p(349, 483, 221, 97),
      p(335, 493, 216, 83), p(323, 505, 207, 66), p(309, 516, 206, 43),
      p(298, 522, 194, 6, 6),
    ]
    const muzzle = [
      [416, 233, 125], p(403, 429, 232, 124), p(392, 440, 232, 122),
      p(378, 454, 233, 116), p(366, 466, 235, 108), p(354, 478, 239, 98),
      p(346, 484, 237, 90), p(338, 490, 231, 80), p(331, 497, 224, 65),
      p(325, 502, 218, 49), p(318, 507, 219, 9, 2),
    ]
    face.strips(bridge, nose, base, muzzle)
    const chin = [
      [416, 276, 115], p(403, 429, 276, 114), p(391, 441, 275, 111),
      p(378, 454, 273, 107), p(367, 465, 271, 100), p(358, 473, 272, 94),
      p(349, 481, 274, 85), p(342, 488, 276, 74), p(335, 493, 275, 58),
      p(326, 501, 269, 41), p(319, 507, 263, 8, 1),
    ].map((q, i) => mandible(q, Math.min(1, (11 - i) / 5)))
    const { corner, lining } = mouth(face, side, muzzle, chin)
    linings.push(lining)
    const cheek = [
      corner, p(354, 478, 253, 96), p(346, 486, 251, 89), p(337, 493, 248, 78),
      p(331, 498, 245, 66), p(324, 503, 242, 45), p(319, 506, 243, 8),
    ]
    face.strips(muzzle.slice(4), cheek, chin.slice(4))
    const chinFront = [
      [416, 294, 119], p(401, 431, 294, 118), p(391, 441, 295, 115),
      p(380, 452, 294, 110), p(370, 462, 293, 101), p(355, 478, 290, 80),
    ].map(q => mandible(q))
    const point = [[416, 315, 101], p(399, 433, 314, 99), p(386, 450, 312, 94)].map(q => mandible(q))
    face.strips(chin.slice(0, 6), chinFront)
    face.fan(chinFront[5], ...chin.slice(5))
    face.strips(chinFront.slice(0, 3), point)
    face.fan(point[2], ...chinFront.slice(2))
    occiput(face, side, [apex, ...dome.slice(2), forehead[10], browTop[10], temple,
      base[10], muzzle[10], cheek[6], chin[10], chinFront[5], ...point.reverse()])
  }
  face.mount(rig, head, 'Cranium, brow ridges, nasal plates and hinged jaw', rig.skin)
  for (const lining of linings) lining.mount(rig, head, 'Inner lip', rig.paint)

  const keel = new Surface()
  const high = [414, -4, 10, 414, 1]
  const peak = [418, 31, 103]
  const tip = [419, 123, 117]
  const nape = [414, 61, -89, 403, 38, .66]
  for (const [a, b] of [
    [[383, 20, 6, 386, 23], [386, 41, 67, 390, 43]],
    [[446, 25, 6, 442, 28], [449, 45, 67, 445, 47]],
  ]) {
    keel.fan(peak, high, a, b, tip)
    keel.fan(nape, high, a, b, tip)
  }
  keel.mount(rig, head, 'Cranial crest', rig.skin)
}

function palate(rig, head) {
  const jaw = pivot(head, 'Jaw hinge', hinge)
  const tongue = new Surface()
  tongue.strips(...[[256, 65, 0x170f12], [247, 77, 0x201415], [252, 91, 0x321c18], [259, 99, 0x3a201a]]
    .map(([y, z, hex]) => [-32, -22, -12, 0, 12, 22, 32].map(x =>
      pigment(416 + x, y + x * x * .006, z - x * x * .007, hex, 1 - Math.abs(x) / 40))))
  tongue.mount(rig, jaw.bind, 'Tongue', rig.paint)

  function arch(upper) {
    const row = new Surface()
    const edges = [0, 12, 22, 31, 39, 46]
    const rim = upper ? 250 : 251.5
    const sign = upper ? -1 : 1
    for (const s of sides) {
      for (let i = 1; i < edges.length; i++) {
        const a = edges[i - 1]
        const b = edges[i]
        const column = (x, shading) => {
          const z = (upper ? 117 : 111) - .013 * x * x
          const y = rim + sign * .002 * x * x
          const gain = (1 - .85 * (x / 48) ** 1.4) * shading
          return [[15, -5, 0x302027], [7, -1, 0x51393d], [.9, 0, 0x99848b],
            [0, -2, 0x856f73], [1, -7, 0x29181d], [14, -8, 0x26181b]].map(([h, d, tint]) =>
            pigment(416 + s * x, y + sign * h, z + d, tint, gain * (upper ? 1 : .73)))
        }
        row.strips(column(a, .43), column(a + .9, 1), column(b - .9, 1), column(b, .37))
      }
    }
    return row.mount(rig, upper ? head : jaw.bind, upper ? 'Upper teeth' : 'Lower teeth', rig.paint)
  }
  const upper = arch(true)
  const lower = arch(false)
  rig.update.push(p => {
    jaw.joint.rotation.x = p.jaw * .238
    upper.position.y = 8 - 14 * p.teeth + 6 * p.jaw + 2 * p.round
    lower.position.y = 2 * p.teeth - 2 - 5 * p.round - 2 * p.wide
  })
}

// Each ray is a separate tapered, swept blade, folded along a raised spar.
// The lower pair tuck behind the one above, like the louvers of a vent.
const gills = [
  [
    [[318, 119, 157, 201], [300, 127, 179, 199], [280, 132, 166, 184], [255, 132, 154, 170], [218, 151, 161, 166], [188, 167, 167, 167]],
    [[317, 155, 203, 231], [301, 163, 211, 223], [277, 163, 209, 216], [255, 170, 197, 206], [228, 185, 198, 203], [202, 202, 202, 202]],
    [[328, 195, 236, 254], [313, 212, 235, 248], [300, 203, 229, 241], [263, 207, 224, 230], [242, 218, 226, 229], [222, 228, 228, 228]],
  ],
  [
    [[504, 123, 158, 206], [524, 133, 183, 203], [543, 138, 174, 188], [566, 139, 161, 177], [600, 158, 168, 173], [625, 173, 173, 173]],
    [[503, 158, 206, 239], [521, 167, 212, 226], [540, 173, 210, 219], [558, 175, 207, 211], [586, 191, 203, 207], [610, 206, 206, 206]],
    [[496, 192, 230, 253], [511, 214, 236, 246], [522, 203, 227, 241], [557, 210, 226, 231], [573, 218, 226, 230], [590, 230, 230, 230]],
  ],
]

function fins(rig, head) {
  gills.forEach((blades, j) => {
    const side = sides[j]
    blades.forEach((blade, i) => {
      const bone = pivot(head, 'Gill hinge', [side < 0 ? 313 : 510, 160 + i * 34, -12 - i * 18])
      const shape = new Surface()
      const ribs = blade.map(([x, top, crest, base], n) => {
        const t = n / (blade.length - 1)
        const z = -10 - i * 18 - 44 * t * t
        const h = Math.min(1, (base - top) / 44)
        const u = side < 0 ? Math.min(x, [296, 290, 310][i]) : Math.max(x, [530, 538, 515][i])
        const back = side < 0 ? 284 : 544
        // The roots can spread past the original silhouette. Anchor
        // those texels to the copper of the adjoining blade instead.
        const inner = n < 2
        const v0 = inner ? [137, 194, 220][i] : n === 2 ? [top, 188, 230][i] : top + .65 * h
        const v1 = inner ? [176, 209, 234][i] : crest
        const v2 = inner ? [191, 223, 243][i] : base - 1.6 * h
        const shade = inner ? .32 + .3 * n : 1
        const a = [x, top, z - 2 * h, u, v0, shade]
        const b = [x, crest, z + 21 * h, u, v1, shade]
        const c = [x, base, z - 6 * h, u, v2, shade]
        const d = [x, (top + base) / 2, z - 17 * h, back, 151, .43]
        return [a, b, c, d, a]
      })
      shape.strips(...ribs)
      shape.mount(rig, bone.bind, 'Gill ray ' + (i + 1), rig.skin)
      rig.update.push(p => {
        const flare = p.flare * .89 + p.energy * .11
        bone.joint.rotation.z = side * [.19, .045, -.13][i] * flare
        bone.joint.rotation.y = -side * (.22 - .045 * i) * flare
      })
    })
  })
}

// A continuous set behind the actor. The side spars stand proud of the
// inset viewport, with two amber running lights and a raised forward sill.
// This material has its own clean bridge UV sheet, independent of Voss.
function bridge(rig, root, background) {
  const set = new Surface()
  const rows = [
    // Y, outer edge of spar, spar lip, viewport edge, depth
    [0, 113, 210, 215, -460],
    [22, 104, 198, 215, -460],
    [67, 87, 175, 188, -640],
    [149, 53, 131, 146, -640],
    [164, 46, 124, 141, -520],
    [184, 41, 116, 140, -514],
    [217, 30, 101, 144, -514],
    [251, 17, 86, 149, -514],
    [276, 2, 77, 154, -514],
    [290, 0, 70, 155, -541],
    [305, 0, 66, 149, -429],
    [345, 0, 52, 148, -429],
  ]
  set.strips(...rows.map(([y, beam, lip, edge, depth]) => {
    const side = [[0, y, -360], [beam, y, -352], [lip, y, -347], [edge, y, depth]]
    return side.concat(side.map(([x, y, z]) => [832 - x, y, z]).reverse())
  }))
  for (const s of sides) {
    const lamp = [[0, 0], [78, 0], [87, 1], [91, 5], [92, 8]]
    set.strips(...lamp.map(([x, v]) => [183, 193 + v, 209 - v, 221]
      .map((y, i) => [s < 0 ? x : 832 - x, y, i === 1 || i === 2 ? -306 : -326])))
  }
  const rail = [[0, 344], [117, 339], [244, 337], [588, 337], [715, 339], [832, 344]]
  set.strips(...[[-276, 0], [-252, 5], [-252, 39], [-270, 42], [-283, 136]]
    .map(([z, offset]) => rail.map(([x, y]) => [x, y + offset, z])))
  set.mount(rig, root, 'Bridge, viewport and running lights',
    new T.MeshBasicMaterial({ map: background, side: T.DoubleSide }))
}

function uniform(rig, root) {
  const neck = new Surface()
  const coat = new Surface()
  const collar = new Surface()
  for (const side of sides) {
    const x = (l, r) => side < 0 ? l : r
    const throat = [
      [414, -89, 300], [x(349, 483), -66, 302], [x(319, 506), -8, 274],
      [x(325, 500), 24, 278], [x(352, 479), 42, 302], [x(385, 449), 55, 319], [417, 61, 321],
    ]
    neck.strips(...[213, 259, 294, 325, 367].map(y => throat.map(([u, z, start], i) => {
      const px = y < 254 ? mix(414, u, .87) : u
      const v = Math.max(start, y)
      return [px, y, z, i < 2 ? 326 : u, i < 2 ? 287 : v, y < start ? .8 : 1]
    })))
    const rim = [
      [412, 233, -117], [x(319, 505), 246, -91], [x(260, 557), x(263, 268), -18],
      [x(263, 553), 275, 18], [x(282, 535), 287, 53], [x(320, 501), 307, 93],
      [x(355, 472), 324, 116], [x(390, 459), 339, 127], [x(405, 444), 348, 132], [424, 350, 133],
    ]
    const crown = rim.map(([u, y, z], i) => {
      if (i === 0) return [u, y, z, 284, 271]
      if (i === 1) return [u, y, z, u, 250]
      if (i < 4) return [u - side * 11, y - 1, z - 7]
      return [u - side * (i === 9 ? 0 : 1), y - 11, z - 7]
    })
    const inside = crown.map(([u, y, z], i) => [u, y + (i < 3 ? 95 : 8), z - 9, x(295, 524), 276])
    const hem = [
      [412, 329, -119], [x(313, 506), 329, -100], [x(254, 562), 332, -20],
      [x(261, 556), 350, 21], [x(290, 534), 365, 59], [x(337, 498), 387, 97],
      [x(377, 463), 399, 117], [x(405, 445), 416, 132], [x(418, 432), 421, 136], [424, 423, 138],
    ]
    collar.strips(inside, crown, rim, hem)
  }
  neck.mount(rig, root, 'Neck', rig.map)
  collar.mount(rig, root, 'Standing collar and gold piping', rig.map)

  const yoke = [[-5, 465], [36, 387], [137, 365], [165, 358], [240, 339],
    [258, 330], [415, 356], [558, 329], [596, 337], [685, 360], [765, 385], [844, 468]]
  const seam = [[-8, 472, 6], [57, 418, 59], [157, 394, 71], [176, 391, 74], [251, 376, 77],
    [309, 400, 88], [410, 437, 116], [555, 351, 78], [594, 364, 73], [681, 391, 68], [757, 424, 57], [858, 488, 5]]
  coat.strips(yoke.map(([x, y]) => [x, y, -168]), yoke.map(([x, y]) => [x, y, -44]), seam,
    seam.map(([x, y, z]) => [x, 505, z + 28]))
  const baldric = [[294, 456, 160], [352, 436, 161], [460, 397, 155], [560, 351, 142], [611, 366, 122]]
  coat.strips(baldric.map(([x, y, z]) => [x, y, z - 6]), baldric,
    baldric.map(([x, y, z]) => [x - 4, y + 9, z + 6]), baldric.map(([x, y, z]) => [x - 43, y + 131, z - 1]))
  coat.mount(rig, root, 'Officer’s coat and crossbelt', rig.map)

  const armor = new Surface()
  const ridge = [[605, 326, 64], [689, 347, 51], [725, 354, 37], [755, 359, 18], [774, 366, 4]]
  const plate = [[559, 430, 179], [621, 422, 185], [692, 440, 174], [715, 403, 114], [774, 366, 4]]
  const lip = plate.map(([x, y, z]) => [x - 1, y + 7, z - 13])
  armor.strips(ridge.map(([x, y, z]) => [x, y, -113]), ridge,
    ridge.map(([x, y, z], i) => [x - 3, y + 8, z + 17]), plate, lip,
    lip.map(([x, y, z]) => [x - 39, y + 64, z - 8]))
  armor.strips(plate.slice(2), [[721, 481, 160], [768, 490, 113], [846, 492, 1]])
  armor.fan(lip[2], plate[2], [721, 481, 160], [651, 504, 149])
  armor.mount(rig, root, 'Gilt pauldron', rig.map)

  const badge = new Surface()
  badge.strips(...[[31, 27, 152], [31, 26, 168], [29, 23, 172], [23, 19, 175], [19, 15, 172], [0, 0, 177]]
    .map(([rx, ry, z]) => Array.from({ length: 25 }, (_, i) => {
      const a = i * tau / 24
      return [523 + rx * Math.cos(a), 413 + ry * Math.sin(a), z - 6 * Math.cos(a)]
    })))
  badge.mount(rig, root, 'Command seal', rig.map)
}

export function createVoss({ texture, background }) {
  const root = new T.Group()
  root.name = 'Marshal Voss'
  const set = new T.Group()
  const actor = new T.Group()
  set.name = 'Set'
  actor.name = 'Actor'
  root.add(set, actor)
  const rig = {
    map: new T.MeshBasicMaterial({ map: texture, side: T.DoubleSide, vertexColors: true }),
    paint: new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true }),
    skin: skin(texture),
    update: [],
  }
  bridge(rig, set, background)
  uniform(rig, actor)
  const head = pivot(actor, 'Atlanto-occipital joint', [414, 184, 1])
  fins(rig, head.bind)
  skull(rig, head.bind)
  palate(rig, head.bind)
  return {
    root,
    update(pose) {
      head.joint.rotation.set(pose.pitch, pose.yaw, pose.roll, 'YXZ')
      for (const move of rig.update) move(pose)
    },
  }
}
