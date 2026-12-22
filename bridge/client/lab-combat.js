export const maxHull=100
const returnFireSeconds=8

export function freshCombat() {
  return {player:maxHull,contact:maxHull,enemy:maxHull,returnFireTarget:null,returnFireUntil:0}
}

export function canAttack(combat,time,source='epsilon') {
  const shooterHull=source==='epsilon'?combat.player:source==='enemy'?combat.enemy:0
  return shooterHull>0 && combat.contact>0 && time>=combat.returnFireUntil
}

export function attackContact(combat,time,source='epsilon') {
  if (!canAttack(combat,time,source)) return null
  const damage=Math.min(24,combat.contact)
  const contact=combat.contact-damage
  const returnFireTarget=contact>0?(source==='epsilon'?'player':'enemy'):null
  const returnFireUntil=returnFireTarget?time+returnFireSeconds:0
  return {damage,combat:{...combat,contact,returnFireTarget,returnFireUntil}}
}

export function fireFromContact(combat,time,target=combat.returnFireTarget,allowFirstStrike=false) {
  if ((target!=='player' && target!=='enemy') || !combat[target] || !combat.contact) return null
  const reactive=target===combat.returnFireTarget && time<combat.returnFireUntil
  if (!reactive && !allowFirstStrike) return null
  const damage=Math.min(25,combat[target])
  return {damage,target,reactive,combat:{...combat,[target]:combat[target]-damage,returnFireTarget:null,returnFireUntil:0}}
}

const attitudes={
  disabled:{label:'Disabled',emotion:'grief',direction:'Your weapons are down. Focus on survival and getting your crew to safety.'},
  won:{label:'Epsilon disabled',emotion:'resolve',direction:'Epsilon cannot fire. Respond to the outcome in character and decide what to ask of their crew.'},
  desperate:{label:'Desperate',emotion:'fear',direction:'Your hull is near failure. Let urgency show and weigh protecting your crew against fighting back.'},
  shaken:{label:'Shaken',emotion:'concern',direction:'Your ship is badly damaged. Sound rattled and reconsider whether a truce is worth more than another shot.'},
  leverage:{label:'Defiant',emotion:'resolve',direction:'Epsilon is down to half hull or less. Sound more resolute, but keep your own damage in mind.'},
  guarded:{label:'Guarded',emotion:'wary',direction:'The hit put you on guard. Be less trusting and more direct, while staying true to your character.'},
  composed:{label:'Composed',emotion:'neutral',direction:'Your ship and Epsilon are intact. Maintain your usual demeanor.'}
}

export function contactAttitude({player,contact}) {
  if (!contact) return attitudes.disabled
  if (!player) return attitudes.won
  if (contact<=30) return attitudes.desperate
  if (player<=50 && contact>player) return attitudes.leverage
  if (contact<=55) return attitudes.shaken
  return contact<maxHull?attitudes.guarded:attitudes.composed
}

export function combatReadout(combat) {
  return `Your hull is at ${combat.contact} of ${maxHull} HP. Epsilon’s hull is at ${combat.player} of ${maxHull} HP. The other enemy’s hull is at ${combat.enemy} of ${maxHull} HP. ${contactAttitude(combat).direction}`
}
