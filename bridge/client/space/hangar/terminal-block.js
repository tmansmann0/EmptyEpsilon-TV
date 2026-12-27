import * as T from 'three'
import { seedOf } from '../../hangar-traffic.js'
import { disposeAssembly, sides, paint, black, voidPanel, dark, steel, silver,
  ceramic, white, ice, mint, gold, red } from './assembly.js'
import { panel, slash, reflections } from './liner-art.js'
import { terminalArt } from './terminal-block-art.js'
import { Station,honey,teal,shadow,alloy,lining } from './terminal-surfaces.js'

const deck=4.6
const brass=paint(0xdba85b),porcelain=paint(0xf2dfc0),cedar=paint(0x814835),blue=paint(0x1b4954)

function planter(y,x,h,z,w) {
  y.box(cedar,x,h+.21,z,w,.42,.63,'fblr')
  y.box(brass,x,h+.41,z,w+.05,.058,.661,'fblr')
  y.floor('soil',x,h+.439,z,w+.05,.661)
  const patches=Math.ceil(w/.76)
  for(let i=0;i<patches;i++) {
    const base=x+w*((i+.5)/patches-.5)
    for(let j=0;j<3;j++) {
      const a=j*2.4+i,k=.70+.26*Math.sin(i+j*34+x)
      const point=(u,v)=>[base+Math.cos(a)*u+Math.sin(a)*v,h+.43+k*u/.52,z+.54*Math.sin(a)*u-Math.cos(a)*v]
      const t=.57+.4*Math.cos(a*11)
      y.quad('frond',point(0,0),point(.31*t,-.127),point(.25*t,.132),point(.51*t,0))
    }
  }
}

// Two flights terminate directly on the upper walk. The lower landing
// faces the back, leaving the entire frontage free for pedestrian traffic.
function stairs(y,s,trim,light) {
  const x=28.55*s,n=25,dz=.327,dy=deck/n
  for(let i=0;i<n;i++) {
    const h=deck-i*dy,z=-4.05-i*dz
    y.floor('tread',x,h,z-dz/2,2.48,dz)
    panel(y,dark,x,h-dy/2,z-dz,2.48,dy)
    if(i%5===0)panel(y,light,x,h-.026,z-dz-.006,2.46,.05)
  }
  for(const side of sides) {
    const u=x+side*1.24
    for(const [c,h,r] of [[trim,.12,.11],[silver,1.02,.054]]) {
      y.quad(c,[u-r,deck+h,-4.05],[u+r,deck+h,-4.05],[u-r,h,-4.05-n*dz],[u+r,h,-4.05-n*dz])
      y.quad(c,[u,deck+h-r,-4.05],[u,deck+h+r,-4.05],[u,h-r,-4.05-n*dz],[u,h+r,-4.05-n*dz])
    }
    for(let j=0;j<=n;j+=5)y.post(steel,u,Math.max(0,deck-j*dy)+.5,-4.05-j*dz,.061,1)
    y.side(silver,u,deck+1.02,-2.19,.09,3.8)
    y.floor(silver,u,deck+1.02,-2.19,.087,3.8)
    y.post(steel,u,deck+.5,-.35,.087,1)
  }
}

function gallery(y,art,pools,trim,light) {
  y.box(voidPanel,0,4.52,-13.88,54.44,9.04,7.34,'fblr')
  y.box(steel,0,4.395,-2.16,59.95,.41,3.79,'fblrd')
  for(let i=-3;i<=3;i++)y.floor('pavers',i*59.95/7,deck,-2.16,59.95/7,3.79)
  y.face(dark,0,4.27,-.205,60.16,.26)
  y.bar(trim,0,4.423,-.154,60.27,.141)
  y.bar(silver,0,5.69,-.329,59.66,.083)
  y.bar(steel,0,5.088,-.329,59.66,.065)
  for(let i=-16;i<=16;i++)y.post(steel,1.85*i,5.123,-.329,.07,1.105)
  for(const s of sides) {
    y.box(steel,s*14.7,4.39,-7.16,24.64,.42,6.22,'td')
    y.box(dark,s*26.79,4.51,-7.05,.46,9.02,6.38,'flr')
    y.box(dark,s*30.17,4.46,-8.94,.58,8.92,17.13,'blr')
    y.box(trim,s*30.21,3.64,-.44,.693,7.28,.78,'flr')
    y.box(ceramic,s*30.21,7.996,-.44,.71,1.43,.813,'flr')
    panel(y,light,s*30.21,3.817,-.035,.18,4.11)
    stairs(y,s,trim,light)
    for(const x of [3.61,15.03,26.48]) {
      y.box(dark,s*x,4.56,-6.955,.366,9.12,6.741,'flr')
      y.box(trim,s*x,4.31,-3.432,.538,8.62,.65,'flr')
      y.box(steel,s*x,.521,-3.36,.67,1.042,.77,'flrt')
      for(const base of [0,deck]) {
        panel(y,light,s*x,base+2.06,-3.087,.13,1.635)
        panel(y,silver,s*x,base+1.2,-3.078,.244,.056)
        pools.add(s*x,base+.021,-3.106,2.2,3.84,0xffba79,.32)
      }
    }
    for(const x of [9.31,20.76,28.55]) {
      const width=x>26?2.27:4.9
      y.box(black,s*x,4.103,-.696,width,.199,.44,'fd')
      panel(y,light,s*x,4.086,-.458,width-.31,.082)
      pools.add(x*s,.017,-2.4,width+1.1,4.72,0xffb466,.175)
    }
    y.box(trim,s*28.53,8.22,-2.084,3.46,1.43,3.635,'fblrd')
    art.add(s<0?10:11,s*28.51,8.26,-.249,2.513,.934)
    // A route map and the self-service ticket kiosk below the stair.
    y.box(steel,s*28.531,1.257,-5.621,2.65,2.512,.571,'fblrt')
    y.face(trim,s*28.531,1.293,-5.191,2.43,2.414)
    art.add(s<0?21:20,s*28.531,1.764,-5.176,2.257,1.081)
    y.box(dark,s*28.531,1.147,-5.046,2.31,.114,.496,'flrt')
    panel(y,light,s*28.531,1.131,-4.774,1.932,.056)
    y.box(steel,s*28.531,1.838,-15.56,2.855,3.676,.41,'fblrt','doors')
  }
  y.box(steel,0,8.887,-9.026,60.98,.594,17.31)
  y.box(trim,0,8.957,-.522,61.32,.324,.694)
  y.bar(black,0,8.721,-.256,60.95,.128)
}

// A narrow service side remains visible from the cross-dock approaches.
function serviceSide(y,art,trim,hotel) {
  for(const s of sides) {
    for(const x of [2.6,9.1,15.6,22.1]) {
      y.box(trim,x*s,4.177,-17.707,.454,8.354,.417,'blr')
      y.face('port',(x+2.856)*s,5.993,-17.616,4.989,1.76)
      if(hotel) {
        for(const h of [11.044,14.583]) {
          const u=(x+.513)*s
          panel(y,dark,u,h,-17.152,5.856,2.583)
          art.add(14+Math.floor(x)%6,u,h,-17.172,-5.467,2.31)
        }
      }
    }
    for(const z of [-3.19,-8.97,-14.563]) {
      y.box(trim,30.55*s,4.531,z,.288,8.963,.496,s<0?'fbl':'fbr')
      y.box(steel,30.47*s,1.472,z,.486,2.944,.756,s<0?'fblt':'fbrt')
      y.side(hotel?honey:teal,30.711*s,5.832,z,1.341,.218)
    }
    y.side(silver,30.541*s,4.1,-8.929,.559,16.87)
    y.side(steel,30.546*s,7.564,-8.929,.309,16.887)
  }
  y.face('doors',0,1.591,-17.883,-4.094,3.182)
}

function storefront(y,art,pools,x,i) {
  const food=i%4<2,wood=food?cedar:blue,lit=food?honey:teal
  const dir=x<0?-1:1
  const cafe=x-dir*1.185,door=x+dir*3.86
  y.box(black,x,3.635,-3.963,10.82,1.154,1.535,'fblrd')
  art.add(i,x,3.638,-3.169,7.19,1.083)
  for(const s of sides) {
    y.face(wood,x+s*4.474,3.617,-3.125,1.575,1.062)
    for(let j=-1;j<=1;j++)slash(y,lit,x+s*4.474+j*.271,3.617,-3.09,.055,.711,-s*.345)
  }
  art.add(24+i,x,2.002,-10.152,10.935,3.948)
  y.box(wood,cafe,.483,-5.231,7.357,.966,.834,'fblr',food?'wood':'ribs')
  y.box(food?porcelain:silver,cafe,.99,-5.258,7.531,.104,1.062,'fblrt')
  y.box(dark,door,1.45,-4.338,2.255,2.9,.2,'fblr','doors')
  for(const s of sides) {
    panel(y,lit,door+s*.94,2.057,-4.225,.054,.815)
  }
  panel(y,mint,door,2.734,-4.224,.54,.059)
  for(let j=-1;j<=1;j++) {
    const u=cafe+j*2.186
    y.post(steel,u,3.56,-5.79,.047,1.198)
    y.rod(wood,[u,2.877,-5.79],[u,3.073,-5.79],.314,.097,4)
    y.quad(lit,[u-.305,2.877,-5.79],[u,2.877,-5.485],[u,2.877,-6.095],[u+.305,2.877,-5.79])
    y.face(lit,u,2.843,-5.64,.307,.07)
    if(food) {
      y.post(steel,u,.349,-3.73,.123,.698)
      y.box(wood,u,.733,-3.73,.561,.118,.53,'fblrt')
    } else {
      y.post(steel,u,1.147,-5.281,.112,.212)
      y.face(black,u,1.414,-5.229,.878,.487)
      art.add(20+i%4,u,1.414,-5.215,.826,.427)
    }
    pools.add(u,1.05,-5.197,2.47,1.431,food?0xffad55:0x83daff,.54)
  }
  for(let j=0;j<3;j++) {
    const u=cafe+dir*(2.59-j*.237)
    y.box(j%2?porcelain:wood,u,1.172,-5.036,.158,.26,.157,'flrt')
  }
  if(food) {
    for(let j=-1;j<=1;j++) {
      const u=cafe+j*2.186
      y.rod(porcelain,[u,1.042,-5.217],[u,1.18,-5.217],.085,.181,5)
      y.floor(cedar,u,1.181,-5.217,.24,.239)
      slash(y,brass,u+.153,1.297,-5.217,.022,.235,.58)
    }
  }
  pools.add(cafe,.024,-5.221,10.627,8,food?0xff9549:0x68cdef,.32)
}

function mezzanine(y,art,pools,x,i,hotel) {
  const lit=hotel?honey:ice
  y.box(hotel?cedar:steel,x,5.048,-5.306,10.92,.896,.586,'fblr',hotel?'wood':'ribs')
  y.box(hotel?brass:ceramic,x,5.502,-5.286,11.03,.136,.782,'fblrt')
  art.add(hotel?14+i%6:i%2?21:15,x,6.617,-10.155,10.98,3.943)
  y.box(dark,x,8.228,-4.619,10.924,.71,.736,'fbd')
  panel(y,lit,x,8.015,-4.23,9.72,.091)
  y.box(hotel?cedar:dark,x,5.332,-6.494,9.69,1.451,.784,'flrt')
  if(hotel)y.floor(porcelain,x,6.063,-6.471,9.83,.883)
  for(const k of [-1,0,1]) {
    const u=x+k*3.54
    art.glaze(u,6.731,-5.194,3.58,2.434)
    y.post(steel,u+1.765,6.741,-5.118,.107,2.494)
    if(hotel) {
      y.face(black,u,7.848,-6.471,.076,1.433)
      y.face(honey,u,7.16,-6.308,.632,.265)
      y.floor(honey,u,7.0275,-6.471,.632,.326)
    } else {
      y.face(black,u,6.313,-6.407,2.309,.932)
      art.add(20+(k+i+1)%4,u,6.31,-6.39,2.119,.76)
    }
  }
  if(hotel)planter(y,x-1.825,deck,-3.597,2.612)
  else {
    y.box(dark,x,5.477,-3.327,6.3,1.754,.711,'fblrt')
    art.add(20+i%4,x,5.626,-2.951,5.99,1.348)
  }
  pools.add(x,deck+.018,-3.46,8.4,6,hotel?0xffb460:0x6bc2fb,.249)
}

// One glass-sided car behind two sets of landing gates. The leaves only
// open at their own stop, after a pause for levelling. No per-frame mesh
// construction and no dependency on which part of the trip was seen first.
function passengerLift(root,y,art,pools,trim,id) {
  const car=new Station(),gate=new Station()
  y.box(black,0,4.297,-8.49,6.8,8.594,3.51,'flr')
  y.face('shaft',0,4.227,-6.717,4.872,8.421)
  for(const s of sides) {
    y.box(trim,s*2.93,4.3,-5.8,1.03,8.6,4.14,'flr')
    y.post(silver,s*2.242,4.3,-5.824,.182,8.6)
    y.face('landing',s*2.92,4.3,-3.709,.587,8.14)
    car.side(alloy,s*2.08,1.664,-5.413,3.203,2.18)
    car.post(honey,s*1.969,1.655,-4.312,.116,2.781)
    car.side(alloy,s*1.898,1.084,-5.415,.071,1.994)
  }
  car.face(shadow,0,1.663,-6.381,4.12,3.166)
  car.box(alloy,0,.017,-5.343,4.335,.034,2.43,'ftd')
  car.box(shadow,0,3.207,-5.343,4.335,.27,2.43,'ftd')
  car.floor(white,0,3.038,-5.13,2.733,1.463)
  car.face(honey,0,3.186,-4.057,3.78,.103)
  panel(car,lining,0,1.599,-6.336,3.898,2.804)
  panel(car,shadow,0,1.599,-6.323,2.416,2.401)
  for(const s of sides) {
    panel(car,alloy,s*1.536,1.626,-6.251,.357,1.863)
    for(const j of [-1,0,1]) {
      panel(car,j===1?mint:shadow,s*1.536,1.58+j*.177,-6.23,.181,.096)
    }
    for(const k of sides) {
      slash(car,teal,s*.372+k*.091,1.947,-6.294,.094,.212,s*k*.84)
      slash(car,alloy,s*.372+k*.091,1.947+s*.292,-6.294,.094,.212,s*k*.84)
    }
  }
  panel(car,honey,0,1.441,-6.308,1.868,.045)
  car.bar(alloy,0,1.066,-6.226,3.82,.068)
  const cabin=car.buildFixed('Passenger lift')
  root.add(cabin)
  gate.box(steel,0,.303,-3.927,2.346,.605,.133,'fblrt')
  gate.box(silver,0,3.094,-3.927,2.346,.565,.133,'fblrd')
  for(const s of sides)gate.box(silver,1.109*s,1.7085,-3.927,.123,2.206,.133,'fblr')
  gate.bar(brass,0,1.151,-3.87,2.341,.134)
  for(let i=-1;i<=1;i++)slash(gate,ceramic,i*.21,1.149,-3.857,.084,.095)
  const leaf=gate.buildMesh('Landing gate')
  const gates=new T.InstancedMesh(leaf.geometry,leaf.material,4),matrix=new T.Matrix4()
  gates.name='Landing gates'
  gates.instanceMatrix.setUsage(T.DynamicDrawUsage)
  gates.boundingSphere=new T.Sphere(new T.Vector3(0,4,-3.927),5.55)
  root.add(gates)
  for(let stop=0;stop<2;stop++) {
    const h=stop*deck
    y.box(dark,0,h+3.79,-3.841,5.242,.872,.646,'fbd')
    art.add(12,0,h+3.802,-3.503,3.29,.763)
    pools.add(0,h+.023,-3.919,5.35,4.698,0xffaf61,.44)
    for(const s of sides) {
      // The shallow tinted panes occupy the fixed sidelights only. The
      // front passage is clear when the two gates part.
      art.glaze(s*1.743,h+1.754,-4.039,1.182,3.265)
      y.box(steel,2.438*s,h+1.678,-3.661,.207,3.356,.272,'flr')
      panel(y,mint,2.439*s,h+1.202,-3.508,.112,.256)
    }
  }
  const ease=T.MathUtils.smoothstep,period=26+(id>>>4)%5
  return t=>{
    const phase=((t+id%19)%period+period)%period*24/period
    const u=Math.min(phase,24-phase)
    cabin.position.y=deck*ease(u,3.65,8.35)
    const low=1-ease(u,1.69,3.31),high=ease(u,8.69,10.31)
    for(let i=0;i<4;i++) {
      const dx=(i%2?1:-1)*(1.174+1.101*(i<2?low:high))
      gates.setMatrixAt(i,matrix.makeTranslation(dx,i<2?0:deck,0))
    }
    gates.instanceMatrix.needsUpdate=true
  }
}

function hotelRoof(y,art,id,trim) {
  y.box(porcelain,0,12.843,-10.667,52.86,7.321,12.925,'fblr')
  y.box(cedar,0,12.894,-9.902,53.327,.325,13.997)
  y.box(trim,0,16.547,-10.021,53.984,.478,14.654)
  y.box(steel,0,16.902,-10.146,53.28,.247,13.861)
  for(const s of sides) {
    for(const h of [11.112,14.541]){
      y.box(dark,s*16.434,h,-4.076,19.412,2.692,.559,'flrtd')
      y.box(brass,s*16.434,h-1.383,-3.669,19.44,.131,.86,'ftd')
    }
    for(let j=0;j<5;j++) {
      const x=s*(8.57+j*3.932)
      for(let k=0;k<2;k++) {
        const h=11.112+3.429*k
        const index=14+((id>>>((j*4+k*2+(s>0?1:0))%25))+j+k)%6
        art.add(index,x,h,-3.78,3.284,2.436)
      }
    }
    for(let j=0;j<6;j++)y.box(trim,s*(6.595+j*3.931),12.86,-3.567,.236,6.954,1.386,'flr')
    y.box(blue,s*26.303,12.923,-9.704,.68,7.052,12.481,'fblr')
    y.box(steel,s*16.185,17.448,-13.123,15.937,.852,5.71,'fblrt')
    for(let j=0;j<4;j++)y.floor('inlet',s*(10.02+4.11*j),17.884,-13.123,2.98,5.039)
  }
  y.box(blue,0,13.687,-7.624,12.888,9.007,12.871)
  y.box(brass,0,18.222,-7.678,13.632,.321,13.457)
  y.box(brass,0,9.42,-7.678,13.632,.245,13.457)
  art.add(8,0,13.933,-1.172,12.373,4.32)
  art.add(13,0,10.658,-1.165,5.8,1.344)
  for(const s of sides) {
    y.box(brass,s*6.201,13.809,-1.064,.112,8.566,.309,'flr')
    for(let j=0;j<5;j++)panel(y,honey,s*5.041,16.566+j*.235,-1.16,1.67,.088)
  }
  // Openwork clockwork orrery over the hotel entrance.
  y.rod(brass,[0,18.376,-4.28],[0,20.276,-4.28],.25,.161)
  const orrery=new Station()
  orrery.rod(honey,[0,-.59,0],[0,0,0],.199,.797,9)
  orrery.rod(honey,[0,0,0],[0,.59,0],.797,.199,9)
  const rings=[]
  for(let j=0;j<=28;j++) {
    const a=2*Math.PI*j/28
    rings.push([2.35,2.486].map(r=>[r*Math.cos(a),.379*r*Math.cos(a),r*Math.sin(a)]))
  }
  orrery.skin(teal,rings)
  orrery.rod(white,[2.417,.61,0],[2.417,1.174,0],.29,.26,6,true)
  const rotor=orrery.buildFixed('Orrery')
  rotor.position.set(0,20.468,-4.28)
  return rotor
}

function controlRoof(y,art,id,trim) {
  y.box(trim,0,11.043,-10.315,36.281,3.756,12.658)
  y.box(dark,0,11.11,-3.559,21.024,3.515,1.165)
  art.add(9,0,11.115,-2.956,19.976,3.308)
  for(const s of sides) {
    y.box(steel,s*23.05,10.176,-10.676,9.586,1.981,10.44)
    y.box(silver,s*23.05,11.117,-10.676,9.895,.405,10.982)
    y.face('inlet',s*23.05,10.02,-5.253,9.035,1.12)
    y.box(dark,s*14.24,11.104,-3.854,6.856,2.81,.358,'flrtd')
    art.add(20+((id+(s>0?1:0))%4),s*14.24,11.109,-3.645,6.666,2.418)
    for(const [x,h] of [[22,7.49],[24.665,5.685],[26.494,9.16]]) {
      const k=x*s
      y.rod(steel,[k,11.29,-9.31],[k,11.29+h,-9.31],.285,.069,4)
      y.rod(ceramic,[k,11.27,-9.31],[k,12.59,-9.31],.438,.346,4)
      y.post(red,k,11.31+h,-9.31,.156,.142)
    }
  }
  // An overhung observation room with canted windshield, cockpit frames
  // and individual desks. The displays sit behind the projecting console.
  y.box(steel,0,13.165,-9.542,39.288,.589,14.344)
  y.box(dark,0,15.218,-12.381,36.463,3.654,8.953)
  y.box(steel,0,17.356,-9.244,41.565,.592,15.901)
  y.box(trim,0,17.806,-9.321,41.954,.344,16.127)
  y.box(black,0,17.075,-1.484,41.516,.183,.712)
  y.box(dark,0,13.972,-4.277,38.12,1.143,1.983,'flr')
  y.box(steel,0,14.54,-4.18,38.15,.204,2.402,'ftd')
  for(let i=-4;i<=4;i++) {
    const x=i*4.244
    art.glaze(x*1.025,15.229,-2.166,4.364,3.706,.82,.024)
    art.add(20+(i+4)%4,x,15.422,-7.866,4.25,3.41)
    y.face(black,x,14.981,-4.157,2.199,.947)
    art.add(20+(i+5)%4,x,14.974,-4.04,2.102,.801,.156)
    y.bar(ice,x,16.923,-4.188,2.86,.189)
    panel(y,teal,x,13.187,-2.352,3.387,.146)
    panel(y,i%4?ice:gold,x,17.041,-1.1,2.621,.095)
  }
  for(let i=-4.5;i<=4.5;i++) {
    const x=i*4.244
    const u=x*1.05
    y.quad(dark,[x-.258,13.265,-2.49],[x+.258,13.265,-2.49],
      [u-.205,17.248,-1.63],[u+.205,17.248,-1.63])
    y.quad(dark,[x,13.265,-2.8],[x,13.265,-2.33],[u,17.248,-1.89],[u,17.248,-1.493])
    y.quad(silver,[x-.097,13.265,-2.33],[x+.097,13.265,-2.33],
      [u-.073,17.248,-1.493],[u+.073,17.248,-1.493])
  }
  for(const s of sides) {
    y.box(steel,18.384*s,15.216,-10.533,.952,3.778,12.077)
    y.box(dark,13.775*s,18.241,-9.898,10.259,.541,10.818,'fblrt')
    y.floor('inlet',13.775*s,18.521,-9.898,9.591,9.958)
  }
  y.rod(steel,[0,17.928,-8.856],[0,19.177,-8.856],3.492,1.222,10)
  y.rod(dark,[0,19.022,-8.856],[0,19.952,-8.856],1.439,1.453,10,true)
  const radar=new Station()
  radar.box(trim,0,0,0,12.184,1.77,.672)
  for(const s of sides) {
    radar.face('radar',0,0,.354*s,11.77,1.347)
    radar.box(brass,6.086*s,0,0,.546,2.041,.851)
  }
  const rotor=radar.buildFixed('Approach radar')
  rotor.position.set(0,20.317,-8.856)
  return rotor
}

// A sixty-metre module with its front at z=0. The two through walks
// run along z=-1.7 at y=0 and 4.6. All distances are in metres.
export function createTerminalBlock({seed=0,kind='hotel'}={}) {
  const id=seedOf('terminal',kind,seed),hotel=kind!=='control'
  const trim=paint((hotel?[0x236265,0x953e32,0x246273]:[0x306e83,0xcd6737,0x3b6287])[id%3])
  const y=new Station(),art=terminalArt(),pools=reflections()
  const root=new T.Group()
  root.name=hotel?'Tideline Hotel':'Flight Control'
  gallery(y,art,pools,trim,hotel?honey:teal)
  serviceSide(y,art,trim,hotel)
  for(let i=0;i<4;i++) {
    const x=(i<2?-1:1)*(i===0||i===3?20.754:9.319)
    const shop=(i+id)%4+((id>>>(5+i))&1)*4
    storefront(y,art,pools,x,shop)
    mezzanine(y,art,pools,x,shop,hotel)
  }
  const lift=passengerLift(root,y,art,pools,trim,id)
  const rotor=(hotel?hotelRoof:controlRoof)(y,art,id,trim)
  const lights=pools.build()
  lights.name='Terminal · pool lights'
  root.add(y.buildFixed('Terminal structure'),art.build(),art.glass(),lights,rotor)
  function update(seconds) {
    lift(seconds)
    rotor.rotation.y=seconds*(hotel?.39:.69)+id%71
  }
  let disposed=false
  function dispose() {
    if(disposed)return
    disposed=true
    disposeAssembly(root)
    art.release()
  }
  update(0)
  return {root,update,dispose}
}
