import { joint } from '../human/model.js'
import { Shell, vertex, sample, tau, sides, blend, mix, randomSequence } from './form.js'
import { uv } from './paint.js'

// Gill sections run from the ear cartilage to the tip. Each station
// describes the folded spar between the two free edges of its membrane.
// The last coordinates let the buried root sample the unoccluded blade.
const rays = [
  [
    [[1148,328,395,490,1100,338,385,430],[1108,333,378,441,1100,338,383,427],
      [1075,329,357,423],[1033,328,343,434],[1018,329,340,401],
      [994,330,338,372],[958,331,335,348],[932,334,334,334]],
    [[1182,425,475,531,1154,460,486,520],[1154,421,477,529,1144,446,476,524],
      [1111,415,460,540,1111,427,460,534],[1093,421,456,504],[1062,423,453,484],
      [1034,433,455,473],[1008,454,463,469],[989,470,470,470]],
  ],[
    [[254,258,335,416,214,270,353,400],[224,260,336,391,218,267,358,386],
      [190,263,340,369],[152,265,324,362],[116,276,316,348],[76,299,318,338],
      [51,318,326,336],[29,337,337,337]],
    [[273,356,434,480,219,399,441,464],[230,345,430,478,211,398,428,466],
      [203,349,420,459,197,393,420,453],[175,353,407,449,175,382,406,446],
      [151,363,405,439],[117,381,410,430],[89,400,415,425],[58,427,427,427]],
    [[282,439,513,545,245,481,511,523],[252,440,505,530,245,480,505,523],
      [219,431,495,517,219,469,495,513],[183,447,483,506,183,454,483,501],
      [151,464,483,498],[127,482,490,497],[108,499,499,499]],
  ],
]

function gill(rig, side) {
  const { a } = rig
  const x = a.width*.89
  const y = a.eyeY+27
  const hinge = joint(rig.head,'Branchial hinge',x*side,y,-17)
  const fan = new Shell()
  const pigment = a.male ? blend(a.crest,a.trim,.8) : blend(a.skin,a.pearl,.3)
  const reflect = u => side<0 ? u : a.male ? 670+(236-u)*.925 : 1538+(1110-u)*.96
  rays[a.male].forEach((blade,i)=>{
    const ribs=blade.map(([u,top,bar,bottom,s=u,above=top+4,ridge=bar,below=bottom-5],j)=>{
      const k=j/(blade.length-1)
      const d=(a.male?235:1130)-u
      const px=side*(x+d*(.244+.51*a.extra)+9*k)
      // Longer fins sweep back and fan apart from the same hinge.
      const spread=(a.extra-.5)*k*k
      const tip = spread*(26*i-44)
      const z=-8-25*i-62*k*k-24*spread
      const v=(h,depth,sy,gain) => uv(vertex(px,y+tip+.445*(h-(a.male?390:398)),
        z+depth*(1-k),pigment,gain),reflect(s),sy,1,(.61+.81*k)*(1-.116*i)*(.58+.52*gain))
      const edge = v(top,0,above,1.35)
      return [edge,v(mix(top,bar,.23),8,mix(above,ridge,.23),1.05),
        v(bar,28,ridge,.83),v(mix(bar,bottom,.23),19,mix(ridge,below,.23),.52),
        v(bottom,-7,below,.31),v(bar,-22,ridge,.47),edge]
    })
    fan.patch(ribs)
    fan.fan(ribs[0][0],ribs[0].slice(1,-1))
  })
  fan.attach(rig,hinge.body,rig.gill,'Scalloped gill membranes')
  rig.animate.push(p => {
    hinge.bone.rotation.y = -side*(.29*p.flare+.045*p.energy)
    hinge.bone.rotation.z = side*(.125*p.flare+.027*p.browRaise)
  })
}

export function ornaments(rig) {
  for(const side of sides) gill(rig,side)
  crest(rig)
  if (rig.a.hair === 'braid') braid(rig)
  barbels(rig)
}

// The cranial crest grows from one or more bony bases. Each blade has a
// central ridge and two shoulders, narrowing down to a swept point.
function crest(rig) {
  const {a} = rig
  const crown = new Shell()
  const root = blend(a.skin,a.crest,.6)
  const edge = blend(a.crest,a.pearl,.18)
  const w = a.width
  function blade(path,side=1) {
    crown.patch(path.map(([u,y,z,width,h,gain=1])=>{
      const x = u*side
      // Carry the ridge over the crown. The shoulders turn down toward
      // the scalp, including on the back of a wide swept crest.
      const rise = Math.min(width*.46,13)
      const v = (d,dz,c,b) => vertex(x+d*width,
        y+rise*(.94*d*d-.36*dz+.23*d),z+dz*h,c,b*gain)
      return [v(-1,-.24,root,.48),v(-.85,.22,a.crest,.67),v(-.66,.35,a.crest,1.38),
        v(-.17,.87,a.crest,.98),v(-.08,.94,edge,1.07),v(0,1,edge,1.44),
        v(.15,.89,a.crest,.68),v(.74,.27,a.crest,.39),v(1,-.24,root,.48),v(0,-.91,a.crest,.35)]
    }),true)
  }
  // A low dorsal keel remains visible even on a bare head.
  if(a.hair==='bare'||a.hair==='curled') {
    blade([[0,117,114,.3,.4],[0,82,103,12,13],[0,47,61,18,26],[0,29,23,14,18],
      [0,24,-17,10,12],[0,71,-69,3,5]])
  }
  if(a.hair==='swept') {
    for(const s of sides) {
      blade([[26,97,98,2,2],[36,66,67,20,29],[43,43,33,28,25],
        [52,32,-4,30,19],[65,25,-38,16,12],[84,17,-73,.3,.3]],s)
    }
    blade([[0,119,116,.5,1],[0,83,101,17,19],[1,53,77,32,38],
      [7,29,51,43,38],[15,18,11,36,32],[33,13,-25,25,21],[76,6,-95,.5,.5]])
  }
  if(a.hair==='crop') {
    for (const s of sides) for (let i=0;i<3;i++) {
      const k=i*23+12
      blade([[k,87+5*i,98-7*i,1,2],[k,62+4*i,75-7*i,16,16],
        [k*1.1,36+7*i,36,21,22],[k*1.33,18+9*i,-13,12,18],
        [k*1.57,9+8*i,-58,.5,.5]],s)
    }
  }
  if(a.hair==='long' || a.hair==='braid') {
    for(const s of sides) {
      blade([[24,91,104,1,1],[21,63,82,16,20],[25,40,63,24,25],[36,23,35,33,26],
        [49,14,0,31,18],[61,25,-32,23,19],[73,82,-68,20,17],[90,168,-75,4,4]],s)
      if(a.hair==='braid') {
        blade([[41,71,84,1,1],[48,48,54,17,23],[63,34,13,23,26],
          [74,49,-14,19,19],[85,97,-18,15,13],[86,140,-15,4,5]],s)
      }
      if(a.hair==='long') {
        for(let i=0;i<3;i++) {
          const c = i===1?edge:a.crest
          crown.tube([[s*55,43,12,11],[s*(75+12*i),75,-21,21,19],
            [s*(91+16*i),138,-66,20,16],[s*(88+21*i),217,-73,16,12],
            [s*(107+16*i),279,-25,14,10],[s*(111+21*i),318,38,9,8],
            [s*(86+27*i),367-i*17,103,.1,.1]],c)
        }
      }
    }
  }
  if(a.hair==='curled') {
    for(const s of sides) {
      const path = sample(20,(_,t) => {
        const b=t*6.36-2.82
        const u=w*.91 + Math.cos(b)*(60-45*t)
        const y=73+Math.sin(b)*(64-44*t)
        const r=19*(1-t)+2
        return [s*u,y,12 + 50*t,r,r,1-.29*t]
      })
      crown.tube(path,a.crest,8)
      for(const i of [7,11,14]) {
        const [x,y,z,r]=path[i], [u,v,d]=path[i+1]
        crown.tube([[x,y,z,r+2],[mix(x,u,.25),mix(y,v,.25),mix(z,d,.25),r+2]],a.trim,8)
      }
    }
  }
  crown.attach(rig,rig.head,rig.finish,'Dorsal keel and '+a.hair+' crest')
}

function braid(rig) {
  const {a} = rig
  const plait = new Shell()
  const hinge = joint(rig.actor,'Tendril knot',a.width,207,-67)
  // Pass behind the gill hinge, then over the shoulder. Leave room
  // for the raised sash and its seal on the heavier coats.
  const sash = a.uniform==='civilian' || a.uniform==='command'
  const center = t => {
    const wrap = Math.max(0,Math.min(1,(t-.22)/.38))
    const rise = wrap*wrap*(3-2*wrap)
    return [a.width-31+72*Math.sin(2.46*t)+(sash?56:10)*rise,
      121+385*t,-99+(sash?300:275)*rise]
  }
  for(let i=0;i<3;i++){
    const path = sample(34,(_,t)=>{
      const angle=21*t+tau*i/3
      const [x,y,z] = center(t)
      return [x+13*Math.cos(angle),y,z+14*Math.sin(angle),13-t*3,12,1-.15*i]
    })
    plait.tube(path,i===1?blend(a.crest,a.skin,.3):a.crest)
  }
  for(const t of [.41,.795,.84]) {
    plait.tube([[...center(t),29,28],[...center(t+.026),29,28]],a.trim,10)
  }
  plait.attach(rig,hinge.body,rig.finish,'Braided crest streamers')
  rig.animate.push(p=>{hinge.bone.rotation.z=.09*p.yaw-.12*p.roll})
}

function barbels(rig) {
  const {a} = rig
  const hairs = new Shell()
  const { beard, chinWidth, chin, mouthW, mouthY, crest:color } = a
  const variation = randomSequence(a.seed+347)
  const pigment = blend(color,a.ink,.29)
  if(beard==='full'||beard==='goatee'){
    const full = beard==='full'
    const count=full ? 13 : 5
    for(let i=0;i<count;i++){
      const d=2*i/(count-1)-1
      const t=Math.abs(d)
      const w=full?chinWidth+18:chinWidth*.52
      const x=d*w
      const y=chin-25-(full?14*t:4*t)+variation()*4
      const z=108-(full?24*t*t:6*t*t)
      // Sweep inwards under the jaw. The collar hides the tips on a nod.
      const h=(full?52:48)-15*t+8*variation()
      const r=(full?7.2:6.1)+1.7*variation()
      const bend=variation()*6-3
      const tint=blend(pigment,color,.78*variation()).multiplyScalar(.65+variation()*.5)
      hairs.tube([[x,y,z-4,3,2,.49],[x,y+7,z+6,r*.66,r*.68,.74],
        [x*1.04+bend,y+h*.37,z+14,r,r,1.03],[x*.85+bend,y+h*.61,z+18,r*.78,r*.74,.79],
        [x*.62,y+h*.81,z+16,r*.49,r*.46,.66],[x*.37+bend,y+h,z+9,.35,.38,.42]],tint,6)
      if(!full && i===2) hairs.tube([[bend,y+h*.57,z+17,r*1.3,r],[bend,y+h*.65,z+18,r*1.25,r*.89]],a.trim)
    }
  }
  if(beard==='stubble'||beard==='full'){
    const random = randomSequence(a.seed+731)
    for(let i=0;i<54;i++){
      const t = 2*random()-1
      const y=chin-28+random()*19-8*t*t
      const x=t*chinWidth*1.15
      const z=115-11*t*t-.37*Math.abs(y-chin+21)
      hairs.tube([[x,y,z-1,1.48],[x*.95,y+4+6*random(),z+5,.25]],color,4)
    }
  }
  hairs.attach(rig,rig.chin,rig.finish,'Mental quills')
  if(beard==='mustache'||beard==='full') {
    const whiskers = new Shell()
    const root = joint(rig.head,'Barbel roots',0,mouthY-11,126)
    for(const s of sides) {
      const tip = 27+variation()*7
      const point = (x,y,z,r,gain) => [s*x,mouthY+y,z,r,r*.87,gain]
      whiskers.tube([point(11,-14,121,1,.48),point(17,-13,127,2.4,.61),
        point(mouthW*.68,-11,129,3.5,.95),point(mouthW*.92,-8,123,4.1,1.08),
        point(mouthW+4,-3,119,3.6,.93),point(mouthW+9,6,115,3,.78),
        point(mouthW+10,15,114,2.3,.77),point(mouthW+8,tip-6,116,1.4,.58),
        point(mouthW+4,tip,120,.22,.47)],pigment,6)
      whiskers.tube([point(mouthW*.77,-10,122,1,.46),point(mouthW*.94,-9,121,2.6,.7),
        point(mouthW+6,-6,116,2.65,.83),point(mouthW+13,0,112,2,.88),
        point(mouthW+18,10,109,1.1,.62),point(mouthW+21,14,109,.15,.39)],pigment,5)
    }
    whiskers.attach(rig,root.body,rig.finish,'Maxillary barbels')
    rig.animate.push(p => {
      root.bone.scale.x=1+.06*p.wide+.11*p.smile-.13*p.round
      root.bone.position.y=11-mouthY+3*p.teeth*Math.min(1,p.jaw*4)+2*p.smile-p.frown
      root.bone.position.z=126+4*p.round
    })
  }
}
