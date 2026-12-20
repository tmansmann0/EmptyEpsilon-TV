import * as T from 'three'
import { joint, features, finish } from './human/model.js'
import { sculpt } from './human/face.js'
import { hair } from './human/hair.js'
import { uniform } from './human/uniform.js'
import { portrait } from './human/portrait.js'
import { markings } from './human/markings.js'

export async function createHuman({ appearance, background }) {
  const a = features(appearance)
  const root = new T.Group(), actor = new T.Group()
  root.name = 'Human'
  root.userData.background = a.background
  actor.name = 'Actor'
  actor.position.y = 233
  const set = new T.Mesh(new T.PlaneGeometry(832,466), new T.MeshBasicMaterial({ map: background }))
  set.name = 'Set'
  set.position.z = -420
  root.add(set, actor)

  const head = joint(actor, 'Atlas', 0, 174, 0)
  head.bone.scale.set(a.width, a.height, 1)
  const cloth = finish(a)
  const paint = new T.MeshBasicMaterial({ side:T.DoubleSide, vertexColors:true })
  const source = await portrait()
  const marks = markings(a)
  const skin = finish(a, marks, source)
  if (source) skin.addEventListener('dispose', () => source.dispose())
  if (marks) skin.addEventListener('dispose', () => marks.dispose())
  const animate = []
  const rig = { a, actor, head: head.body, paint, skin, cloth, source, animate }
  uniform(rig)
  sculpt(rig)
  hair(rig)
  return { root, update(pose) {
    head.bone.rotation.set(pose.pitch, pose.yaw, pose.roll, 'YXZ')
    for (const move of animate) move(pose)
  } }
}
