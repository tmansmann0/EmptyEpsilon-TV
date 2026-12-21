import { act, deliveryAt, mannerisms, moodKeys, react } from './acting.js'

// The Live protocol supplies sound and transcript fragments, not a facial
// skeleton. Analyse the radio's output path alone, after Web Audio has
// scheduled it. This keeps motion aligned with playback and excludes crew
// microphones, the klaxon and arbitrary network delivery delays.
const clamp = x => Math.min(1, Math.max(0, x))
const interpolate = (a, b, t) => a + (b - a) * t

export function speechLevel(samples) {
  if (!samples?.length) return 0
  let energy = 0
  for (const v of samples) energy += v * v
  const rms = Math.sqrt(energy / samples.length)
  return rms < .008 ? 0 : Math.min(1, rms * 5.2)
}

// The four channels are approximations of rounded vowels, front vowels,
// fricatives and vocal brightness. Normalizing band magnitudes keeps a quiet
// whisper distinct from an open, projected vowel at the same volume.
export function articulation(bins, sampleRate) {
  if (!bins?.length || !(sampleRate > 0)) return [0,0,0,0]
  const step = sampleRate / (bins.length * 2)
  let bass=0, mid=0, back=0, front=0, sibilant=0
  for (let i=1; i<bins.length && i*step<7600; i++) {
    const hz=i*step
    if (hz<68 || bins[i] < -85) continue
    const amp=10**(bins[i]/20)
    if (hz<390) bass+=amp
    else if (hz<820) mid+=amp
    else if (hz<1360) back+=amp
    else if (hz<3100) front+=amp
    else sibilant+=amp
  }
  const total=bass+mid+back+front+sibilant+.00001
  const resonance=mid+back+front+.00001
  const teeth=clamp((sibilant/total-.065)*3.5)
  const wide=clamp(front/resonance*1.95-.28)
  const round=clamp((back+.42*bass)/total*2.6-.36)*(1-wide)*(1-teeth)
  return [round,wide,teeth,clamp((mid+front+sibilant)/total)]
}

export const emotions=['neutral',...moodKeys.map(key=>key.slice(4).toLowerCase())]
const expressions={
  neutral:{},
  resolve:{browFurrow:.5,squint:.25,flare:.22,pitch:.044},
  wary:{browFurrow:.18,browBias:.22,squint:.18,roll:-.018,gazeX:.34,yaw:-.041},
  concern:{browRaise:.24,browFurrow:.43,browBias:.09,squint:.16,frown:.36,pitch:.052,roll:.066,gazeY:.12},
  anger:{browFurrow:.95,squint:.49,frown:.55,flare:.99,pitch:.068},
  relief:{browRaise:.3,smile:.75,squint:.18,pitch:-.036,roll:-.024},
  surprise:{browRaise:.92,flare:.68,gazeY:.22,pitch:-.055},
  fear:{browRaise:.93,browFurrow:.46,frown:.72,flare:.78,pitch:-.096,roll:-.027,gazeY:-.12},
  grief:{browRaise:.42,browFurrow:.56,squint:.25,frown:.8,gazeY:-.65,pitch:.073}
}
const restingMoods=Object.fromEntries(moodKeys.map(key=>[key,0]))
for (const key of moodKeys) expressions[key.slice(4).toLowerCase()][key]=1
// The Ghost's scanning aperture is calibrated to the full sideways tilt.
const speciesCues={
  ghost:{...expressions,wary:{moodWary:1,browFurrow:.38,browBias:.58,
    squint:.45,roll:-.035,gazeX:.45,yaw:-.072}},
  // Look back across the turn. Watchfulness travels to the cheek lights.
  exuari:{...expressions,
    anger:{...expressions.anger,pitch:-.018,roll:.035},
    wary:{moodWary:1,gazeX:.67,yaw:-.13,pitch:.027,roll:.016},
    fear:{...expressions.fear,pitch:-.036,roll:.009,gazeY:.03}}
}

const direction={
  voss:{pose:'resolve',movement:.61,side:-1,period:4.7},
  sela:{pose:'concern',movement:.86,side:1,period:3.65},
  nera:{pose:'wary',movement:1,side:1,period:3.3}
}

// A script or ship agent can explicitly direct the performance. Without a
// cue, use the latest *character* words for a conservative acting choice.
// Never infer a real player's mood, inspect their camera or analyse mic data.
export function dialogueEmotion(text) {
  if (!text) return null
  if (/\b(terrified|petrified|scared|panicking|afraid|we.re going to die|i don.t want to die)\b/i.test(
    text.replace(/\b(not|never|isn.t|aren.t) (terrified|petrified|scared|panicking|afraid)\b/gi,''))) return 'fear'
  if (/\b(enough|fire on|betray\w*|destroy|liar|attack|you dare|open fire|threat)\b/i.test(text)) return 'anger'
  if (/\b(lost them|perished|dead|died|grieve|mourning|too late)\b/i.test(text)) return 'grief'
  if (/\b(thank|safe now|you saved|relief|grateful|we did it|we made it|agreed)\b/i.test(text)) return 'relief'
  if (/\b(impossible|didn.t expect|what happened|incredible|how did)\b/i.test(text)) return 'surprise'
  if (/\b(help|children|evacuat\w*|dying|please|urgent|distress|danger|hurry|wounded|worried|concerned)\b/i.test(text)) return 'concern'
  if (/\b(confidential|narrow|secret|hide|trust|suspici\w*|private|careful)\b/i.test(text) || text.includes('?')) return 'wary'
  if (/\b(ultimatum|permit|debt|order|surrender|refuse|stand down|turn away)\b/i.test(text)) return 'resolve'
  return null
}

export function neutralPose() {
  return {jaw:0,round:0,wide:0,teeth:0,blink:0,browRaise:0,browFurrow:0,browBias:0,
    squint:0,smile:0,frown:0,flare:0,energy:0,gazeX:0,gazeY:0,
    yaw:0,pitch:0,roll:0,time:0,breath:0,shift:0,...restingMoods}
}

export class Performance {
  constructor(character) {
    this.character=character
    this.style=direction[character] || mannerisms(1)
    this.seed=1
    this.pose=neutralPose()
    this.last=-Infinity
    this.talkTime=0
    this.pause=1
    this.emphasis=0
  }
  step(ms,level,shape,hail,missionTime,reduced=false,impact=null,snap=false) {
    const dt=Math.min(.1,Math.max(0,(ms-this.last)*.001))
    this.last=ms
    const seed=hail?.npc?.seed ?? 1
    if (seed!==this.seed && !direction[this.character]) {
      this.seed=seed
      this.style=mannerisms(seed)
    }
    const {pose,style}=this
    const [round=0,wide=0,teeth=0,brightness=.4]=shape || []
    const cue=hail?.performance
    const directed=cue && cue.until>missionTime && emotions.includes(cue.emotion)
    const delivery=!directed && deliveryAt(hail?.delivery,missionTime)
    const words=hail?.lines?.findLast(l=>l.speaker!=='USS Epsilon')?.text
    const mood=directed ? cue.emotion : dialogueEmotion(words) || style.pose
    const strength=directed ? clamp(cue.intensity??1) : .65
    const active=level>0
    if (active) {
      this.talkTime+=dt
      this.pause=0
    } else this.pause+=dt
    const clock=this.talkTime
    const energy=clamp(level**.78)
    const attack=Math.max(0,energy-pose.energy)
    this.emphasis=Math.max(attack,this.emphasis*Math.exp(-dt*6.5))
    const motion=reduced ? 0 : style.movement
    const beat=motion*this.emphasis
    const breath=motion*Math.exp(-3*this.pause)
    const cues=speciesCues[hail?.npc?.species??this.character]??expressions
    const e=cues[mood]
    const residual=reduced ? 0 : .24
    const amount=strength*(reduced?.5:1)*(directed?1:residual+(1-residual)*Math.exp(-1.7*this.pause))
    const target=neutralPose()
    for (const key in e) target[key]=e[key]*amount
    if (delivery && emotions.includes(delivery.emotion)) {
      const mark=cues[delivery.emotion]
      for (const key in e) target[key]*=1-delivery.mix
      for (const key in mark)
        target[key]+=mark[key]*delivery.intensity*delivery.mix*(reduced?.5:1)
    }
    target.energy=energy
    target.jaw=active ? clamp(.06+.82*energy*(1-.72*teeth)*(1-.28*wide)+.12*beat) : 0
    target.round=active ? clamp((round+.12)*(.55+.53*energy)) : 0
    target.wide=active ? wide*.92 : 0
    target.teeth=active ? clamp(.16+.71*teeth+.44*wide+.22*energy) : 0
    target.browRaise=clamp(target.browRaise+beat*.32+breath*Math.max(0,brightness-.44)*.16)
    target.flare=clamp(target.flare+.2*energy*motion)
    target.pitch+=beat*.051-breath*.019*Math.sin(clock*4.3)
    target.yaw+=breath*style.side*(.039*Math.sin(clock*1.38)+.013*Math.sin(clock*4.6))
    target.roll+=breath*style.side*.014*Math.cos(clock*2.08)
    // Eye movement leads the head. A lateral glance is a performance
    // choice, never a mechanical signal that an NPC is telling a lie.
    const glance=breath*Math.exp(-(((clock%2.91-2.22)/.21)**2))
    target.gazeX+=style.side*(.43*glance-.14*breath*Math.sin(clock*1.38))
    target.gazeY+=.16*glance
    target.blink=0
    if (impact) {
      const {age,side,strength}=impact
      const pulse=(center,width)=>Math.exp(-(((age-center)/width)**2))
      const force=strength*(impact.shield?.8:1)
      const wince=force*(pulse(.23,.25)+.32*pulse(.75,.12))
      const look=force*(pulse(1.04,.53)+.6*pulse(2.05,.39))
      const fear=force*(pulse(.75,.62)+.45*pulse(1.93,.79))
      const alarm=force*Math.min(1,Math.exp(-Math.max(0,age-2)*.46))
      react(target,'moodConcern',alarm*(reduced?.4:.82))
      react(target,'moodFear',fear*(reduced?.28:.83))
      react(target,'moodSurprise',wince*(reduced?.25:.93))
      target.browFurrow=clamp(target.browFurrow+alarm*(.96-.65*fear))
      target.browRaise=clamp(target.browRaise+fear)
      target.frown=clamp(target.frown+alarm*.71)
      target.smile*=1-alarm
      target.flare=clamp(target.flare+alarm+.38*fear)
      if (!reduced) {
        // Protect the eyes, then look to the source before turning back
        // to confront the person on the other end of the channel.
        target.blink=Math.max(target.blink,clamp(wince*1.75),force*pulse(1.69,.064))
        target.squint=clamp(target.squint+wince+.47*alarm*pulse(3.2,.96))
        target.gazeX=side*force*(pulse(.72,.4)+.6*pulse(1.9,.25))
        target.gazeY=-.75*wince+.43*look-.47*force*pulse(2.19,.42)
        target.pitch=Math.min(.24,.235*wince-.115*fear+.12*force*pulse(2.15,.32)+target.pitch*.5)
        target.yaw=Math.max(-.31,Math.min(.31,target.yaw*.27+side*(.314*look-wince*.21)))
        target.roll=side*(wince*.15-look*.12+.05*force*pulse(2.57,.27))
        if (active) {
          target.jaw=clamp(target.jaw+alarm*.21*energy)
          target.teeth=clamp(target.teeth+.32*alarm)
        }
      }
    }
    if (!reduced && hail && Number.isFinite(missionTime)) act(target,missionTime,hail,style,this.character,active,this.pause,delivery)
    for (const key in pose) {
      if (key==='time') continue
      const mouth=key==='jaw' || key==='round' || key==='wide' || key==='teeth'
      const speed=key==='blink'?70:mouth?35:key==='energy'?18:key.startsWith('gaze')?21:impact && impact.age<.5?23:key.startsWith('mood')?8:10
      pose[key]=snap ? target[key] : interpolate(pose[key],target[key],1-Math.exp(-dt*speed))
      if (Math.abs(pose[key])<.0001 || (mouth && this.pause>.13)) pose[key]=0
    }
    pose.time=clock
    return pose
  }
}
