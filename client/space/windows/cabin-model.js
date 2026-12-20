import * as T from 'three'

const tau = 2 * Math.PI

// Tileable grain. One tiny single-channel texture for all finishes.
export function grain() {
  let seed = 3137
  const bytes = new Uint8Array(256*256)
  for (let i = 0; i < bytes.length; i++) {
    seed = Math.imul(seed, 1664525) + 1013904223
    bytes[i] = seed >>> 24
  }
  const map = new T.DataTexture(bytes, 256, 256, T.RedFormat)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}

// The polished fittings reflect the long overhead strips and a cooler side
// light. Tie their strength to the scene's ambient illumination so that the
// reflections dim with the bus and real alarm lights can wash over them.
export function steel(shader) {
  shader.fragmentShader = shader.fragmentShader.replace('#include <aomap_fragment>', `
    vec3 ambientSteel = reflectedLight.indirectDiffuse;
    #include <aomap_fragment>
    vec2 uv = vViewPosition.xy;
    float grain = texture2D(bumpMap, vBumpMapUv * vec2(.15, 1.25)).r - .5;
    float patina = texture2D(bumpMap, uv * .078).r - .5;
    float stipple = texture2D(bumpMap, uv * .36).r - .5;
    float sand = smoothstep(.32, .49, roughness);
    vec3 r = reflect(vec3(0., 0., -1.), normal);
    r.xy -= uv * .043;
    float y = r.y + .21 * r.x + .18 * abs(r.x) + .043 * grain + .046 * patina;
    float strip = 1. - smoothstep(.065, .22, abs(y - .64));
    float rail = 1. - smoothstep(.025, .16, abs(y + .47));
    float side = 1. - smoothstep(.04, .27, abs(r.x - .54));
    float ceiling = smoothstep(.055, .38, y);
    float bounce = 1. - smoothstep(.05, .25, abs(y + .26 + .5*r.x));
    vec3 room = vec3(.68, .79, 1.) * (.44 + 35. * strip + 8. * side + 6. * ceiling)
              + vec3(1., .77, .58) * (14. * rail + 3.4 * bounce);
    float grit = .23 * patina + (.34 + .58 * sand) * stipple + .49 * grain;
    reflectedLight.indirectSpecular += ambientSteel * room * (1. - .48*sand);
    reflectedLight.indirectDiffuse *= .83 + grit;
    reflectedLight.indirectSpecular *= 1. + grit;
    reflectedLight.directDiffuse *= 1. + grit;
  `)
}

export function paint(shader) {
  shader.fragmentShader = shader.fragmentShader.replace('#include <aomap_fragment>', `
    #include <aomap_fragment>
    float dust = texture2D(bumpMap, vBumpMapUv * .66).r - .5;
    float enamel = texture2D(bumpMap, vBumpMapUv * .083).r - .5;
    float height = clamp(.75 - .083 * vViewPosition.y, .46, 1.);
    float wash = height * (1. + .28 * dust + .08 * enamel);
    reflectedLight.directDiffuse *= wash;
    reflectedLight.indirectDiffuse *= wash;
  `)
}

// Batch by finish across all apertures. Fittings are constructed in units
// of one glass diameter and transformed into place once, at layout time.
export class Batch {
  constructor(name, options, finish) {
    this.name = name
    this.paint = finish === paint
    this.material = new T.MeshStandardMaterial({ vertexColors: true, ...options })
    if (finish) this.material.onBeforeCompile = finish
    this.positions = []
    this.colors = []
    this.uv = []
    this.indices = []
  }
  vertex(frame, x, y, z, tint, shade, u, v) {
    const e = frame.elements
    this.positions.push(
      e[0]*x + e[4]*y + e[8]*z + e[12],
      e[1]*x + e[5]*y + e[9]*z + e[13],
      e[2]*x + e[6]*y + e[10]*z + e[14])
    this.colors.push(tint.r * shade, tint.g * shade, tint.b * shade)
    if (this.paint) {
      const i = this.positions.length - 3
      this.uv.push(this.positions[i]*.8, this.positions[i+1]*.8)
    } else this.uv.push(u, v)
  }
  addTo(group) {
    if (!this.indices.length) return
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(this.positions, 3))
    geometry.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3))
    geometry.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2))
    geometry.setIndex(this.indices)
    geometry.computeVertexNormals()
    const mesh = new T.Mesh(geometry, this.material)
    mesh.name = this.material.name = this.name
    group.add(mesh)
    return mesh
  }
}

export function pose(base, x, y, z, turn = 0, tilt = 0) {
  const offset = new T.Matrix4().makeRotationFromEuler(new T.Euler(tilt, 0, turn, 'ZXY'))
  return offset.setPosition(x, y, z).premultiply(base)
}

// Sweep [offset from opening, height above wall, ambient occlusion] along
// a contour. A zero-radius contour turns the same profile around an axle.
export function sweep(batch, frame, edge, profile, color, cap = false, occlusion = null) {
  const n = edge.length
  const tint = new T.Color(color)
  const first = batch.positions.length / 3
  let u = 0
  for (let i = 0; i < n; i++) {
    const p = edge[i], prev = edge[(i+n-1)%n], next = edge[(i+1)%n]
    const t = p.clone().sub(prev).normalize().add(next.clone().sub(p).normalize()).normalize()
    if (i) u += p.distanceTo(prev)
    for (let j = 0; j < profile.length; j++) {
      const [r, z, ao = 1] = profile[j]
      const x = p.x + r*t.y, y = p.y - r*t.x
      const value = occlusion ? ao*occlusion(x, y, t, r) : ao
      batch.vertex(frame, x, y, z, tint, value, 1.75*(u + profile.at(-1)[0]*i*tau/n), 2.35*(r + .35*z))
      if (!j) continue
      const a = first + i*profile.length + j - 1, b = first + ((i+1)%n)*profile.length + j - 1
      batch.indices.push(a, a+1, b, b, a+1, b+1)
    }
    if (cap) batch.indices.push(first + n*profile.length, first + i*profile.length, first + ((i+1)%n)*profile.length)
  }
  if (cap) {
    const [r, z, ao = 1] = profile[0]
    batch.vertex(frame, 0, 0, z, tint, ao, 0, 2.35*(r + .35*z))
  }
}

export function circle(count, radius = .00001) {
  return Array.from({ length: count }, (_, i) => {
    const a = tau*i/count
    return new T.Vector2(radius*Math.cos(a), radius*Math.sin(a))
  })
}

export function pad(batch, frame, width, height, depth, color) {
  const corner = Math.min(width, height)*.18
  const edge = []
  for (let k = 0; k < 4; k++) {
    const x = (k === 0 || k === 3 ? 1 : -1)*(width/2 - corner)
    const y = (k < 2 ? 1 : -1)*(height/2 - corner)
    for (let i = 0; i <= 3; i++) {
      const a = (k + i/3)*tau/4
      edge.push(new T.Vector2(x + corner*Math.cos(a), y + corner*Math.sin(a)))
    }
  }
  sweep(batch, frame, edge, [
    [-corner*.86, depth], [-corner*.53, depth-.001], [-corner*.16, depth-.006],
    [0, depth-.013, .86], [0, .003, .52], [.002, 0, .12]
  ], color, true)
}
