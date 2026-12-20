import * as T from 'three'
import { Surface, joint, mix, sample, clamp } from './surface.js'

const radius = 22.8, socketZ = 58
const dome = (x, y) => socketZ + Math.sqrt(Math.max(0, radius ** 2 - x*x - y*y))

// The pupil, iris and sclera share the globe. Narrow concentric rings give
// the cornea its own curvature and a limbal shadow under the lashes.
function eyeball(parent, paint, cx, cy) {
  const eye = joint(parent, 'Globe', cx, cy, socketZ)
  const globe = new Surface()
  const profile = [
    [0, '#171518'], [3.1, '#1d191c'], [3.9, '#3a2624'],
    [5.4, '#4b302a'], [6.1, '#352322'], [6.8, '#2b1e20'],
    [7.8, '#5d4b4c'], [10, '#655557'], [13, '#514146'],
    [16, '#473739'], [19, '#392324'], [21.8, '#392626'],
    [radius, '#362221'], [19, '#2e1c1a'], [0, '#201615']
  ]
  globe.patch(profile.map(([r, color], j) => sample(28, (i) => {
    const a = 2 * Math.PI * i / 28
    const z = Math.sqrt(radius ** 2 - r*r)
    const y = r * Math.sin(a)
    const shade = 1 - .52 * clamp((2.7 - y) / 6.5)
    return [cx + r*Math.cos(a), cy + y, socketZ + (j > 12 ? -z : z), 0, 0,
      new T.Color(color).multiplyScalar(shade)]
  })), true)
  globe.patch([[0, '#958b8e'], [.74, '#736872'], [1.42, '#382c30']].map(
    ([r, color]) => sample(9, i => {
      const x = 2.1 + r * Math.cos(i * 2 * Math.PI / 9)
      const y = -1.6 + r * Math.sin(i * 2 * Math.PI / 9)
      return [cx + x, cy + y, dome(x, y) + .3, 0, 0, color]
    })
  ), true)
  globe.mount(eye.body, paint, 'Iris, pupil and eye light')
  return ({ gazeX, gazeY }) => {
    eye.bone.rotation.set(-.16 * gazeY, .245 * gazeX, 0)
  }
}

// Build the lids between the orbital rim and the moving margin. Both lips
// of the eyelid ride over the same spherical surface and meet on a curve.
export function eyelids(skin, parent, paint, side, orbitalRim, brow) {
  const cx = side < 0 ? 376.5 : 457.5, cy = side < 0 ? 149.5 : 147.5
  const upper = orbitalRim[0], lower = orbitalRim[2]
  for (const top of [true, false]) {
    const rim = top ? upper : lower
    const rows = [rim]
    for (const t of [.34, .63, .82, 1]) {
      rows.push(rim.map(([x, y0, z0], i) => {
        const dx = x - cx
        const u = Math.min(1, Math.abs(dx) / 17.5)
        const arc = 1 - Math.pow(u, 2.15)
        const crease = mix(cy + 2.8 + arc * .65 - side * dx * .05, 150, clamp((Math.abs(dx)-18)/5))
        const rest = crease + (top ? -7.15 : 2.1) * arc
        const y = mix(y0, rest, t)
        const z = mix(z0, orbitalRim[1][i][2], t)
        const thickness = top ? 1.2 : .85
        const edge = Math.max(dome(dx, y - cy) + thickness, z)
        const v = mix(y0, rest + (top ? -1.3 : 1.35) * Math.sqrt(arc), t)
        return [x, y, edge, x, v, 1, (p, pose) => {
          const { blink, squint, gazeY, browRaise, energy, smile } = pose
          const open = 1 - blink
          const raised = top ? 1.6 * browRaise + 1.05 * energy : 0
          const narrow = top ? 2.6 * squint : -2.5 * squint - 1.2 * smile
          const follow = (top ? 1.9 : .95) * gazeY
          const shift = (narrow - raised - follow) * arc
          p.y = mix(y0, mix(crease + (top ? .3 : -.3) * arc, rest + shift, open), t)
          if (top) brow(p, pose, 1 - t)
          p.z = Math.max(dome(dx, p.y - cy) + thickness, z)
        }]
      }))
    }
    skin.patch(rows)
  }
  return eyeball(parent, paint, cx, cy)
}
