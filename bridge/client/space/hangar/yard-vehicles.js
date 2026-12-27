import {rig,sides,tau} from '../cast/deck/geometry.js'
import {solve} from '../cast/deck/ik.js'

const {sin,cos,min,max,abs,PI}=Math
const clamp=x=>max(0,min(1,x))
const dark=0x263346,boot=0x111a29,glass=0x051023,steel=0x798ca1,alloy=0xc0d4dc
const ivory=0xfff2d2,lemon=0xffc333,amber=0xff7425,red=0xf13e1c,teal=0x17c1b8
const ice=0x9bffff,blue=0x37cbff,mint=0x65ffd4,gold=0xffbe42,alarm=0xff3814

// A grip surrounds a vertical ladder rung. Its origin is on the axis of the
// rung so neither the ladder bounce nor its passenger's kicking can detach it.
function clampHand(b,hand,color) {
  b.rod(hand,boot,[0,-.066,0],[0,.066,0],.071)
  for(const s of sides)b.rod(hand,color,[0,.048*s,0],[0,.093*s,0],.081,.074)
  b.box(hand,steel,0,0,.047,.099,.105,.115)
}

function limb({joint,body:b},parent,name,x,y,z,A,B,color,radius) {
  const upper=joint(parent,name+' pivot',x,y,z)
  const lower=joint(upper,name+' hinge',0,-A,0)
  const end=joint(lower,name,0,-B,0)
  for(const [part,h] of [[upper,A],[lower,B]]) {
    b.rod(part,boot,[-radius,0,0],[radius,0,0],radius)
    b.rod(part,steel,[-1.05*radius,0,0],[1.05*radius,0,0],.61*radius)
    b.rod(part,alloy,[0,0,0],[0,-h,0],.58*radius,.46*radius)
    b.box(part,part===upper?dark:color,0,-h*.49,0,1.73*radius,h*.56,1.55*radius)
    b.box(part,ivory,0,-h*.63,.75*radius,1.36*radius,h*.085,.18*radius)
  }
  return {upper,lower,end,A,B}
}

const railX=.18,railY=1.18
function carrier(r,team,s) {
  const {body:b,glow:g,joint}=r
  const name=s===1?'Lead':'Rear',color=s===1?lemon:amber
  const hip=joint(team,name+' chassis',-.32,.79,s*1.75+.146)
  b.box(hip,dark,0,0,0,.398,.2,.274)
  b.rod(hip,steel,[0,.05,0],[0,.23,0],.123)
  b.loft(hip,color,[[.124,0,0],[.134,.162,.12],[.37,.256,.18],[.493,.235,.17],[.51,0,0]],12,.39)
  b.box(hip,boot,0,.375,.161,.337,.14,.077)
  for(let i=-2;i<=2;i++)g.box(hip,i===2?gold:ice,i*.05,.386,.204,.029,.058,.015)
  b.box(hip,dark,0,.33,-.186,.331,.38,.162)
  for(const a of sides)b.box(hip,steel,a*.072,.318,-.267,.093,.26,.036)
  // A padded fork off the chassis takes the lower rail's weight.
  b.rod(hip,dark,[0,.265,.121],[.50,.29,.121],.063)
  b.box(hip,steel,.5,.319,.121,.235,.062,.14)
  for(const a of sides)b.box(hip,color,.5+a*.083,.389,.121,.049,.154,.139)
  const head=joint(hip,name+' helmet',0,.667,.02)
  b.rod(hip,steel,[0,.466,0],[0,.635,0],.092)
  b.box(head,dark,0,0,0,.432,.277,.342)
  b.box(head,glass,0,0,.124,.418,.197,.194)
  b.oval(head,color,0,.118,-.01,.253,.135,.238,12)
  b.box(head,color,0,.109,.079,.51,.058,.454)
  b.box(head,ivory,0,.221,-.005,.078,.072,.2)
  for(const a of sides) {
    b.rod(head,boot,[a*.201,0,0],[a*.246,0,0],.093)
    b.rod(head,alloy,[a*.245,0,0],[a*.258,0,0],.056)
    g.box(head,ice,a*.079,.013,.222,.062,.092,.018)
  }
  const legs=sides.map(a=>{
    const leg=limb(r,hip,name+' foot '+a,a*.135,0,0,.391,.385,color,.099)
    b.box(leg.end,boot,0,-.054,.045,.218,.089,.349)
    b.box(leg.end,steel,0,-.013,.059,.199,.099,.291)
    b.box(leg.end,color,0,-.019,.159,.209,.078,.122)
    return leg
  })
  const arm=limb(r,hip,name+' clamp',.249,.407,0,.303,.304,color,.084)
  clampHand(b,arm.end,color)
  solve(arm,.5,.759,-.146,.39,0,-1)
  const loose=limb(r,hip,name+' hand',-.25,.408,0,.322,.294,color,.084)
  b.box(loose.end,dark,0,-.035,0,.147,.135,.141)
  for(const a of sides)b.box(loose.end,steel,0,-.109,.059*a,.09,.103,.047)
  return (t,phase,moving,active)=>{
    const glance=.5+.5*sin(2.27*t+s)
    head.rotation.y=.14+.34*glance+active*(s===1?1.85*glance:.86-.4*glance)
    head.rotation.x=.062*cos(t*2.3)+active*.14
    loose.upper.rotation.x=.546*cos(phase)*moving+.07*sin(t*2)
    loose.lower.rotation.x=-.455-active*.198
    for(let i=0;i<2;i++) {
      // One foot stays planted as the other swings through. The sole is
      // level throughout the stride, including on a stop or replay seek.
      const cycle=phase/tau+i*.5
      const p=cycle-Math.floor(cycle),swing=max(0,2*p-1)
      const lift=moving*sin(PI*swing)**2
      const z=1.16*moving*(.25-p+swing*swing*(3-2*swing))
      solve(legs[i],sides[i]*.135,.0985-hip.position.y-team.position.y+.145*lift,z,0,0,1)
    }
  }
}

function stowaway(r,team) {
  const {body:b,glow:g,joint}=r
  // The little inspection unit faces out of the ladder. The two upper
  // clamps are locked around adjacent rungs; the chassis swings below.
  const frame=joint(team,'Inspection unit',railX+.29,.914)
  frame.rotation.y=PI/2
  b.loft(frame,teal,[[-.137,0,0],[-.118,.129,.105],[.127,.196,.141],[.203,.176,.12],[.217,0,0]],12,.54)
  b.box(frame,boot,0,.06,.121,.195,.166,.043)
  for(let i=-1;i<=1;i++)g.box(frame,gold,.046*i,.064,.148,.026,.075,.013)
  b.rod(frame,steel,[0,.2,0],[0,.344,0],.069)
  const head=joint(frame,'Panicked visor',0,.415,.014)
  b.box(head,teal,0,0,0,.451,.331,.314)
  b.box(head,glass,0,0,.117,.401,.281,.139)
  b.box(head,dark,0,0,-.151,.215,.229,.048)
  g.box(head,alarm,0,.039,-.176,.047,.103,.012)
  g.box(head,alarm,0,-.055,-.176,.047,.044,.012)
  b.box(head,ivory,0,.167,0,.236,.041,.23)
  const eyes=joint(head,'Alarmed eyes',0,.019,.191)
  for(const a of sides) {
    b.rod(head,dark,[a*.21,0,0],[a*.26,0,0],.097)
    b.rod(head,amber,[a*.253,0,0],[a*.268,0,0],.072)
    g.oval(eyes,ice,.092*a,0,0,.041,.054,.018)
    g.box(head,ice,a*.101,.092,.192,.104,.022,.013,-.35*a)
  }
  g.arc(head,gold,0,-.081,.191,.027,.012,0,tau,10)
  const feeler=joint(head,'Distress lamp',0,.17,0)
  b.rod(feeler,steel,[0,0,0],[0,.128,0],.016)
  g.oval(feeler,alarm,0,.149,0,.044,.046,.044)
  const arms=[],legs=[]
  for(const a of sides) {
    const arm=limb(r,frame,'Locked clamp '+a,a*.176,.146,0,.366,.369,teal,.056)
    clampHand(b,arm.end,amber)
    arms.push(arm)
    const leg=limb(r,frame,'Flailing foot '+a,a*.087,-.083,0,.237,.214,teal,.068)
    b.box(leg.end,boot,0,-.047,.048,.154,.1,.218)
    b.box(leg.end,amber,0,-.031,.123,.158,.098,.093)
    legs.push(leg)
  }
  return (t,active)=>{
    const strain=.39+.61*active,swing=sin(4.1*t)*strain
    const kick=sin(t*12.2+.8*sin(t*3.7))*strain
    frame.position.z=.13*swing
    frame.position.y=.912+.052*cos(8.2*t)*strain
    head.rotation.set(.23*kick-.18,.46*sin(5.7*t),-.31*swing)
    feeler.rotation.z=.56*kick
    eyes.scale.y=1+.21*kick
    for(let i=0;i<2;i++) {
      const a=sides[i],leg=legs[i]
      solve(arms[i],a*.25+frame.position.z,1.489-frame.position.y,-.29,a,-.26,.19)
      leg.upper.rotation.set(-.46+a*.82*kick,0,.37*a+.53*swing)
      leg.lower.rotation.x=.55+.46*sin(13*t+a*1.57)*strain
      leg.end.rotation.x=-.33+.55*a*kick
    }
  }
}

function ladder(r) {
  const {body:b,glow:g,base,joint}=r
  const team=joint(base,'Lift team',-.153)
  const rack=joint(team,'Ladder',railX,railY)
  for(const a of sides) {
    const y=.395*(1+a)
    b.box(rack,lemon,0,y,0,.087,.099,4.96)
    for(const s of sides) {
      b.box(rack,amber,s*.044,y,0,.009,.032,4.85)
      b.box(rack,dark,0,y,s*2.417,.114,.129,.168)
      g.box(rack,gold,0,y,s*2.502,.083,.052,.013)
      for(let j=0;j<3;j++)b.box(rack,dark,0,y,s*(2.245-j*.123),.1,.105,.062)
    }
  }
  for(let i=0;i<10;i++) {
    const z=(i-4.5)*.5
    b.rod(rack,alloy,[0,0,z],[0,.79,z],.039)
    for(const y of [.067,.723])b.rod(rack,steel,[0,y-.038,z],[0,y+.038,z],.056)
  }
  const lead=carrier(r,team,1),rear=carrier(r,team,-1),guest=stowaway(r,team)
  return (t,distance,moving,active)=>{
    const phase=tau*distance/1.16
    const stride=clamp(moving*6)
    team.position.y=-.018+.021*cos(2*phase)*stride
    lead(t,phase,stride,active)
    rear(t,phase+PI,stride,active)
    guest(t,active)
  }
}

// A single gimballed lift pad with a recessed blue core.
function pad({body:b,glow:g,joint},parent,name,x,y,z,color) {
  const pod=joint(parent,name,x,y,z)
  b.rod(pod,dark,[0,-.097,0],[0,.074,0],.175,.194,12)
  b.rod(pod,color,[0,-.03,0],[0,.112,0],.205,.169,12)
  b.rod(pod,steel,[0,.109,0],[0,.141,0],.142,.11,12)
  b.rod(pod,glass,[0,.14,0],[0,.15,0],.088,.088,12)
  g.rod(pod,blue,[0,-.126,0],[0,-.078,0],.124,.168,12)
  const core=joint(pod,name+' jet',0,-.117)
  g.rod(core,ice,[0,0,0],[0,-.085,0],.109,.054,10)
  return core
}

function pressureBottle(b,parent,x,z,height,color) {
  b.loft(parent,color,[[0,0,0,x,z],[.01,.17,.17,x,z],[.08,.216,.216,x,z],
    [height-.191,.216,.216,x,z],[height-.123,.181,.181,x,z],[height-.09,.079,.079,x,z],
    [height-.09,0,0,x,z]],12)
  for(const h of [.085,height-.23]) {
    b.rod(parent,dark,[x,h,z],[x,h+.066,z],.226,.226,12)
    b.rod(parent,alloy,[x,h+.018,z],[x,h+.044,z],.23,.23,12)
  }
  b.rod(parent,steel,[x,height-.11,z],[x,height-.02,z],.082)
  b.rod(parent,amber,[x,height-.041,z],[x,height,z],.127,.123,10)
}

function freight(r) {
  const {body:b,glow:g,base,joint}=r
  const cab=joint(base,'Tow motor',0,0,1.337)
  b.box(cab,dark,0,.336,0,.714,.291,.958)
  b.loft(cab,teal,[[.39,0,0],[.413,.431,.51],[.579,.43,.492],[.697,.34,.376],[.71,0,0]],12,.32)
  b.box(cab,boot,0,.447,.484,.662,.18,.118)
  g.box(cab,ice,0,.453,.547,.49,.052,.017)
  const wheels=[]
  for(const a of sides) {
    const wheel=joint(cab,'Traction '+a,a*.434,.309,-.077)
    wheels.push(wheel)
    b.rod(wheel,boot,[-.126,0,0],[.126,0,0],.309,.309,24)
    b.rod(wheel,steel,[.121*a,0,0],[.14*a,0,0],.232,.213,14)
    b.rod(wheel,dark,[.137*a,0,0],[.15*a,0,0],.168,.168,14)
    b.rod(wheel,lemon,[.15*a,0,0],[.174*a,0,0],.099)
    b.box(cab,ivory,.438*a,.651,-.065,.311,.096,.647)
    for(let j=0;j<6;j++) {
      const v=tau*j/6
      b.rod(wheel,alloy,[.149*a,.136*sin(v),.136*cos(v)],[.158*a,.136*sin(v),.136*cos(v)],.019)
    }
  }
  const caster=joint(cab,'Idler',0,.136,.364)
  b.rod(caster,boot,[-.141,0,0],[.141,0,0],.136,.136,12)
  b.rod(cab,steel,[0,.61,0],[0,.929,0],.131)
  const head=joint(cab,'Tow pilot',0,.981,.057)
  b.box(head,ivory,0,0,0,.657,.387,.449)
  b.box(head,dark,0,0,.154,.621,.297,.28)
  b.box(head,glass,0,0,.251,.536,.234,.116)
  for(const a of sides) {
    b.rod(head,teal,[a*.3,0,0],[a*.362,0,0],.139,.107,12)
    b.rod(head,steel,[a*.122,0,.301],[a*.122,0,.321],.103,.095,12)
    g.rod(head,mint,[a*.122,0,.321],[a*.122,0,.328],.062,.061,12)
  }
  b.rod(head,steel,[-.18,.151,-.066],[-.218,.403,-.134],.021)
  g.oval(head,gold,-.219,.423,-.139,.053,.069,.051)
  // The tow bar pivots at both ends. The platform can change ride height
  // without the driver lifting off the ground or stretching the coupling.
  const bar=joint(base,'Hitch',0,.508,.905)
  b.box(bar,dark,0,0,-.364,.23,.127,.789)
  b.box(bar,lemon,0,.042,-.342,.136,.106,.549)
  for(const z of [0,-.761])b.rod(bar,steel,[-.174,0,z],[.174,0,z],.092)
  const cart=joint(bar,'Power pallet',0,0,-.761)
  b.box(cart,dark,0,-.067,-1.008,1.306,.225,1.996)
  b.box(cart,teal,0,.039,-1.008,1.356,.136,1.924)
  b.box(cart,steel,0,.116,-1.008,1.199,.045,1.769)
  const pads=[],meters=[]
  for(const a of sides) {
    b.box(cart,boot,a*.656,-.008,-1.008,.103,.238,.932)
    for(let i=0;i<5;i++){
      const led=joint(cart,'Charge '+a+' '+i,a*.711,.001,-.674-i*.169)
      b.box(cart,dark,led.position.x,0,led.position.z,.012,.114,.139)
      g.box(led,i===4?gold:mint,0,0,0,.022,.084,.112)
      meters.push(led)
    }
    for(const z of [-.296,-1.72])pads.push(pad(r,cart,'Lift '+a+' '+z,a*.579,-.057,z,ivory))
    b.box(cart,dark,a*.461,.021,-1.986,.306,.151,.089)
    g.box(cart,alarm,a*.461,.021,-2.032,.233,.062,.015)
  }
  const cans=sides.map(a=>{
    const cargo=joint(cart,'Cylinder '+a,a*.276,.141,-.524)
    pressureBottle(b,cargo,0,0,1.021,a===1?amber:ivory)
    return cargo
  })
  const crate=joint(cart,'Battery crate',0,.141,-1.372)
  b.box(crate,0x54677f,0,.327,0,1.068,.651,.883)
  b.box(crate,lemon,0,.345,0,1.097,.484,.924)
  for(const a of sides) {
    b.box(crate,dark,0,.347,a*.292,1.127,.679,.081)
    b.box(crate,dark,.394*a,.347,0,.077,.677,.968)
    b.box(crate,dark,.548*a,.377,0,.025,.299,.345)
    const x=.564*a
    b.plate(crate,lemon,[[x,.495,-.03],[x,.495,.073],[x,.353,-.006],[x,.353,-.096]],0)
    b.plate(crate,lemon,[[x,.39,.084],[x,.39,-.004],[x,.25,-.073]],0)
  }
  return (t,distance,moving,active,load,slide)=>{
    for(const wheel of wheels)wheel.rotation.x=distance/.309
    caster.rotation.x=distance/.136
    head.rotation.y=.437*sin(1.81*t)+active*1.63
    head.rotation.x=.119*cos(1.176*t)
    const float=1-active
    bar.rotation.set((.082*sin(2.97*t)+.079*(1-load))*float,.041*sin(distance*1.48)*moving,0,'YXZ')
    cart.rotation.set(-bar.rotation.x+.023*cos(2.4*t)*float,.022*sin(1.3*distance)*moving,.019*sin(3.07*t)*float)
    crate.position.x=slide
    for(let i=0;i<pads.length;i++)pads[i].scale.y=.78+.43*load+.16*cos(15*t+i)
    for(let i=0;i<meters.length;i++)meters[i].scale.y=.52+.48*cos(t*5.5+i%5)
    crate.scale.setScalar(Number(load>0))
    cans[0].scale.setScalar(Number(load>1/3))
    cans[1].scale.setScalar(Number(load>2/3))
  }
}

function fireKit({body:b,glow:g,joint},body) {
  for(const a of sides) {
    const tank=joint(body,'Foam tank '+a,a*.226,-.287,-.52)
    pressureBottle(b,tank,0,0,.81,red)
    b.rod(body,dark,[a*.227,-.247,-.52],[0,-.388,.156],.049)
  }
  const lamp=joint(body,'Beacon',0,.404,-.044)
  b.rod(lamp,dark,[0,-.037,0],[0,.05,0],.159,.143,12)
  b.rod(lamp,red,[0,.04,0],[0,.174,0],.13,.107,12)
  b.rod(lamp,ivory,[0,.173,0],[0,.195,0],.104,.092,12)
  const flash=joint(lamp,'Flash',0,.116)
  for(const a of sides)g.box(flash,alarm,0,0,.105*a,.171,.11,.081)
  const barrel=joint(body,'Foam monitor',0,-.382,.162)
  b.rod(barrel,steel,[-.16,0,0],[.16,0,0],.139)
  b.rod(barrel,red,[0,0,0],[0,0,.314],.109,.137,12)
  b.rod(barrel,alloy,[0,0,.3],[0,0,.619],.123,.079,12)
  b.rod(barrel,dark,[0,0,.529],[0,0,.714],.101,.135,12)
  b.rod(barrel,amber,[0,0,.654],[0,0,.731],.142,.144,12)
  b.rod(barrel,glass,[0,0,.729],[0,0,.736],.102,.102,12)
  const valve=joint(barrel,'Pressurized ring',0,0,.531)
  g.rod(valve,ice,[0,0,0],[0,0,.057],.114,.12,12)
  const nozzle=joint(barrel,'Nozzle',0,0,.739)
  return {nozzle,work(t,active) {
    lamp.rotation.y=10.8*t
    flash.scale.setScalar(.65+.45*active)
    valve.scale.setScalar(active)
    barrel.rotation.x=.39-.27*active+.038*active*sin(14*t)
    barrel.rotation.y=.11*active*sin(6.3*t)
    barrel.position.z=.162-.044*active*(.5+.5*cos(19*t))
  }}
}

function deliveryKit({body:b,glow:g,joint},body) {
  const parcel=joint(body,'Delivery',0,-.642,.035)
  b.box(parcel,amber,0,0,0,.764,.491,.799)
  b.box(parcel,ivory,0,.155,0,.798,.119,.823)
  b.box(parcel,boot,0,.082,0,.777,.045,.818)
  for(const a of sides) {
    b.box(parcel,dark,.261*a,0,0,.064,.512,.842)
    b.box(parcel,ivory,0,-.056,.402*a,.319,.166,.017)
    for(let i=-1;i<=1;i++)b.box(parcel,teal,.079*i,-.055,.417*a,.033,.112,.014,.26)
  }
  const arms=sides.map(a=>{
    const arm=joint(body,'Pincer '+a,a*.438,-.22,.041)
    b.rod(arm,steel,[-.068,0,0],[.068,0,0],.088)
    b.box(arm,dark,0,-.307,0,.083,.627,.236)
    b.box(arm,teal,a*.031,-.397,0,.094,.369,.248)
    b.box(arm,alloy,-a*.104,-.689,0,.308,.103,.241)
    g.box(arm,gold,a*.086,-.482,0,.027,.046,.16)
    return arm
  })
  const tail=joint(body,'Semaphore',0,.318,-.209)
  b.rod(tail,steel,[0,0,0],[0,.308,-.293],.027)
  b.oval(tail,amber,0,.319,-.306,.098,.084,.142)
  g.box(tail,mint,0,.322,-.311,.208,.047,.174)
  return {work(t,active,load) {
    parcel.scale.setScalar(Number(load>0))
    const spread=load>0?0:.24+.17*active
    for(let i=0;i<2;i++)arms[i].rotation.z=sides[i]*spread
    tail.rotation.z=(.32+.51*active)*sin(t*6.8)
  }}
}

function flyer(r,rescue) {
  const {body:b,glow:g,base,joint}=r
  const trim=rescue?red:teal,signal=rescue?ice:gold
  const body=joint(base,'Flying chassis',0,1.37)
  b.loft(body,trim,[[-.389,0,0],[-.36,.232,.219],[-.24,.389,.382],
    [.108,.448,.464],[.29,.347,.372],[.402,.197,.207],[.406,0,0]],16,.78)
  b.loft(body,ivory,[[-.123,.424,.439],[-.033,.448,.459],[.018,.45,.464]],16,.81)
  b.box(body,dark,0,-.022,-.407,.563,.376,.341)
  for(let j=0;j<4;j++)b.box(body,steel,0,.082-.071*j,-.583,.382,.03,.042)
  const jets=[]
  for(const a of sides) {
    // Both flanks carry a legible service mark for views across the lane.
    b.rod(body,dark,[a*.315,.147,-.067],[a*.444,.147,-.067],.149,.132,14)
    b.rod(body,ivory,[a*.441,.147,-.067],[a*.451,.147,-.067],.111,.111,14)
    const x=a*.455
    if(rescue) {
      b.rod(body,red,[a*.451,.119,-.067],[x,.119,-.067],.057,.057,12)
      b.plate(body,red,[[x,.238,-.067],[x,.138,-.12],[x,.138,-.014]],0)
    } else for(const z of [-.122,-.052]) {
      b.plate(body,teal,[[x,.21,z],[x,.147,z+.069],[x,.147,z+.029],[x,.21,z-.04]],0)
      b.plate(body,teal,[[x,.084,z],[x,.147,z+.069],[x,.147,z+.029],[x,.084,z-.04]],0)
    }
    b.rod(body,dark,[a*.228,-.071,-.115],[a*.599,-.151,-.19],.085)
    const core=pad(r,body,'Vector fan '+a,.58*a,-.139,-.192,trim)
    const pod=core.parent
    b.rod(pod,ivory,[0,.036,0],[0,.083,0],.197,.184,12)
    b.rod(pod,steel,[0,.086,0],[0,.17,-.473],.131,.086,10)
    b.rod(pod,trim,[0,.135,-.246],[0,.186,-.59],.14,.113,10)
    b.rod(pod,ivory,[0,.161,-.421],[0,.17,-.477],.132,.127,10)
    g.rod(pod,blue,[0,.181,-.584],[0,.192,-.645],.097,.076,10)
    jets.push(core)
  }
  // The entire lens sweeps along the hull instead of pivoting through it.
  const swivel=joint(body,'Survey lens',0,.044,0)
  const lens=joint(swivel,'Objective',0,0,.28)
  b.rod(lens,boot,[0,0,-.103],[0,0,.214],.334,.316,20)
  b.rod(lens,ivory,[0,0,.204],[0,0,.289],.322,.295,20)
  b.rod(lens,glass,[0,0,.286],[0,0,.324],.269,.256,20)
  b.arc(lens,steel,0,0,.33,.24,.012)
  const iris=joint(lens,'Optic',0,0,.347)
  g.arc(iris,signal,0,0,0,.151,.029)
  g.arc(iris,signal,0,0,.01,.111,.013)
  g.oval(iris,ivory,-.057,.054,.014,.035,.035,.016)
  const brow=joint(lens,'Hood',0,.236,.352)
  b.box(brow,trim,0,0,0,.478,.08,.131)
  const {work,nozzle}=rescue?fireKit(r,body):deliveryKit(r,body)
  return {nozzle,animate(t,distance,moving,active,load) {
    const response=sin(7.6*t)*active
    body.position.y=1.37+.081*sin(3.16*t)+.041*response
    body.rotation.set(.067*moving+.034*cos(2.9*t),.074*sin(2.1*t),.059*sin(3.3*t)+.076*response)
    const blink=Math.max(0,1-15*abs(sin(.79*t)))
    swivel.rotation.set(.19*sin(1.73*t)-.119*response,.23+.44*cos(1.95*t)+.127*active,.17*sin(2.36*t))
    iris.position.x=.049*sin(3.1*t)
    iris.position.y=.022*cos(2.61*t)
    iris.scale.y=(1-blink*.92)*(1+(rescue?-.28:.12)*active)
    brow.rotation.z=.13*sin(3.7*t)+active*(rescue?-.27:.24)
    for(let i=0;i<2;i++) {
      const core=jets[i]
      core.scale.y=1+.46*moving+.19*cos(18*t+i)
      core.parent.rotation.set(.31*moving-.14*cos(4*t+i),0,sides[i]*(.115+.11*response))
    }
    work(t,active,load)
  }}
}

// Two opaque batches per vehicle, including its independently moving lights.
// Local +Z is forward. The caller owns placement and any nozzle effects.
export function createYardVehicle(kind,{seed=0}={}) {
  const parts=rig(),{root}=parts
  let motion
  if(kind==='ladder')motion={animate:ladder(parts)}
  else if(kind==='freight')motion={animate:freight(parts)}
  else if(kind==='rescue'||kind==='courier')motion=flyer(parts,kind==='rescue')
  else throw new RangeError('Unknown yard vehicle '+kind)
  const {lit,dispose}=parts.finish()
  root.name='Yard · '+kind
  lit.material.metalness=.32
  lit.material.roughness=.46
  for(const mesh of root.children)if(mesh.isSkinnedMesh) {
    mesh.boundingSphere.radius=kind==='ladder'?2.95:kind==='freight'?6.65:1.93
    mesh.name=root.name+(mesh===lit?' · enamel':' · lights')
  }
  const offset=(Math.imul(seed,2654435761)>>>0)*tau/4294967296
  let disposed=false
  function update(seconds,{distance=0,speed=0,active=0,load=1,slide=0}={}) {
    motion.animate(seconds+offset,distance,clamp(abs(speed)),clamp(active),clamp(load),slide)
  }
  update(0)
  return {root,update,nozzle:motion.nozzle,dispose() {
    if(disposed)return
    disposed=true
    root.removeFromParent()
    dispose()
  }}
}
