import {seatZ,stools,usesSeat} from './counter.js'
import { Assembly, paint, sides, ice, white, gold, black, dark, voidPanel, steel,
  silver, safety, ceramic, red, disposeAssembly } from './assembly.js'
import { bench } from './freight.js'
import { mountHull } from './fleet-model.js'

const {PI,sin,cos}=Math
const gray=paint(0x3a495b),pale=paint(0x889196),tread=paint(0x374052),wine=paint(0x832f2b)
const brass=paint(0xc7954f)
function inlay(y,color,x,h,z,w,d) {
  y.quad(color,[x-w/2,h,z-d/2],[x-w/2,h,z+d/2],[x+w/2,h,z-d/2],[x+w/2,h,z+d/2])
}
function tiles(y,l,r,start,end,base=tread) {
  const w=r-l,d=end-start,cols=Math.ceil(w/2.3),rows=Math.ceil(d/2.3)
  y.box(voidPanel,(l+r)/2,-.36,(start+end)/2,w,.64,d)
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++) {
    const x=l+(i+.5)*w/cols,z=start+(j+.5)*d/rows
    inlay(y,(i+j)%5===0?gray:base,x,0,z,w/cols-.015,d/rows-.015)
    if((j+3*i)%3===2) inlay(y,dark,x+.28,.002,z+.39,.27,.074)
  }
}

function pit(deck,trim) {
  const y=new Assembly()
  tiles(y,-13.28,.59,-13.36,-.8,paint(0x404b58))
  for(const s of sides) {
    const x=-6.345+s*6.45
    inlay(y,black,x,.013,-7,.48,11.86)
    inlay(y,trim,x,.018,-7,.058,11.51)
    for(let j=-8;j<=8;j++) {
      inlay(y,j%4===0?ice:steel,x,.022,-7+j*.683,.265,.124)
      inlay(y,j%2?dark:safety,x+s*.35,.017,-7+j*.683,.158,.66)
    }
  }
  for(const z of [-12.92,-1.13]) {
    inlay(y,black,-6.37,.013,z,12.36,.34)
    for(let i=-18;i<=18;i++) {
      inlay(y,i%6===0?gold:brass,-6.37+i*.332,.022,z,.168,.301)
    }
  }
  for(let k=0;k<50;k++){
    const a=2*k*PI/50,b=a+.115
    const arc=(a,r)=>[-6.39+r*cos(a),.008,-6.874+r*sin(a)]
    y.quad(k>27&&k<32?ceramic:brass,arc(a,4.887),arc(a,4.973),arc(b,4.887),arc(b,4.973))
  }
  const lift=y.buildFixed('Pit turntable',2.62)
  deck.add(lift)
  return lift
}

// One shared mesh includes the parts locker, scan arch, rollers and vault.
// Only the small enamel bands take the local posting colour. The powered
// shutter, live inspection signal and issued parcels belong to stores.js.
function intake(root,y,trim) {
  const [x,z]=bench
  for(const s of sides){
    const u=x+.711*s
    y.quad(trim,[u,2.531,z-4.17],[u,2.607,z-4.17],[u,2.531,z-2.648],[u,2.607,z-2.648])
    const v=1.36+.667*s
    y.quad(trim,[v,2.067,-5.559],[v,2.132,-5.559],[v,2.067,-5.014],[v,2.132,-5.014])
  }
  let stand,ready=false
  mountHull(root,'pier-intake',model=>{
    model.position.set(x,0,z)
    ready=true
    if(stand)disposeAssembly(stand)
  })
  // Preserve a shelf under the parcel on a slow first load or offline
  // failure. Already cached piers attach synchronously and skip this.
  if(ready)return
  const proxy=new Assembly()
  proxy.box(steel,1.36,1.135,-5.24,1.33,2.27,.713)
  proxy.box(steel,x,.478,z,1.321,.956,1.344)
  proxy.box(dark,x,.898,z-1.66,1.104,.365,4.612)
  proxy.box(steel,x,1.34,z-3.65,1.411,2.68,.605)
  for(const s of sides){
    proxy.box(steel,x+.627*s,1.49,z-.587,.175,1.466,.19)
    proxy.box(dark,x+.629*s,1.34,z-3.137,.161,2.68,1.043)
  }
  proxy.box(silver,x,2.173,z-.58,1.311,.159,.254)
  stand=proxy.buildFixed('Pier equipment')
  root.add(stand)
}

// A vendor's folding counter. The fittings and merchandise vary separately
// from the uniforms so different shifts can trade at the same berth.
function market(y,trim) {
  const x=6.38,z=-1.16
  y.rod(black,[x,.007,z],[x,.125,z],.741,.571,12)
  y.rod(steel,[x,.086,z],[x,.91,z],.397,.283,12)
  y.rod(trim,[x,.367,z],[x,.426,z],.362,.362,12)
  y.rod(silver,[x,.851,z],[x,.951,z],.626,.702,12)
  y.rod(voidPanel,[x,.951,z],[x,.997,z],.682,.688,12)
  y.rod(ice,[x,.986,z],[x,.991,z],.694,.694,12)
}

// Two counter positions are reserved for the lead and the market buyer.
// Hovering and eight-legged patrons use a clear section of bar.
export function counterSeats(list) {
  return stools.filter((x,i)=>{
    const visitor=list.find(o=>o.id===(i?'buyer':'chief'))
    return usesSeat(visitor?.species)
  })
}
function benches(y,seats) {
  // Faces toward the noodle counter. The centre of a seat is 54 cm high.
  for(const x of seats) {
    const z=seatZ
    y.rod(steel,[x,0,z],[x,.075,z],.289,.212,12)
    y.rod(black,[x,.07,z],[x,.451,z],.098,.074)
    y.rod(silver,[x,.383,z],[x,.46,z],.142,.31,12)
    y.rod(wine,[x,.456,z],[x,.54,z],.303,.301,12)
  }
}

export function pier(root,faction,lane,side,seats) {
  const y=new Assembly(),trim=paint(faction)
  tiles(y,-15.22,15.22,-.779,6.19)
  tiles(y,.615,15.22,-9.04,-.779)
  tiles(y,-15.22,-13.311,-13.39,-.779)
  tiles(y,-15.22,15.22,-16.51,-13.39)
  tiles(y,.615,15.22,-13.39,-9.04)
  // Guide trenches, inlet guards, handrail gaps and the drop into the pit.
  for(const s of sides) {
    const x=s>0?.638:-13.35
    y.box(black,x,-4.822,-7.119,.047,9.633,12.69)
    y.box(steel,-6.349,-4.822,-7.07+s*6.328,13.981,9.622,.082)
    for(let j=0;j<4;j++){
      y.rod(steel,[x,-8.38,-1.6-j*3.3],[x,.022,-1.6-j*3.3],.076)
      y.box(gold,x,-.324,-1.6-j*3.3,.084,.101,1.24)
    }
    const stand=s>0?1.27:-13.52
    y.box(black,stand,.561,-1.664,.463,1.131,.584)
    y.box(steel,stand,.612,-1.649,.511,.767,.618)
    y.box(red,stand,1.228,-1.65,.154,.16,.159)
    y.box(wine,stand,.74,-1.207,.364,.827,.315)
    y.box(white,stand,.84,-1.021,.293,.083,.05)
  }
  y.box(black,-6.34,-9.09,-7.01,13.938,.2,12.803)
  intake(root,y,trim)
  benches(y,seats)
  market(y,trim)
  for(const z of [2.973,5.97]) {
    inlay(y,brass,0,.011,z,30.32,.053)
    for(let j=-28;j<=28;j++)inlay(y,j%4?gray:white,j*.53,.019,z,.29,.067)
  }
  for(let i=-2;i<=2;i++)for(const s of sides)
    y.rod(pale,[i*6-.44,.015,4.46],[i*6+.224,.015,4.46+s*.36],.038,.038,5)
  root.add(y.buildFixed('Passenger pier · '+side,3.7))
  const lift=pit(root,trim)
  return {lift}
}
