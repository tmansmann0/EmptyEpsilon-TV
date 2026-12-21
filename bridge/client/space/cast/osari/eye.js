import * as T from 'three'
import { Shell, vertex, sample, tau, mix, blend } from './form.js'
import { uv } from './paint.js'

const radius = 28, depth = 85
const slant = .27

function orb(rig, side, y) {
  const { a, head, paint, animate } = rig
  const socket = new T.Group()
  socket.matrixAutoUpdate = false
  socket.matrix.makeShear(0, -side * slant, 0, 0, 0, 0)
  socket.matrix.setPosition(side * a.eyeX, -y, depth)
  head.add(socket)
  const globe = new T.Group()
  socket.add(globe)
  const iris = new T.Color(a.eyes)
  const film = blend(iris,0xe6deb9,.25)
  const dark = blend(iris,0x090b1f,.89)
  const lens = new Shell()
  lens.patch([
    [0,.66,0x100e17,.38], [.162,.72,0x070a12,.78], [.18,.75,dark,.52],
    [.228,.86,iris,1.46], [.302,1,iris,.92], [.374,1,dark,.85], [.402,1,dark,.61],
    [.43,1,film,.5], [.62,1,film,.31], [.95,1,dark,.65], [1.57,1,dark,.43],
    [2.4,1,dark,.3], [Math.PI,1,dark,.25],
  ].map(([angle,aspect,color,brightness]) => sample(28, i => {
    const t = tau * i / 28
    const x = Math.sin(angle) * Math.cos(t) * aspect
    const dy = Math.sin(angle) * Math.sin(t)
    const shade = T.MathUtils.clamp(.33 + dy * 1.24, .075, .93)
    return vertex(radius * x, radius * dy, radius * Math.cos(angle), color, brightness * shade)
  })), true)
  for (const [x,dy,r,alpha] of [[-3.6,-3,1.58,1.65],[-1,-3.7,.53,.8],[4.7,3.5,.68,.63]]) {
    const z = Math.sqrt(radius ** 2 - x*x - dy*dy) + .2
    lens.fan(vertex(x,dy,z+.25,film,alpha*1.45), sample(8,(_,t) =>
      vertex(x+r*Math.cos(t*tau),dy+r*Math.sin(t*tau),z,film,alpha)))
  }
  lens.attach(rig, globe, paint, 'Pearlescent iris and vertical pupil')
  // A positive gaze looks up. The globe rotates in camera coordinates,
  // while the eyelid landmarks below are in the y-down portrait sheet.
  animate.push(p => globe.rotation.set(-.18*p.gazeY-.025, .32*p.gazeX - .038*side, 0, 'YXZ'))
}

export function eye(rig, face, side) {
  const { a } = rig
  const { male, eyeX, eyeY, eyeR, eyeShape, ink, skin, age } = a
  const cy = eyeY - 1.5
  orb(rig, side, cy)
  const top = 3.5 + 4.6 * eyeShape - 1.75 * age
  const bottom = 5.6 + eyeShape - male
  const wet = blend(skin,0xe9b7a5,.28)
  // Follow the iris along the slanted opening. Keep a narrow aperture
  // during a hard squint even on the oldest, most hooded eyes. Only the
  // blink brings the two margins to the same arc.
  let high, low
  rig.animate.push(p => {
    const follow = -2.35*p.gazeY + (1.45-.65*eyeShape)*side*p.gazeX
    high = -top - 4.8*p.browRaise + 2.6*p.browFurrow + 2.8*p.squint
      + follow - 1.18*side*(p.browBias || 0) - 2.1*(p.moodFear||0)
    low = bottom - 4.2*p.squint - 2.4*p.smile + p.browRaise + .62*follow
    const overlap = Math.max(0, 2.55 - (low-high)) * .5
    high -= overlap
    low += overlap
  })
  function margin(isTop, layer) {
    const fold = isTop ? [0,-2.3,-5.2,-9][layer] : [0,.98,2.7,7.2][layer]
    const coverage = [1,1,.72,0][layer]
    const thickness = [1.6,2.4,3.5,4.5][layer]
    return sample(9, (_, t) => {
      const d = (t * 2 - 1) * eyeR
      const w = Math.sin(t * Math.PI) ** .74
      const inner = mix(eyeY + 4, eyeY - 3 - 7 * (1-eyeShape), t)
      const y = inner + w * (isTop ? -top : bottom)
      const color = isTop ? [ink,ink,skin,skin][layer] : [ink,ink,wet,skin][layer]
      const gain = isTop ? [.21,.52,.4,.64][layer] : [.26,.51,.69,.64][layer]
      const px = side * (eyeX + d)
      const z = dy => depth + Math.sqrt(Math.max(0, radius*radius - d*d - dy*dy))
        - d * slant + thickness + 2*(1-w)
      return vertex(px,y+fold*w,z(y-cy),color,gain,(v,p) => {
        v.y = inner + w*(mix(isTop ? high : low,2,p.blink*coverage) + fold)
        v.z = z(v.y - cy)
      })
    })
  }
  const upper = [0,1,2,3].map(i => margin(true,i))
  const lower = [0,1,2,3].map(i => margin(false,i))
  const bridge = male ? 458 : 1332
  const above = male ? [350,338,329,322,317,315,313,312,313] : [369,357,346,338,332,329,326,326,325]
  const below = male ? [359,357,357,358,358,356,352,345,326] : [378,376,376,376,376,374,370,359,337]
  for (let j=0;j<4;j++) for (let i=0;i<9;i++) {
    const x = bridge + side*(53+12*i)
    uv(upper[j][i],x,above[i]-[0,1,3,6][j],[.08,.24,.87,1][j],[.13,.21,.42,.79][j])
    uv(lower[j][i],x,below[i]+[0,1,4,10][j],[.11,.32,.68,1][j])
  }
  face.patch(upper)
  face.patch(lower)
  return [upper[3],lower[3]]
}
