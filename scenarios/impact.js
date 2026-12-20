// The live actor receives the event directly. Scripted actors interrupt
// their previous line with a take recorded for this category of attacker.
export const distress={
  voss:{
    player:'Hold fast! Damage report! Epsilon! You fired on us during a parley!',
    fleet:'Ugh! Damage report! That missile came from your fleet. Call them off!',
    other:'Get down! Seal the aft bulkhead! Where did that missile come from?!'
  },
  nera:{
    player:'Ah! Epsilon, you hit us! Stop firing!',
    fleet:'Ah! No, no, no! That’s one of your ships! Call them off!',
    other:'Ah! Hold on! We’re hit! I’m losing control of the cutter!'
  },
  sela:{
    player:'Ah! Everybody down! Epsilon, you just fired on a passenger ferry!',
    fleet:'Ah! Get those children below! Epsilon, your fleet is firing on us!',
    other:'Ah! Everybody down! Get the children away from the windows! Now!'
  }
}

export function distressLine(channel,impact) {
  if (impact?.weapon!=='torpedo' || !impact.hull || !Object.hasOwn(distress,channel.voice)) return
  const blame=impact.attacker.player ? 'player' : impact.attacker.sameFaction ? 'fleet' : 'other'
  return distress[channel.voice][blame]
}
