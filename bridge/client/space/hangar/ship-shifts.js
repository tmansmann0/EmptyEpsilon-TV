import { seedOf } from '../../hangar-traffic.js'
import { ease, mix } from './choreography.js'

const {cos,sin,floor}=Math
const up=(t,a,b)=>ease((t-a)/(b-a))
const hold=(t,a,b,c,d)=>up(t,a,b)-up(t,c,d)

// Time is in seconds of station time. Poses can be sampled in any order, even
// on two displays with different frame rates. Each mechanism has its own pace.
// A test that fails gets a second, usually shorter, run before it is stowed.
const runs={
  epsilon:117, bastion:93, frontier:127, sounder:74, hearthline:136,
  lantern:65, patrol:39, votive:54, meridian:88, needle:59, carapace:82,
  queen:132, relay:71,
}
export function shipShift(slot) {
  const {seed,model}=slot
  const period=runs[model]+(seed>>>3)%13
  const offset=seedOf(seed,'watch')%period
  let last,batch,at
  const sample={}
  function read(t) {
    if(t===last)return sample
    last=t
    const turn=floor((t+offset)/period)
    const elapsed=t+offset-turn*period
    if(batch!==turn) {
      batch=turn
      const key=seedOf(seed,turn,'service')
      sample.variant=key%5
      sample.retry=sample.variant===2||sample.variant===4
      sample.port=!!(key&256)
      sample.load=(key>>>5)%3
      at=period*((key>>>9)%101)/101*.079
    }
    const {retry,variant}=sample
    // The lift is timed in metres and seconds, including the boarding cues.
    const u=(elapsed-at)/period
    let a=0,b=0,power=0,attention=0
    switch(model){
      case 'epsilon':
        a=hold(elapsed,2,9,89,96)
        break
      case 'bastion': {
        // Fold the aerial onto the receiving cradle. Reseat an unlatched head.
        a=hold(u,.09,.22,.58,.74)-(retry?.25*hold(u,.34,.39,.41,.46):0)
        power=hold(u,.743,.755,.84,.864)*(.54+.46*cos(elapsed*3.6))
        break
      }
      case 'frontier':
        // Walk the drive cartridge out on its rails before the test pulse.
        a=.14*hold(u,.075,.108,.615,.653)+.86*hold(u,.155,.26,.438,.595)
        if(retry)a+=.39*hold(u,.663,.714,.755,.81)
        attention=hold(u,.27,.29,.391,.414)
        power=hold(u,.836,.856,.897,.92)
        break
      case 'sounder': {
        // Acquire, track, overshoot and settle on a second bearing.
        const angle=mix(.27,.68,variant/4)
        a=angle*hold(u,.034,.142,.757,.883)+(.92-angle)*hold(u,.282,.524,.655,.768)
        if(retry)a+=.07*sin(elapsed*1.27)*hold(u,.43,.461,.613,.712)
        power=hold(u,.188,.208,.26,.29)+hold(u,.548,.564,.673,.713)
        break
      }
      case 'hearthline':
        a=.1*hold(u,.093,.14,.659,.698)+.9*hold(u,.163,.29,.493,.64)
        if(retry)a+=.13*hold(u,.719,.765,.792,.836)
        attention=hold(u,.317,.34,.431,.49)
        break
      case 'lantern':
        a=hold(u,.03,.34,.64,.9)*(.83+.12*sin(8*u+variant)+.046*sin(34*u))
        power=hold(u,.24,.37,.59,.73)
        break
      case 'patrol':
        a=.61*hold(u,.073,.174,.41,.51)+.39*hold(u,.237,.29,.331,.415)
        if(retry)a+=.85*hold(u,.56,.65,.709,.812)
        power=a*(.76+.22*sin(4*elapsed))
        break
      case 'votive':
        a=hold(u,.08,.19,.387,.522)
        if(retry)a+=.64*hold(u,.58,.64,.69,.8)
        power=hold(u,.173,.205,.312,.411)+ (retry?.75*hold(u,.633,.661,.689,.775):0)
        break
      case 'meridian':
        // The inset hoop slews about the hub, never the landing gear.
        a=.44*hold(u,.019,.195,.706,.912)+.56*hold(u,.279,.427,.577,.739)
        power=hold(u,.201,.235,.261,.314)+hold(u,.42,.46,.54,.605)
        break
      case 'needle':
        a=hold(u,.077,.141,.284,.389)
        b=hold(u,.345,.416,.551,.642)
        if(retry)b-=.57*hold(u,.444,.477,.491,.543)
        power=hold(u,.715,.733,.767,.814)
        break
      case 'carapace':
        // Flex the mandibles separately, then extend together for a check.
        a=.46*hold(u,.026,.107,.165,.24)+hold(u,.332,.502,.628,.754)
        b=.53*hold(u,.133,.226,.301,.407)+.947*hold(u,.421,.53,.724,.814)
        attention=hold(u,.556,.588,.627,.681)
        break
      case 'queen':
        a=hold(u,.112,.26,.652,.806)
        b=hold(u,.163,.312,.604,.752)
        power=hold(u,.236,.32,.572,.683)
        break
      case 'relay':
        a=hold(u,.066,.169,.318,.394)
        b=hold(u,.23,.308,.471,.538)
        if(retry)b+=.78*hold(u,.591,.654,.68,.79)
        power=hold(u,.076,.112,.38,.424)+hold(u,.67,.706,.771,.825)
        break
    }
    if(sample.port && (model==='needle'||model==='relay'||model==='carapace'))[a,b]=[b,a]
    return Object.assign(sample,{a,b,elapsed,turn,power,attention,u})
  }
  return {read,period,offset}
}
