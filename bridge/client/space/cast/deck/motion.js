import {expression} from './expression.js'
import {glide} from './glide.js'
import {walking as onFoot,urgency,stepClock,walkBody,stand} from './gait.js'
import {walkArm} from './swing.js'
import {rotateShoulder} from './shoulders.js'
import {useEquipment} from './utensils.js'
import {stride} from './stride.js'
import {gesture} from './gesture.js'
import {restArm} from './anatomy.js'
import * as T from 'three'
import {solve} from './ik.js'
import {tau} from './geometry.js'
const {sin,cos,abs,max,min,PI}=Math,half=PI/2
const ang=new T.Euler(0,0,0,'ZXY'),attitude=new T.Quaternion(),shift=new T.Vector3()
const clamp=x=>max(0,min(1,x))
const smooth=x=>clamp(x)**2*(3-2*clamp(x))

// Targets are palm centres rather than wrists. Subtracting the rotated grip
// offset keeps the case handles and signal wand grips seated while turning.
function reach(a,x,y,z,roll,pitch,turn,curl,flare=.68,forward=-.72){
  attitude.setFromEuler(ang.set(pitch,turn,roll))
  shift.set(0,-.09,.037).applyQuaternion(attitude)
  solve(a,x-shift.x,y-shift.y,z-shift.z,a.side*flare,-.93,forward,attitude)
  a.fingers.rotation.set(-curl,0,0)
}

function signal(a,t,kt){
  // Two sweeps for approach, then the wands meet in a crossed stop.
  const cycle=t%6.8,stop=smooth((cycle-4.01)/.69)*(1-smooth((cycle-5.97)/.71))
  // Finish both two-second sweeps before crossing the wands. The
  // hands return to neutral, ready for the first sweep of the next loop.
  const pull=.5-.5*cos(PI*min(4,cycle)),s=a.side
  const angle=1.38*(1-stop)-.98*pull-.77*stop
  reach(a,s*(.701-.291*pull-(kt?.44:.512)*stop),-.082+.455*pull+.501*stop+(kt?.046*stop:0),
    .228+.084*pull+stop*(.041*s+(kt?.11:.039)),-s*angle,-half,-s*half,1.56,1)
}
// Two independent cascades. The outside catch and inward scoop match
// the exact hand path for the whole dwell. The air time sets the height.
function cascade(r,t,pair){
  const beat=pair?.277:.345,dwell=pair?.21:.24,flight=3*beat-dwell
  const time=t+pair*.224,inside=pair?.161:.205,outside=pair?.372:.442
  const level=pair?-.289:.028,z=pair?.398:.311
  for(let j=0;j<3;j++){
    const elapsed=time-j*beat,k=Math.floor(elapsed/(3*beat))
    const u=elapsed-k*3*beat,s=(k+j)%2?1:-1
    const b=r.balls[j+pair*3]
    b.scale.setScalar(1)
    if(u<flight){
      b.position.set(s*(inside-(inside+outside)*u/flight),level+4.905*u*(flight-u),z)
    }else{
      const p=(u-flight)/dwell
      b.position.set(-s*(outside+(inside-outside)*smooth(p)),level-.104*sin(PI*p),z)
    }
    b.rotation.set(u*5,s*time*3,0)
  }
  for(let j=0;j<2;j++){
    const arm=r.arms[pair*2+j],tt=time-j*beat
    const u=tt-2*beat*Math.floor(tt/(2*beat)),p=(u-2*beat+dwell)/dwell
    const d=p<0?smooth(u/(2*beat-dwell)):1-smooth(p)
    const y=level+(p>0?-.104*sin(PI*p):.068*sin(PI*u/(2*beat-dwell)))
    reach(arm,arm.side*(inside+(outside-inside)*d),y-.047,z,0,-half,0,
      p>0?.28+.51*sin(PI*p):.24,pair?1.18:.81)
  }
}
function handle(a,action,t,phase,walking,r){
  if(restArm(a,action,t,phase,r,reach))return
  const s=a.side,idle=t*(1.56+.23*r.a.weight)+r.offset+s
  const sway=sin(idle),relax=sin(idle*.64),cy=cos(phase),wave=sin(idle*.8)
  const near=s===-1,guard=near&&action==='salute'
  if(a.aux){
    if(action==='eat'){
      // Sit the second pair of hands outside the swept skirt, near the
      // tops of the thighs and clear of the seat.
      reach(a,s*.259,-.516+.016*relax,.298+.026*sway,-s*.36,-1.25+.073*wave,-s*1.21,.52+.15*sway,1.13)
      return
    }
    const lift=action==='repair'?.115:action==='guide'?.066:0
    const hold=action==='carry'||action==='haul'
    if(hold)reach(a,s*.157,-.435,.341,s*.16,-half,-s*.25,.63)
    else reach(a,s*(.314+.067*relax),-.683+lift+.058*sway,.239+.041*wave-(walking?.12*s*cy:0),
      -s*.47,-.86+wave*.16,-s*1.04,.48+.21*sway,1.57)
  }else if(r.ghost&&(action==='walk'||action==='idle')){
    // Jets translate the chassis. Fold the manipulators against its sides.
    reach(a,s*.234,-.558,.076,-s*.11,-.53,-s*1.44,.88,.38)
  }else if(action==='guide'){
    signal(a,t,r.kt)
  }else if(action==='repair'){
    const v=t%3.8,engage=smooth(v/.56)*(1-smooth((v-2.36)/.58))
    const slide=.109*sin(.98*t)
    if(near){
      const press=engage*(.91+.053*sin(18*t))
      reach(a,-.202+slide,-.38+.17*engage+.009*sin(18*t),.344+.23*press,
        .21*(1-engage),-1.31-.25*engage,half,.997+.57*engage,r.fit?.94:.68,r.fit?-.51:-.72)
    }else reach(a,.225,-.09+slide*.54,.534+.027*wave,.051,-2.39,-.22,.42+.12*sway)
  }else if(action==='carry'||action==='haul'){
    reach(a,s*.274,r.crate.position.y,r.crate.position.z,0,-half,-s*half,1.51)
  }else if(action==='inspect'){
    const tap=max(0,cos(4.2*t))**6
    if(near){
      // Angle the tapping wrist across the tablet and shorten the
      // recoil in front of a deep chest. Keep the tap point fixed.
      const lift=r.fit?smooth((r.fit.chestFront-.106)/.117):0
      reach(a,-.053+.067*sin(t*1.83),-.193-.037*tap,
        (r.kt?.36:.265)+.05*tap+.049*lift*(1-tap),
        .84+.36*lift,-1.18+.6*lift,1.85+.4*lift,.36,r.kt?1.42:.68+.72*lift,-.72+1.62*lift)
    }else reach(a,.172,-.26,r.kt?.507:.412,0,-1.38,-half,1.01)
  }else if(guard){
    const wide=r.kr||r.kt||r.ghost||r.ex
    reach(a,wide?-.219:-.161,(r.kr?.307:.262)+.006*sway,wide?.226:.163,1.18,-.17,1.46,.104,1.46)
  }else if(near&&action==='greet'){
    const v=t%4.6,lift=smooth(v/.77)*(1-smooth((v-2.43)/.87))
    const tilt=.25*lift*sin((v-.84)*6.8)
    reach(a,-.298-.105*lift-.033*tilt,-.467+.822*lift+.018*sway,.244+.062*lift,
      -.12+tilt,-.85-2.31*lift,1.41+1.43*lift,.67-.49*lift+.081*sway,.93)
  }else{
    if(r.kt){
      // Keep the fine manipulators below the folded chest plates. On a
      // stride the near claw swings back as the opposite tarsi advance.
      const swing=walking?s*sin(phase-.54):0
      const fold=.06*max(0,swing)
      reach(a,s*(.237+.022*wave+.023*swing),-.493+.022*relax+fold,
        .291+.025*sway+.133*swing,-s*(.34+.08*relax),-.54-.32*swing,-s*1.16,.49+.15*sway,1.34)
      return
    }
    const other=r.sk
    const swing=walking?s*cy:0
    const rest=other?.17:0
    reach(a,s*((r.sk?.413:.316)+.027*wave),-.628+rest+.025*sway+.082*abs(swing),
      .108+rest+.041*relax+(r.sk?.141:.246)*swing,-s*(other?.41:.078),-.26-rest*2.6-.447*swing-.12*sway,
      -s*(1.38+wave*.11),.58+.158*relax,r.sk?1.71:.56)
  }
}

function planted(leg,sway,lift){
  const s=leg.side
  attitude.setFromEuler(ang.set(0,s*.093,0))
  solve(leg,s*.132-sway,.087-lift,s*.078-.012,s*.12,0,1,attitude)
}

const gestures=new Set(['negotiate','panic','relief','surrender','help','handoff','receive','applaud','cheer','pose'])

export function perform(r,lit,secondary,t,action,options){
  const move=onFoot(action)
  const pace=Number.isFinite(options?.pace)?max(-1,min(1,options.pace)):urgency(action)
  if(move)action='walk'
  const expressive=gestures.has(action),running=action==='run',eating=action==='eat'
  const choreographed=running||action==='dance'||action==='pet'
  const scanning=action==='scan',spray=action==='spray'
  const walking=action==='walk'||action==='haul',repair=action==='repair',carry=action==='carry'||action==='haul'
  const animated=t+r.offset
  let phase=walking?stepClock(r,t,pace,options):animated*tau/.98
  const resting=action==='idle'&&!!r.fit
  const rest=resting
  const breath=sin(animated*(rest?1.47:2.28)),watch=sin(animated*(rest?.98:1.68)),pivot=sin(phase)
  const hover=r.ghost||r.ar
  const check=action==='inspect',greet=action==='greet',duty=check||repair||action==='guide'||action==='salute'
  const sway=hover||r.kt?0:walking?.034*pivot:rest?-.016+.01*sin(.58*animated):.014*sin(animated*1.11)
  const height=r.y+(hover?.049*sin(animated*2):walking?-.027-.02*cos(2*phase):.005*breath)
    -(repair?.052+.018*cos(animated*3.2):carry?.021:0)
  // A custom study can turn the pelvis without rotating the caller’s group.
  r.hip.quaternion.identity()
  r.hip.position.set(sway,height,0)
  if(!resting&&!choreographed&&!eating&&!walking)for(let i=0;i<r.legs.length;i++)planted(r.legs[i],sway,height)
  const stepping=walking&&!hover
  const sip=t%5.2,drink=eating?smooth((sip-.65)/1.27)*(1-smooth((sip-3.02)/1.31)):0
  const lean=(spray?.137:scanning?.094:check?(r.a.species==='human'||r.a.species==='osari'?.144:.09):repair?.184:carry?-.073:walking?.072:0)+.009*breath
  r.spine.rotation.set(lean,stepping?.133*cos(phase):repair?.094+.11*sin(.98*animated):.054*watch,
    stepping?-.043*pivot:rest?-.98*sway+.006*breath:.023*sin(animated*1.04))
  const glance=(.16+.17*r.a.extra)*sin(.91*animated)+.075*sin(2.02*animated)
  // The front of a fitted collar sits below the chin. Use the upper
  // back for the rest of a downward glance instead of burying the jaw.
  const read=r.a.species==='human'?.39+.047*watch:r.a.species==='osari'?.32+.046*watch:
    (r.kr||r.ex?.435:.56)+.064*watch
  const look=eating?.18-.31*drink:running?-.13+.028*watch:spray?.086+.028*watch:
    scanning?.32+.047*watch:check?read:repair?.351+.058*cos(3*animated):greet?.116*sin(animated*3.1):
    carry?.075+.139*max(0,watch):-.052+.044*watch
  r.head.rotation.set(look-lean*.53,(duty||spray||scanning||running)?.074*watch:eating?.14*(1-drink)*watch:greet?glance*.3:glance,
    greet?.135:.037*breath,'YXZ')
  if(resting)stand(r,animated,breath,watch)
  if(walking&&r.legs.length)walkBody(r,phase,carry,breath,watch)
  if(expressive)gesture(r,t,action,reach)
  if((choreographed||eating)&&!r.floating)phase=stride(r,t,action,reach,options?.cycle)
  if(move&&hover&&!r.floating)glide(r,t)
  if(r.pivot)r.head.position.copy(r.lever).applyQuaternion(r.head.quaternion).add(r.pivot)
  if(lit.morphTargetInfluences){
    const wink=animated%(3.05+.78*r.a.brow)
    lit.morphTargetInfluences[0]=smooth(1-abs(wink-.094)/.094)
    if(lit.morphTargetInfluences.length>1)expression(r,lit,action,t,watch,options?.face)
  }
  if(r.floating){
    r.hip.position.set(.056*watch,.702+.053*breath,.034*sin(animated*1.4))
    r.head.rotation.z+=.085*sin(animated*1.74)
    if(move||running)glide(r,t,running,options?.cycle)
    secondary(t,action)
    return
  }
  for(let i=0;i<r.ties.length;i++){
    const s=i?1:-1
    // Carry the front lappets over the knees on the mess stool.
    const tip=eating?(r.kr?-1.70:-1.47):-.31-(walking?.23*(1+cos(phase)*s):.064*breath)
    r.ties[i].rotation.set(tip,0,.094*s+.05*watch)
  }
  if(r.tail)r.tail.rotation.set((eating?(r.ex?1.23:.51):0)+.086*sin(animated*2.4),.28*watch+(walking?.29*pivot:0),0)
  if(r.caudal)for(let i=0;i<r.caudal.length;i++){
    r.caudal[i].rotation.set(.043*cos(animated*2.3-i*.62),.11*sin(animated*1.93-i*.56)+(walking?.07*sin(phase-.7*i):0),0)
  }
  // The handles and case share the front edge of the fitted jacket.
  // Include the raised top band and a finger of room for the breath.
  r.crate.position.set(0,-.266+.011*breath,r.fit?max(.368,r.fit.chestFront+.172):.368)
  r.pad.position.set(.045,-.256+.008*watch,r.kt?.506:.411)
  r.pad.rotation.set(1.01+.037*watch,0,0)
  r.crate.scale.setScalar(carry?1:0)
  r.pad.scale.setScalar(check?1:0)
  r.driver.scale.setScalar(repair?1:0)
  r.spark.scale.setScalar(repair&&animated%3.8>.61&&animated%3.8<2.38?max(.005,sin(animated*46)*cos(animated*13)):0)
  const juggling=r.sk&&action==='juggle'
  if(r.sk){
    if(juggling){
      cascade(r,animated,0)
      cascade(r,animated,1)
      r.head.rotation.set(-.166+.103*sin(9.1*animated),.31*sin(9.1*animated+.6),.063*watch,'YXZ')
    }else for(let j=0;j<6;j++){
      r.balls[j].position.set(0,0,0)
      r.balls[j].rotation.set(0,0,0)
      r.balls[j].scale.setScalar(0)
    }
  }
  if(r.arms[0].index)r.arms[0].index.rotation.set(0,0,0)
  const equipped=useEquipment(r,action,t,reach)
  for(let i=0;i<r.arms.length;i++){
    const a=r.arms[i]
    if(a.baton)a.baton.scale.setScalar(action==='guide'?1:0)
    if(move&&r.fit)walkArm(a,r,r.gait.cycle+(a.side>0?.5:0),pace)
    else if(!juggling&&!expressive&&!choreographed&&(!equipped||a.aux))handle(a,action,animated,phase,walking,r)
    if(a.biceps)rotateShoulder(a)
    else if(a.cap){
      const q=a.upper.quaternion
      const rise=q.x*q.x+q.z*q.z
      a.cap.quaternion.identity().slerp(q,.225)
      a.cap.position.y=a.upper.position.y+.029*rise

    }
  }
  if(secondary)secondary(t,action,phase)
}
