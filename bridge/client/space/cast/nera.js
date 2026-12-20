import * as T from 'three'
import { joint } from './nera/sculpt.js'
import { face } from './nera/face.js'
import { cockpit, suit } from './nera/flight.js'
import { crest } from './nera/crest.js'

export function createNera({ texture, background }) {
  const root = new T.Group()
  root.name = 'Navigator Nera Tal'
  root.position.set(-416, 233, 0)
  root.userData.origin = new T.Vector3()
  const lamp = new T.DirectionalLight(0xfff8e9, .2 * Math.PI)
  lamp.position.set(850, 140, 490)
  root.add(lamp, new T.AmbientLight(0xffffff, .86 * Math.PI))

  const paint = new T.MeshLambertMaterial({
    map: texture, flatShading: true, side: T.DoubleSide, vertexColors: true,
  })
  const pigment = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
  const set = joint(root, 'Set', 0, 0, 0)
  const actor = joint(root, 'Actor', 0, 0, 0)
  cockpit(set, background)
  const animateSuit = suit(actor, paint)
  const head = joint(actor, 'Atlanto-occipital joint', 417, 203, 0)
  const animateFace = face(head, paint, pigment)
  const animateCrest = crest(head, paint)
  function update(p) {
    head.rotation.set(p.pitch, p.yaw, p.roll, 'YXZ')
    animateFace(p)
    animateCrest(p)
    animateSuit(p)
  }
  return { root, update }
}
