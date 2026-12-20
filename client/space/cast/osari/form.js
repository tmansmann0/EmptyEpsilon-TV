import * as T from 'three'
import { Surface, vertex, mix, sample, sides, tau, randomSequence } from '../human/model.js'
export { vertex, mix, sample, sides, tau, randomSequence }
export const blend = (a, b, t) => new T.Color(a).lerp(new T.Color(b), t)

// The Osari use the crew's shared low-poly finish and bone coordinates.
// Each half of the skull runs from the central keel to a gill hinge.
export function features(appearance) {
  const a = appearance
  const male = Number(a.sex === 'male')
  const random = randomSequence(a.seed)
  const weight = a.weight * 2 - 1
  const fullness = 2 * a.cheeks - 1
  const width = 96 + male * 13 + weight * 6 + fullness * 3 + (random() - .5) * 6
  const chin = 294 + male * 12 + a.jaw * 15 + weight * 3
  const mandible = width * (.58 + .21 * a.jaw + .075 * male + .043 * weight)
  const chinWidth = 13 + 10 * male + 17 * a.jaw + 3 * weight
  const eyeR = 18.5 + 6 * a.eyeShape
  // Leave the globe its own socket between the bridge and the temple.
  const spacing = width * .454 + 4*(a.nose-.5) + (random() - .5) * 4
  const eyeX = T.MathUtils.clamp(spacing,eyeR+12,width*.85-33)
  const eyeY = 155 + male * 6 + (random() - .5) * 6
  const noseH = 196 + a.nose * 17 + male * 4
  const noseW = 11 + a.nose * 14 + 2 * male
  const mouthY = 242 + 4 * male + 5 * a.nose
  const mouthW = 34 + 5 * male + 7 * a.lips + weight * 2 + (random() - .5) * 3
  const skin = new T.Color(a.skin)
  const hair = new T.Color(a.hairColor)
  const ink = blend(skin, 0x140f23, .84)
  const pearl = blend(skin, 0xd7fff1, .62)
  return { ...a, male, width, weight, fullness, chin, mandible, chinWidth, eyeX, eyeY,
    eyeR, noseH, noseW, mouthY, mouthW, skin, crest: hair, ink, pearl }
}

export class Shell extends Surface {
  fan(center, ring) {
    const n = this.points.length
    this.points.push(center, ...ring)
    for (let i = 1; i < ring.length; i++) this.faces.push(n, n + i, n + i + 1)
  }

  // Cross sections follow the path tangent, including at the tips.
  // Swept quills, piping and metal bands all share the same construction.
  tube(path, color, segments = 7) {
    const spine = path.map(([x, y, z]) => new T.Vector3(x, y, z))
    const rings = spine.map((center, i) => {
      const axis = new T.Vector3().subVectors(spine[Math.min(i + 1, spine.length - 1)],
        spine[Math.max(0, i - 1)]).normalize()
      const basis = Math.abs(axis.z) > .95 ? new T.Vector3(0, 1, 0) : new T.Vector3(0, 0, 1)
      const side = new T.Vector3().crossVectors(axis, basis).normalize()
      const front = new T.Vector3().crossVectors(side, axis)
      const [, , , w, h = w, gain = 1] = path[i]
      return sample(segments, j => {
        const angle = j * tau / segments
        const p = center.clone().addScaledVector(side, w * Math.sin(angle))
          .addScaledVector(front, h * Math.cos(angle))
        return vertex(p.x, p.y, p.z, color, gain * (.86 + .16 * Math.cos(angle)))
      })
    })
    this.patch(rings, true)
    for (const row of [rings[0], rings.at(-1)]) this.fan(row[0], row.slice(1))
  }

  attach(rig, parent, material, name) {
    if (!this.points.length) return
    rig.animate.push(this.mount(parent, material, name))
    if (material.userData.osari) {
      const coords = this.points.flatMap(p => p[7] || [0,0,0,1])
      parent.children.at(-1).geometry.setAttribute('plate',new T.Float32BufferAttribute(coords,4))
    }
  }
}
