// Perform against the same mission clock on both screens. Darts of the eyes
// lead the head, the torso follows, then attention returns to the caller.
const clamp=v=>Math.max(0,Math.min(1,v))
const limit=v=>Math.max(-1,Math.min(1,v))
const bell=(t,at,width)=>Math.exp(-(((t-at)/width)**2))
const ease=v=>{const x=clamp(v);return x*x*(3-2*x)}
const noise=n=>{
  const v=Math.sin(n*127.27+53.4)*41659.2851
  return v-Math.floor(v)
}
const blink=t=>t<0 || t>.21?0:t<.055?ease(t/.055):1-ease((t-.073)/.137)
const glance=(t,start,hold)=>ease((t-start)/.088)*(1-ease((t-start-hold)/.13))

// Species can signal an emotion without a human face. Keep continuous
// weights alongside the muscle channels so a cue can interrupt another
// smoothly. Any unused weight is neutral.
export const moodKeys=['moodResolve','moodWary','moodConcern','moodAnger','moodRelief','moodSurprise','moodFear','moodGrief']
export function react(pose,key,amount) {
  const weight=clamp(amount)
  for (const id of moodKeys) pose[id]=pose[id]*(1-weight)+(id===key?weight:0)
}

const people={
  // Respiration period, head movement, eye-line bias, phase and recovery tempo.
  voss:[4.8,.76,-1,47,1],
  nera:[3.46,1.06,1,213,1.14],
  sela:[4.14,.97,-1,532,.93]
}

// Treat a generated performer's timing as part of their identity. It follows
// them between ships and missions, independently of their appearance.
export function mannerisms(seed) {
  const poise=noise(seed+98)
  const poses=['resolve','wary','concern','neutral']
  return {
    pose:poses[Math.floor(noise(seed+31)*poses.length)],
    movement:.64+.42*poise,side:noise(seed+7)<.5?-1:1,
    period:4.9-1.36*poise+.34*noise(seed+15),
  }
}

// The line starts when the call is answered. Playback and scrubbing
// resolve its current acting beat from the mission clock.
export function deliveryAt(delivery,time) {
  if (!delivery || !Number.isFinite(time) || time<delivery.at) return
  const since=time-delivery.at
  const mark=delivery.marks.findLast(m=>m[0]<=since)
  if (!mark) return
  const release=since-delivery.marks.at(-1)[0]-3.7
  if (release>=3) return
  return {emotion:mark[1],intensity:mark[2],gesture:mark[3],age:since-mark[0],mix:1-ease(release/3)}
}

function gesture(pose,{gesture,age},side) {
  const turn=glance(age,.15,1.1)
  const follow=bell(age,.83,.53)
  const lead=glance(age,.012,.98)
  if (gesture==='console' || gesture==='check') {
    const down=gesture==='console'
    pose.gazeX=pose.gazeX*(1-lead)+side*lead*(down?-.48:.86)
    pose.gazeY=pose.gazeY*(1-lead)+(down?-.76:.1)*lead
    pose.yaw+=side*(down?-.093:.15)*follow
    pose.pitch+=(down?.115:-.024)*follow
    pose.roll+=side*.033*follow
    pose.blink=Math.max(pose.blink,blink(age-1.09))
    pose.shift+=side*(down?-.43:.55)*follow
  } else if (gesture==='appeal' || gesture==='nod' || gesture==='no') {
    pose.gazeX*=1-.9*turn
    pose.gazeY*=1-.8*turn
    if (gesture==='nod') {
      pose.pitch+=.108*bell(age,.31,.16)-.038*bell(age,.62,.19)
      pose.blink=Math.max(pose.blink,.75*blink(age-.18))
    } else if (gesture==='no') {
      pose.yaw+=side*.12*(bell(age,.2,.16)-bell(age,.56,.175)+.41*bell(age,.86,.15))
      pose.squint=clamp(pose.squint+.2*follow)
    } else {
      pose.pitch-=.066*follow
      pose.browBias=limit(pose.browBias+side*.4*follow)
      pose.flare=clamp(pose.flare+.32*follow)
    }
  }
}

export function act(pose,time,hail,style,character,speaking,quiet,delivery) {
  const seed=hail?.npc?.seed ?? 1
  const [period,move,side,salt,tempo]=people[character] ||
    [3.4+noise(seed)*1.3,.74+.34*noise(seed+5),style.side,seed,.92+.21*noise(seed+43)]
  const id=salt+(hail?.session || 0)*17
  const t=time+noise(id)*17
  const recent=hail?.impact
  const age=recent?time-recent.time:Infinity
  const severity=age>=0 && age<22 ?
    (recent.weapon==='torpedo'?1:clamp(recent.damage/23))*(recent.hullDamage?.98:.76):0
  const shock=severity*Math.exp(-Math.max(0,age-4)/6.4)
  const active=speaking?.45:1
  const rest=ease((quiet-.21)/.64)
  const recovery=shock>0 && age>2.6
  const normal=t*2*Math.PI/period+.13*Math.sin(t*1.35)
  // Momentary held breath, two quick inhales, then progressively longer
  // breaths. Cross-fade to the original cycle without resetting its phase.
  const quick=shock ? Math.max(0,age-.45)*2*Math.PI*tempo/2.1+.22*Math.sin(age*3.15) : 0
  const tidal=phase=>.72*Math.sin(phase)+.18*Math.sin(2*phase-.38)
  const breath=tidal(normal)*(1-shock)+tidal(quick)*shock*1.92
  pose.breath=breath*move*(.69+.31*active)
  pose.pitch+=.019*breath*move+.008*Math.sin(t*.71)
  pose.roll+=.013*Math.sin(t*.63)*move
  pose.gazeY+=.037*Math.sin(t*2.32)
  pose.browRaise=clamp(pose.browRaise+Math.max(0,breath)*.085)
  pose.flare=clamp(pose.flare+.085*(1+breath))
  pose.shift=move*(.34*Math.sin(t*.64)+.19*Math.sin(t*1.07))
  // One blink per unevenly spaced window. Some are paired, others land
  // as the officer briefly looks down at their instruments.
  const cycle=Math.floor(t/style.period)
  const when=(.21+.56*noise(cycle+id))*style.period
  const phase=t-cycle*style.period-when
  const second=noise(cycle+id+116)>.76 ? blink(phase-.286):0
  pose.blink=Math.max(pose.blink,blink(phase),second)
  const glanceCycle=Math.floor(t/5.36)
  const start=1.08+noise(id+glanceCycle+87)*2.29
  const slot=t-glanceCycle*5.36
  const where=(noise(id+glanceCycle)<.67?side:-side)
  const duration=.29+noise(id+glanceCycle+3)*.72
  const look=glance(slot,start,duration)*move*active
  const lead=glance(slot,start+.122,duration+.21)*move*active
  const eyes=Math.floor(t*2.36)
  const micro=(noise(eyes+id)-.5)*.16
  pose.gazeX+=where*look*.59+micro
  pose.gazeY-=look*(.08+.4*noise(glanceCycle+id+2))
  pose.yaw+=where*(lead*.081+.009*Math.sin(t*1.08))
  pose.pitch+=.042*lead*rest
  pose.squint=clamp(pose.squint+.16*look+.05*rest*(1+Math.sin(t*1.62)))
  pose.browFurrow=clamp(pose.browFurrow+rest*move*(.1+.08*Math.sin(t*1.08)))
  pose.browBias=limit(pose.browBias+where*.25*lead+side*.085*Math.sin(t*.83))
  if (delivery?.gesture) gesture(pose,delivery,side)

  if (recovery) {
    const left=recent.from.x-recent.to.x, up=recent.from.y-recent.to.y
    const rad=(recent.heading||0)*Math.PI/180
    const direction=Math.sign(left*Math.cos(rad)-up*Math.sin(rad)) || (recent.id%2?1:-1)
    const beat=2.6+(age-2.6)*tempo
    const check=glance(beat,5.38,1.3)+.66*glance(beat,9.4,.61)
    const follow=glance(beat,5.54,1.52)+.66*glance(beat,9.54,.82)
    const console=glance(beat,7.65,.77)+.43*glance(beat,12.39,.52)
    pose.yaw+=direction*.22*follow*shock
    pose.shift+=direction*.98*follow*shock
    pose.roll+=direction*.058*follow*shock
    pose.gazeX+=direction*(check*.9-console*.6)*Math.sqrt(shock)
    pose.gazeY+=shock*(.27*check-.91*console)
    pose.pitch+=shock*(console*.147-.056*follow+bell(beat,6.92,.21)*.083)
    pose.blink=Math.max(pose.blink,blink(beat-4.93),blink(beat-5.22),blink(beat-7.31),blink(beat-8.53))
    pose.browRaise=clamp(pose.browRaise+shock*(.26+.39*check))
    pose.browBias=limit(pose.browBias+direction*shock*(.29+.43*check))
    pose.browFurrow=clamp(pose.browFurrow+shock*(.78-.39*check))
    pose.flare=clamp(pose.flare+shock*.4)
    pose.frown=clamp(pose.frown+.66*shock)
    pose.squint=clamp(pose.squint+.17*shock)
    // Find the caller again. An officer fired upon by Epsilon holds
    // their gaze there, while a third-party hit keeps drawing attention
    // back to the damaged side. Never infer intent from the sensor data.
    const source=recent.attacker
    const blame=source?.player ? 1 : source?.sameFaction ? .65 : 0
    const confront=glance(beat,8.74,3.47)*blame*severity
    react(pose,'moodConcern',.66*shock)
    react(pose,'moodAnger',.88*confront)
    pose.gazeX*=1-.94*confront
    pose.gazeY*=1-.83*confront
    pose.yaw*=1-.74*confront
    pose.squint=clamp(pose.squint+.38*confront)
    pose.browFurrow=clamp(pose.browFurrow+.41*confront)
    pose.browBias=limit(pose.browBias+.23*side*confront)
    pose.frown=clamp(pose.frown+.31*confront)
    pose.pitch+=.053*confront

    // A held look still has a physical cost. Catch a breath, set the
    // shoulders and only then break eye contact to take in the report.
    // The navigator checks the flank, the warden leans over the readout
    // and the marshal keeps the caller in sight until the last moment.
    const pilot=character==='nera' || (!people[character] && noise(seed+31)>.54)
    const marshal=character==='voss'
    const catchBreath=severity*bell(beat,9.61,.59)
    const exhale=severity*bell(beat,10.94,.85)
    pose.breath+=.93*catchBreath-.68*exhale
    pose.flare=clamp(pose.flare+.51*catchBreath)
    pose.pitch+=.068*exhale-.078*catchBreath
    pose.shift+=side*(.31*catchBreath-.54*exhale)
    pose.roll+=side*(.038*catchBreath-.043*exhale)
    pose.browRaise=clamp(pose.browRaise+.42*catchBreath)
    const report=beat-(marshal?12.19:pilot?11.53:11.96)
    const attention=severity*rest
    const eyesDown=glance(report,.06,pilot?1.03:1.56)*attention
    const lean=bell(report,pilot?.84:1.18,pilot?.58:.78)*attention
    const focus=pilot ? direction : -direction
    pose.blink=Math.max(pose.blink,blink(report*.76)*attention,blink(report-(pilot?1.23:1.83))*attention)
    pose.gazeX+=focus*(pilot?.92:.59)*eyesDown
    pose.gazeY-=eyesDown*(pilot?.21:.81)
    pose.yaw+=focus*(pilot?.192:.11)*lean
    pose.pitch+=lean*(pilot?.037:marshal?.113:.161)
    pose.shift+=focus*lean*(marshal?.93:1.17)
    pose.roll-=focus*.053*lean
    pose.squint=clamp(pose.squint+.32*lean)
    pose.browBias=limit(pose.browBias+focus*.42*lean)
    pose.frown=clamp(pose.frown+.36*lean)
  }

  // React to the actual crew line, including a Live transcript in progress.
  // Keep the mouth at rest and let the reply audio take over articulation.
  const cue=hail?.listening
  if (cue && !speaking) {
    const since=time-cue.at
    const beat=bell(since,.56,.37)
    const hold=glance(since,.02,1.79)
    const weight=clamp(beat+.46*hold)
    pose.gazeX*=1-.85*hold
    pose.gazeY*=1-.8*hold
    pose.yaw*=1-.63*hold
    if (cue.tone==='challenge') {
      react(pose,'moodAnger',.76*weight)
      pose.browBias=limit(pose.browBias+side*.52*weight)
      pose.browFurrow=clamp(pose.browFurrow+.72*weight)
      pose.squint=clamp(pose.squint+.53*weight)
      pose.frown=clamp(pose.frown+.38*weight)
      pose.pitch-=.046*beat
    } else {
      react(pose,cue.tone==='offer'?'moodRelief':'moodWary',weight*(cue.tone==='offer'?.69:.3))
      pose.browBias=limit(pose.browBias-side*.38*weight)
      pose.browRaise=clamp(pose.browRaise+.35*weight)
      pose.pitch+=.084*beat-.036*bell(since,.91,.2)
      pose.roll+=.041*side*beat
      if (cue.tone==='offer') pose.smile=clamp(pose.smile+.41*weight)
    }
  }
  for (const key of ['gazeX','gazeY']) pose[key]=limit(pose[key])
  pose.yaw=limit(pose.yaw/.31)*.31
  pose.pitch=limit(pose.pitch/.24)*.24
  pose.roll=limit(pose.roll/.15)*.15
}

export function listenerCue(text,at) {
  const challenge=/\b(attack|fire|surrender|traitor|lie|destroy|kill|threat|liar|betray)\b/i.test(text)
  const offer=/\b(agreement|offer|help|rescue|save|truce|peace|ceasefire|protect|thank)\b/i.test(text)
  return {at,tone:challenge?'challenge':offer?'offer':'attention'}
}
