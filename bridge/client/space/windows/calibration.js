// Seconds from the host's test start. The TV and isolated display share
// these cues even if the mission clock is paused or playing a recording.
export const calibrationCues={
  damage:{alertAt:2.65,restoreAt:14.7,clearAt:18.9,end:21,hits:[
    {at:1.15,absorbed:24,hullDamage:0},
    {at:3,absorbed:0,hullDamage:16},
    {at:6.1,absorbed:0,hullDamage:19},
    {at:9.3,absorbed:0,hullDamage:21},
    {at:12.3,absorbed:0,hullDamage:14}
  ]},
  repair:{alertAt:.84,restoreAt:3.84,clearAt:8,end:10,hits:[
    {at:.93,absorbed:0,hullDamage:22}
  ]},
  alert:{alertAt:0,restoreAt:9,end:12,hits:[]},
  panels:{alertAt:null,restoreAt:null,hits:[],openAt:[0,.18,.36]},
  repaired:{alertAt:null,restoreAt:null,hits:[],openAt:[]}
}

export function smooth(t) {
  t=Math.max(0,Math.min(1,t))
  return t*t*(3-2*t)
}

// Advance with the painted frames, steering gently back to the host's
// estimate. A burst of delayed packets or a slow first draw must not seek
// past the opening stroke of a hatch. A new viewer joins at the current cue.
export function calibrationPlayhead() {
  let prior,previous,age
  return (test,estimate,dt)=>{
    const restart=test!==prior || (estimate<.4 && previous-estimate>.25)
    if(restart)age=Math.max(0,estimate)
    else {
      const step=Math.min(1/15,dt)
      const error=estimate-age-step
      age+=step*(1+Math.max(-.08,Math.min(.08,error*2)))
    }
    prior=test
    previous=estimate
    return age
  }
}

// A small impulse at the mounted eye, with zero displacement on contact.
// The physical wall and all mask edges remain locked to the projector.
export function impactPitch(game) {
  const hit=game.events.at(-1)
  if(!hit)return 0
  const t=game.time-hit.time
  if(t<0 || t>=1)return 0
  const force=hit.hullDamage ? hit.hullDamage/20 : .34
  return .012*force*Math.sin(t*22)*Math.exp(-t*5.6)*(1-smooth((t-.6)/.4))
}
