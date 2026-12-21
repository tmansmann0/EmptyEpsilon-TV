import { Surface, vertex, sides, sample, clamp, mix, bell } from './model.js'
import { textureFace, mount } from './portrait.js'
import { eye } from './eyes.js'
import { mouth } from './mouth.js'

// Depth contours of the front half of the head, cut out for the two eye
// sockets. Closely spaced rings at the nose allow a rolled ala, recessed
// nostrils and an undercut at the septum without floating pieces.
const columns = [0,5,9,13,17,20,23,27,32,37,42,47,52,57,62,66,70,75,81,86,90]
const profile = [
  [ 32, 10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10],
  [ 38, 45,45,45,45,44,43,42,41,40,39,38,37,34,31,28,25,22,17,12, 6,-2],
  [ 54, 70,70,70,70,69,69,68,67,66,64,62,60,56,52,48,44,39,32,23,13, 0],
  [ 78, 87,87,87,87,87,86,86,85,84,83,81,79,76,72,68,63,57,48,36,22, 2],
  [102, 95,95,95,95,95,95,94,94,93,92,90,88,85,81,77,72,67,58,45,28, 5],
  [115, 96,96,96,96,97,97,97,96,96,95,93,91,87,83,79,74,68,59,45,28, 6],
  [126, 96,97,98,99,99,99,99,98,97,96,94,92,89,85,80,76,70,60,46,28, 6],
  [132, 95,95,95,94,94,94,93,92,91,90,89,87,85,82,78,74,68,59,45,28, 5],
  [137, 94,93,91,88,85,84,83,82,81,80,80,79,79,78,76,73,68,59,44,27, 5],
  [151, 96,94,90,84,81,80,80,80,80,80,79,78,77,76,75,73,68,60,46,28, 4],
  [165,105,103,98,91,86,85,84,84,84,85,85,85,84,83,81,78,74,67,53,33, 4],
  [176,115,112,105,96,91,89,88,88,89,90,91,91,90,88,85,82,78,71,57,37, 4],
  [185,125,123,115,103,96,94,92,90,90,90,90,90,89,86,83,80,75,67,54,34, 3],
  [191,129,127,121,111,105,102,97,93,91,90,89,87,85,82,78,74,69,60,47,31, 2],
  [195,129,128,121,111,109,107,101,94,92,90,88,86,83,80,75,70,65,57,45,29, 2],
  [198,126,124,116,109,107,106,100,94,92,90,88,85,82,78,73,68,62,55,44,28, 2],
  [201,119,116,110,105,105,102,98,94,93,90,88,84,81,77,72,67,61,54,43,27, 2],
  [204,111,109,105,103,102, 99,96,94,93,90,87,84,80,76,71,66,60,53,42,26, 2],
  [210,101,102,102,100, 98, 97,96,95,93,90,86,83,79,75,70,65,59,52,41,25, 2],
]

// Brow, cheeks and nostrils share muscles with their bordering surfaces.
function lift(p, pose) {
  const x = Math.abs(p.x), inner = clamp((66 - x) / 38)
  const amount = clamp((p.y - 85) / 35) * clamp((148-p.y)/15) * clamp((83-x)/17)
  const pinch = amount * inner * pose.browFurrow
  const bias = Math.sign(p.x) * clamp(x/24) * (pose.browBias || 0)
  p.x -= Math.sign(p.x) * clamp(x/15) * 3 * pinch
  p.y += 6 * pinch - amount * ((5+5.2*inner)*pose.browRaise + (1-inner)*pose.browFurrow*2.7 + 4.55*bias)
  p.y -= amount * (inner-.28) * (6*(pose.moodConcern||0)+5*(pose.moodFear||0))
  p.z += 2 * pinch + amount * pose.browRaise
}

function expression(p, pose) {
  const d = Math.abs(p.x)
  const cheek = bell(d,51,23) * bell(p.y,179,16) * (pose.smile + .6 * pose.squint)
  const flare = bell(d,19,8) * bell(p.y,197,8) * pose.flare
  p.x += Math.sign(p.x) * (2.8 * flare + 1.4 * cheek)
  p.y -= 2.8 * cheek + 1.7 * flare
  p.z += 2.2 * cheek + 1.5 * flare
}

function front(a, side) {
  return profile.map(([y, ...depths]) => depths.map((depth, i) => {
    const d = columns[i]
    const nose = clamp((y-151)/33) * clamp((210-y)/8) * clamp((39-d)/19)
    const orbital = bell(d,40,26) * bell(y,144,18)
    const malar = bell(d,64,31) * bell(y,183,20)
    const lower = clamp((y-171)/39) * clamp((d-43)/47)**1.6
    const ridge = bell(y,126,9) * bell(d,27,37)
    const temple = clamp((d-67)/23) * bell(y,145,21)
    const taper = y < 35 ? .001 : y < 40 ? .44 : y < 55 ? .73 : y < 79 ? .932 : 1
    const flare = (.23 * a.nose + .033*a.male + .037*a.age) * nose
    const orbit = bell(y,145,29) * clamp((d-10)/14) * clamp((79-d)/16)
    const prominence = a.cheeks*malar*clamp((d-17)/32)
    // Keep the two halves welded down the nose through a flare or a
    // one-sided brow lift. Even a subpixel split shows up on turns.
    const x = d * (taper + flare) - temple * 2 + 6.2*prominence + (a.eyeX-42)*orbit
      - lower * (11 - 4.5*a.weight - 4.7*a.jaw - 3*a.male)
    const z = depth + (a.male*3-1)*ridge + (a.cheeks*5.8 + a.weight*2.3)*malar + 1.65*orbital
      + (a.male * 2 + a.age * 2.5 + a.nose * 5) * nose + lower*5*a.weight
    const blood = .63 * malar + .64 * nose + .6 * orbital
    let ao = 1 - .75 * orbital - .22 * temple - .42 * lower - .31 * bell(d,23,4.5) * nose - .2 * bell(d,24,10) * bell(y,153,23)
    if (a.hair !== 'bare') {
      const hairline = 76 + clamp((d-34)/48)**2*39
      ao *= .44 + .56*clamp((y-hairline)/29)
    }
    if (y >= 198 && y < 210 && d <= 20) {
      const spots = {
        198: [1,.95,.83,.54,.72,.92], 201: [.68,.33,.095,.035,.075,.48],
        204: [.56,.39,.27,.21,.34,.57],
      }
      ao *= spots[y][i]
    }
    const color = a.skin.clone().lerp(a.warm, blood)
    const fall = bell(y,183,32)*bell(d,62,25)*(d-42)*.26
    const roundTip = 2.3 * bell(d,0,9) * bell(y,197,10)
    const length = 3.5*a.nose*bell(y,188,22)*clamp((39-d)/19)
    const arch = (a.brow-.5)*(13*bell(d,47,18)-3*bell(d,17,13)) + side*a.tilt*2*clamp(d/14)
    const yy = y - fall - 3.6*prominence - arch*bell(y,126,12) + roundTip + length
      + (a.age * 3 + a.male - 1) * nose + 1.2 * ridge * a.male
    return vertex(side*x, yy, z, color, ao, y < 150 ? lift : y > 161 ? expression : null)
  }))
}

function brows(surface, rows, side, a) {
  const arch = (1-a.male)*1.3 + (a.brow-.5)*5
  const weight = 3.9 + 1.35*a.male + (a.brow-.5)*3.5
  const asymmetry = side * (a.tilt * 2.2 - a.sneer)
  const shape = [[12,129,.24],[15,128,.8],[21,128,1],[29,127,1],[39,125,.91],
    [49,124,.79],[56,124,.57],[64,127,.34],[71,133,.03]]
  // Interpolate along both axes of the underlying frontal bone.
  function frontZ(x, y) {
    const index = columns.findIndex(d => d > x)
    const next = profile.findIndex(([py]) => py > y)
    const t = (x-columns[index-1])/(columns[index]-columns[index-1])
    const at = i => mix(rows[i][index-1][2],rows[i][index][2],t)
    return mix(at(next-1),at(next),(y-profile[next-1][0])/(profile[next][0]-profile[next-1][0]))
  }
  const scar = a.scar === 'brow' && side === a.scarSide
  surface.patch([[-1,.17,.86],[-.64,1.9,1.44],[.42,2.1,.97],[1,.7,.54]].map(([h, z, gain]) =>
    shape.map(([x,base,w], i) => {
      const y = base - arch*bell(x,49,18) + 2.6*a.male + w*(h*weight + asymmetry)
      const d = x + h*.85
      const faded = scar && i === 5
      return vertex(side*d,y,frontZ(d,y)+1.55+z*w, faded ? a.skin : a.browColor,
        faded ? .56 : gain, lift)
    })))
}

// Return the perimeter under the jaw, and around the back of the head.
function skull(surface, side, a, outline) {
  const sweep = sample(9, (_,t) => outline.map(([x,y,z,,,color,move]) => {
    if (!t) return vertex(x,y,z,color,1,move)
    const angle = t * Math.PI / 2
    const lower = clamp((y-205)/83)
    const rear = -112 * Math.sqrt(clamp((y-28)/71)) + 47 * lower
    const py = y - (y-205) * .68 * lower * Math.sin(angle)
    return vertex(x * Math.cos(angle), py, mix(z, rear, Math.sin(angle)),
      a.skin, .63 - t*.49, move)
  }))
  surface.patch(sweep)
  // Ear cartilage with a recessed concha and a proud helix.
  const outlineEar = [[-8,-17],[-6,-26],[1,-32],[11,-34],[18,-29],[21,-17],
    [20,-3],[17,9],[14,18],[10,26],[4,30],[-3,27],[-7,19],[-10,4]]
  surface.patch([[1,0,.31],[.91,7,.72],[.74,7,.55],[.63,2,.35],[.49,5,.71],[.34,0,.23],[0,-1,.12]]
    .map(([scale,z,shade]) => outlineEar.map(([dx,dy]) =>
      vertex(side*(86+dx*scale*.85),176+dy*scale*(1+.09*a.age),10+z-dx*.22,a.warm,shade))), true)
}

export function sculpt(rig) {
  const { a, head, animate, cloth } = rig
  const face = new Surface(), detail = new Surface(), beard = new Surface()
  for (const side of sides) {
    const rows = front(a, side)
    textureFace(rows,side,columns,a)
    face.patch(rows.slice(0,9))
    const socket = rows.slice(8,11)
    face.patch(socket.map(row => row.slice(0,5)))
    face.patch(socket.map(row => row.slice(15)))
    face.patch(rows.slice(10))
    eye(rig, side, detail, socket.map(row => row.slice(4,16)))
    if (!rig.source) brows(detail, rows, side, a)
    const outline = mouth(rig, side, face, detail, beard, rows.at(-1))
    skull(detail, side, a, [...rows.map(row => row.at(-1)), ...outline])
  }
  mount(face,rig,'Face, nasal cartilage, orbits and jaw')
  mount(detail,rig,'Ears, skull, lids, brows and lips')
  if (beard.points.length) {
    if (rig.source) mount(beard,rig,'Facial hair')
    else animate.push(beard.mount(head,cloth,'Facial hair'))
  }
}
