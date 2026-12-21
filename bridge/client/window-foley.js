import {glassRepairTime} from './damage-zones.js'

// Short mono takes, rendered once on demand. The TV places them in the
// room. Even a whole bank of breakers only needs one copy of each clip.
export const foleyRate=24000
const lengths={
  shield:1.48,hull:1.8,fracture:1.22,hinge:1.07,eject:1.46,
  arc:.77,steam:2.28,fire:1.85,splice:1.78,refit:1.5,seal:glassRepairTime
}
export const foleyNames=Object.keys(lengths)

export function renderFoley(name) {
  const rate=foleyRate,tau=2*Math.PI
  const out=new Float32Array(Math.round(rate*lengths[name]))
  let seed=172391
  function noise() {
    seed=(Math.imul(1664525,seed)+1013904223)>>>0
    return seed/2147483648-1
  }
  function voice(at,attack,decay,level,signal) {
    const start=Math.round(at*rate),end=Math.min(out.length,start+Math.ceil(decay*rate*6))
    const damp=Math.exp(-1/(rate*decay))
    for(let i=start;i<end;i++) {
      const fade=Math.min(1,(i-start)/(attack*rate),(end-1-i)/96)
      out[i]+=signal()*level*fade
      level*=damp
    }
  }
  // A stressed surface relaxes towards its resting pitch. Inharmonic
  // partials decay independently, with the shortest ring at the top.
  function tone(at,hz,decay,level,bend=0,attack=.001) {
    let phase=0
    const relax=Math.exp(-1/(rate*decay*.32))
    voice(at,attack,decay,level,()=>{
      phase+=tau*(hz+bend)/rate
      bend*=relax
      return Math.sin(phase)
    })
  }
  function rush(at,low,high,decay,level,attack=.001) {
    const a=1-Math.exp(-tau*high/rate),b=1-Math.exp(-tau*low/rate)
    let fast=0,slow=0
    voice(at,attack,decay,level,()=>{
      const n=noise()
      fast+=a*(n-fast)
      slow+=b*(n-slow)
      return fast-slow
    })
  }
  function metal(at,hz,level) {
    rush(at,320,6300,.019,level)
    tone(at,hz,.14,.42*level)
    tone(at,hz*2.62,.094,.21*level)
    tone(at,hz*4.23,.079,.16*level)
    tone(at,hz*6.5,.052,.12*level)
  }
  switch(name) {
    case 'shield':
      rush(0,180,2600,.14,.48,.008)
      tone(0,78,.23,.66,119,.008)
      tone(.016,305,.23,.26,655,.012)
      tone(.017,310,.21,.19,672,.014)
      tone(.038,507,.18,.14,1308,.022)
      break
    case 'hull':
      rush(0,85,2500,.086,.96,.002)
      rush(.002,35,250,.32,2.8,.013)
      tone(.003,61,.27,.64,82,.006)
      tone(.018,113,.155,.33,41,.01)
      metal(.041,155,.55)
      metal(.18,170,.22)
      metal(.31,305,.11)
      break
    case 'fracture':
      // Fast branching clicks, followed by fine movement in the laminate.
      // The window holds pressure. No falling shower of broken glass.
      rush(0,550,7400,.04,.85)
      tone(.003,1237,.16,.28,-82)
      tone(.006,2051,.125,.19,-51)
      for(let i=0;i<24;i++) {
        const t=.003+.00098*i*i
        const pitch=3150+noise()*1750
        rush(t,1260,7250,.009,.86/(1+5*t),.0003)
        tone(t,pitch,.034,.22/(1+5*t),pitch*.07)
      }
      break
    case 'hinge':
      metal(.042,493,.6)
      rush(.058,280,1770,.085,.57,.029)
      tone(.084,419,.056,.15,286,.023)
      metal(.287,266,.96)
      metal(.405,273,.27)
      break
    case 'eject':
      metal(.031,652,.91)
      rush(.038,80,1820,.154,1.4,.004)
      tone(.041,87,.11,.5,174)
      metal(.097,226,.66)
      metal(.58,196,.52)
      metal(.72,217,.24)
      break
    case 'arc':
      for(const t of [0,.008,.031,.09,.097,.116,.149,.288,.319,.474]) {
        rush(t,1730,7300,.014,1.05,.00035)
        tone(t,1381+noise()*501,.012,.17,790)
      }
      tone(.07,121,.074,.21,7)
      rush(.056,380,4100,.094,.43)
      break
    case 'steam':
      rush(0,640,5600,.52,.68,.067)
      rush(.015,110,980,.35,.44,.094)
      rush(.1,1550,6400,.54,.31,.2)
      tone(.026,1542,.42,.031,370,.066)
      break
    case 'fire':
      rush(0,55,440,.5,1.94,.08)
      for(let i=0;i<24;i++)rush(.07*i+.025*(1+noise()),320,3110,.012,.21)
      break
    case 'splice':
      // Isolate the line, wind the repair sleeve in, seat the contacts.
      rush(0,700,4700,.24,.48,.105)
      metal(.44,380,.35)
      tone(.46,293,.37,.07,-116,.11)
      tone(.46,586,.34,.041,-232,.1)
      rush(.47,145,1370,.48,.35,.09)
      metal(1.31,559,.51)
      metal(1.365,314,.64)
      break
    case 'refit':
      rush(0,210,1460,.31,.58,.22)
      tone(0,238,.29,.132,183,.18)
      metal(.75,179,.85)
      metal(.818,465,.36)
      break
    case 'seal':
      // The seal travels back along each filament. Close pitches converge
      // at peak brightness, then the high resonance fades into the gasket.
      for(let i=0;i<32;i++) {
        const t=(i+.2*noise()+1)*glassRepairTime/36
        const spread=1-t/glassRepairTime
        tone(t,1654+noise()*981*spread,.08,.1*spread,-188*spread,.017)
      }
      rush(0,890,6100,.92,.31,.44)
      tone(.12,543,.87,.13,-235,.91)
      tone(.12,549,.91,.12,-281,.9)
      tone(1.41,1094,.39,.055,-64,.33)
      tone(glassRepairTime-.32,182,.074,.16,29,.015)
      break
  }
  // Short, dark reflections in the steel cabin. AC couple and round off
  // the peaks before mixing separate glass, door and equipment layers.
  let dc=0,wall=0
  for(let i=0;i<out.length;i++) {
    wall+=.36*((i>470?out[i-471]:0)-wall)
    const sample=out[i]+.21*wall-(i>847?.112*out[i-848]:0)+(i>1491?.083*out[i-1492]:0)
    dc+=.006*(sample-dc)
    out[i]=Math.tanh(sample-dc)*Math.min(1,(out.length-i-1)/1440)
  }
  return out
}
