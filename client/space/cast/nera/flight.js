import * as T from 'three'
import { Surface, joint, bind } from './sculpt.js'

export function cockpit(root, background) {
  // A dedicated clean plate spans the entire set, including the seat back
  // and the bulkhead behind the crest. Project it across the stepped hull.
  const photo = new T.MeshBasicMaterial({ map: background, side: T.DoubleSide })
  const hull = new Surface(photo)
  const glass = [], ribs = []
  for (const [y,left,right,frame] of [
    [0,249,677,789],[44,227,621,721],[76,210,585,670],[84,207,591,654],
    [157,178,624,693],[260,137,670,747],[337,124,699,791],[471,65,760,799],
  ]) {
    ribs.push([
      [0,y,-372],[left * .74,y,-414],[left,y,-445],[left + 12,y,-470],
      [412,y,-514],[right - 12,y,-490],[right,y,-432],[frame - 28,y,-321],[frame,y,-358],
    ])
    glass.push([[frame,y,-918],[836,y,-860]])
  }
  hull.strip(...ribs)
  hull.strip(...glass)
  hull.mount(root, 'Shuttle window, instruments and planetary limb')

  const seat = new Surface(photo)
  seat.strip(...[[259,194,581,-239],[268,185,591,-217],[281,174,600,-210],[472,104,666,-152]]
    .map(([y,a,b,z]) => [[a,y,z],[a + 19,y,z + 21],[414,y,z - 14],[b - 18,y,z + 23],[b,y,z]]))
  seat.mount(root, 'Bucket seat')
}

function throat(root, paint) {
  const neck = new Surface(paint)
  const sections = [218,243,268,288,305,318,333,353].map(y => {
    const ring = []
    for (let i = 0; i <= 24; i++) {
      const a = (i - 12) * Math.PI / 12
      const dx = 60 * Math.sin(a)
      const x = 417 + dx, z = 54 * Math.cos(a) - 6
      const jawline = 305 - Math.max(0, Math.abs(dx) - 16) * .88
      const bottom = 324 - 8 * (dx / 60) ** 2
      const uvY = Math.min(bottom, Math.max(jawline + 1.5, y))
      const v = [x,y,z,417 + dx * .97,uvY,Math.cos(a) < 0 ? .5 : 1]
      const w = Math.min(1,(348 - y) / 102)
      ring.push(bind(v, (pt,p) => {
        const angle = p.yaw * w
        pt.x = 417 + dx * Math.cos(angle) + z * Math.sin(angle) + (y - 204) * w * p.roll
        pt.y += z * p.pitch * w
        pt.z = z * Math.cos(angle) - dx * Math.sin(angle) - (y - 204) * w * p.pitch
      }))
    }
    return ring
  })
  neck.strip(...sections)
  return neck.mount(root, 'Throat')
}

// Harness webbing runs over each shoulder and through a chamfered brass
// adjuster. Its top edge rolls over the shoulder toward the seat.
function harness(straps, side) {
  const left = side < 0
  const path = left ? [
    [227,354,282,335,-17], [230,346,282,335,3],
    [239,350,291,341,43], [253,380,304,371,87],
    [263,412,315,404,116], [278,456,329,449,148], [283,480,335,473,154],
  ] : [
    [545,335,595,356,-16], [545,335,593,345,3],
    [541,343,593,353,45], [536,371,587,380,90],
    [528,405,580,415,117], [521,449,572,457,145], [519,474,570,480,151],
  ]
  straps.strip(...path.map(([x,y,u,v,z]) => [
    [x,y,z],[x + 5,y - 1,z + 5],[u - 5,v - 1,z + 6],[u,v,z + 1],
  ]))

  const cx = left ? 294 : 552, cy = left ? 432 : 433
  const ring = (w,h,z,bevel = 4) => [
    [-w,-h+bevel],[-w+bevel,-h],[w-bevel,-h],[w,-h+bevel],
    [w,h-bevel],[w-bevel,h],[-w+bevel,h],[-w,h-bevel],[-w,-h+bevel],
  ].map(([x,y]) => [cx + x - side * .18 * y, cy + y + side * .164 * x, z + .55 * y])
  straps.strip(ring(38,23,137),ring(37,22,149),ring(33,19,155),ring(24,9,155,1),ring(24,8,142,1))
}

export function suit(root, paint) {
  const neck = throat(root,paint)
  const body = joint(root, 'Flight suit',417,468,-18)
  const jacket = new Surface(paint)
  const straps = new Surface(paint)
  jacket.strip(
    [[314,303,-74],[340,289,-86],[416,272,-94,340,289],[492,290,-86],[512,303,-74]],
    [[314,360,-31],[340,373,-36],[416,377,-44],[490,372,-36],[512,360,-31]],
  )
  jacket.strip(...[0,1,2,3].map(i => {
    const radius = [66,68,80,101][i]
    return [-1,-.7,-.35,0,.35,.7,1].map(t => [
      416.5 + t * radius, [326,364,390,480][i] - t*t*10, [61,78,86,105][i] - t*t*32,
    ])
  }))
  // Shoulder panels, lapels and piping.
  jacket.strip(
    [[74,466,-52],[89,427,-41],[110,387,-25],[185,359,-19],[239,353,-13],[300,335,-18],[315,303,-28],[326,304,2]],
    [[91,472,10],[102,448,21],[132,408,37],[193,375,49],[245,367,47],[311,358,42],[325,322,35],[334,327,55]],
    [[102,477,31],[116,463,48],[186,466,80],[219,427,94],[259,421,97],[336,392,87],[362,352,81],[373,347,87]],
    [[109,480,48],[123,480,63],[190,480,97],[230,480,112],[262,480,125],[366,423,121],[368,421,108],[378,419,111]],
    [[113,495,52],[127,495,68],[196,495,101],[235,495,117],[266,495,128],[374,480,133],[385,480,129],[398,480,125]],
  )
  jacket.strip(
    [[745,467,-55],[729,429,-42],[715,395,-22],[650,362,-13],[587,354,-12],[526,338,-15],[512,304,-22],[501,304,2]],
    [[732,475,12],[710,451,25],[697,409,36],[643,375,51],[576,372,52],[513,358,42],[501,321,34],[494,327,54]],
    [[720,478,32],[683,465,49],[636,447,81],[589,421,93],[552,421,95],[497,391,88],[476,353,80],[465,347,87]],
    [[704,480,47],[657,480,62],[612,480,96],[570,480,111],[539,480,123],[480,422,120],[475,421,107],[464,418,111]],
    [[697,495,52],[655,495,67],[609,495,101],[562,495,118],[533,495,126],[472,480,132],[462,480,128],[449,480,125]],
  )
  jacket.mount(body, 'Leather jacket, roll neck and collar')
  for (const side of [-1,1]) harness(straps,side)
  straps.mount(body, 'Webbing and brass buckles')
  return p => {
    neck(p)
    body.position.y = -468 + 1.8 * p.energy
    body.rotation.y = p.yaw * .09
    body.rotation.z = p.roll * .1
  }
}
