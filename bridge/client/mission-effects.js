import {muzzle} from './classic-ballistics.js'
import {explosionStyleFor} from './combat-styles.js'

// Visual entities have their own lifetime and no damage. Convert their
// transforms once per simulation snapshot for the TV, radar and speakers.
const snapshots = new WeakMap()
export function missionEffects(g) {
  const cached=snapshots.get(g)
  if (cached?.time===g.time) return cached.effects
  const effects=[]
  let ships
  for (const o of g.legacyScenery || []) {
    const type=o.classicType
    const beam=type==='BeamEffect'
    if (!beam && type!=='ExplosionEffect' && type!=='ElectricExplosionEffect') continue
    const duration=o.lifetimeDuration ?? (beam ? 1 : 2)
    const time=o.lifetimeAt-duration
    if (!(duration>0) || !Number.isFinite(time) || g.time>=o.lifetimeAt) continue
    const event={id:'script/'+o.id,duration,time,scripted:true,radar:o.classicEffectRadar}
    if (beam) {
      if (!ships) {
        ships=new Map(g.objects.map(item=>[item.id,item]))
        ships.set(g.player.id??'player',g.player)
      }
      const source=ships.get(o.classicEffectSource)
      const target=ships.get(o.classicEffectTarget)
      if (!source || !target) continue
      const offset=o.classicEffectSourceOffset || [0,0,0]
      const targetOffset=o.classicEffectTargetOffset || [0,0,0]
      const from={id:source.id,...muzzle(source,{position:offset})}
      const to={id:target.id,x:target.x+(targetOffset[0]||0)/100,y:target.y-(targetOffset[1]||0)/100}
      effects.push({...event,from,to,offset,targetOffset,type:'fire',weapon:'beam',texture:o.classicEffectTexture,
        fireRing:o.classicEffectRing,color:o.color,sound:o.classicEffectSound,damage:(o.classicEffectSoundPower??1)*6})
    } else {
      const origin={x:o.x,y:o.y,id:o.id}
      effects.push({...event,type:'explosion',from:origin,to:origin,size:o.radius,electrical:type==='ElectricExplosionEffect',
        explosionStyle:explosionStyleFor(o)})
    }
  }
  snapshots.set(g,{time:g.time,effects})
  return effects
}
