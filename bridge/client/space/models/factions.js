import {paint,metal,glow,sides,tau} from './yard.js'

// Bow is -Z. Yard batches each finish across all armour, engines and lights.
// These TV hulls never replace a classic scenario's explicit ship template.
const core=metal(0x222633), steel=metal(0x718299), glass=paint(0x132c3f,'glass')
const white=paint(0xe8ded1), flame=glow(0xff9f49), blue=glow(0x5cdfff)
function drive(y,x,h,z,r,c) {
  for(const [from,to,w,d,col] of [[-2,0,1.17,1,core],[0,.15,.88,.88,steel],[.15,.21,.73,.73,c],[.21,.24,.4,.4,white]])
    y.rod(col,[x,h,z+r*from],[x,h,z+r*to],r*w,r*d,14)
}
function lights(y,x,h,z,n,c) {
  for(let i=0;i<n;i++)y.box(c,x,h,z+i*2.9,.68,.49,i%3===0?1.4:.8)
}
function votive(y) {
  const red=paint(0x982825),seal=metal(0xb87941)
  y.hull(core,[[-53,1,2],[-24,9,9],[4,15,13],[32,13,14],[44,11,9]],.49)
  for(let i=0;i<5;i++) {
    const z=-46+16*i,w=4+3*i
    y.hull(red,[[z,w,4+i,2],[z+11,w+6,8+i,4],[z+14,w+5,9+i,4]],.54)
    y.hull(seal,[[z+10,w+6.2,8.4+i,4],[z+12,w+6,9+i,4]],.54)
  }
  y.hull(seal,[[-37,1,1,9],[5,3,5,15],[24,1,15,24],[27,1,1,17]])
  for(const s of sides) {
    y.blade(red,[[s*12,0,30],[s*29,0,19],[s*36,-2,3],[s*26,1,-40]],[[8,7,0],[9,11,0],[5,6,0],[.1,.1,0]])
    y.rod(seal,[s*31,0,-15],[s*26,1,-40],2,.15)
    y.rod(core,[s*17,7,16],[s*17,7,-23],2,1)
    lights(y,s*14,-2,5,8,flame)
    drive(y,6*s,-2,45,5.6,flame)
  }
}
function orbit(y,r,h,z,c,thickness,tilt=0) {
  const arc=Array.from({length:41},(_,i)=>{
    const a=tau*i/40
    return Array.from({length:8},(_,j)=>{
      const b=tau*j/8, width=r+thickness*Math.cos(b)
      return [Math.sin(a)*width,h+Math.cos(a)*width,z+thickness*Math.sin(b)+Math.sin(a)*tilt]
    })
  })
  y.skin(c,arc,true)
}
function meridian(y) {
  const gold=metal(0xf6b649), heart=glow(0xffdc69,2.1)
  y.hull(gold,[[-51,.1,.1],[-10,9,11],[19,7,9],[42,.1,.1]],1.7,8)
  orbit(y,31,0,17,gold,2.1,8)
  orbit(y,26,0,17,heart,.65,8)
  orbit(y,19,0,-4,gold,1.25,-7)
  for(let i=0;i<6;i++){
    const a=tau*i/6
    const x=Math.cos(a)*18,h=Math.sin(a)*18
    y.hull(i%2?white:gold,[[-38,.1,.1,h*1.22,x*1.22],[-3,5,5,h,x],[11,3,3,h*.87,x*.87],[38,.15,.15,h*.55,x*.55]],1.2,6)
    y.rod(heart,[x*.8,h*.8,-1],[x*1.06,h*1.06,6],1.5,1.1)
  }
}
function needle(y) {
  const berry=paint(0x701d55),hot=glow(0xff3184)
  y.hull(berry,[[-52,.2,.3],[-19,5,3],[-7,7,4],[18,5,5],[31,2,2]])
  y.hull(glass,[[-23,1,1,2],[-9,4,3,3],[0,3,1,3]])
  for(const s of sides) {
    for(const k of [-1,1]){
      y.wing(s,berry,[[2,11,2,0,-4],[15,6,1.4,k*3,3],[41,1,.35,k*15,34]],.82)
      y.rod(hot,[s*9,k*2,-3],[s*41,k*15,33],.63,.22)
    }
    y.wing(s,core,[[3,5,2,0,8],[20,3,1.2,0,9],[34,.4,.4,0,-16]])
    y.hull(berry,[[-27,.2,.2,0,s*15],[2,3,3,0,s*15],[19,2,2,0,s*15]])
    drive(y,15*s,0,19,2.3,hot)
    y.rod(white,[s*4,3,-15],[s*3,1,-35],.8,.2)
  }
  drive(y,0,0,32,2.7,hot)
}
function brood(y,queen) {
  const green=paint(queen?0x3c7254:0x425433), lime=glow(0xc5ec52)
  const length=queen?52:33
  y.hull(core,[[-39,2,1],[-20,13,8],[8,19,14],[length-8,13,9],[length,4,2]])
  for(let i=0;i<(queen?6:4);i++){
    const z=-37+i*14, w=8+12*Math.sin((i+.5)*.51)
    y.hull(green,[[z,w*.45,w*.41],[z+10,w,w*.76,2],[z+16,w*.82,w*.68,1]],.82)
    y.hull(lime,[[z+12,w*.97,w*.749,1.6],[z+13,w*.96,w*.73,1.5]],.82)
  }
  for(const s of sides) {
    for(let j=0;j<4;j++){
      const z=-22+j*14, x=28+11*Math.sin(.97*j)
      const tip=[s*(x+7),j%2?4:-5,z-28+j*2]
      y.blade(green,[[s*9,0,z],[s*x,4,z+7],[s*(x+5),6,z],tip],
        [[3,3,0],[6,4,0],[4,3,0],[.1,.1,0]],[0,1,0],10)
      y.rod(lime,[s*(x+5),6,z],tip,1,.1)
    }
    if(queen) for(let i=0;i<4;i++){
      y.hull(white,[[-10+i*8,1,1,10,s*15],[-4+i*8,2,3,13,s*17],[7+i*8,.1,.1,18,s*24]])
    }
    drive(y,4*s,0,length,3,lime)
  }
}
function relay(y) {
  const teal=glow(0x3df0b1)
  y.hull(core,[[-34,4,4],[-26,15,15],[19,15,15],[32,6,6]],.35,8)
  for(let i=0;i<4;i++) {
    const a=i*tau/4,x=Math.cos(a),h=Math.sin(a)
    for(let j=0;j<5;j++){
      const r=19+Math.cos(j*1.86+i)*4,z=j*14-28
      y.box(j%2?steel:core,x*r,h*r,z,x?9:26,h?9:26,12)
      y.box(teal,x*(r+4.6),h*(r+4.6),z,x?.4:17,h?.4:17,1.4)
    }
    y.rod(core,[x*18,h*18,0],[x*33,h*33,0],1.8)
  }
  orbit(y,34,0,0,steel,1.5)
  orbit(y,34,0,-2,teal,.6)
  y.rod(teal,[0,0,-32],[0,0,-36],6,5)
  drive(y,0,0,34,6,teal)
}
function bastion(y) {
  const stripe=paint(0xf6ad30)
  y.hull(core,[[-50,10,6],[-22,16,9],[24,21,11],[48,18,9]],.29)
  for(let i=0;i<4;i++) {
    const z=-46+22*i
    y.hull(i===1?stripe:steel,[[z,10+i*2,6+i],[z+6,13+i*2,10+i],[z+20,13+i*2,10+i]],.29)
    y.box(core,0,12+i*3,z+12,15,4+i*2,16)
  }
  for(const s of sides){
    y.box(stripe,15*s,9,16,5,8,41)
    y.rod(core,[s*8,7,-28],[s*8,7,-57],1.4)
    lights(y,18.2*s,9,8,9,flame)
    drive(y,s*10,0,48,7,flame)
  }
  y.rod(steel,[0,21,31],[0,37,31],1,.45)
}
function frontier(y) {
  const plum=paint(0x625589),violet=glow(0xd19fff)
  y.hull(plum,[[-50,1,1],[-16,12,5],[17,17,8],[36,12,6]],.49)
  for(const s of sides){
    y.wing(s,steel,[[6,23,6,0,7],[22,15,4,1,22],[32,4,2,3,37]])
    y.hull(plum,[[-17,1,1,2,s*24],[16,5,4,2,s*24],[43,4,3,2,s*24]])
    y.rod(white,[s*22,6,18],[s*23,20,39],2,1)
    y.rod(violet,[s*10,4,-16],[s*17,4,7],.6)
    drive(y,24*s,2,44,4,violet)
  }
  y.hull(glass,[[-14,3,1,5],[1,6,5,7],[20,4,3,7]])
  drive(y,0,0,38,5,violet)
}
function sounder(y) {
  const teal=paint(0x297578)
  y.box(steel,0,0,13,44,8,15)
  y.hull(teal,[[-4,5,4,1],[12,9,7,3],[22,7,5,1],[40,8,8]])
  y.rod(white,[0,10,12],[0,22,12],1)
  y.rod(steel,[0,22,13],[0,22,9],2,9)
  for(const s of sides){
    const x=s*18
    y.hull(teal,[[-49,4,3,0,x],[-40,8,6,0,x],[18,8,7,0,x],[24,6,5,0,x]],.48)
    y.hull(white,[[-45,5,2,2,x],[-35,7,3,5,x],[-7,7,2,6,x]],.54)
    lights(y,s*26,0,-35,14,blue)
    drive(y,x,0,27,5,blue)
  }
  drive(y,0,0,42,8,blue)
}
export const fleetBuilders={votive,meridian,needle,carapace:y=>brood(y,false),queen:y=>brood(y,true),relay,bastion,frontier,sounder}
