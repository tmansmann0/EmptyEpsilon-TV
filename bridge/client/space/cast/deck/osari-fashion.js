import {color,mix,sides,tau} from './geometry.js'
import {neckline} from './neckline.js'

const {sin,cos,abs,max,min,floor,exp}=Math
const lerp=(a,b,t)=>a+(b-a)*t
const bell=x=>exp(-x*x)
const rad=tau/32

// The pattern is drawn on the unrolled tunic. Column zero is the breastbone,
// ±8 the armholes and ±16 the spine. Row 14 turns up over the clavicle.
// Pin into the actual half of each quad so the folds follow the final fit.
function loom(r,start){
  const {body:m,chest}=r,{xyz}=m
  const {w,total}=m.atlas
  const ease=r.fit.female?5*r.fit.build.bust:0
  function point(u,v,h,dye,gain=1){
    const a=rad*u,turn=min(1,max(0,(v-13.55)/2.45))*1.48
    const x=(u+48)%32,y=min(19.999,max(0,v))
    const j=floor(x),k=floor(y),p=x-j,q=y-k
    const corner=start+33*k+j,opposite=p+q>1
    const i=opposite?corner+34:corner,step=opposite?-1:1
    const b=i+step,c=i+33*step,s=opposite?1-p:p,t=opposite?1-q:q
    const at=n=>(1-s-t)*xyz[3*i+n]+s*xyz[3*b+n]+t*xyz[3*c+n]
    // Chords laid across the fitted front need a little turn of cloth
    // around a full curve. Negative heights keep the sewn edge buried.
    if(h>0&&ease&&abs(u)<5)h+=ease*bell((v-8.64)/2.6)*min(1,5-abs(u))
    // The mantle crosses the point of the shoulder blade between
    // two folds. Give the back of the mantle a little room there.
    const drape=r.look.id==='formal'&&h>0&&abs(u)>10
      ? (.012+.010*r.fit.build.weight)*bell((abs(u)-13.32)/1.47)*bell((v-13.91)/1.94):0
    const out=.001*h*cos(turn)+drape
    const id=m.vertex(chest,at(0)+out*sin(a),at(1)+.001*h*sin(turn),at(2)+out*cos(a),dye,1.49*gain)
    m.seamPin(id,i,b,s,c,t)
    m.uv[id]=[(w+672+11*u)/total,.05+.044*y]
    return id
  }

  // Each cross section runs from the shadow tucked into the cloth to
  // the raised welt catching the light. Heights are in millimetres.
  function band(n,path,section){
    const first=xyz.length/3
    for(let j=0;j<=n;j++){
      const [x,y,u,v,h=0,s=1]=path(j/n)
      for(const [t,z,c,g] of section)point(lerp(x,u,t),lerp(y,v,t),h+s*z,c,g)
    }
    m.strip(first,section.length,n+1,false)
  }
  return {point,band}
}

export function osariFashion(r,neck,start){
  const {body:m,look}=r,end=m.xyz.length/3
  const {point,band}=loom(r,start)
  const {id}=look
  const cloth=color(look.cloth),lining=color(look.second),edge=color(look.trim)
  const gold=color(look.metal),ice=color(look.light),shadow=color(look.ink)
  const pearl=mix(gold,ice,.47),sea=mix(edge,cloth,.36),silk=mix(lining,cloth,.38)
  const glass=mix('#1fa7ad',edge,.31),rim=mix(gold,shadow,.69)

  // Foreshorten a fluted shell into the same slope as the tunic. A dark
  // well separates the polished lip from the inner drop of sea glass.
  function shell(x,y,width,height,base=5){
    const n=width<.6?8:10,first=m.xyz.length/3
    const layers=[[1,-7,shadow,.49],[.97,3,rim,.79],[.88,6,gold,1.33],[.69,6,gold,.86],
      [.64,4,shadow,.51],[.57,5,lining,.65],[.51,7,glass,.84],[.34,10,glass,1.39]]
    for(const [radius,h,c,g] of layers){
      for(let i=0;i<n;i++){
        const a=i*tau/n,u=sin(a),v=cos(a),rib=i%2
        const sweep=1+.34*v*radius
        point(x+width*radius*u*sweep,y+height*radius*v,
          base+h+rib*radius*2.5,c,g*(.84+.27*v+.23*rib))
      }
    }
    m.strip(first,n,layers.length)
    const tip=point(x-width*.17,y+height*.16,base+12,ice,1.61)
    const last=first+n*(layers.length-1)
    for(let i=0;i<n;i++)m.faces.push(last+i,last+(i+1)%n,tip)
  }
  function thread(c){
    return [[0,-1,shadow,.66],[.24,3,c,.82],[.71,3.7,c,1.13],[1,-1,silk,.73]]
  }
  function ring(n,lower,upper,section){
    band(n,t=>{
      const u=(t-.5)*32
      return [u,lower(u),u,upper(u)]
    },section)
  }
  // The garment has closely spaced courses around the underbust.
  // Trace diagonals in physical height so their edges stay continuous
  // as they cross those courses, and tuck the ends inside the belt.
  const heights=Array.from({length:19},(_,k)=>m.xyz[3*(start+33*k+16)+1])
  const level=v=>lerp(heights[floor(v)],heights[floor(v)+1],v-floor(v))
  function crossing(from,to,span,section,curvature=0,n=24,lift=0){
    const high=level(from[1]),low=level(to[1])
    band(n,t=>{
      const u=lerp(from[0],to[0],t)+curvature*sin(Math.PI*t)
      const y=lerp(high,low,t),w=lerp(span[0],span[1],t)
      const i=heights.findIndex(h=>h>y)-1
      const v=i+(y-heights[i])/(heights[i+1]-heights[i])
      const bevel=min(1,15*t,16*(1-t))
      return [u-w,v,u+w,v,4*(bevel-1),bevel*(1+lift*bell((t-.154)/.129))]
    },section)
  }

  // A folded sheet of shell, sprung from the brooch. Each rib travels
  // from the front of the clavicle over the arm, rising clear of the
  // shoulder. Span follows the wearer through the same two anchor points.
  function fan(k){
    const first=m.xyz.length/3,a=start+33*13+19,b=start+33*14+24
    const rib=[[1,0,pearl,1.22],[.85,.51,gold,1.03],[.64,.84,edge,1.01],
      [.38,.93,silk,.76],[-.32,1,cloth,.93],[-1,0,lining,.61],
      [-.5,-1,sea,.85],[.72,-.54,edge,1.06]]
    for(let j=0;j<=5;j++){
      const t=j/5,bow=sin(Math.PI*t),flute=.1*(1-t)+bow**.8
      const at=i=>lerp(m.xyz[3*a+i],m.xyz[3*b+i],t)
      const x=at(0)-.012-(.012+.018*k)*t-.016*bow
      const y=at(1)+.026+(.048+.031*k)*t+(.012+.001*k)*bow
      const z=at(2)+.008+(.099-.063*k)*t*t+.026*bow
      for(const [h,d,c,g] of rib){
        const i=m.vertex(r.chest,x-.012*h*flute,y+.018*h*flute,z+.009*d*flute,c,1.49*g)
        m.seamPin(i,a,b,t)
        m.uv[i]=[(m.atlas.w+674+22*h)/m.atlas.total,.47+.4*t]
      }
    }
    m.strip(first,rib.length,6)
    for(let j=2;j<rib.length;j++)m.faces.push(first,first+j,first+j-1)
  }
  const armhole=u=>10.23+8.4*(1-abs(sin(rad*u)))**1.48
  // Double the samples over the sternum and spine. The straighter
  // sections beneath the arms follow the original columns exactly.
  function facing(depth,section){
    const first=m.xyz.length/3
    band(48,t=>{
      const d=(t-.5)*48,a=abs(d)
      const u=Math.sign(d)*(a<=8?a*.5:a<=16?a-4:12+(a-16)*.5)
      const k=floor(u),f=lerp(cut(k),cut(k+1),u-k)
      const v=lerp(f,cut(u),.76*min(1,max(0,abs(u)-1)))
      return [u,v-depth,u,v+.11]
    },section)
    // Carry the sheen of the binding across the spine's UV split.
    const last=m.xyz.length/3-section.length
    for(let j=0;j<section.length;j++)(m.panelSeams??=[]).push([first+j,last+j])
  }
  // The side panels between rows 12 and 16 have been replaced by
  // the moving sleeve. Turn the neckline above the socket, then
  // feed the trim back onto the chest and shoulder blades.
  function shoulder(u){
    const t=min(1,max(0,(6.9-abs(abs(u)-8))/5.52))
    return t*t*(3-2*t)
  }
  let cut=()=>18.9
  if(id==='casual'){
    // A loose boat neck and short rows of contrasting woven selvedge.
    cut=u=>lerp(15.7-2.85*max(0,cos(rad*u))**4+.28*sin(2*rad*u),17.68,shoulder(u))
    ring(48,u=>cut(u)-1.61+.26*shoulder(u),u=>cut(u)+.15,[
      [0,-1,shadow,.61],[.07,4,silk,.88],[.14,6,edge,1.08],[.21,4,lining,.83],
      [.63,6,lining,1.14],[.82,5,sea,1.07],[.92,7,edge,1.06],[1,-1,lining,.71]])
    for(let k=0;k<3;k++){
      band(44,t=>{
        const u=13.24-18.91*t,v=5.51+4.39*sin(2.42*t)-k*.56
        // End in a narrow finished stitch. Keep both ridges above the
        // surface even as the three lines turn around the back seam.
        const f=min(1,.54+3.9*min(t,1-t))
        return [u,v-.16*f,u,v+.16*f,.72*f,f]
      },thread(k===1?edge:sea))
    }
    shell(2.56,12.99,.59,.73,4)
    for(let k=0;k<3;k++){
      crossing([16+.54*k-.54,15.35],[16+.54*k-.54,12.76+.43*k],[.17,.024],
        thread(k===1?edge:sea),.2,6)
    }
  }else if(id==='jacket'){
    // Rolled wrap. One end doubles under the opposite arm. The other
    // falls in pleats from the shoulder pin to the hip.
    crossing([-4.6,14.6],[5.38,.12],[1.43,1.09],[
      [0,-1,shadow,.62],[.12,4,lining,.9],[.52,6,silk,1.11],
      [.81,4,cloth,1.18],[.93,5,sea,.84],[1,-1,lining,.57]],.79,30)
    crossing([3.22,14.77],[-3.15,.18],[1.57,2.24],[
      [0,-2,shadow,.54],[.03,6,lining,.76],[.09,8,edge,.91],[.14,6,silk,.73],
      [.29,11,sea,.95],[.54,10,lining,1.03],[.63,9,shadow,.68],[.81,12,silk,1.22],
      [.96,9,lining,.77],[1,-1,shadow,.48]],-.61,28)
    const drape=u=>14.68-3.52*max(0,cos(rad*(u+1)))**4+.91*sin(2*rad*u)
    ring(44,drape,()=>19.3,[
      [0,-1,shadow,.54],[.035,7,lining,.79],[.13,15,sea,1.12],[.24,12,silk,.97],
      [.32,8,lining,.67],[.45,18,cloth,1.18],[.64,16,cloth,.85],[.69,13,lining,.64],
      [.77,17,edge,.86],[.84,19,sea,1.08],[.96,13,lining,.74],[1,-2,shadow,.57]])
    shell(2.53,13.14,.79,.92,11)
    crossing([13.01,15.77],[17.1,10.14],[1.39,.01],
      [[0,-1,shadow,.65],[.12,6,sea,.81],[.75,9,silk,1.17],[1,-1,lining,.59]],-.42,13)
  }else if(id==='suit'){
    // The front fastens obliquely. Three hinged clasps repeat the
    // intervals on the gill fan, with a long return on the back.
    const fold=[[0,-1,shadow,.44],[.05,4,lining,.69],[.17,6,silk,1.12],
      [.62,8,lining,1.13],[.73,10,edge,1.15],[.82,8,gold,.84],
      [.86,6,shadow,.53],[.94,5,cloth,.98],[1,-1,lining,.62]]
    crossing([3.66,17.83],[-3.58,.21],[1.24,.41],fold,-1.29)
    for(const s of sides){
      crossing([16+s*4,17.91],[16+s*.07,.16],[.66,.064],fold,-s*.946,16)
    }
    ring(32,u=>lerp(15.53-3.21*max(0,cos(rad*(u-1.48)))**4,16.22,shoulder(u)),()=>19.44,[
      [0,-2,shadow,.58],[.07,8,lining,.93],[.46,12,silk,1.17],[.69,14,lining,1.04],
      [.78,16,gold,1.18],[.85,14,lining,.81],[.95,11,shadow,.68],[1,0,shadow,.44]])
    for(let k=0;k<3;k++){
      const v=11.6-1.86*k,t=(level(17.83)-level(v))/(level(17.83)-level(.21))
      const u=lerp(3.66,-3.58,t)-1.29*sin(Math.PI*t)+.23
      band(7,t=>[u-.94+2.1*t,v-.23+.55*t,u-.94+2.1*t,v+.16+.55*t,9-11*max(0,1-7*t),1],[
        [0,-11,shadow,.4],[.18,2,gold,.88],[.65,4,pearl,1.14],[1,-11,lining,.68]])
      shell(u+.94,v+.43,.36,.419,6)
    }
  }else if(id==='formal'){
    // The ceremonial mantle cups the shoulders in three overlapping
    // vanes per side. Their tips turn out and up, like the cheek fins.
    const tide=u=>lerp(14.42-4.92*abs(cos(rad*u))**2.8+.68*sin(rad*2*u),16.04,shoulder(u)**1.5)
    ring(44,tide,()=>18.9,[
      [0,-1,shadow,.56],[.035,7,gold,1.2],[.09,8,lining,.78],
      [.28,13,silk,1.11],[.46,17,lining,.88],[.61,16,shadow,.66],
      [.68,18,gold,1.13],[.76,17,lining,.83],[.91,17,cloth,1.1],[1,0,shadow,.64]])
    for(const s of sides)for(let k=0;k<3;k++){
      band(10,t=>{
        const u=s*(1.82+10.23*t+.55*k),f=sin(Math.PI*t)**.76
        const v=lerp(12.35-.77*k,13.89-.61*k,t)+(3.76+.49*k)*f
        return [u,v-(1.6+.11*k)*f,u,v+.66*f,4*f-1,f]
      },[[0,-6,shadow,.47],[.09,8,lining,.7],[.23,14,edge,.84],[.34,17,lining,.69],
        [.63,19+5*k,silk,1.1],[.82,24+7*k,gold,1.23],[1,-1,shadow,.59]])
    }
    crossing([1.08,11.46],[-4.41,.3],[1.15,1.64],[
      [0,-1,shadow,.47],[.06,5,gold,.91],[.13,8,lining,.84],[.32,10,silk,1.17],
      [.51,7,lining,.94],[.77,9,sea,.76],[.84,7,gold,1.2],[1,-1,lining,.63]],-.86,20)
    shell(.65,10.58,.91,1.35,12)
  }else if(id==='dress'){
    // A single fan. The tide bands gather into a shell and continue
    // beneath it in a second, soft fan across the opposite hip.
    cut=u=>min(armhole(u),12.14+1.67*bell((u-2.47)/2.17)-1.56*sin(rad*u)**4-.97*max(0,-cos(rad*u))**2)
    facing(1.86,[
      [0,-1,shadow,.57],[.1,4,lining,.65],[.29,7,silk,1.23],[.51,7,lining,.83],
      [.8,11,gold,1.12],[.94,8,edge,1.07],[1,-1,lining,.59]])
    const pleats=[[0,-1,shadow,.64]]
    for(let k=0;k<3;k++){
      const dye=k?sea:edge
      pleats.push([(k+.09)/3,6,silk,.88],[(k+.23)/3,9,dye,.93],
        [(k+.54)/3,10,cloth,1.24],[(k+.87)/3,7,silk,.88],[(k+1)/3,k===2?-1:5,lining,.61])
      fan(k)
    }
    crossing([2.24,13.31],[-4.58,.21],[.44,4.68],pleats,-1.49,16,.86)
    shell(2.17,13.24,.86,1.18,16)
  }else{
    // An open inlet at the sternum. The high crest folds back on itself
    // over each shoulder, framing the exposed back, with a suspended drop.
    cut=u=>{
      const a=rad*u
      const rear=max(0,-cos(a))
      return min(armhole(u),13.08-4.39*bell(u/1.21)-5.94*rear**2.44-2.66*sin(a)**4-.38*bell((abs(u)-10)/1.6))
    }
    facing(1.21,[
      [0,-1,shadow,.63],[.15,5,lining,.91],[.42,7,sea,1.14],
      [.63,4,shadow,.65],[.8,7,pearl,1.22],[1,-1,lining,.69]])
    band(32,t=>{
      const u=2.28+27.44*t,p=min(1,7.5*t,7.5*(1-t))
      const a=rad*u,v=11.57+4.78*p+.78*max(0,-cos(a))**2
      const rise=1+.7*bell((abs(16-u)-9.7)/1.37)
      return [u,v,u,lerp(12.61,19.3,p),0,.17+.83*p*rise]
    },[[0,-2,shadow,.62],[.08,10,gold,1.14],[.22,16,sea,.98],
      [.44,11,lining,.77],[.65,34,cloth,1.11],[.73,39,edge,1.31],
      [.81,32,lining,.79],[.93,15,silk,.89],[1,-1,shadow,.62]])
    for(const s of sides){
      // A second wave doubles back along the outside of the high collar.
      band(9,t=>{
        const u=s*(2.53+9.11*t),v=min(16.39,11.97+12*t)
        const f=sin(Math.PI*t)**.6
        return [u,v,u,v+1.35*f,0,f]
      },[[0,0,lining,.77],[.19,7,gold,1.24],[.48,32,sea,1.13],
        [.7,43,edge,1.27],[1,3,silk,.82]])
      crossing([s*4.97,10.66],[s*.52,.28],[.061,.517],
        [[0,-2,shadow,.53],[.17,7,sea,.92],[.69,6,gold,1.14],[1,-1,silk,.56]],-s*.94,11)
      band(8,t=>{
        const u=s*3.11*t,v=12.53+.87*t**1.33
        return [u,v-.22,u,v+.22,1.6,1]
      },thread(gold))
    }
    shell(0,12.47,.52,.96,5)
  }
  neckline(r,start,end,(x,y,z,i)=>floor(i/33)-cut(i%33-16),look.skin)
}
