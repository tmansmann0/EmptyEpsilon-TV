import { T, joint, finish, enamel } from './mesh.js'
import { speaker } from './speaker.js'
import { exuari } from './exuari.js'
import { kraylor } from './kraylor.js'
import { skandar } from './skandar.js'
import { hive } from './nonhuman.js'
import { machine } from './ghost.js'
import { wardrobe } from './wardrobe.js'
import { media } from '../../../peoples/media.js'
import { raceBy } from '../../../peoples/catalog.js'

const builders={kraylor, exuari, skandar, arlenian:speaker, ghost:machine, ktlitan:hive}
const materials={kraylor:'cloth',exuari:'cloth',ktlitan:'chitin',arlenian:'crystal'}
export async function createAlien({appearance:a,background}) {
  const race=raceBy(a.species)
  const texture=typeof document==='undefined'?null:await new T.TextureLoader().loadAsync(media(race.sheet))
  if (texture) texture.colorSpace=T.SRGBColorSpace
  const root=new T.Group(), actor=new T.Group()
  root.name=race.name
  actor.name='Actor'
  actor.position.y=233
  const set=new T.Mesh(new T.PlaneGeometry(832,466),new T.MeshBasicMaterial({map:background}))
  set.name='Set'
  set.position.z=-420
  root.add(set,actor)
  const neck=joint(actor,'Atlas',0,a.species==='ghost'?222:171,0)
  const r={a,actor,group:race.sexes.find(s=>s.id===a.sex),head:neck.body,texture,moves:[]}
  if (race.form!=='wrap') Object.assign(r,{skin:finish(texture,a),paint:enamel()})
  if (materials[a.species]) r.detail=enamel(materials[a.species])
  builders[a.species](r)
  if (race.form==='uniform') wardrobe(r)
  return {root,update(p){
    neck.bone.rotation.set(p.pitch,p.yaw,p.roll,'YXZ')
    for (const move of r.moves) move(p)
  }}
}
