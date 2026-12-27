import {solve} from './ik.js'
import {Euler,Quaternion,Vector3} from 'three'

// The action clock starts on the cue. Keep the contact beat independent
// of the actor's cadence so the other end of a handoff can synchronise.
const {sin,cos,min,max,PI}=Math,half=PI/2
const down=new Vector3(0,-1,0),fingerAxis=new Vector3(),correction=new Quaternion()
function ease(t,start,end){
  const u=min(1,max(0,(t-start)/(end-start)))
  return u*u*(3-2*u)
}
const beat=(t,start,up,hold,end)=>ease(t,start,up)*(1-ease(t,hold,end))

// Preserve the breath underneath the gesture. The eyes stay on the
// visitor even when the shoulders turn to put a hand forward.
function pose(r,lean,twist,bank,nod,look,tilt){
  const b=r.spine.rotation,h=r.head.rotation
  const scale=r.floating?1.36:r.kt?.78:1
  b.set(b.x+lean*scale,b.y*.42+twist,b.z*.5+bank)
  h.set(h.x*.29+nod-.57*lean,h.y*.16+look-.73*twist,h.z*.35+tilt-.42*bank)
}

// Express targets on one side of the chest. A raised wrist describes
// an arc outside the ribs rather than passing straight through them.
// Paired cues supply exact coordinates for both sets of hands. Otherwise
// keep the second pair lower and wide of the primary elbows.
function hand(r,reach,a,lift,x,y,z,roll,pitch,turn,curl,flare=1,paired=false,forward=-.72){
  const s=a.side,open=1-lift,arc=lift*open
  const wing=r.sk?.414:r.kr?.347:.311+(a.clearance||0)
  if(a.aux&&!paired){
    x=.214+.68*x
    y=.63*y-.266
    z=.76*z+.016
    flare=1.64
  }
  const low=a.aux?-.711:r.kt?-.478:r.sk?-.42:-.614
  const aft=a.aux?.062:r.kt?.249:r.sk?.197:.112
  reach(a,s*(wing*open+x*lift+.266*arc),low*open+y*lift,
    aft*open+(z+(r.kt?.087:0))*lift+.49*arc,
    -s*(.08*open+roll*lift),-.33*open+pitch*lift,
    -s*(1.37*open+turn*lift),.57*open+curl*lift,flare,
    paired&&y>.2?-.72+lift*lift:forward)
}

// Preserve the twist of the wrist but relax its bend toward the actual
// forearm direction. Do this after IK so a wide shoulder or a short second
// arm can lead the same motion without a kink at the cuff.
function softenWrist(a,amount){
  const wrist=a.end.quaternion
  fingerAxis.copy(down).applyQuaternion(wrist)
  correction.setFromUnitVectors(fingerAxis,down).multiply(wrist)
  wrist.slerp(correction,amount)
}

function negotiate(r,t,reach){
  // Offer a price, count off two points with the opposite hand and then
  // yield the floor. Leave the listening hand lower than the speaking one.
  const u=t%4.8,lead=r.a.seed&1?-1:1
  const quote=beat(u,0,.54,.94,1.61),counter=beat(u,1.04,1.56,2.28,2.84)
  const chop=beat(u,1.47,1.64,1.71,1.89)+beat(u,1.9,2.04,2.12,2.45)
  const spread=beat(u,2.44,3.07,3.68,4.48),nod=beat(u,3.26,3.49,3.53,3.9)
  const ask=beat(u,2.83,3.35,3.47,4.18)
  pose(r,.072*quote+.104*counter-.038*spread+.064*ask,lead*(.18*counter-.17*quote-.127*spread),.048*lead*spread,
    .108*chop+.14*nod-.088*spread+.048*quote,.085*lead*(quote-counter),-.099*lead*spread)
  for(let i=0;i<r.arms.length;i++){
    const a=r.arms[i],s=a.side,first=(s===lead)!==!!a.aux
    const offer=first?quote:counter,tap=first?0:chop
    const drift=sin(t*3.1+s+r.offset)
    const invite=first?spread:0,wait=first?0:spread
    hand(r,reach,a,.86+.14*max(offer,invite)-.27*wait,.233-.109*offer+.079*invite-.12*ask*invite+.044*wait,
      -.228+.31*offer-.132*tap+.215*invite+.081*ask*invite+.019*drift,
      .305+.161*offer+.061*tap+.129*invite+.134*ask*invite,
      .18+.063*invite,-1.32-.6*offer+.41*tap-.19*invite,
      .93-(first?.88:-.34)*offer-.65*invite,.43-.27*invite-.17*offer+.07*drift)
    softenWrist(a,.35)
  }
}

function panic(r,t,reach){
  const jump=beat(t,0,.206,.24,.68),brace=ease(t,0,.37)
  const search=sin(4.7*t+r.offset)*ease(t,.34,1.2),shiver=sin(24*t+r.offset)*brace
  pose(r,-.139*brace-.126*jump,.073*search,.064*brace+.014*shiver,
    -.16*jump+.081*brace,.281*search,-.136*jump+.038*shiver)
  for(let i=0;i<r.arms.length;i++){
    const a=r.arms[i],s=a.side,d=s*(a.aux?-1:1)
    const up=ease(t,d<0?0:.07,d<0?.396:.504)
    const flinch=sin(t*7.9+2*d+r.offset)
    hand(r,reach,a,up,.274+.061*jump+.038*flinch,.151+.065*d+.084*jump+.051*flinch+.016*shiver,
      .334-.038*d+.049*flinch,.29+.188*flinch,-2.82-.157*flinch,2.91+.223*shiver,
      .14+.098*flinch,1.43)
  }
}

function relief(r,t,reach){
  const inhale=beat(t,0,.53,.65,1.69),sigh=beat(t,.56,1.49,1.78,2.92)
  const calm=sin(2.1*t+r.offset),thanks=beat(t,2.21,2.5,2.55,2.88)
  pose(r,-.09*inhale+.127*sigh,.075*inhale,-.049*sigh,
    -.236*inhale+.258*sigh+.128*thanks,.05*calm,.122*inhale+.038*calm)
  for(let i=0;i<r.arms.length;i++){
    const a=r.arms[i]
    if(a.side<0&&!a.aux){
      const rest=beat(t,.05,.76,1.91,3.17)
      const depth=r.fit?r.fit.chestFront+(r.fit.osari?.032:.024):r.ghost||r.sk?.217:.184
      hand(r,reach,a,rest+(1-rest)*(.078+.034*calm),-.024,-.084-.041*sigh,depth+.015*calm,
        -.98,r.fit?-3.42:-2.93,.12,.18,r.fit?1.59:1.15,false,r.fit?.12:-.72)
    }else{
      hand(r,reach,a,.23+.37*inhale+.043*calm,.441,-.36,.284,.16,-1.13,.69,.32,.69)
    }
  }
}

function surrender(r,t,reach){
  const pause=beat(t,.13,.66,.78,1.51),breath=sin(2*t+r.offset)
  pose(r,-.091*pause-.029,.036*breath,.018*breath,.1*pause+.05,.047*breath,-.057*breath)
  for(let i=0;i<r.arms.length;i++){
    const a=r.arms[i],s=a.side,d=s*(a.aux?-1:1)
    const drift=sin(2.76*t+d+r.offset),v=t-(d<0?.085:0)-(a.aux?.123:0)
    const lift=.68*ease(v,0,.45)+.32*ease(v,.5,1.08)
    hand(r,reach,a,lift,.352+.092*pause+.02*drift,.464+.026*d+.012*drift,
      .174+.095*pause+.014*breath,.145+.056*drift,-PI+.08,PI-.11,.079,1.83)
  }
}

// Give and receive on the same clock. Coordinates of both support
// points are in deck metres. The partner can have a different stature.
const socket=new Vector3(),target=new Vector3(),pad=new Vector3()
const armFrame=new Quaternion(),orientation=new Quaternion(),grasp=new Quaternion()
const angles=new Euler(0,0,0,'ZXY')
// The palm heel and the pads of the fingers share the load. A glove's
// raised thumb sits outside the edge, with its fingertips turned in.
const palmUp=new Quaternion().setFromEuler(new Euler(-half-.096,.735,.056,'YZX'))
const gloveUp=new Quaternion().setFromEuler(new Euler(-half+.046,.513,.082,'YZX'))
const talons=new Quaternion().setFromEuler(new Euler(-half-.020,.563,.194,'YZX'))
const cradle=new Quaternion().setFromEuler(new Euler(-half+.063,.65,.39,'YZX'))
const defaultSeat=new Vector3(.078,.109,.043)
const openHand=new Quaternion().setFromEuler(new Euler(-1.235,1.32,0,'ZXY'))
// Distances from the standard Handoff joint to the parcel centre.
// The straps project 104 mm below the centre. Allow for the scaled
// depth of each palm and keep the thumb clear on smaller builds.
function supportPose(r,k,seat){
  if(!seat)return cradle
  if(r.arms[0].palm){
    seat.set(max(.096,.1408-.046*k),.1042-.023*k,.034)
    return palmUp
  }
  if(r.fit){
    seat.set(max(.116,.1405-.0265*k),.1042-.0115*k,.038)
    return gloveUp
  }
  if(r.sk){
    seat.set(.104,.1105-.016*k,.063)
    return talons
  }
  seat.set(.078,.109,r.ghost?.067:.053)
  return cradle
}
function exchange(r,t,receiving,reach){
  const k=r.base.scale.y
  const offer=ease(t,.08,1.18)
  const release=ease(t,1.67,1.99),away=ease(t,1.79,2.89)
  const take=ease(t,.29,1.43),draw=ease(t,1.94,2.67)
  const extend=receiving?take*(1-draw):offer*(1-away)
  const attend=receiving?beat(t,.08,.54,2.65,3.34):beat(t,0,.33,1.08,1.62)
  const nod=receiving?beat(t,2.86,3.12,3.17,3.47):beat(t,1.75,2.06,2.14,2.51)
  // Follow the package, look up to check the other person's grip,
  // then acknowledge it once the weight has changed hands.
  const lean=.122*extend+.024*attend
  const turn=.152*extend-.038*attend
  pose(r,lean,turn,-.031*extend,.34*attend+.124*nod,
    -.045*attend,.044*nod-.029*attend)
  if(r.floating)return

  // Undo the spine turn at the wrist, keeping the parcel upright
  // throughout the offer and draw. The legs are in the idle stance.
  socket.copy(r.chest.position).applyQuaternion(r.spine.quaternion)
    .add(r.spine.position).add(r.hip.position)
  armFrame.copy(r.spine.quaternion).invert()
  const fixed=r.root.userData.handoffHeight
  const paired=Number.isFinite(fixed)
  const seat=paired?r.root.userData.handoffPalm:null
  const hold=supportPose(r,k,seat)
  const offset=seat??defaultSeat
  const level=paired?fixed:k*(r.kt?1.096:1.255)
  const close=k*(r.kt?1.014:1.105)
  const forward=k*(r.kt?.861:.551)
  const home=k*(r.kt?.658:.326)
  const gather=receiving?1-draw:offer
  const lift=receiving?.036*sin(PI*draw):.042*sin(PI*offer)
  // X runs through the parcel centre in the paired preview. Let both
  // hands meet the same path regardless of palm thickness.
  const x=paired?-.020*k*(1-gather):k*(-.138+.061*gather)
  const y=close+(level-close)*gather+lift
  const z=home+(forward-home)*gather
  for(let i=0;i<r.arms.length;i++){
    const a=r.arms[i],s=a.side
    if(a.aux){
      hand(r,reach,a,.86,.214,-.384+.039*extend,.214,.31,-.73,1.22,.49)
      continue
    }
    const support=s<0
    const grip=support?(receiving?take:1-away):
      receiving?ease(t,.54,1.52):1-ease(t,1.47,2.22)
    const arc=grip*(1-grip)
    // Slide a cupped palm under the near half. The donor lowers
    // their palm before withdrawing, so it clears the bottom band.
    const drop=receiving?beat(t,.65,1.01,1.12,1.44):release
    const brace=receiving?1-ease(t,1.2,1.65):ease(t,1.37,1.69)
    // Seat the four pads on the side panel and the thumb at its
    // rounded rim. This offset locates the grip marker, not the skin.
    // On a tall actor lower the wrist enough to keep the index in contact.
    const edge=seat&&r.fit?.1405+(a.palm?-.00247:.0095)*k:.151
    const side=paired?edge:.153*k
    const top=paired?(a.palm?.137-.048*(k-.92):.173):.159*k
    const px=support?x-(paired?offset.x:0):x+side+.081*brace
    const py=support?y+(paired?.103-offset.y:0)-.067*drop:y+top-.034*brace
    const pz=support?z+(paired?.043-offset.z:0)-(receiving?.051:.088)*drop:z+(paired?.034:.006)-.055*brace
    const loose=(r.kr?.355:r.sk?.396:.314)+(a.clearance||0)
    const low=r.kt?.741:r.sk?.96:.786
    target.set(s*loose*(1-grip)+px*grip/k+s*.199*arc,
      low*(1-grip)+py*grip/k+.077*arc,
      (r.kt?.267:.116)*(1-grip)+pz*grip/k+.129*arc)
    target.sub(socket).applyQuaternion(armFrame)
    orientation.setFromEuler(angles.set(-.32,-s*1.41,-s*.08))
    // As the receiver takes the weight, slide clear and let the
    // thumb lead the return to a relaxed, inward-facing hand.
    const unwind=support&&!receiving?ease(t,1.70,2.125):0
    if(support){
      if(paired)grasp.copy(hold)
      else grasp.setFromEuler(angles.set(-half,0,0))
      grasp.slerp(openHand,unwind)
    }else grasp.setFromEuler(angles.set(a.palm?-1.948:-1.785,-half,0))
    orientation.slerp(grasp,grip).premultiply(armFrame)
    target.sub(pad.set(0,-.09,.037).applyQuaternion(orientation))
    const flare=r.fit?.81+.38*r.fit.build.weight:1.05
    const elbow=support?(paired?.738:.115+.405*(1-gather)):flare
    // Carry the weight below the wrist rather than winging out the
    // elbows. Allow a coat and broad midriff a little more clearance.
    const touch=r.fit?grip:0
    const bias=flare+(elbow-flare)*grip
    const pull=(support?.43:.59)+.18*(r.fit?.build.weight??0)
    solve(a,target.x,target.y,target.z,
      s*(bias+touch*(pull-bias)),-.93-touch*.275,-.76+touch*.086,orientation)
    softenWrist(a,.69*unwind*grip+.52*(1-grip))
    const closeHand=receiving?ease(t,1.36,1.77):1-ease(t,1.41,1.78)
    const curl=support?.032+.061*closeHand+.61*unwind:
      seat&&a.palm?.064+.214*brace:.265+.094*brace
    let bend=-(.42*(1-grip)+curl*grip)
    if(seat&&support){
      // Open on approach and relax only once the palm has dropped.
      const flat=receiving?ease(t,.43,1.16):1-ease(t,1.72,2.38)
      const rest=a.palm?.60:r.fit?.034:r.sk||r.ex||r.kr?-.063:0
      bend+=(rest-bend)*flat
    }
    a.fingers.rotation.set(bend,0,!support&&a.palm?(seat?.086:.03)*grip:0)
  }
}

function help(r,t,reach){
  // Two urgent inward scoops separated by a short look round.
  const u=t%2.87,scan=beat(u,1.91,2.31,2.38,2.87)
  const urge=beat(u,.07,.34,.4,.79)+beat(u,.97,1.23,1.3,1.63)
  pose(r,.15*urge-.045*scan,.117*scan,.036*sin(3*t),
    -.112*urge+.056*scan,.32*scan,-.065*urge)
  for(let i=0;i<r.arms.length;i++){
    const a=r.arms[i],d=a.side*(a.aux?-1:1),v=(t+(d>0?.096:0)+(a.aux?.22:0))%2.87
    const draw=beat(v,.28,.69,.76,1.16)+beat(v,1.22,1.62,1.72,2.3)
    const lift=ease(t,0,.403)
    hand(r,reach,a,lift,.314-.12*draw+.021*d,
      -.064+.245*draw-.138*scan+.018*d,.542-.236*draw-.127*scan,
      .075+.28*draw,-1.36-1.16*draw,.139+.21*draw+.074*sin(3.58*t+d),.13+.79*draw,1.26)
  }
}

// Strike together at 0.60 s and every 0.40 s thereafter, with a short
// dwell at impact. Keep the thumbs clear by crossing the fingers at an
// angle. The mitt's grip point lies 37 mm above the centre of the hand.
function applaud(r,t,reach){
  const lift=ease(t,0,.54),phase=max(0,t-.4)*5*PI
  const open=max(0,(cos(phase)+.97)/1.97),hit=(1-open)**4*lift
  const high=r.kr||r.kt||r.ar||r.ex||r.ghost||r.sk||r.a.seed%5===0
  const lean=sin(2.74*t+r.offset),rhythm=sin(phase)
  // Match the actual pads of S2, the two-digit pincers and the gloves.
  // Mirroring the leading pincer changes which knuckle lands first.
  const lead=r.a.seed&1?-1:1,pad=.037*sin(.4)
  const contact=r.sk?-.0023:r.kt||r.ghost?(lead<0?-.00263:-.002):-.00478
  pose(r,lift*((high?-.086:.042)+.032*hit),.041*lean,.042*lean,
    .079*hit-(high?.075:0),.046*lean,.027*rhythm)
  for(let i=0;i<r.arms.length;i++){
    const a=r.arms[i],s=a.side,over=high&&!a.aux
    const cross=s*lead*(a.aux?-1:1)
    const angle=(over?-.99:a.aux?-.332:-.55)+.064*lean
    const pitch=angle-half-(cross>0?.86:0)
    const y=(a.aux?-.131:over?r.sk?.544:.512:-.058)+.016*lean+.023*open
    const z=(a.aux?.383:over?.213:.407)-.032*open
    const x=contact+(.155+.031*r.a.extra)*open
    hand(r,reach,a,lift,x,y+.004*cross*sin(angle)-pad*sin(pitch),
      z-.004*cross*cos(angle)+pad*cos(pitch),.158*open,pitch+.13*open,
      half-.4+.264*open,-.14+.22*open,over?2.52:r.fit?1.36:1.08,true)
  }
}

function cheer(r,t,reach){
  // Drive up from the ribs, then punctuate a sustained victory pose
  // with two short punches. Each side comes up on a different count.
  const lead=r.a.seed&1?-1:1,both=r.a.seed%3!==0
  const u=t%2.74,lift=ease(t,0,.42),rock=sin(4.6*t+r.offset)
  const shout=beat(u,.1,.47,.93,1.76),punch=beat(u,1.33,1.57,1.65,1.96)+beat(u,1.96,2.16,2.22,2.57)
  const rise=.82*shout+punch
  pose(r,lift*(.016-.157*shout-.104*punch),.098*lead*rock,.093*rock,
    -.102*lift-.145*shout-.083*punch+.039*rock,-.093*lead*shout,-.067*rock)
  for(let i=0;i<r.arms.length;i++){
    const a=r.arms[i],first=a.side===lead
    const wave=sin(6.11*t+r.offset+a.side),up=ease(t,first?0:.127,first?.441:.594)
    const power=first?1:both?.76:.26,drive=power*rise
    if(a.aux){
      hand(r,reach,a,up,.248+.062*wave,-.152+.16*drive,.34+.065*shout,
        .397,-1.94-.46*drive,1.39,1.67)
      softenWrist(a,.77)
      continue
    }
    const span=r.ar&&!first?.393:.334
    hand(r,reach,a,up,span+.042*shout+.036*wave+.018*drive,
      -.099+.493*power+.118*drive+.022*wave,
      .316-.087*drive-.035*wave,.218+.21*power-.28*drive,
      -2.23-.58*power-.217*drive,1.73+.54*shout,first?1.62:1.14+.39*punch,1.82)
    softenWrist(a,.84)
  }
}

function photo(r,t,reach){
  // Face the lens, settle, then hold. Adjacent crew choose different
  // shoulders, stances and head tilts while keeping their faces clear.
  const variant=(r.a.seed>>>1)%4,lead=r.a.seed&1?1:-1
  const hold=ease(t,0,.73),breath=sin(t*1.9+r.offset)
  pose(r,-.049*hold,.193*lead*hold,.054*lead*hold,.039*hold,
    -.045*lead*hold,lead*(.043+.077*r.a.extra)*hold)
  for(let i=0;i<r.arms.length;i++){
    const a=r.arms[i],active=a.side===lead&&!a.aux,drift=.009*breath
    if(a.aux){
      hand(r,reach,a,hold,.207,-.391+drift,.122,-.36,-.92,1.27,.91,1.79,true)
    }else if(r.sk&&(!active||variant===0)){
      hand(r,reach,a,hold,.305,.103+drift,.271,.21,-2.55,1.81,1.46,1.4)
    }else if(active&&variant===1){
      hand(r,reach,a,hold,.32,.161+drift,.252,.32,-3.04,PI-.15,.12,.53)
    }else if(active&&variant===2){
      const depth=r.fit?r.fit.chestFront+.034:r.sk?.254:r.ghost?.205:.162
      hand(r,reach,a,hold,-.016,(r.sk?-.022:-.103)+drift,depth,
        -.96,r.fit?-3.33:-2.74,.213,.54,r.fit?1.61:1.13,false,r.fit?.19:-.72)
    }else if(active&&variant===3){
      hand(r,reach,a,hold,.289,.187+drift,.235,.32,-2.77,1.68,1.57,.78)
    }else if(active||variant===1||variant===3){
      const hip=r.fit?r.fit.belt+.029:r.kr?.241:.192
      hand(r,reach,a,hold,hip,-.377+drift,r.fit?r.fit.front+.024:.122,-.36,-.92,1.27,.91,1.79)
    }else{
      hand(r,reach,a,.119+drift,.269,-.412,.126,.15,-.66,1.41,.56,.78)
    }
  }
}

// Called after the idle stance and before the neck pivot is evaluated.
// A floating camera expresses the same cues with just the optical head.
export function gesture(r,t,action,reach){
  const u=t*(.923+.154*r.a.extra)*(r.ar?.89:r.ghost?1.09:1)
  switch(action){
    case 'negotiate':negotiate(r,u,reach);break
    case 'panic':panic(r,u,reach);break
    case 'relief':relief(r,u,reach);break
    case 'surrender':surrender(r,u,reach);break
    case 'handoff':case 'receive':exchange(r,t,action==='receive',reach);break
    case 'help':help(r,u,reach);break
    case 'applaud':applaud(r,t,reach);break
    case 'cheer':cheer(r,u,reach);break
    case 'pose':photo(r,u,reach);break
  }
}
