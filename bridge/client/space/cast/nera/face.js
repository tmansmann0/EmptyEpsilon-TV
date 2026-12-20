import { Surface, joint, bind } from './sculpt.js'

const mid = 418.5
const eyeRadius = 26
const eyeY = 168.5
const eyeZ = 71

// Independently rotating eyes. The jade iris
// darkens out to its limbal ring. The catchlights ride on the cornea.
function eye(head, pigment, side) {
  const cx = mid + 45 * side
  const orbit = joint(head, 'Eye', cx, eyeY, eyeZ)
  const globe = new Surface(pigment)
  let previous
  for (const [r, top, bottom] of [
    [0, 0x090e15, 0x0e1418], [3.5, 0x080e12, 0x0d181b],
    [4.1, 0x162d25, 0x204937], [7, 0x234433, 0x46745a],
    [9.7, 0x19362d, 0x315d47], [10.5, 0x0d1d1d, 0x24403b],
    [11.6, 0x253630, 0x647962], [15, 0x28362d, 0x4c6458],
    [20, 0x162327, 0x3a4b3d], [24, 0x151d19, 0x243629],
    [26, 0x14181a, 0x1c2321],
  ]) {
    const ring = []
    for (let i = 0; i <= 24; i++) {
      const a = i * Math.PI / 12
      const dz = Math.sqrt(eyeRadius ** 2 - r ** 2)
      ring.push([cx + r * Math.cos(a), eyeY + r * Math.sin(a), eyeZ + dz, 0, 0,
        Math.sin(a) < -.2 ? top : bottom])
    }
    if (previous) globe.strip(previous, ring)
    previous = ring
  }
  const glint = (x, y, c) => [cx + x, eyeY + y, eyeZ + eyeRadius + .4, 0, 0, c]
  globe.fan(glint(3.5, -1.8, 0xe5f5e6), [
    glint(2, -2, 0x6e9783), glint(3, -3.7, 0x8bb2a1),
    glint(5, -2, 0x83b397), glint(4, -.2, 0x88bf9c),
  ])
  globe.mount(orbit, 'Jade iris and cornea')
  return p => orbit.rotation.set(-.19 * p.gazeY, .26 * p.gazeX, 0)
}

function brows(distance, weight) {
  const inner = Math.max(0, 1 - Math.abs(distance - 22) / 50)
  const w = weight * Math.max(0, Math.min(1, distance / 17, (93 - distance) / 24))
  return (v, p) => {
    v.x += Math.sign(v.x - mid) * w * (p.browRaise - 3.6 * inner * p.browFurrow)
    const lift = Math.sign(v.x - mid) * (p.browBias || 0)
    v.y += w * ((6 * inner - 1.8) * p.browFurrow - (5 + 4 * inner) * p.browRaise - 4.8 * lift)
    v.z += w * (1.8 * p.browFurrow - p.browRaise)
  }
}

function sockets(skin, side, ridge, cheek) {
  const xs = [25,29,33,37,41,45,49,53,57,61,65,69]
  const top = [177,173,169.8,167,165.5,164,163,162.7,162.5,162.6,162.5,162]
  const bottom = [177,176.1,175.8,175.8,176,175.8,175,174,172.5,170,166.5,162]
  const depth = (x, y) => eyeZ + Math.sqrt(Math.max(0, eyeRadius ** 2 - (x - 45) ** 2 - (y - eyeY) ** 2))
  const bridge = [[0,180,108],[9,179,103],[17,179,96]]
  const temple = [[77,157,78],[86,155,62],[93,151,36],[97,148,0]]
  const profile = ([d, y, z]) => [mid + d * side, y, z]
  const fixed = [...bridge, ...temple].map(profile)
  for (const upper of [true, false]) {
    const border = upper ? ridge : cheek
    const sign = upper ? -1 : 1
    const rows = [0, .48, .86, 1].map(t => {
      const base = fixed.map((v, i) => {
        const start = border[i < 3 ? i : i + xs.length]
        return bind(v.map((n, k) => n * t + start[k] * (1 - t)), brows(Math.abs(v[0] - mid), upper ? 1 - t : 0))
      })
      const lid = xs.map((d, i) => {
        const b = border[i + 3]
        const x = mid + side * d
        const weight = Math.sin(Math.PI * i / (xs.length - 1))
        const edge = (upper ? top : bottom)[i]
        const crease = (1 - t) * b[1] + t * edge
        const y = t === .86 ? edge + sign * (upper ? 2.3 : 1.25) : crease
        const z = t === 0 ? b[2] : Math.max(depth(d, y) + 1.4, (1 - t) * b[2] + t * (depth(d, edge) + 1.3))
        const cut = [x,y,z,x,y + sign * (t > .8 ? 1.5 : .6), t === 1 ? .24 : 1]
        const lift = brows(d, upper ? 1 - t : 0)
        return bind(cut, (v,p) => {
          lift(v,p)
          const close = .27 * top[i] + .73 * bottom[i]
          const aperture = upper ? 6.8 * p.browRaise - 3 * p.browFurrow - 3.2 * p.squint
            : 1.4 * p.browRaise - 5 * p.squint - 2 * p.smile
          const follow = p.gazeY * (upper ? 2.1 : 1.2)
          v.y += t * ((close - edge) * p.blink + weight * (sign * aperture - follow) * (1 - p.blink))
          if (t) v.z = Math.max(z - 1.2, depth(Math.abs(v.x - mid), v.y) + 1.3)
        })
      })
      base.splice(3, 0, ...lid)
      return base
    })
    skin.strip(...rows)
  }
}

// Skin the lower cheek and chin to the mandibular hinge. Keep the upper
// lip independently mobile so it can purse, smile and uncover the incisors.
const angle = p => .138 * p.jaw
function hinge(v, p, w) {
  const a = angle(p) * w
  const dy = v.y - 198, dz = v.z - 12
  v.y = 198 + dy * Math.cos(a) + dz * Math.sin(a)
  v.z = 12 + dz * Math.cos(a) - dy * Math.sin(a)
}

function lips(skin, lining, side, nose, chin) {
  const dx = [0,4,8,12,16,20,24,28,31,34,37,40,44,48,53,58,62,66,68]
  const inner = [255,255,254.6,254.6,254.9,255,255.6,256.5,257,257.6]
  const upper = [248,247.3,246.4,246.5,247.7,249.1,251.3,254,255.7,257.6]
  const lower = [266,265.9,265.8,265.2,264.8,264,262,259.8,258.3,257.6]
  const outside = [[257.4,96],[257,94],[256.5,91],[256,86],[255,79],[254,68],[253,53],[252,37],[251,21]]
  const corners = outside.map(([y,z], i) => bind([mid + side * dx[i + 10], y, z], (v,p) => {
    const w = (1 - i / 8) ** 2
    v.x += side * w * (4 * p.wide - 10 * p.round + 2 * p.smile)
    v.y += w * (9 * p.jaw + 5 * p.frown - 9 * p.smile)
    v.z -= w * 3 * p.jaw
  }))
  for (const isUpper of [true,false]) {
    const edge = isUpper ? upper : lower
    const rows = [0,.55,1].map(t => {
      const row = inner.map((y,i) => {
        const a = dx[i] / 34
        const fullness = 1 - a ** 2
        const z = 98 + fullness * (isUpper ? 14 : 13) + (t === .55 ? 3 * fullness : 0)
        const vertex = [mid + side * dx[i], edge[i] + (y - edge[i]) * t, z]
        return bind(vertex, (v,p) => {
          const corner = a ** ((isUpper ? 3.8 : 2.8) - p.round)
          const open = isUpper ? -4.4 * p.jaw - (1 + t) * p.teeth : (15 + 7 * t) * p.jaw + 2 * p.teeth
          v.y += (9 * p.jaw + 5 * p.frown - 9 * p.smile) * corner + open * (1 - corner)
          v.x += side * a * (4 * p.wide - 11 * p.round + 2 * p.smile - 3 * p.jaw)
          v.z += fullness * (6 * p.round - 2 * p.wide) - (isUpper ? 3 * corner : 6 - 3 * corner) * p.jaw
        })
      })
      return row.concat(corners)
    })
    skin.strip(isUpper ? nose : chin, ...rows)
    // Turn both lips back into the mouth. The lining seals the corners
    // between the aperture and the deeper palate during a three-quarter turn.
    const rim = rows.at(-1).slice(0, inner.length)
    lining.strip(...[0,1].map(t => rim.map(v => {
      const [x,y,z] = v
      const surface = [x,y,z,0,0, t ? 0x180f16 : 0x1a1722]
      return bind(surface, (pt,p) => {
        v.move(pt,p)
        const a = Math.abs(x - mid) / 34
        pt.x += t * side * a * (4 - 8 * a)
        pt.y += t * (isUpper ? -7 : 7) * (1 - a)
        pt.z -= 40 * t
      })
    })))
  }
}

function dentition(head, pigment) {
  const mandible = joint(head, 'Mandible', mid, 198, 12)
  const cavity = new Surface(pigment)
  const vault = []
  for (const [y, z, center] of [[236,86,0x171013],[256,67,0x100d14],[276,72,0x261216],[285,66,0x16121b]]) {
    vault.push([-35,-29,-22,0,22,29,35].map(dx => [mid + dx, y, z - (dx / 6) ** 2, 0, 0,
      Math.abs(dx) > 25 ? 0x0e0b14 : center]))
  }
  cavity.strip(...vault)
  cavity.mount(head, 'Oral cavity')
  const tongue = new Surface(pigment)
  tongue.strip(...[[255,64,0x160e13],[259,77,0x321815],[264,88,0x5b2d21],[268,85,0x32161a]].map(([y,z,c]) =>
    [-26,-17,-9,0,9,17,26].map(x => [mid + x, y + x ** 2 * .012, z - x ** 2 * .02, 0, 0,
      Math.abs(x) > 16 ? 0x211319 : c])))
  tongue.mount(mandible, 'Tongue')
  const teeth = []
  for (const upper of [true, false]) {
    const enamel = new Surface(pigment)
    const arc = [0,8.7,16.1,22.2,27,31]
    for (let i = 1; i < arc.length; i++) {
      for (const side of [-1,1]) {
        const tooth = [[-9, -2, 0x422629],[-3, 0, 0x917669],[-.5, 0, 0xbca691],[0, -3, 0x917565]]
        enamel.strip(...tooth.map(([height,depth,c]) => [0,.08,.92,1].map(t => {
          const x = side * (arc[i-1] * (1 - t) + arc[i] * t)
          const bevel = !t || t === 1 ? .5 : 0
          const y = (upper ? 254 : 259.5) + (upper ? 1 : -1) * (height - bevel - x ** 2 / 470)
          return [mid + x, y, 102 + depth - bevel - x ** 2 / 39, 0, 0, i > 3 ? 0x503635 : c]
        })))
      }
    }
    const arch = joint(upper ? head : mandible, upper ? 'Maxillary arch' : 'Dental arch', mid, upper ? 203 : 198, 0)
    enamel.mount(arch, 'Incisors')
    teeth.push(arch)
  }
  return p => {
    mandible.rotation.x = angle(p)
    teeth[0].position.y = (1 - p.teeth) ** 2 * 6 - 2.9 * p.teeth * (1 - p.jaw)
    teeth[1].position.y = Math.min(9.5 - 12 * p.jaw, 3.5 + 12 * p.jaw) - 8 * (1 - p.teeth) - 4 * p.round
  }
}

// Each half of the skull runs from the midline out to the temple.
// Keep the same nineteen meridians down through the cheek, redistributing
// them around the orbital rim, nasal cartilage, then the mouth.
export function face(head, paint, pigment) {
  const skin = new Surface(paint)
  const lining = new Surface(pigment)
  const joints = [dentition(head, pigment)]
  for (const side of [-1,1]) {
    joints.push(eye(head,pigment,side))
    const contour = []
    function section(x,y,z) {
      const row = x.map((d,i) => [mid + side * d, Array.isArray(y) ? y[i] : y, z[i]])
      contour.push(row.at(-1))
      return row
    }
    const forehead = []
    for (const [y, width, depth] of [[36.5,0,0],[39,21,22],[46,37,43],[62,58,65],[84,77,83],[108,90,94],[132,98,99]]) {
      const row = Array.from({length:19}, (_,i) => {
        const a = i * Math.PI / 36
        const d = Math.sin(a) * width
        return bind([mid + side * d, y, Math.cos(a) * depth], brows(d, Math.max(0,(y - 105) / 70)))
      })
      forehead.push(row)
      contour.push(row.at(-1))
    }
    const orbitalX = [0,9,17,25,29,33,37,41,45,49,53,57,61,65,69,77,86,93,97]
    const ridge = section(orbitalX,
      [166,168,167,163,161,159,157,155,154,152,151,149,147,146,143,144,145,144,142],
      [109,110,112,113,113,112,111,110,108,106,104,101,99,96,92,85,72,42,1])
    ridge.forEach((v,i) => bind(v,brows(orbitalX[i],1)))
    skin.strip(...forehead,ridge)
    const cheek = section(orbitalX,
      [194,191,188,185,184,184,183,183,183,183,183,182,181,179,176,172,169,168,167],
      [115,107,99,96,97,98,98,98,98,97,96,94,92,89,87,81,68,38,0])
    sockets(skin,side,ridge,cheek)
    const nasalX = [0,6,11,15,18,22,26,30,35,40,45,51,57,64,72,79,86,91,96]
    const bridge = section(nasalX,
      [212,212,212,211,209,208,207,206,205,204,203,202,201,200,198,196,195,193,191],
      [128,125,113,105,103,102,101,101,101,100,99,97,93,89,81,73,60,42,0])
    const nose = section(nasalX,
      [220,220,221,221,222,219,218,217,216,215,214,213,211,210,209,208,207,206,204],
      [134,133,127,121,113,106,103,102,101,99,97,94,91,87,78,69,55,35,0])
    const philtrum = section([0,5,9,13,17,21,25,29,33,37,42,48,55,62,69,76,83,89,93],
      [232,230,228,226,224,225,225,225,225,225,225,224,223,222,221,220,219,217,216],
      [114,112,112,111,109,106,104,103,102,100,97,93,88,83,76,68,54,35,0])
    const muzzle = section([0,4,8,12,16,20,24,28,32,36,41,46,52,58,64,70,76,81,85],
      [240,240,239,239,240,241,242,243,244,244,244,244,243,242,241,240,239,238,236],
      [110,111,111,110,109,108,106,104,102,100,97,93,87,81,73,63,52,35,5])
    skin.strip(cheek,bridge,nose,philtrum,muzzle)
    contour.push([mid + side * 68,251,21])
    const chin = section([0,4,8,12,16,20,24,28,31,33,35,38,41,44,47,50,53,57,61],
      [278,277,277,276,275,274,273,272,271,270,269,268,267,266,265,264,263,262,260],
      [104,104,104,103,102,101,99,98,96,95,93,91,89,85,80,73,62,48,36])
    const edge = section([0,4,8,12,16,19,22,25,28,30,32,34,36,38,40,42,44,46,48],
      [304.5,304.5,304.5,304,303.8,303,300.5,298,295,293,291,289,287,285,283,281,279,277,275],
      [98,98,97,96,94,91,89,86,83,81,79,77,75,72,69,65,60,55,50])
    for (const v of [...chin,...edge]) bind(v, (pt,p) => hinge(pt,p,1))
    lips(skin,lining,side,muzzle,chin)
    skin.strip(chin,edge)
    // Wrap the back of the cranium and the underside of the mandible.
    const outline = [...contour,...edge.slice(0,-1).reverse()]
    const nape = outline.map(([x,y,z]) => {
      const f = Math.min(1,(y - 36) / 86,(305 - y) / 85)
      const back = [mid + (x - mid) * .77, y - Math.max(0,y - 220) * .25, z - 74 * f - Math.max(0,y - 245),
        mid + side * 57, 120, .36]
      if (y > 247) bind(back, (pt,p) => hinge(pt,p,.5))
      return back
    })
    const seam = outline.map(([x,y,z]) => {
      const cut = [x,y,z,mid + side * 48,119,.51]
      return y > 258 ? bind(cut,(pt,p)=>hinge(pt,p,1)) : cut
    })
    skin.strip(seam,nape)
    skin.fan([mid,160,-120,417,66,.4],nape)
  }
  // The movable boom and fins sit above the cheek. Source the occluded
  // skin from just inside the cheekbone so turning can't expose a copy.
  for (const v of skin.vertices.keys()) {
    const [x,y] = v
    if (v[3] !== undefined || y < 178 || y > 264) continue
    if (x > 467) {
      const limit = Math.max(474, 504 - (y - 177))
      v[3] = Math.min(x, limit - Math.max(0, x - limit) * .25)
    } else if (x < 354) {
      const limit = Math.min(352, 325 + (y - 183) * .45)
      v[3] = Math.max(x, limit + Math.max(0, limit - x) * .25)
    }
  }
  joints.push(skin.mount(head, 'Cranium, orbital ridges, lids and lips'))
  joints.push(lining.mount(head, 'Buccal lining'))
  return p => { for (const update of joints) update(p) }
}
