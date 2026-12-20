import * as T from 'three'
import { joint, finish } from './human/model.js'
import { features } from './osari/form.js'
import { markings } from './osari/markings.js'
import { paint } from './osari/paint.js'
import { sculpt } from './osari/face.js'
import { hingeY, hingeZ, swing } from './osari/mouth.js'
import { ornaments } from './osari/fins.js'
import { uniform } from './osari/attire.js'

export function createOsari({ appearance, background, plate }) {
  const a = features(appearance)
  const root = new T.Group(), actor = new T.Group()
  root.name = 'Osari'
  root.userData.background = a.background
  actor.name = 'Actor'
  actor.position.y = 233
  const set = new T.Mesh(new T.PlaneGeometry(832,466),new T.MeshBasicMaterial({map:background}))
  set.name = 'Set'
  set.position.z = -420
  root.add(set,actor)

  const atlas = joint(actor,'Atlas',0,177,0)
  const jaw = joint(atlas.body,'Jaw hinge',0,hingeY,hingeZ)
  const rig = {
    a, actor, head:atlas.body, chin:jaw.body, finish:finish(a),
    paint:new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}), animate:[],
  }
  paint(rig,plate,markings(a))
  uniform(rig)
  sculpt(rig)
  ornaments(rig)
  return {
    root,
    update(pose) {
      atlas.bone.rotation.set(pose.pitch,pose.yaw,pose.roll,'YXZ')
      jaw.bone.rotation.x = pose.jaw * swing
      for (const update of rig.animate) update(pose)
    },
  }
}
