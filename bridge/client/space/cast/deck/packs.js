// Pure data, also read by the host. Neither render path imports the other.
// The call model is a portrait dispatcher ID. The deck model is a species
// ID passed to createDeckActor. Skandar additionally ships an editable GLB.
const plans={
  human:['human',.975],osari:['osari',1.051],kraylor:['saurians',1.151],
  exuari:['saurians',.862],ktlitan:['hive',.901],arlenian:['ethereal',1.116],
  ghost:['ethereal',.791],skandar:['skandar',1]
}

export function representations(race){
  const {id}=race
  const [source,scale]=plans[id]
  return {
    callPortrait:{model:id,sheet:'/assets/portraits/'+id+'.webp'},
    fullBody:{
      species:id,model:id,entry:'client/space/cast/deck/index.js',factory:'createDeckActor',
      source:'client/space/cast/deck/'+source+'.js',scale,
      forms:id==='ghost'?['full','floating']:['full'],
      ...race.fullBody
    }
  }
}
