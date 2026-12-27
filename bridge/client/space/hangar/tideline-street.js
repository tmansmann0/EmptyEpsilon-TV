import {routine,delta,strideTime} from './choreography.js'
import {sideSteps} from './tread.js'

// The two open ends of the arcade stay accessible from the apron even
// when the district’s raised restaurant is docked against the centre.
const {PI,cos,sin,floor,min,max,abs}=Math
const half=PI/2
const mod=(t,p)=>((t%p)+p)%p
const mix=(a,b,f)=>a+(b-a)*f
function ease(t,a,b){
  const u=min(1,max(0,(t-a)/(b-a)))
  return u*u*(3-2*u)
}
const tea=0x07676a,dark=0x162735,brass=0xd6993e,ivory=0xffe3af
const ember=0xff8155,cyan=0x70eeff,lemon=0xffdc5d,colors=[lemon,cyan,ember]

function pivot(p,u,beg,end,target){
  if(u<beg)return
  const angle=delta(p.yaw,target)
  p.yaw+=angle*ease(u,beg,end)
  if(u<end)p.turnStep={angle,progress:(u-beg)/(end-beg),footfalls:max(2,Math.ceil(abs(angle)/.71))}
}

function stroll(p,metres){
  if(p.action==='stroll'){
    p.distance=metres
    p.time=strideTime('stroll',metres)
  }else if(p.from==='stroll')p.fromTime=strideTime('stroll',metres)
}

// A six-footed runner with paired ears and a light at the tail tip.
// The grip point in front of the muzzle is also the end of the bounce.
function runner(kit,x,z,t,speed,jump){
  const {box,light}=kit
  const y=.34+jump+.022*speed*abs(sin(13*t))
  kit.shade(x,0,z,1.06,.53)
  box(0xb85835,x,y,z,.677,.33,.343)
  box(0xf58e44,x+.289,y+.16,z,.342,.38,.411)
  box(ivory,x+.435,y+.083,z,.198,.179,.301)
  box(tea,x+.132,y+.073,z,.093,.368,.432)
  for(const s of [-1,1]){
    light(cyan,x+.37,y+.195,z+s*.204,.073)
    box(0xe88e4d,x+.178,y+.387,z+s*.142,.121,.348,.108,0,.59,s*.38)
    for(let i=-1;i<=1;i++){
      const u=.56*speed*sin(13*t+PI*(i+(s+1)*.5))
      box(dark,x+.232*i+.093*sin(u),.137+jump+.061*max(0,u),z+s*.137,.105,.268,.093,0,u)
    }
  }
  const wag=.317*sin(t*5.14)
  box(0xd26f37,x-.424,y+.106,z+.16*wag,.387,.091,.093,-wag,-.76)
  light(lemon,x-.558,y+.239,z+.32*wag,.153)
  return y+.086
}

export function streetShow({player,stage,key,kit}) {
  const juggler=player('street performer'),handler=player('runner keeper')
  const fan=player('regular'),tourist=player('holiday camera')
  const passer=player('passing fan')
  const {box,light}=kit
  const x=21.7,z=-.52
  const hive=juggler.body.species==='ktlitan'
  const shows=[0,1,2].map(round=>{
    const drop=round===0
    const surprise=action=>drop?[[20,action],[26,'idle']]:[]
    const act=cues=>routine(cues,64)
    const pet=drop?[[28.87,'stoop'],[31.5,'idle']]:round===1?[[24,'camera'],[36,'idle']]:[]
    return {
      performer:act([[0,'idle'],...drop?[[22,'stoop'],[25.91,'idle']]:[],[43.4,'stoop'],[47.3,'idle']]),
      keeper:act([[0,'chat'],[6,'idle'],[14,'chat'],...surprise('point'),...pet,
        [38,'idle'],[42,'applaud'],[52,'idle'],[56,'chat'],[62,'idle']]),
      fan:act([[0,'wave'],[7,'idle'],...surprise('laugh'),[42,'cheer'],[52,'idle']]),
      lens:act([[0,'camera'],[6,'scan'],[13,'camera'],[19,'scan'],...drop?[[20,'shrug']]:[],
        [26,'camera'],[32,'scan'],[39,'camera'],[42,'applaud'],[52,'camera'],[58,'scan']]),
      passing:act([[0,'scan'],[4,'stroll'],[12,'idle'],...surprise('point'),
        [42,'applaud'],[50,'idle'],[51,'stroll'],[59,'scan']]),
    }
  })
  stage(21,1.32,-.69,6.57,t=>{
    const age=t+key%211
    const u=mod(age,64)
    const round=mod(floor(age/64)+key,3)
    const drop=round===0&&u>=20&&u<26
    const bow=ease(u,43.4,44.44)*(1-ease(u,46,47.3))
    const reach=round===0?ease(u,22,23.91)*(1-ease(u,24.67,25.91)):0
    const show=shows[round]
    const p=show.performer(juggler.pose(x,0,z,-.34*reach),u)
    p.keepGrip=true
    p.fromReach=0
    p.reach=max(reach,bow*.59)
    let jaw=.42
    const gate=round===0?ease(u,19.62,20.91)*(1-ease(u,27.5,31.5)):0
    const run=round===0?ease(u,21.23,23.94)*(1-ease(u,26.13,27.8)):0
    // The pet turns home after a retrieval. On a second round it
    // performs a spin for the owner's phone instead of racing the ball.
    const trick=round===1?ease(u,24,27)*(1-ease(u,33,36)):0
    const spin=round===0?PI*(ease(u,25.37,26.12)+ease(u,31.36,32.21)):
      round===1?2*PI*ease(u,28.31,30.31):0
    const xPet=18.32+.446*gate+1.98*run+1.1*trick
    const jump=round===0?.32*max(0,1-((u-20.74)/.271)**2):
      .214*max(0,1-((u-30.44)/.31)**2)
    if(kit.fine||drop){
      kit.pivot(xPet,-.16,spin)
      jaw=runner(kit,0,0,t,max(.06,4*(run*(1-run)+gate*(1-gate)+trick*(1-trick))),jump)
      kit.pivot()
    } else box(brass,xPet,.35,-.16,.87,.53,.39)
    const handY=1.139+.086*cos(2*PI*u)
    const rightY=mix(handY,.407,reach)
    const leftY=handY-.38*bow-.413*reach
    const rightX=x-.36-.054*reach
    juggler.grip('right',rightX,rightY,-.16)
    juggler.grip('left',x+.36,leftY,-.16)
    // One cycle from launch to catch is a second. A vertical speed of
    // 4.905 m/s gives a 1.226 m rise above the launch point at its apex.
    const lull=ease(u,42,43.7)*(1-ease(u,48,49.81))
    for(let i=0;i<3;i++){
      const q=mod(u+2*i/3,2)
      const a=q<1?q:2-q
      const peak=round===2?1+.146*sin(PI*u/4):1
      // Send the next catch under the previous arc at a different
      // depth. Even straight on, the three lights stay distinguishable.
      const cross=sin(q*PI)
      let bx=mix(rightX,x+.36,a)+.163*cross
      let by=mix(rightY,leftY,a)+.095+4.905*a*(1-a)*peak+.118*cross
      let bz=-.16+.164*cross
      if(lull) {
        bz=mix(bz,-.16,lull)
        bx=mix(bx,i?x+.36+(i-1.5)*.172:rightX,lull)
        by=mix(by,(i?leftY:rightY)+.104,lull)
      }
      // Catch and tuck the other pair before reaching down. Only one
      // hand is free while the animal is returning the runaway lantern.
      if(i!==0&&drop) {
        const tucked=ease(u,20.07,21.1)*(1-ease(u,24.93,25.97))
        bz=mix(bz,-.16,tucked)
        bx=mix(bx,x+.36+(i-1.5)*.168,tucked)
        by=mix(by,leftY+.103+(i-1)*.103,tucked)
      }
      if(i===0&&drop){
        const v=u-20
        bz=-.16
        if(v<.61){
          const d=v/.61
          bx=mix(x-.36,20.16,d)
          by=mix(1.32,.099,d)+4.905*v*(.61-v)
        }else if(v<1.12){
          const d=(v-.61)/.51
          bx=mix(20.16,19.315,d)
          by=mix(.099,.512,d)+4.905*(v-.61)*(1.12-v)
        }else{
          const d=ease(u,23.95,24.35)
          bx=mix(xPet+.549,rightX,d)
          by=mix(jaw+.075,rightY+.096,d)
        }
      }
      kit.pool(colors[i],bx,by,bz,.49,.49,.43,true)
      light(colors[i],bx,by,bz,.204)
      if(kit.fine)light(ivory,bx-.06,by+.04,bz+.066,.055)
    }
    const pat=round===0?ease(u,28.87,29.91)*(1-ease(u,30.71,31.5)):0
    const h=show.keeper(handler.pose(17.81,0,-.86,.99-.85*pat),u)
    h.fromReach=0
    if(pat){
      h.reach=pat
      // Return the pawing hand to the end of the stoop before the
      // hands-free pose takes over. Both paths share the same wrist.
      const hand=kit.hand(h)
      handler.grip('right',mix(hand.x,17.87,pat),mix(hand.y,.592+.045*sin(u*11),pat),mix(hand.z,-.23,pat))
    }
    if(trick)kit.flash(h,1-abs(u-30.42)*8)
    show.fan(fan.pose(20.03,0,1.17,2.37),u)
    const q=show.lens(tourist.pose(24.31,0,-1.96,-1.08),u)
    if(q.action==='camera')kit.flash(q,1-abs(u%13-3.12)*8)
    const walk=ease(u,4,12)*(1-ease(u,51,59))
    const v=show.passing(passer.pose(26.63-3.92*walk,0,-.392+1.56*ease(walk,.53,.99),PI),u)
    const yaw=v.yaw-PI
    pivot(v,u,3.09,4,yaw-half)
    pivot(v,u,11.95,12.71,yaw-2.66)
    pivot(v,u,49.85,51,yaw+half)
    pivot(v,u,58.96,59.89,yaw+PI)
    stroll(v,4.32*(u<51?walk:2-walk))
    // Hat for tips and the open travelling case behind the footlights.
    box(tea,x-.663,.156,z+.94,.5,.296,.44)
    box(brass,x-.663,.293,z+.94,.53,.044,.482)
    box(dark,x-.663,.329,z+.94,.406,.038,.36)
    if(kit.fine){
      light(lemon,x-.581,.35,z+.981,.082,.036,.083)
      const a=hive?x+1.02:x+.22,b=hive?z-1.69:z-.912
      box(tea,a,.134,b,1.27,.25,.557)
      box(dark,a,.39,b-.213,1.28,.55,.106,0,0,-.16)
      for(const s of [-1,1])light(ember,a+s*.452,.387,b-.131,.221,.221,.057)
    }
  })
}

function cart(kit,clock) {
  const {box,light}=kit,x=-17.5
  kit.shade(x,0,-.018,2.89,1.16)
  box(tea,x,.623,-.03,2.52,.852,.78)
  box(brass,x,.867,.357,2.451,.079,.061)
  box(ivory,x,1.097,-.038,2.657,.122,.91)
  for(const s of [-1,1]){
    box(dark,x+s*1.024,.226,-.023,.473,.47,.647)
    box(brass,x+s*1.212,1.699,-.273,.062,1.771,.071)
    light(ivory,x+s*.854,2.313,.127,.18,.323,.172)
    kit.pool(brass,x+s*.854,2.313,.127,.77,.96,.37,true)
  }
  box(tea,x,2.616,-.12,2.886,.191,1.202)
  if(!kit.fine)return
  for(let i=-3;i<=3;i++)box(i%2?tea:ivory,x+i*.406,2.474,.401,.393,.248,.143)
  // Steamer and takeaway cartons are clear of both serving positions.
  box(dark,x+.799,1.39,.084,.463,.469,.422)
  box(brass,x+.799,1.581,.084,.509,.062,.462)
  for(let i=0;i<4;i++){
    const u=mod(clock*.88+i*.25,1)
    light(0xdce7cf,x+.79+.088*sin(6*u),1.66+.473*u,.105,.089*(1-u),.091,.066)
    box(ivory,x+.209+i*.026,1.196+i*.079,.127,.208,.091,.24)
  }
  box(ember,x,1.232,.249,.309,.152,.214)
  box(ivory,x,1.308,.249,.315,.034,.229)
  light(lemon,x,.693,.372,.631,.197,.035)
}

function match(kit,x,z,left,right,u,side) {
  const {box,light}=kit
  kit.shade(x,0,z,2.21,1.22)
  box(dark,x,.443,z,1.211,.881,.718)
  box(tea,x,.878,z,1.569,.106,.958)
  for(const s of [-1,1]){
    box(brass,x,.945,z+s*.462,1.596,.054,.042)
    box(s>0?0xe58958:0x54c3c7,x+s*.755,.955,z,.058,.087,.548)
  }
  // At the last return one player misses by a hand span and the puck
  // runs into that end pocket. The same result drives both reactions.
  const travel=min(30,u)
  const beat=mod(travel,2.5)/1.25
  const f=beat<1?beat:2-beat
  const miss=ease(travel,29.33,30)
  const pos=side*(.462*(1-2*f)+.218*miss)
  const depth=.217*sin(travel*PI*.8)
  const rest=ease(u,0,1)*(1-ease(u,64,66))
  light(lemon,x+pos*rest,.972,z+depth*rest,.136,.061,.136)
  // Return each bat to its corner before letting go. Reach for it
  // again while it is still parked, before starting the next rally.
  const play=ease(u,0,1.05)*(1-ease(u,30.08,30.82))
  const hold=1-ease(u,30.82,31.55)+ease(u,66.45,67.41)
  for(const s of [-1,1]){
    const q=s===-1?left:right
    const strike=1-ease(abs(pos-s*.464),.025,.211)
    const forward=mix(.58,.584-.066*strike,play)
    const aim=mix(-s*.293,depth-(s===side?.279*miss:0),play)
    if(hold){
      q.grip('right',x+s*forward,1.035,z+aim)
      q.body.handWeight=hold
    }
    box(s===-1?cyan:ember,x+s*forward,.992,z+aim,.116,.117,.181)
  }
  if(kit.fine){
    box(ivory,x,.941,z,.034,.016,.868)
    for(let j=-2;j<=2;j++) {
      const lamp=j===0?u<30?dark:side>0?cyan:ember:j<0?cyan:ember
      light(lamp,x+.104*j,.703,z+.372,.071,.052,.034)
    }
  }
}

export function nightMarket({player,stage,key,kit}) {
  const cook=player('market stall')
  const left=player('game regular'),right=player('game challenger'),guest=player('score keeper')
  const x=-22.74,z=-.91
  const space=actor=>actor.body.species==='ktlitan'?1.211:1.095
  const serve=routine([[0,'greet'],[4,'idle'],[12,'greet'],[16,'idle'],[24,'greet'],[28,'idle'],
    [36,'greet'],[39.5,'chat'],[52.8,'idle'],[60,'greet'],[64,'idle']],68)
  const till=sideSteps((p,t)=>{
    const u=mod(t+key%179,68)
    p.x=-17.5-.56*ease(u,39.5,42.5)*(1-ease(u,49,52.8))
    p.z=-.638
    p.look=-.32*ease(u,38.94,39.55)*(1-ease(u,48.8,50.3))
  },.437)
  const rounds=[0,1,2].map(round=>({
    left:routine([[0,'idle'],[31.55,round===1?'cheer':'shrug'],[36,'chat'],
      [44,'scan'],[56,'wave'],[65.46,'idle']],68),
    right:routine([[0,'idle'],[31.55,round!==1?'cheer':'shrug'],[36,'laugh'],[37.3,'stroll'],
      [42.5,'chat'],[48,'idle'],[56.5,'stroll'],[62.3,'laugh'],[65.46,'idle']],68),
    score:routine([[0,'camera'],[17,'point'],[30,round===0?'laugh':'applaud'],
      [36,'show'],[43,'chat'],[59,'game']],68),
  }))
  stage(-20.5,1.3,-.52,6.72,t=>{
    const age=t+key%179
    const u=mod(age,68)
    const round=mod(floor(age/68)+key,3)
    const side=round===1?1:-1
    const matchDay=rounds[round]
    matchDay.left(left.pose(x-space(left),0,z,half),u)
    // Head to the second till for a snack and return to the rematch.
    // The marked courier approach beside this queue remains empty.
    const go=ease(u,37.3,42.5),back=ease(u,56.5,62.3)
    const run=go*(1-back)
    const approach=mix(z,1.047,ease(run,0,.7))-(right.body.species==='ktlitan'?.198:.34)*ease(run,.81,1)
    const q=matchDay.right(right.pose(mix(x+space(right),-18.48,run),0,approach,-half),u)
    const yaw=q.yaw+half
    pivot(q,u,35.95,37.3,yaw+1.068)
    pivot(q,u,42.41,43.36,yaw+PI-.31)
    pivot(q,u,55.66,56.5,yaw+1.068-PI)
    pivot(q,u,62.25,62.86,yaw-half)
    stroll(q,3.96*(u<56.5?run:2-run))
    const steps=till(t)
    const p=serve(cook.pose(steps.x,0,steps.z,0),u)
    p.turnStep=steps
    const take=ease(u,44.1,45.5)*(1-ease(u,47,48.3))
    if(take>0){
      const a=kit.hand(p),px=mix(a.x,-18.197,take),py=mix(a.y,1.297,take),pz=mix(a.z,.041,take)
      cook.grip('right',px,py,pz)
      const b=kit.hand(q)
      right.grip('right',mix(b.x,-18.197,take),mix(b.y,1.297,take),mix(b.z,.065,take))
    }
    cart(kit,t)
    if(u>=41.78&&u<46.6)kit.takeaway(p,0xe5763a)
    if(u>=46.6&&u<66.1){
      q.bite=ease(u,50,51.1)*(1-ease(u,52.47,53.5))+
        ease(u,62.58,63.32)*(1-ease(u,64.2,65.33))
      // The same hand carries the drink from the till, through the
      // walk back to the game and down from the second sip.
      const {x:mx,y:my,z:mz}=kit.hand(q,'mouth')
      const a=q.yaw-yaw,s=sin(a),c=cos(a)
      const d=(q.species==='ktlitan'?.64:.355)+.065*sin(PI*q.bite)
      const px=mix(right.x-.207*c+d*s,mx,q.bite)
      const pz=mix(right.z+.207*s+d*c,mz,q.bite)
      const py=mix(1.163+.024*sin(2.1*t),my-.124,q.bite)
      right.grip('right',mix(px,-18.197,take),mix(py,1.297,take),mix(pz,.065,take))
      q.handWeight=1-ease(u,65.41,66.1)
      q.keepGrip=true
      if(u<65.41)kit.takeaway(q,0xe5763a)
    }
    const h=matchDay.score(guest.pose(x+.072,0,-2.28,.31*sin(t)),u)
    if(u<17)kit.flash(h,1-abs(u-8.24)*9)
    match(kit,x,z,left,right,u,side)
  })
}
