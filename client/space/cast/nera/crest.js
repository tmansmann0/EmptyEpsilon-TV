import { Surface, joint } from './sculpt.js'

// A swept, triangular crown. The base grows out of the forehead and
// curls around the rear of the comms band on its way back to the tip.
function horn(head, paint, side) {
  const left = side < 0
  const pivot = joint(head, 'Cranial crest',418 + side * 42,77,34)
  const ridge = new Surface(paint)
  const point = ([x,y,z]) => {
    const u = left ? x : 833 - x
    if (x <= 349 && y >= 65) return [u,y,z, left ? 323 : 510, 63]
    return [u,y,z,u + (x < 275 ? -side * 8 : 0), y + (y < 48 ? 2.5 : 0)]
  }
  const rings = [
    [[418,121,97],[378,85,79],[349,73,36],[313,99,-27],[350,77,-60],[393,71,-43]],
    [[382,46,49],[356,58,67],[345,66,33],[312,82,-35],[341,56,-68],[377,45,-31]],
    [[367,32,36],[336,42,53],[323,59,22],[305,61,-38],[330,40,-68],[363,31,-31]],
    [[346,16.5,7],[323,30,38],[300,36,6],[290,40,-41],[313,23,-61],[342,17,-28]],
    Array(6).fill([271.5,18,-48]),
  ].map(r => r.concat([r[0]]).map(point))
  // Use the darker, lower edge of the crest as the return surface.
  for (const row of rings) {
    for (let i = 4; i <= 6; i++) {
      row[i][3] = left ? 320 : 513
      row[i][4] = 52
      row[i][5] = .81
    }
  }
  ridge.strip(...rings)
  ridge.mount(pivot, 'Forked turquoise crest')
  return p => {
    pivot.rotation.x = -.046 * p.flare
    pivot.rotation.z = .027 * side * (p.flare + .3 * p.browRaise)
  }
}

function fin(head,paint,side) {
  const pivot = joint(head, 'Gill hinge',417 + side * 81,218,51)
  const sail = new Surface(paint)
  const rows = [
    [[206.5,160.5,-63],[246,165,-44],[277,168,-20],[300,173,7],[322,182,35]],
    [[236,178,-53],[259,172,-32],[276,174,-5],[308,185,19],[326,194,51]],
    [[248,190,-38],[270,185,-12],[294,188,13],[314,196,32],[330,205,58]],
    [[260,216,-25],[277,209,3],[297,211,24],[319,216,47],[339,220,66]],
    [[254.5,229,-11],[280,223,12],[299,221,31],[322,227,55],[343,238,70]],
    [[286,239,1],[301,235,28],[313,233,43],[332,239,64],[349,248,73]],
    [[303,252,4],[317,247,25],[322,248,45],[339,252,66],[351,258,71]],
    [[312.5,265.5,3],[325,259,28],[333,257,48],[343,256,61],[351,258,71]],
  ].map(row => row.map(([x,y,z]) => {
    const u = side < 0 ? x : 833 - x - Math.max(0, (x - 320) * .08)
    // Extend the membrane under the headset and boom without borrowing
    // their dark hardware colours for the mobile fin.
    if (side > 0 && x >= 300 && y < 226) {
      return [u,y,z,Math.max(u,548 - Math.max(0, y - 192) * 1.25), y + (y < 189 ? 7 : 0)]
    }
    return [u,y,z,u,y + (x >= 300 && y < 189 ? 8 : 0)]
  }))
  for (const row of rows) {
    const [x,y,z,u,v] = row.at(-1)
    row.push([x - side * 17,y - 2,z - 26,u,v,.63])
  }
  const back = rows.map(row => row.map(([x,y,z]) => [
    x,y,z - 7,417 + side * 112,226,.39,
  ]))
  sail.strip(...rows)
  sail.strip(...back)
  for (const seam of [0, rows.length - 1]) sail.strip(rows[seam],back[seam])
  for (const seam of [0,5]) sail.strip(rows.map(r=>r[seam]),back.map(r=>r[seam]))
  sail.mount(pivot, 'Scalloped cheek fin')
  return p => {
    pivot.rotation.y = -side * (.28 * p.flare + .045 * p.browRaise)
    pivot.rotation.z = side * (.104 * p.flare - .046 * p.frown + .022 * p.energy)
    pivot.rotation.x = -.05 * p.jaw
  }
}

function headset(head,paint) {
  const band = new Surface(paint)
  for (const side of [-1,1]) {
    const cx = 417
    const arch = []
    for (let i = 0; i <= 12; i++) {
      const a = i * Math.PI / 24
      const row = []
      for (const [r,z] of [[.92,-20],[.926,1],[.984,5],[1,-5],[1,-20],[.92,-20]]) {
        const bend = Math.max(0, 1 - Math.abs(i - 7) / 2)
        const x = cx + side * (117 * r * Math.sin(a) - 7 * bend)
        const y = 145 - 120 * r * Math.cos(a)
        row.push(i <= 9 ? [x,y,z + 36 * bend,cx + side * 15,145 - 119 * r] : [x,y,z])
      }
      arch.push(row)
      if (i === 9) arch.push(row.map(v => v.slice(0,3)))
    }
    band.strip(...arch)
    const pad = [[137,110,2],[142,110,12],[151,110,13],[173,110,13],[184,110,10],[189,110,3]].map(([y,dx,r]) => {
      const row = []
      for (let i = 0; i <= 12; i++) {
        const a = i * Math.PI / 6
        const x = cx + side * (dx + r * Math.sin(a))
        row.push([x,y,r * 2.6 * Math.cos(a),x,Math.min(y,177)])
      }
      return row
    })
    band.strip(...pad)
  }
  band.mount(head,'Headband and earpieces')

  const mic = new Surface(paint)
  const boom = [
    [[524,176,23],[532,176,23]],[[522,187,60],[529,189,60]],
    [[516,199,87],[522,205,87]],[[497,207,105],[500,215,105]],
    [[493,208,112],[498,218,112]],[[480,214,117],[485,225,117]],[[478,216,117],[479,224,117]],
  ].map(([a,b]) => {
    const section = []
    for (let j = 0; j <= 8; j++) {
      const angle = j * Math.PI / 4
      const t = .5 + .5 * Math.cos(angle)
      section.push([a[0] * t + b[0] * (1 - t), a[1] * t + b[1] * (1 - t),
        a[2] + Math.sin(angle) * 4])
    }
    return section
  })
  mic.strip(...boom)
  mic.fan([478,220,117],boom.at(-1))
  mic.mount(head,'Boom microphone')
}

export function crest(head, paint) {
  headset(head,paint)
  const joints = []
  for (const side of [-1,1]) joints.push(horn(head,paint,side),fin(head,paint,side))
  return p => { for (const update of joints) update(p) }
}
