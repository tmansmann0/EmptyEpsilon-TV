import { Assembly,paint,steel,dark,silver,black,ceramic,safety,ice,white,gold,mint,sides,voidPanel } from './assembly.js'
import { seedOf } from '../../hangar-traffic.js'

const {sin,cos,ceil}=Math
const graphite=paint(0x333e4c),paving=paint(0x485565),oxide=paint(0xc64522)
const bone=paint(0xddd5b1),brass=paint(0xbe8134),teal=paint(0x35798a)
const well=-6.28,stop=15.21
const rail=4.47
// All distances originate at the centre of the vehicle way. Miter the
// apron at each corner. Leave an open shaft for each of the four lifts.
function pavingStrip(y,a,b) {
  const band=(from,to,h,m)=>{
    const pt=(u,s)=>[s*(s>0?a+u:b+u),h,rail-u]
    y.quad(m,pt(from,-1),pt(from,1),pt(to,-1),pt(to,1))
  }
  band(well,-1.67,-.022,paving)
  band(-1.67,1.67,-.062,graphite)
  for(const d of [-6,-5.48,-2.28,1.92,8.18,18.66])band(d,d+.13,.008,d<-5?brass:dark)
  for(const s of sides) {
    const r=s>0?a:b
    for(let j=0;j<5;j++) {
      const d=1.67+j*3.654
      const u=d+3.654
      y.quad(j%2?graphite:paving,[stop*s,-.062,rail-d],[s*(r+d),-.062,rail-d],
        [stop*s,-.062,rail-u],[s*(r+u),-.062,rail-u])
      const n=ceil((r+d-stop)/4.51)
      for(let i=0;i<n;i++) {
        const x=s*(stop+(r+d-stop)*(i/n))
        y.box(dark,x,-.031,rail-d-1.83,.058,.081,3.636)
      }
    }
    for(let k=0;k<4;k++) {
      const z=rail-1.67-4.59*k-2.27
      y.box(black,s*15.234,-.69,z,.19,1.24,4.59)
    }
  }
}

function corner(y,r,s,key) {
  const x=(r+5.15)*s,z=-6.27
  y.box(black,x,.016,z,9.036,.114,13.61)
  y.box(graphite,x,.094,z,8.77,.068,13.314)
  for(const a of sides) {
    y.box(bone,x+a*4.016,.14,z,.086,.027,12.68)
    y.box(brass,x,.14,z+6.28*a,8.108,.027,.092)
    for(let j=-4;j<=4;j++)
      y.box(j%2?steel:gold,x+a*4.328,.15,z+1.356*j,.126,.13,.55)
  }
  const color=[teal,oxide,safety,ceramic][key%4]
  if(key%3===0) {
    for(let i=-1;i<=1;i++) {
      const u=x+i*2.13
      y.box(black,u,.441,z-2.61,2.039,.66,4.35)
      y.rod(steel,[u,.74,z-2.64],[u,1.01,z-2.64],1,.796,14)
      y.rod(color,[u,1,z-2.64],[u,4.308,z-2.64],.822,.822,14)
      y.rod(silver,[u,4.28,z-2.64],[u,4.741,z-2.64],.836,.44,14)
      for(const h of [1.39,3.75])y.rod(bone,[u,h,z-2.64],[u,h+.14,z-2.64],.844,.844,14)
      y.rod(black,[u,4.71,z-2.64],[u,5.22,z-2.64],.285)
      y.rod(silver,[u,5.239,z-2.64],[u,5.239,z+.223],.141)
      y.rod(silver,[u,5.245,z+.223],[u,1.11,z+.223],.147)
      y.box(color,u,1.1,z+1.307,2.047,1.86,1.97)
      y.box(black,u,1.24,z+2.318,1.53,.92,.074)
      y.box(mint,u,1.491,z+2.4,.842,.174,.112)
    }
  } else if(key%3===1) {
    // Folding gantry and a small, winged workboat with its landing legs down.
    y.hull(color,[[z-4.76,.29,.39,1.35,x],[z-1.4,1.15,.96,1.689,x],
      [z+2.8,1.389,1.28,1.781,x],[z+3.59,.912,.834,1.69,x]])
    y.hull(black,[[z-3.51,.424,.376,1.474,x],[z-1,.991,.814,2.22,x],
      [z+1.24,.958,.481,2.384,x]])
    for(const a of sides) {
      const u=x+a*2.56
      y.rod(silver,[x+a*.895,1.45,z-.73],[u,1.208,z+.94],.73,.439)
      y.rod(color,[u,1.26,z-1.82],[u,1.26,z+2.7],.392,.751,10)
      y.rod(black,[u,1.26,z+2.749],[u,1.26,z+3.33],.597,.429,10)
      y.rod(silver,[x+.74*a,.176,z+1.182],[x+.57*a,1.442,z+1.62],.109)
      y.rod(black,[u,.18,z+1.426],[u,1.09,z+1.426],.14)
      y.box(dark,u,.231,z+1.43,.668,.189,.91)
      y.box(amber,x+a*3.67,2.41,z-2,.446,4.536,.795)
      y.box(black,x+a*3.67,4.51,z,.52,.592,8.856)
      y.box(white,x+a*3.667,4.262,z,.33,.167,6.776)
    }
    y.box(amber,x,4.883,z-.08,7.666,.647,.893)
    y.box(steel,x,4.345,z-.07,1.51,.832,1.253)
    y.rod(black,[x,4.31,z-.073],[x,2.691,z-.072],.108)
  } else {
    // A boarding lounge with high glazing and a lighted elevator.
    y.box(dark,x,2.81,z-1.8,7.335,5.423,7.73)
    y.box(color,x,5.44,z-1.8,7.77,.456,8.034)
    y.box(black,x,2.977,z+2.143,6.778,4.829,.141)
    y.box(steel,x,2.313,z+2.275,2.42,4.313,.212)
    y.box(voidPanel,x,2.313,z+2.416,.061,4.313,.156)
    for(const a of sides) {
      y.box(gold,x+a*1.317,2.346,z+2.263,.118,4.098,.167)
      for(let j=0;j<4;j++) {
        y.box(j===2?ice:steel,x+a*2.411,1.313+.84*j,z+2.26,1.352,.681,.125)
        y.box(j===2?ice:steel,x+a*3.671,2.816,z-.749*j,.082,1.369,.646)
      }
    }
    y.box(steel,x,4.73,z+2.961,6.812,.29,2.049)
    y.box(white,x,4.734,z+4.026,4.381,.093,.087)
    y.halo(x,4.512,z+3.346,7.22,2.75,0x7ad8ff,.29)
    for(let j=-1;j<=1;j++)y.box(silver,x+j*1.92,5.864,z-3.581,1.614,.676,2.494)
  }
}
const amber=paint(0xffa331)
function merge(dest,source,bay) {
  const a=cos(bay.yaw),b=sin(bay.yaw)
  for(const [name,data] of source.layers) {
    if(!dest.layers.has(name))dest.layers.set(name,{positions:[],colors:[],indices:[]})
    const {positions,colors,indices}=dest.layers.get(name)
    const o=positions.length/3
    for(let j=0;j<data.positions.length;j+=3) {
      const x=data.positions[j],z=data.positions[j+2]
      positions.push(bay.x+x*a+z*b,data.positions[j+1],bay.z+z*a-x*b)
    }
    for(const c of data.colors)colors.push(c)
    for(const i of data.indices)indices.push(i+o)
  }
  for(const s of source.halos)dest.halo(bay.x+s.x*a+s.z*b,s.y,bay.z+s.z*a-s.x*b,
    s.w,s.h,s.color,s.intensity,s.plane==='xz'?'xz':Math.abs(a)<.001?'yz':s.plane)
}

// The transfer lanes are painted directly on the common flight deck.
// The paved extensions stop at the corners so people can cross to the hall.
export function apron(root,bays,crew) {
  const surface=new Assembly()
  for(const [i,bay] of bays.entries()) {
    const a=bays[(i+3)%4].r,b=bays[(i+1)%4].r
    const y=new Assembly()
    if(bay.side==='bow'){
      // Unbroken tarmac beyond the tow road. The oblique loading
      // platform has its own foundation and is not part of the loop.
      for(const s of sides) {
        const r=s>0?a:b
        for(let j=0;j<r-4;j+=2)y.box(bone,s*(j+.53),.013,rail,.91,.026,.085)
        for(const d of sides)y.box(brass,s*(r-4)*.5,.011,rail+d*1.54,r-4,.024,.073)
      }
      merge(surface,y,bay)
      continue
    }
    pavingStrip(y,a,b)
    corner(y,a,1,seedOf(crew.seed,'corner',i))
    for(const s of sides) {
      const r=s>0?a:b
      const gap=r-stop
      for(let j=1;j<=gap/2;j++) {
        const x=s*(stop+2*j-.88)
        y.box(bone,x,.015,rail,1,.028,.089)
        if(j%4===0)for(const d of sides)y.box(ice,x,.016,rail+d*1.6,.63,.029,.07)
      }
      for(const d of sides) {
        y.box(brass,(stop+gap/2)*s,.013,rail+d*1.52,gap,.027,.086)
        for(let j=0;j<6;j++)y.box(bone,s*13.55,.023,rail+d*j*.271,1.23,.019,.101)
      }
      const count=Math.floor(gap/6)
      for(let j=0;j<count;j++) {
        const x=s*(stop+3+j*6)
        y.box(steel,x,.012,-13.5,4.94,.035,.12)
        y.box(j%3?dark:safety,x,.016,-13.5,2.23,.039,.13)
      }
    }
    merge(surface,y,bay)
  }
  root.add(surface.buildFixed('Apron markings and ground equipment',3.7))
}
