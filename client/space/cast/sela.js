import * as T from 'three'
import { joint } from './sela/surface.js'
import { uniform } from './sela/uniform.js'
import { face } from './sela/face.js'
import { hair, braid, plait } from './sela/hair.js'

// Continue the skin under the free forelock with the opposite temple,
// and the jacket finish just below the edges of the moving braid.
function underHair(frame) {
  const data = new Uint8Array(frame.data)
  const pixels = new Uint32Array(data.buffer)
  function fill(sections, sample) {
    for (let i = 1; i < sections.length; i++) {
      const [y0,l0,r0] = sections[i-1], [y1,l1,r1] = sections[i]
      for (let y = y0; y < Math.min(y1, frame.height); y++) {
        const t = (y-y0) / (y1-y0)
        const l = Math.floor(l0 + (l1-l0)*t), r = Math.ceil(r0 + (r1-r0)*t)
        for (let x = l; x < r; x++) {
          pixels[y*frame.width+x] = pixels[sample(x,y,l,r)]
        }
      }
    }
  }
  fill([[17,406,419], [25,394,421], [41,376,405], [77,371,395], [104,367,386], [152,359,363]],
    (x,y) => (y-2)*frame.width + 834 - x)
  fill(plait.filter(([y]) => y >= 260), (x,y,l,r) =>
    y*frame.width + (y > 341 && x > (l+r)*.5 ? r+2 : l-2))
  const map = new T.DataTexture(data, frame.width, frame.height)
  map.flipY = true
  map.colorSpace = T.SRGBColorSpace
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  return map
}

export function createSela({ texture, frames, background }) {
  const root = new T.Group()
  root.name = 'Warden Sela Orr'
  root.position.set(-416,233,0)
  const stationSet = new T.Group(), actor = new T.Group()
  stationSet.name = 'Set'
  actor.name = 'Actor'
  root.add(stationSet, actor)
  const head = joint(actor, 'Atlas', 418,174,0)
  const material = map => new T.MeshBasicMaterial({ map, side: T.DoubleSide, vertexColors: true })
  const finish = material(texture), skin = material(underHair(frames[0])), paint = material(null)
  const city = new T.Mesh(new T.PlaneGeometry(832,466), new T.MeshBasicMaterial({ map: background }))
  city.name = 'Storm, sea platforms and control room'
  city.position.set(416,-233,-420)
  stationSet.add(city)
  const neck = uniform(actor, skin)
  const express = face(head.body, skin, paint)
  hair(head.body, skin, finish)
  const plait = braid(actor, finish)

  return { root, update(pose) {
    head.bone.rotation.set(pose.pitch, pose.yaw, pose.roll, 'YXZ')
    express(pose)
    neck(pose)
    plait(pose)
  } }
}
