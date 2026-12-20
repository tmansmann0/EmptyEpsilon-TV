import { Surface, clamp, mix } from './surface.js'
import { eyelids } from './eyes.js'
import { mouth } from './mouth.js'

// Cross sections through the frontal bone, recessed orbits, malar arch,
// nasal bridge, alae and philtrum. The two sides share the median seam.
const offsets = [0, 6, 12, 17, 21, 25, 29, 33, 37, 41, 45, 49, 53, 57, 61, 65, 69, 75, 80, 85]
const sections = [
  [ 49, 73,73,73,72,71,70,69,68,67,64,60,55,50,44,38,31,25,17, 5,-11],
  [ 70, 86,86,86,85,85,84,83,82,80,77,74,70,66,61,55,49,42,32,21,  1],
  [ 90, 91,91,91,91,90,90,89,88,86,84,82,80,76,71,66,61,54,44,30, 10],
  [104, 92,92,92,92,92,91,91,89,88,87,85,83,80,76,71,65,58,47,34, 13],
  [114, 93,93,93,94,94,94,93,92,91,89,88,85,82,78,73,66,59,48,35, 12],
  [121, 94,94,95,96,96,96,94,93,92,91,90,87,85,80,74,68,60,50,36, 12],
  [126, 94,94,96,98,98,97,96,95,93,92,90,88,85,81,75,68,60,50,37, 14],
  [131, 93,93,94,95,94,93,92,91,90,88,86,84,82,79,73,66,60,51,38, 13],
  [135, 91,91,90,87,87,86,85,84,84,83,81,80,79,76,71,66,60,51,38, 13],
  [150, 92,89,83,79,78,78,77,76,75,75,75,75,74,73,71,68,64,55,39, 11],
  [166,103,98,89,84,83,82,82,82,83,84,84,84,83,82,80,77,72,63,44, 12],
  [175,111,107,96,90,86,84,84,85,86,87,87,86,84,82,79,75,70,59,42, 13],
  [184,118,115,103,96,90,87,85,85,86,86,85,83,81,78,74,70,65,53,39,12],
  [191,123,120,109,104,95,90,86,84,84,83,82,80,77,74,70,65,59,48,34,10],
  [196,124,122,113,108,97,92,88,85,83,82,80,77,74,71,66,61,55,45,32, 8],
  [200,119,116,105,104,96,92,89,86,83,81,78,75,71,68,63,57,52,43,31, 7],
  [204,110,107,101, 97,94,92,89,86,83,80,77,73,70,67,61,56,51,42,30, 6],
  [209, 99, 99, 98, 96,94,92,89,86,83,79,76,73,70,66,60,55,50,41,29, 6]
]

function brow(p, pose, weight = 1) {
  const d = Math.abs(p.x - 418)
  const inner = clamp((60 - d) / 32)
  const lift = weight * clamp((p.y - 90) / 29) * clamp((79 - d) / 20)
  const pinch = pose.browFurrow * inner
  p.x -= Math.sign(p.x - 418) * Math.min(1, d / 12) * pinch * lift * 3
  const bias = (pose.browBias || 0) * clamp(d / 20) * Math.sign(p.x - 418)
  p.y += lift * (pinch * 5.4 - pose.browRaise * (3.9 + inner * 4.6) - 4.6 * bias)
  p.z += lift * (pinch * 2 + pose.browRaise)
}

function midFace(p, pose) {
  const distance = Math.abs(p.x - 418)
  const cheek = clamp(1 - Math.abs(distance - 47) / 24) * clamp(1 - Math.abs(p.y - 174) / 23)
  const flare = pose.flare * clamp(1 - Math.abs(distance - 18) / 14) * clamp(1 - Math.abs(p.y - 198) / 12)
  p.x += Math.sign(p.x - 418) * (flare * 2.5 + cheek * pose.smile)
  p.y -= cheek * (pose.smile * 3 + pose.squint * 1.8) + flare * 1.5
  p.z += cheek * (pose.smile + pose.squint) * 2 + flare
}

export function face(head, skin, paint) {
  const face = new Surface()
  const eyes = []
  const maxilla = []
  for (const side of [-1, 1]) {
    const rows = sections.map(([y, ...depths], row) => depths.map((z, i) => {
      const d = offsets[i]
      const temple = clamp((104 - y) / 55)
      const taper = 1 - .48 * temple ** 1.2
      const x = 418 + side * (d * taper - clamp((y - 175) / 34) * Math.max(0, d - 69) * .65)
      const motion = row <= 8 ? brow : row > 10 && row < sections.length - 1 ? midFace : null
      return [x, y, z, x, y, 1, motion]
    }))
    face.patch(rows.slice(0, 9))
    const orbit = rows.slice(8, 11)
    face.patch(orbit.map(row => row.slice(0, 4)))
    face.patch(orbit.map(row => row.slice(16)))
    eyes.push(eyelids(face, head, paint, side, orbit.map(row => row.slice(3, 17)), brow))
    face.patch(rows.slice(10))
    maxilla.push(rows.at(-1))
  }
  const speak = mouth(head, face, paint, maxilla)
  const skinning = face.mount(head, skin, 'Brow, orbits, nose, cheeks and lips')
  return pose => {
    for (const swivel of eyes) swivel(pose)
    speak(pose)
    skinning(pose)
  }
}
