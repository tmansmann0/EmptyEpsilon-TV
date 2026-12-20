import * as T from 'three'
import { Surface, joint, sample, mix, clamp } from './surface.js'

const hingeY = 177, hingeZ = 2
const vertex = (x, y, z, shade) => [418 + x, y, z, 0, 0, shade]

// The dark oral vestibule is recessed behind both dental arches. The floor
// of the mouth and lower incisors travel with the mandible.
function oralCavity(head, jaw, paint) {
  const throat = new Surface()
  throat.patch([[222, '#251316'], [232, '#151417'], [244, '#151417'], [256, '#2b1718'], [265, '#321c1d']].map(
    ([y, color]) => sample(17, (_, t) => {
      const x = t * 80 - 40
      return vertex(x, y, 69 - x*x * .014, color)
    })
  ))
  throat.mount(head, paint, 'Oral cavity')
  const tongue = new Surface()
  tongue.patch([[225, 70, '#201519'], [228, 77, '#301b1f'], [232, 81, '#402125'], [240, 80, '#371e20']].map(
    ([y, z, color]) => sample(15, (_, t) => {
      const x = t * 49 - 24.5
      return [418 + x, y + x*x*.012 + Math.exp(-x*x/32), z - x*x*.017, 0, 0, color,
        (point, pose) => { point.y += pose.round * 3.4 + (1 - pose.jaw) * 1.2 }]
    })
  ))
  return tongue.mount(jaw, paint, 'Tongue')
}

function dentition(parent, paint, lower) {
  const teeth = new Surface()
  const widths = lower ? [7.3, 7, 6.2, 5.2, 4.1, 3.2] : [9.2, 8.1, 6.8, 5.1, 4.1, 2.9]
  for (const side of [-1, 1]) {
    let offset = 0
    for (const [i, width] of widths.entries()) {
      const face = ['#837165','#77665d','#67514e','#493533','#342022','#291a1a'][i]
      const edgeColor = i < 2 ? '#5d4c47' : i < 4 ? '#3f2b29' : '#26191b'
      const bevel = [
        [-10,  -3, '#301e1f'], [-5.8, -1.2, edgeColor],
        [-2.1,  0, face], [-.6, -.3, face], [0, -1.6, edgeColor]
      ]
      teeth.patch(bevel.map(([height, depth, color], row) =>
        sample(5, (j, t) => {
          const x = side * (offset + t * width)
          const edge = (j === 0 || j === 4) ? 1 : 0
          const y = (lower ? 234.3 : 234.4) - x*x*.0021 + (lower ? -1 : 1) * (height - edge * .45)
          const z = (lower ? 87 : 90.5) - x*x*.016 + depth - edge * .8
          return vertex(x, y, z, edge && row < 4 ? edgeColor : color)
        })))
      offset += width
    }
  }
  teeth.mount(parent, paint, lower ? 'Lower dental arch' : 'Upper dental arch')
}

// Explicit lip loops terminate at the commissures. In the closed pose the
// two margins coincide. Distinct inner rims expose teeth as they separate.
const lipRows = [
  // y, depth at midline, upper lip influence, lower lip influence, jaw weight
  [215,  99,  .35, 0,   0],
  [222, 101,  .83, 0,   0],
  [228, 104, 1,    0,   0],
  [232, 102, 1,    0,   0],
  [232,  98, 1,    0,   0],
  [232,  98, 0,    1,   1],
  [233, 102, 0,    1,   1],
  [237, 103, 0,    1,   1],
  [242,  99, 0,   .87,  1],
  [248,  95, 0,   .47,  1],
  [253,  96, 0,   .17,  1],
  [264, 100, 0,    0,   1],
  [275,  97, 0,    0,   1],
  [282,  92, 0,    0,   1],
  [285,  87, 0,    0,   1]
]

export function mouth(head, face, paint, maxilla) {
  const jaw = joint(head, 'Mandible', 418, hingeY, hingeZ)
  const tongue = oralCavity(head, jaw.body, paint)
  const enamel = paint.clone()
  dentition(head, enamel, false)
  dentition(jaw.body, enamel, true)
  const target = new T.Vector3()
  for (const [k, side] of [-1, 1].entries()) {
    const top = maxilla[k]
    const loops = lipRows.map(([y, depth, upper, lower, hinge], row) =>
      top.map(([x, , cheek]) => {
        const d = Math.abs(x - 418)
        const inner = clamp(1 - (d/37) ** 4.2)
        const corner = clamp(1 - Math.abs(d - 37) / 21)
        const lip = upper + lower
        const edge = clamp((d - 33) / 42)
        const narrow = clamp((y - 253) / 32)
        const taper = clamp((y - 209) / 44) * edge * 8
        const width = mix(d - taper, d * .25, narrow)
        const yy = y + (238.5 - y) * corner * lip * clamp(d / 37) ** 2
          - (row === 1 ? 2 * Math.exp(-((d - 8) ** 2)/36) : 0)
        const zz = mix(mix(depth - d*d*.014, cheek + 3, clamp((d - 32) / 41)),
          depth - 11 * (d/77) ** 2, narrow)
        const weight = mix(.33, hinge, inner) * lip + hinge * (1 - lip)
        const jawWeight = mix(weight, clamp((y - 209) / 48) * .68, edge * (1 - narrow))
        const pull = lip * clamp(1 - Math.max(0, d - 37) / 21)
        const px = 418 + side * width
        return [px, yy, zz, px, yy, 1, (p, pose) => {
          target.set(p.x - 418, hingeY - p.y, p.z - hingeZ).applyQuaternion(jaw.bone.quaternion)
          p.y = mix(p.y, hingeY - target.y, jawWeight)
          p.z = mix(p.z, jaw.bone.position.z + target.z, jawWeight)
          const { smile, frown, round, wide, teeth } = pose
          p.x += side * pull * clamp(d / 37) * (2.1 * wide + 4.4 * smile - 14.8 * round - 4.8 * pose.jaw)
          p.y += pull * corner * (5.4 * frown - 9.4 * smile)
          p.y += inner * (upper * (round * 1.4 - 5.2 * teeth - 1.5 * pose.jaw)
            + lower * (4.1 * teeth + 1.7 * round - .55 * wide))
          p.z += pull * (5.7 * round - 1.5 * wide) * inner
        }]
      }))
    face.patch([top, ...loops.slice(0, 5)])
    face.patch(loops.slice(5))
    // Return the jaw surface beneath the chin and up behind the ears.
    const outline = [top.at(-1), ...loops.map(row => row.at(-1)), ...loops.at(-1).slice(0,-1).reverse()]
    face.patch([outline, outline.map(([x,y,z,u,v,,move]) => [
      mix(x,418,.11), mix(y,225,.46), Math.min(z-24,7), mix(u,418,.13), v-5, .46, move
    ])])
  }
  return pose => {
    jaw.bone.rotation.x = pose.jaw * .216
    jaw.bone.position.z = hingeZ + 4 * pose.jaw
    tongue(pose)
    enamel.color.setScalar(.45 + .53 * pose.teeth + .12 * pose.jaw - .26 * pose.round)
  }
}
