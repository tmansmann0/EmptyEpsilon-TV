import * as T from 'three'
import { paint, glow, sides, dark, black, steel, silver, voidPanel, ceramic, white,
  gold, ice, mint, red } from './assembly.js'
import { inlet } from './racers-skiffs.js'

const {sin,cos,PI}=Math
const {lerp,smoothstep,euclideanModulo:wrap}=T.MathUtils
const rack={x:7.803,y:5.732,z:.209}
const shoulder={x:9.42,y:2.472,z:4.651}
const brass=paint(0xc8874a),orange=paint(0xe85919)
const casing=paint(0xdee6e4),amber=paint(0xffb521),cool=glow(0x31acff,2.67)
const paper=paint(0xf7faec),nickel=paint(0xbcc5cc)
const pin=1.204,reach=1.858,spigot=.391
const upperLength=4.64,lowerLength=4.23
const bridle=reach-pin

// An open-bore test socket. The sleeve fits over the three banks of
// contacts in either socket with the same fore-and-aft datum.
function socket(y,x,h,z,{ink,line,body,lamp}) {
  const n=18
  const ring=(r,d)=>Array.from({length:n},(_,i)=>[x+r*cos(i*2*PI/n),h+r*sin(i*2*PI/n),z+d])
  y.skin(body,[ring(1.134,-.708),ring(1.247,-.391),ring(1.214,-.109),
    ring(1.146,-.018),ring(1.044,-.026)],true)
  y.skin(ink,[ring(1.19,-.067),ring(1.151,.031),ring(1.013,.034),ring(.975,-.032),ring(.975,-.571)],true)
  y.skin(line,[ring(1.131,.037),ring(1.054,.037)],true)
  y.skin(steel,[ring(1.253,-.36),ring(1.252,-.279)],true)
  y.rod(black,[x,h,z-.677],[x,h,z-.545],1.009,1,24)
  y.rod(steel,[x,h,z-.526],[x,h,z-.433],.441,.339,12)
  y.rod(brass,[x,h,z-.442],[x,h,z-.319],.241,.195,10)
  y.rod(mint,[x,h,z-.317],[x,h,z-.304],.128,.137,10)
  for(let j=0;j<12;j++) {
    const a=j*PI/6,p=(i,r,d)=>[x+r*cos(a+i),h+r*sin(a+i),z+d]
    y.quad(j%3?lamp:white,p(-.174,.881,-.518),p(.174,.881,-.518),p(-.132,.691,-.516),p(.132,.691,-.516))
    y.disc(brass,...p(0,.556,-.429),.077,6)
    y.quad(j%3?ink:body,p(-.036,1.178,.056),p(.036,1.178,.056),p(-.033,1.024,.046),p(.033,1.024,.046))
  }
}

function cartridge(rig,bay,{line,body,ink,lamp}) {
  const drum=rig.joint(bay,'Turbine cartridge'),y=rig.part(drum)
  const spin=rig.joint(drum,'Dynamometer rotor'),fan=rig.part(spin)
  const bore=(r,z)=>Array.from({length:16},(_,i)=>[r*cos(i*PI/8),r*sin(i*PI/8),z])
  y.skin(black,[bore(.261,-.247),bore(.288,-.418),bore(.714,-.418),bore(.879,-.092)],true)
  y.skin(brass,[bore(.409,-.422),bore(.586,-.422)],true)
  // The collar, throat, instrument strips and nose form one stepped
  // surface. No hidden end discs between adjacent changes of finish.
  const section=[[brass,.881,-.295],[ink,.912,-.221],[ink,.942,-.111],[silver,.949,-.1],
    [ink,.936,-.044],[lamp,.96,.078],[body,.967,.179],[ink,1,.353],[line,.984,.47],
    [black,.903,.486],[lamp,.76,.506],[black,.688,.517],[steel,.323,.54],
    [ink,.306,.663],[lamp,.219,.694],[white,.132,.714]]
  for(let i=1;i<section.length;i++) {
    const [c,r,a]=section[i-1], [,q,b]=section[i]
    y.skin(c,[bore(r,a),bore(q,b)],true)
  }
  y.disc(white,0,0,.714,.132,12)
  for(let j=0;j<15;j++) {
    const pt=(a,r,z)=>[r*sin((j+a)*2*PI/15),r*cos((j+a)*2*PI/15),z]
    y.quad(j%3?silver:line,pt(.11,.988,.473),pt(.77,.988,.473),pt(.14,.814,.502),pt(.73,.814,.502))
    fan.quad(j%3?nickel:body,pt(0,.252,.581),pt(1.073,.252,.622),pt(.993,.696,.562),pt(1.63,.696,.608))
    fan.quad(j%3?lamp:white,pt(0,.294,.622),pt(.175,.294,.624),pt(1,.693,.612),pt(1.113,.693,.624))
  }
  for(const k of sides) {
    y.rod(dark,[.379*k,.79,.344],[.163*k,1.131,spigot],.102,.092,8)
    y.rod(amber,[.334*k,.841,.346],[.231*k,1.028,.371],.109,.104,8)
  }
  y.box(dark,0,1.117,spigot,.326,.218,.175)
  y.rod(nickel,[-.291,pin,spigot],[.291,pin,spigot],.074,.074,10)
  rig.joint(drum,'Lifting pin',0,pin,spigot)
  const flash=rig.joint(drum,'Induction flare',0,0,.761)
  const shine=rig.part(flash)
  const count=12
  const halos=[.001,.201,.531,.877,1].map(r=>Array.from({length:count},(_,i)=>
    [1.42*r*cos(i*2*PI/count),1.42*r*sin(i*2*PI/count),0]))
  shine.skin({...lamp,finish:'bloom'},halos,true)
  const {colors}=shine.layers.get('bloom')
  for(let j=0;j<colors.length;j++)colors[j]*=[.85,.528,.121,.022,0][Math.floor(j/(3*count))]
  return {drum,spin,flash}
}

function base(y,{s,line}) {
  const x=shoulder.x*s,z=shoulder.z
  const ring=(h,r)=>Array.from({length:10},(_,j)=>[x+r*cos(j*PI/5),h,z+r*sin(j*PI/5)])
  const level=(color,a,b,r,q=r)=>y.skin(color,[ring(a,r),ring(b,q)],true)
  level(black,0,.217,1.342,1.259)
  level(steel,.217,.417,1.259,1.184)
  level(orange,.417,.597,1.184,.963)
  level(dark,.597,1.139,.963,.966)
  level(amber,1.139,1.487,.966,.891)
  level(black,1.487,1.697,.891,.957)
  level(ice,1.697,1.779,.957,.947)
  level(silver,1.779,2.021,.947,.723)
  level(orange,2.021,2.527,.723,.606)
  for(let j=0;j<8;j++) {
    const a=j*PI/4,pt=(u,r,h)=>[x+r*cos(a+u),h,z+r*sin(a+u)]
    y.rod(silver,pt(0,1.105,.301),pt(0,.616,1.272),.089,.069,6)
    y.rod(black,pt(0,1.249,.233),pt(0,1.249,.441),.113,.076,6)
    y.quad(j%2?black:line,pt(-.131,.978,1.159),pt(.103,.978,1.159),pt(.036,.901,1.473),pt(.199,.901,1.473))
  }
}

function boom(y,length,k) {
  const r=k?.433:.53
  // The joint knuckles sit on the axis of the pin. Twin chrome drag links
  // run beside the bevelled extrusions, clear of the wrist.
  y.rod(black,[0,0,-r],[0,0,r],r*1.131,r*1.131,12)
  y.rod(steel,[0,0,-r*.787],[0,0,r*.787],r*1.153,r*1.153,12)
  y.rod(amber,[0,0,-r*.52],[0,0,r*.52],r*1.19,r*1.19,12)
  for(const d of sides) {
    const pin=(c,a,b,w)=>y.rod(c,[0,0,r*a*d],[0,0,r*b*d],r*w,r*w,10)
    pin(orange,.983,1.109,.918)
    pin(casing,1.101,1.173,.746)
    pin(black,1.17,1.203,.528)
    pin(ice,1.199,1.213,.301)
    y.rod(steel,[r*d*.61,-.326,0],[r*d*.769,-length+.398,0],r*.217)
    y.rod(black,[r*d*.61,-.43,0],[r*d*.756,-length*.608,0],r*.298)
    y.rod(orange,[r*d*.735,-length*.532,0],[r*d*.747,-length*.604,0],r*.314)
    y.rod(steel,[r*d*.769,-length+.399,0],[r*d*.236,-length+.164,0],.091)
    y.rod(nickel,[0,-.157,d*r*.688],[0,-length+.179,d*r*.531],r*.108)
  }
  y.rod(dark,[0,0,0],[0,-length,0],r*.768,r*.563,10)
  y.hull(k?orange:amber,[[-length+.262,.312,.26],[-length+.83,r*.792,r*.721],
    [-1.44,r*.836,r*.88],[-.595,r*.671,r*.646]],.49,8,(x,z,h)=>[x,h,-z])
  for(const d of sides) {
    y.box(dark,0,-1.965,d*r*.812,r,1.293,.107)
    for(let i=0;i<4;i++)y.box(i===3?gold:silver,0,-1.553-i*.269,d*(r*.812+.062),r*.712,.156,.028)
  }
}

function machine(rig,bay,{s}) {
  const upper=rig.joint(bay,'Pit shoulder',s*shoulder.x,shoulder.y,shoulder.z)
  const lower=rig.joint(upper,'Pit elbow',0,-upperLength,0)
  const end=rig.joint(lower,'Pit wrist',0,-lowerLength,0)
  boom(rig.part(upper),upperLength,0)
  boom(rig.part(lower),lowerLength,1)
  const y=rig.part(end)
  y.rod(black,[0,0,-.298],[0,0,.327],.379,.374,12)
  y.rod(orange,[0,0,.319],[0,0,.407],.324,.277,12)
  y.rod(black,[0,0,.408],[0,0,.438],.211,.208,10)
  y.rod(ice,[0,0,.438],[0,0,.46],.123,.107,10)
  y.box(amber,0,-.302,0,1.41,.166,.391)
  y.rod(steel,[-.678,-.317,.182],[.678,-.317,.182],.066)
  rig.joint(end,'Chuck centre',0,-bridle,0)
  const fingers=[]
  for(const d of sides) {
    const jaw=rig.joint(end,'Pit jaw '+d)
    const p=rig.part(jaw)
    p.box(black,0,-.291,0,.176,.282,.487)
    p.box(orange,0,-.443,0,.152,.261,.259)
    // A bored clevis slides over the end of the 74 mm radius cross pin.
    const bush=(u,r)=>Array.from({length:10},(_,i)=>[u*d,-bridle+r*cos(i*PI/5),r*sin(i*PI/5)])
    p.skin(dark,[bush(.092,.154),bush(-.112,.139),bush(-.112,.083),bush(.019,.083)],true)
    p.rod(silver,[.019*d,-bridle,0],[.133*d,-bridle,0],.133,.095,10)
    p.box(gold,0,-.321,.259,.122,.064,.049)
    fingers.push(jaw)
  }
  // Both pivot pins must stay parallel, even where the upper link passes
  // through vertical. Derive the whole pin frame from the reach plane
  // instead of independently rotating each link onto its direction.
  const pole=new T.Vector3(s*.606,.979,.873),dir=new T.Vector3(),bend=new T.Vector3()
  const cross=new T.Vector3(),axis=new T.Vector3(),normal=new T.Vector3()
  const basis=new T.Matrix4(),rot=new T.Quaternion()
  return (x,h,z,release)=>{
    dir.set(x,h,z).sub(upper.position)
    const d=dir.length(),a=upperLength,b=lowerLength
    const along=(a*a-b*b+d*d)/(2*d)
    dir.normalize()
    cross.crossVectors(dir,pole).normalize()
    bend.crossVectors(cross,dir)
    cross.multiplyScalar(-s)
    axis.copy(dir).multiplyScalar(-along).addScaledVector(bend,-Math.sqrt(a*a-along*along))
    normal.crossVectors(axis,cross).normalize()
    basis.makeBasis(normal,axis.multiplyScalar(1/a),cross)
    upper.quaternion.setFromRotationMatrix(basis)
    axis.multiplyScalar(-a).addScaledVector(dir,-d).multiplyScalar(1/b)
    normal.crossVectors(axis,cross)
    rot.setFromRotationMatrix(basis.makeBasis(normal,axis,cross))
    lower.quaternion.copy(upper.quaternion).invert().multiply(rot)
    end.quaternion.copy(rot).invert()
    for(let j=0;j<2;j++)fingers[j].position.x=sides[j]*(.327+.272*release)
  }
}

function cabinet(y,rig,bay,team) {
  const {s,ink,body,line,lamp}=team
  const x=rack.x*s,z=rack.z,h=rack.y
  const box=(c,u,v,w,a,b,d)=>y.box(c,x+u,v,z+w,a,b,d)
  const stripe=(c,u,v,w,a,b,d)=>y.face(c,x+u,v,z+w+d*.5,a,b)
  box(black,0,.106,-.974,3.674,.212,2.86)
  box(steel,0,1.763,-1.043,3.198,3.321,2.124)
  box(ink,0,2.033,-1.098,3.434,2.99,2.437)
  box(body,0,.439,-1.097,3.581,.362,2.601)
  box(dark,0,5.941,-1.053,3.079,4.732,1.072)
  box(steel,0,3.773,-.983,3.631,.532,2.727)
  box(ink,0,4.168,-1.154,3.337,.403,1.828)
  box(steel,0,8.49,-1.204,3.712,.488,2.17)
  box(ink,0,8.883,-1.236,2.864,.381,1.672)
  for(const v of [4.193,7.296]) {
    box(dark,0,v,.026,4.971,.172,.207)
    box(nickel,0,v,.156,4.956,.063,.069)
    for(const k of sides)stripe(amber,k*2.457,v,.098,.163,.241,.265)
  }
  for(const k of sides) {
    box(steel,k*1.586,5.927,-.775,.219,4.176,1.522)
    box(body,k*1.578,5.966,-.341,.32,4.322,.263)
    stripe(lamp,k*1.569,5.821,-.163,.061,3.167,.105)
    stripe(black,k*.789,2.152,.131,1.449,2.452,.112)
    stripe(steel,k*.793,2.996,.194,1.24,.164,.083)
    box(steel,k*1.723,2.006,-1.08,.121,2.158,1.782)
    box(ink,k*1.806,2.006,-1.08,.059,1.834,1.509)
    box(steel,k*1.561,5.931,-1.104,.137,3.53,.792)
    y.rod(amber,[x+k*1.663,4.272,z-1.173],[x+k*1.663,7.729,z-1.173],.076)
    for(let j=0;j<7;j++)box(j===6?lamp:steel,k*1.864,1.319+j*.223,-1.08,.063,.102,1.287)
    for(let j=0;j<6;j++){
      stripe(j===2?body:dark,k*.792,1.193+.242*j,.197,1.252,.197,.097)
      stripe(j%3?nickel:line,k*.792,1.233+.242*j,.278,.82,.046,.064)
    }
    // Braced floor-to-ceiling back frame and test bay feed tanks.
    const rear=z-2.218
    y.rod(steel,[x+1.373*k,.181,rear-.119],[x+1.373*k,8.49,rear+.159],.126)
    y.rod(body,[x+1.373*k,3.874,rear+.017],[x+1.373*k,6.932,rear+.099],.16)
    for(let j=0;j<3;j++)y.rod(dark,[x+1.383*k,3.787+1.29*j,rear],[x-1.381*k,5.071+1.29*j,rear],.053,.051,6)
    y.rod(dark,[x+k*.875,.184,rear-.364],[x+k*.875,3.423,rear-.364],.392)
    y.rod(silver,[x+k*.875,3.393,rear-.364],[x+k*.875,3.621,rear-.364],.348,.108)
    y.rod(brass,[x+k*.875,3.618,rear-.364],[x+k*.875,3.821,rear-.364],.087)
    y.rod(brass,[x+k*.875,3.805,rear-.364],[x+k*.875,3.805,rear+.541],.087)
    for(let j=0;j<6;j++)y.rod(j===1?line:j%2?steel:body,[x+k*.875,.35+.49*j,rear-.362],
      [x+k*.875,.502+.49*j,rear-.362],.411)
    box(black,0,8.49,-1.204+k*1.107,3.514,.349,.117)
    for(let j=-5;j<=5;j++)box(j%2?white:lamp,.297*j,8.49,-1.204+k*1.171,.169,.174,.043)
    // Raised heat exchanger and paired warning lamps above the rack.
    box(body,k*1.377,8.986,-1.19,.143,.596,1.821)
    box(steel,k*1.377,9.323,-1.19,.221,.156,.421)
    box(gold,k*1.377,9.471,-1.19,.173,.141,.213)
    for(let i=0;i<5;i++)box(steel,k*(.143+i*.253),9.122,-1.186,.127,.242,1.512)
  }
  socket(y,x,h,z,team)
  const doors=[]
  for(const k of sides) {
    const shutter=rig.joint(bay,'Test shutter '+k,x,h,z+.193)
    const panel=rig.part(shutter)
    panel.box(ink,0,0,0,1.339,2.907,.106)
    panel.box(body,0,.021,.073,1.211,2.648,.047)
    panel.box(steel,k*.419,.021,.117,.244,2.693,.047)
    panel.box(steel,0,-.019,-.067,1.142,2.327,.049)
    panel.box(ink,0,-.019,-.104,.937,2.092,.038)
    for(const a of sides)panel.rod(body,[a*.43,.951,-.141],[-a*.43,-.987,-.141],.054)
    for(let j=0;j<8;j++)panel.box(j===4?lamp:ink,k*.411,j*.278-.966,.159,.213,.134,.044)
    for(const v of [-1,1])panel.quad(line,[-k*.682,0,.125],[-k*.451,0,.125],
      [k*.101,v*1.337,.125],[k*.319,v*1.337,.125])
    doors.push(shutter)
  }
  const dial=rig.joint(bay,'Run-up gauge',x-1.458,3.735,z+.429)
  const bar=rig.part(dial)
  box(black,0,3.735,.387,3.176,.307,.036)
  for(let j=0;j<14;j++)bar.face(j>11?red:j>7?gold:mint,.118+.207*j,0,.019,.148,.196)
  return (slide,run)=>{
    for(let i=0;i<2;i++)doors[i].position.x=x+sides[i]*(.676+1.371*slide)
    dial.scale.x=.123+.877*run
  }
}

function pad(y,{body,line,ink,lamp,s}) {
  const shadow=paint(0xffffff,'shadow')
  function disk(x,z,w,d) {
    const count=12
    y.skin(shadow,[.001,.51,.799,1].map(v=>Array.from({length:count},(_,j)=>
      [x+v*w*cos(2*PI*j/count),.024,z+d*v*sin(2*PI*j/count)])),true)
    const {colors}=y.layers.get('shadow')
    for(let j=0;j<4*3*count;j++)colors[colors.length-4*count*3+j]=[.781,.623,.192,0][Math.trunc(j/(3*count))]
  }
  disk(0,.055,3.817,8.858)
  for(const k of sides)disk(3.66*k,-2.05,1.852,5.973)
  disk(s*shoulder.x,shoulder.z,2.157,2.212)
  disk(s*rack.x,-.761,2.983,2.47)
  for(const k of sides) {
    for(let j=0;j<5;j++) {
      const p=(u,d)=>[k*(d*cos(u)),.034,1.097+1.239*d*sin(u)]
      const a=-1.486+j*.605,b=a+.522
      const arcs=[5.687,5.819].map(d=>Array.from({length:5},(_,i)=>p(a+(b-a)*i/4,d)))
      y.skin(j%2?body:line,arcs)
    }
    for(let i=0;i<5;i++) {
      const x=2.972+.421*i
      y.quad(i%2?ink:lamp,[x*k,.036,6.613],[(x+.258)*k,.036,6.613],
        [(x-.387)*k,.036,7.196],[(x-.129)*k,.036,7.196])
    }
  }
}

// Both rolling control carts stay square to the public apron, even though
// the ships point inwards. The centre button meets the technician's probe.
export function cart(y,rig,root,{s,body,ink,line,lamp}) {
  const x=s*11.46,z=9.19
  const box=(c,u,h,v,w,a,d)=>y.box(c,x+u,h,z+v,w,a,d)
  const disc=(c,u,h,v,d,r,n=10)=>y.rod(c,[x+u,h,z+v],[x+u,h,z+v+d],r,r,n)
  box(black,0,.274,-.523,1.807,.138,1.094)
  box(body,0,.641,-.564,1.71,.733,.972)
  box(dark,0,.674,-.072,1.344,.56,.036)
  for(let j=0;j<3;j++) {
    box(ink,0,.478+.184*j,-.039,1.278,.158,.035)
    box(j===2?line:steel,0,.514+.184*j,-.018,.901,.036,.017)
  }
  box(ink,0,1.039,-.53,1.936,.126,1.038)
  box(black,0,1.153,-.214,1.83,.172,.267)
  box(steel,0,1.156,-.101,1.66,.133,.087)
  disc(black,0,1.15,-.133,.095,.142)
  disc(nickel,0,1.15,-.041,.016,.106)
  disc(mint,0,1.15,-.025,.025,.086)
  box(ink,0,1.45,-.799,1.632,.849,.256)
  box(black,0,1.486,-.664,1.549,.603,.035)
  box(voidPanel,0,1.486,-.636,1.427,.532,.039)
  box(white,0,1.806,-.63,1.489,.028,.036)
  for(const k of sides) {
    for(const d of [-.922,-.167]) {
      const u=x+k*.784
      y.rod(black,[u-.121,.138,z+d],[u+.121,.138,z+d],.138)
      y.rod(silver,[u+.12*k,.138,z+d],[u+.144*k,.138,z+d],.074)
    }
    box(steel,k*.834,1.353,-.794,.046,.583,.152)
    box(lamp,k*.783,.675,-.069,.038,.518,.041)
    for(let i=0;i<4;i++) {
      box(i===0?gold:i%2?nickel:paper,k*(.24+.149*i),1.166,-.051,.089,.058,.039)
      box(i===1?red:i===2?mint:steel,k*(.317+.134*i),1.112,-.497,.078,.05,.131)
    }
  }
  const side=x+.971*s
  for(const d of [-.924,-.18])y.rod(steel,[side-.166*s,.891,z+d],[side,.977,z+d],.042)
  y.rod(line,[side,.977,z-.948],[side,.977,z-.148],.051)
  for(let j=0;j<11;j++){
    const h=.111+.237*(.514+.476*cos(j*.687))
    box(j>8?gold:cool,-.656+.057*j,1.295+.5*h,-.609,.041,h,.023)
  }
  disc(ink,.356,1.437,-.611,.025,.218,16)
  for(let j=0;j<=8;j++){
    const a=j*PI/8
    disc(j<2?red:lamp,.356+.206*cos(a),1.44+.206*sin(a),-.568,.019,.017,6)
  }
  const needle=rig.joint(root,'Telemetry '+s,x+.356,1.439,z-.531)
  const meter=rig.part(needle)
  meter.box(white,.096,0,0,.192,.024,.027)
  return charge=>{needle.rotation.z=.227+2.556*(1-charge)}
}

export function service(y,rig,bay,team) {
  const {s}=team
  socket(y,inlet.x*s,inlet.y,inlet.z,team)
  base(y,team)
  pad(y,team)
  const run=cabinet(y,rig,bay,team)
  const move=machine(rig,bay,team)
  const {drum,spin,flash}=cartridge(rig,bay,team)

  // The bench stroke grips the cross pin before sliding the
  // cartridge forward, only translate sideways once clear of both bores,
  // and release the chuck while the rotor is on the dynamometer.
  return (seconds,work)=>{
    const t=work?.service??wrap(seconds+3.9,27)
    const on=(a,b,c,d)=>smoothstep(t,a,b)*(1-smoothstep(t,c,d))
    const lift=on(4.623,8.467,18.663,22.434)
    const forward=on(2.523,4.31,22.674,24.493)
    const berth=on(9.186,10.998,16.207,18.323)
    const release=1-on(1.762,2.301,11.297,11.87)-on(15.221,15.95,24.683,25.118)
    const free=1-on(.124,1.538,11.96,12.792)-on(14.296,15.123,25.38,26.87)
    const test=on(11.95,12.972,14.56,15.16)
    const x=s*lerp(inlet.x,rack.x,lift)
    const h=lerp(inlet.y,rack.y,lift)+1.376*sin(lift*PI)
    const z=lerp(inlet.z,4.22,forward)+(rack.z-4.22)*berth
    drum.position.set(x,h,z)
    spin.rotation.z=(work?18*PI*work.spin:seconds*1.729)+12*PI*smoothstep(t,11.65,15.62)
    flash.scale.setScalar(.391+.648*test+.038*cos(seconds*9.41))
    const docked=work?.robot??1
    move(lerp(7.08*s,x,docked),lerp(5.46,h+reach+1.089*free,docked),lerp(3.61,z+spigot,docked),release)
    const charge=Math.max(test,work?.power??0)*(.966+.034*sin(9.2*seconds))
    run(on(4.441,7.12,19.391,22.274),charge)
    return .083+.869*charge+.041*sin(3.78*seconds)
  }
}
