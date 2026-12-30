import {generateNPC} from '../../client/npc.js'
import {factionBy} from '../../client/peoples/catalog.js'
import {isClassicPlayer} from './classic-crews.js'

const speakers = ['aiden','dylan','eric','ono_anna','ryan','serena','sohee','uncle_fu','vivian']

// Cast a contact lazily. The assignment stays with that contact throughout
// the mission, including redials, without changing Lua dialogue or postings.
export function qwenCaller(engine, hail) {
  if (!engine.qwenCast || !hail || hail.classicChat || hail.dialing || engine.state.classicRules?.interceptAllComms) return null
  const contact=engine.getObject(hail.id)
  if (!contact || isClassicPlayer(contact) || contact.uncrewed || !['ship','station'].includes(contact.kind)) return null
  if (!engine.qwenCast.has(hail.id)) {
    const seed=1+Math.floor(Math.random()*2147483646)
    const npc=generateNPC({seed,faction:factionBy(contact.faction)?.id,ship:contact.model})
    const speaker=speakers[Math.floor(Math.random()*speakers.length)]
    engine.qwenCast.set(hail.id,{npc,speaker})
  }
  return engine.qwenCast.get(hail.id)
}
