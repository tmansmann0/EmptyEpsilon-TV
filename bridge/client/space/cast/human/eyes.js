import { uv } from './portrait.js'
import { Surface, vertex, tint, sample, tau, clamp, joint, mix } from './model.js'

const radius = 24
const cy = 151, cz = 57.6
const cornea = (x, y) => cz + Math.sqrt(Math.max(0, radius*radius - x*x - y*y))

function eyeball({ head, a, paint, animate }, side) {
  const ball = new Surface()
  const cx = side * a.eyeX
  const iris = tint(a.eyes, .95)
  const profile = [
    [0, '#120e18'], [3.6, '#18131c'], [3.9, '#281920'], [4.5,iris,.45],
    [5.8,iris,.86], [6.7,iris,.58], [7.2,'#493334'], [7.55,'#734e47'],
    [8.3,'#b6a4a1'], [10,'#d2c3bc'], [14, '#b2a7a5'], [18,'#886767'],
    [22,'#523c40'], [24, '#433239'], [22, '#35242a'], [0, '#211c25'],
  ]
  ball.patch(profile.map(([r, color, gain=1], j) => sample(36, i => {
    const angle = i * tau/36
    const x = r * Math.cos(angle), y = r * Math.sin(angle)
    const ribs = j>=3 && j<6 ? 1 + .22*Math.sin(i*7) : 1
    const shade = (.092 + .24*clamp(.46 + y*.117)) * (1-.46*clamp(Math.abs(x)/14))
    return vertex(cx+x, cy+y, j>13 ? 2*cz-cornea(x,y) : cornea(x,y), color, gain*shade*ribs)
  })),true)
  // Two reflected practicals on the curved cornea.
  for (const [dx,dy,size] of [[-2.55,-1.95,1.24],[3,1.6,.65]]) {
    ball.patch([[0,'#fff5dd'],[.6,'#dce2e8'],[1,'#696577']].map(([r, color]) => sample(8, i => {
      const x = dx + r*size*Math.cos(tau*i/8), y = dy + r*size*Math.sin(tau*i/8)
      return vertex(cx+x,cy+y,cornea(x,y)+.25,color)
    })),true)
  }
  const eye = joint(head,'Gaze',cx,cy,cz)
  ball.mount(eye.body,paint,'Sclera, iris, pupil and catchlights')
  animate.push(({ gazeX,gazeY }) => {
    eye.bone.rotation.set(-.19*gazeY-.029, .29*gazeX - side*.042, 0, 'YXZ')
  })
}

export function eye(rig, side, detail, socket) {
  const { a } = rig
  eyeball(rig, side)
  // Both margins follow the same sphere and meet at a common arc. Keep a
  // soft crease above the fold and darken the lash line toward the temple.
  const [upper, mid, lower] = socket
  const shape = a.eyeShape*2-1
  const above = 9.32 - .98*a.male - 1.56*shape - 1.1*a.age - side*a.tilt*.55
  const below = 2.37 - .54*a.male - .49*shape
  // Solve once per eye so a raised cheek and a lowered brow cannot push
  // the two edges through each other. A full blink always seals the lid.
  let high, low
  rig.animate.push(p => {
    high = -above - 2.4*p.browRaise - 1.25*p.energy + 2.6*p.squint + 1.3*p.browFurrow
      - side*(p.browBias || 0) - 2.15*p.gazeY - 2.8*(p.moodFear||0)
    low = below - 2.6*p.squint - 1.9*p.smile - 1.1*p.gazeY
    const overlap = Math.max(0, 2.1 - (low-high)) * .5
    high = (high-overlap)*(1-p.blink)
    low = (low+overlap)*(1-p.blink)
  })
  // The texels along each lash are just outside the painted eye. The lid
  // can cover the rotating iris completely without a second iris showing.
  const margin = a.male ? [
    [373,371,366,354,348,346,345,346,349,352,358,365],
    [377,378,378,377,379,380,380,379,377,374,370,368],
  ] : [
    [392,389,383,375,366,361,359,359,362,365,369,374],
    [395,396,395,394,396,396,397,396,394,392,389,380],
  ]
  for (const top of [true,false]) {
    const border = top ? upper : lower
    const skin = a.skin.clone().lerp(a.warm,.58)
    const kohl = tint('#271820')
    const layers = top
      ? [[0,1], [.32,.45], [.45,.21], [.61,.78], [.73,.77], [.78,.36], [1,.57]]
      : [[0,1], [.29,.73], [.47,1.12], [.77,.71], [.91,.46], [1,.31]]
    const rows = layers.map(([t, gain], j) => border.map((rim,i) => {
      if (!t) return rim
      const [x,y,z] = rim
      // Use the same middle row for both margins, even when the cheek
      // and the brow have different widths.
      const d = Math.abs(mid[i][0]), dx = d-a.eyeX
      const arch = clamp(1 - Math.abs((dx+.8)/(18.4+1.8*shape))**(2.46+.39*shape))**.77
      const slope = (.102 + .14*shape)*dx
      const closed = mix(mid[i][1],152.2 - slope + arch*1.88,clamp((d-17)/8)*clamp((66-d)/6))
      const rest = closed + (top ? -above : below)*arch
      const wing = top && i > 6 && i<border.length-1 ? (1.4 - .88*a.male) : 0
      const lash = top && j >= layers.length-2 || !top && j === layers.length-1
      const color = lash ? kohl : tint(skin, top ? .42 : .69)
      const rz = mid[i][2] + 1.7 * arch
      const yy = mix(y, rest, t)
      return vertex(x,yy,z,color,gain,(p,pose) => {
        const edge = closed + (top ? high : low)*arch
        const lift = rim[6]
        p.y = y
        if (lift) lift(p,pose)
        // Both canthi follow the bordering cheek and bridge exactly. Fade
        // the pull of the brows to zero before the two margins touch.
        p.x = mix(p.x,mid[i][0],t)
        const end = i===0 || i===border.length-1
        p.y = mix(p.y,end ? mid[i][1] : edge,t) - (top && j===layers.length-2 ? wing : 0)
        const fold = arch * Math.sin(t*Math.PI) * (top ? 2 : 1)
        p.z = Math.max(mix(p.z,rz,t)+fold, cornea(Math.abs(p.x)-a.eyeX,p.y-cy)+1.33+fold)
      })
    }))
    rows.forEach((row,j) => {
      if (!j) return
      const t = layers[j][0]
      row.forEach((p,i) => {
        const rimY = 887*(1-border[i].plate[1])
        const x = border[i].plate[0]*1774-(a.male ? 446 : 1327)
        const edgeY = margin[top ? 0 : 1][i]
        const y = mix(rimY,edgeY,t)
        const blend = i===0 || i===row.length-1 ? 1 : j===layers.length-1 ? (top ? .04 : .46)
          : top && j===layers.length-2 ? .44 : 1
        uv(p,a,x,y,blend)
      })
    })
    detail.patch(rows)
  }
}
