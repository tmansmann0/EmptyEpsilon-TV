import {Surface, sides, sample, bell, mix, clamp, uv, v, mount, ratio, sweep, facet, bead, joint} from './mesh.js'
import { mantle } from './wardrobe.js'

// Per-row bind landmarks [sheet Y, half width, brow/cheek depth, nose relief].
// The front section continues around the temples to a closed occipital arc.
const faces={
  kraylor:{
    tone:'#9c4c32',eye:[50,149,90,20,8,6],lip:[251,67,145,7],
    rows:[[55,30,54],[78,72,79],[104,102,99],[125,115,112],[141,112,104],[150,125,99],
      [161,137,100],[173,136,109,5],[188,143,114,19],[198,150,110,32],
      [217,126,116,38],[230,108,119,34],[242,98,122,27],[251,93,124,21],
      [264,80,119,18],[282,61,108,16],[298,39,95,9],[300,12,73]]
  },
  exuari:{
    tone:'#914f97',eye:[80,123,80,36,19,15],lip:[234,70,113,-9],
    rows:[[44,22,39],[55,43,64],[69,101,79],[87,117,98],[102,124,109,8],[119,124,98,18],
      [133,134,99,29],[149,153,108,33],[161,149,105,38],[180,142,105,50],
      [197,127,102,59],[215,108,104,65],[222,104,111,41],[226,100,112,6],[234,94,113],
      [249,80,108],[266,63,106],[282,46,95],[297,24,81],[299,5,73]]
  },
  arlenian:{
    tone:'#ffa32b',eye:[45,158,81,22,6,7],lip:[238,30.5,97,4],
    rows:[[9,2,16],[45,28,45],[80,66,76],[108,72,89],[137,90,98],[149,82,94],
      [160,79,93,5],[177,77,98,10],[185,76,99,18],[197,68,95,22],[212,63,91,26],
      [222,62,96,7],[231,61,98],[238,61,97],[245,60,97],[264,41,80],[284,20,68],[301,2,57]]
  }
}

function eyes(r,def,width,dy) {
  const {a,head}=r, surface=new Surface(), arcane=a.species==='arlenian'
  const [ex,ey,ez,rx,ry,lean]=def.eye
  for (const s of sides) {
    const x=s*ex*width, y=ey+dy, w=rx*(.83+.34*a.eyeShape), h=ry*(.72+.54*a.eyeShape)
    const slope=lean*(.6+.8*a.brow)
    // The iris moves across the cornea. Both eyelids travel to the same
    // curved seam, leaving the eye in its socket even on a hard squint.
    const point=(t,b,z,c,k,iris=false)=> {
      const edge=Math.sqrt(Math.max(0,1-t*t))
      const upper=b<0
      return v(x+s*w*t,y-slope*t+h*b*edge,ez+6+z-13*t-(a.species==='exuari'?8:4)*t*t,c,k,
        (p,f)=>{
          const aperture=(1-f.blink)*(1-.49*f.squint)
          const gaze=iris?f.gazeX*.44:0
          p.x+=gaze*w
          p.y+=h*b*edge*(aperture-1)+h*(f.blink*.08+(iris?.44*f.gazeY*aperture:0))
             + (upper?-3*f.browRaise:0)*edge*aperture+2.5*f.browFurrow*(1-t)*edge
          p.z+=edge*3-(s*gaze*13)
        })
    }
    surface.patch([[-1.22,0,.016],[-1,1,.14],[-.57,3,.65],[0,4,1.08],[.7,2,.87],[1,1,.23],[1.21,0,.045]]
      .map(([b,z,k])=>sample(15,(_,t)=>point(2*t-1,b,z,a.eyes,k*(arcane?1.9:1)))))
    if (!arcane) {
      const long=a.species==='exuari'
      const pupil=long?.35:.145
      surface.patch([-.88,-.6,.1,.7,.9].map(b=>sample(7,(_,t)=>
        point(pupil*(t*2-1)*Math.sqrt(1-b*b),b*(long?.22:1),6,'#190e13',1,true))))
      surface.patch([-.37,-.13].map(b=>[-.11,.04].map(t=>point(t*s,b,8,'#ffefd0',1,true))))
    }
    // A brow plane rolls toward the eye at the inner corner.
    if(!arcane)surface.patch([[-1,8,.24],[-1.32,10,.45],[-1.72,5,.94],[-2.3,-10,.73]]
      .map(([b,z,k])=>sample(12,(_,t)=>{
        const u=t*2-1, edge=1-u*u
        return v(x+s*w*u,y-u*slope+h*b*edge,ez+z+8-13*u-5*u*u,a.skin,k,
          (p,f)=>{p.y+=edge*(-9*f.browRaise+9*f.browFurrow*(1-t)+s*5*f.browBias+4*f.blink)})
      })))
  }
  mount(r,surface,head,'Lids, irises and brow plates')
}

// The painted lip is flat in the middle and tapers to a pair of points.
const cornerWeight=distance=>clamp((distance-.4)/.6)

// The cut ends at the lip corners. From there to the temples both halves
// of the face must travel together, even when the chin drops.
function aperture(a,t,y,line,corner,lower) {
  const rim=Math.min(1,t/corner), opening=1-cornerWeight(rim)
  const muscle=bell(y,line,13)*Math.min(1,(1-t)/(1-corner))
  const chin=clamp((y-line-7)/19)
  const lift=-.14*opening*muscle
  const drop=mix(.86*opening,.54*(1-t*t),chin)
  const retreat=mix(3*opening,6*(1-t*t),chin)
  // f runs from the top lip (0) through the lining to the bottom lip (1).
  return (p,b,f=lower?1:0)=>{
    const spread=.16*b.wide-.44*b.round+.08*b.smile-.08*b.jaw
    const part=b.jaw*(15+5*a.lips)*(1-.22*b.wide)+4*b.round
    p.x*=1+spread*muscle
    p.y+=muscle*rim*rim*(7*(b.frown-b.smile)+3*b.jaw)+part*mix(lift,drop,f)
    p.z+=muscle*(4*b.round-24*t*t*spread)-f*b.jaw*retreat
    p.z-=.72*f*(1-f)*part*opening
  }
}

// Bind the amber bevel and recessed interior to the exact moving edges.
// The whole lining collapses to the painted seam when the speaker rests.
function lightMouth(inside,row,span) {
  const lip=row.filter(p=>p[2]>0 && Math.abs(p[3]-416)<=span)
  const facets=[[0,'#7c3515'],[.14,'#54200e'],[.27,'#301019'],[.62,'#34131a'],
    [.88,'#763018'],[.94,'#9a471b'],[1,'#ffbd63']]
  inside.patch(facets.map(([f,color])=>lip.map(([x,y,z,u,,,move])=>
    v(x,y,z,color,1-.8*((u-416)/span)**2,(p,b)=>move(p,b,f)))))
}

function sculpt(r,def) {
  const {a,head}=r
  const kr=a.species==='kraylor', light=a.species==='arlenian'
  const width=(r.group?.width??1)+(a.weight-.5)*.18
  r.width=width
  const cheek=(a.cheeks-.5)*.2, dy=(a.brow-.5)*6
  const [line,span,depth,curve]=def.lip
  const ix=def.rows.findIndex(q=>q[0]===line)
  const corner=span/def.rows[ix][1]
  const surface=new Surface(), inside=new Surface()
  const pigment=ratio(a.skin,def.tone)
  const xs=light ? [0,.1,.19,.28,.36,.44,corner,.58,.66,.74,.81,.89,.96,1]
    : [0,.11,.21,.29,.38,.46,.54,.6,.66,.74,.81,.89,.96,1]
  const pull=(u,p)=>u*(p.wide*.205-p.round*.24+.14*p.smile)
  const row=(y,w,z,nose=0,lower=false)=> {
    const points=[]
    for (const s of sides) {
      const left=[]
      for(const t of xs) {
        if(!t && s<0) continue
        const u=t*w, lip=Math.min(1,u/span), f=bell(y,line,19)
        const swell=cheek*bell(y,183,35)
        const taper=(a.jaw-.5)*.32*bell(y,277,45)
        const noseWidth=(kr?.47:.265)*(.76+.48*a.nose)
        const d=nose*Math.max(0,1-(t/noseWidth)**2)*(.65+.7*a.nose)
        const relief=z*(1-.61*t*t-.4*t**8)
        const jaw=(lower || y>line)
        const px=s*u*(width+swell+taper)
        const bend=curve*(light?cornerWeight(lip):lip*lip)*f
        const py=y+dy*bell(y,def.eye[1],24)+bend+
          (jaw?Math.max(0,y-line)*(a.jaw-.5)*.31:0)
        const edge=1-lip*lip
        const tint=pigment.clone().multiplyScalar(t>.92?.74:1)
        const stop=!light && y===line ? (jaw?1.75:-1.75) : 0
        const move=light && y>=222 ? aperture(a,t,y,line,corner,jaw) : (p,b)=>{
          // Rotate about the rear of the jaw. Blend to zero at the hinge.
          const angle=jaw?b.jaw*(kr?.37:.34)*(.78+.44*a.lips)*(1-t**2):0
          if(angle) {
            const Y=p.y-(line-46), Z=p.z+8
            p.y+=Math.sin(angle)*Z+(Math.cos(angle)-1)*Y
            p.z+=(Math.cos(angle)-1)*Z-Math.sin(angle)*Y
          }
          const expression=f*(1-t**5)
          p.x+=s*pull(u,b)*expression
          p.y+=((b.frown-b.smile)*14*lip**2+(jaw?1:-1)*edge*b.round*4)*expression
          p.z+=b.round*6*expression
          p.y+=bell(y,def.eye[1]-14,14)*(-10*b.browRaise+9*b.browFurrow*(1-t)+s*7*b.browBias)
        }
        left.push(uv(px,py,relief+d,s*u,y+bend+stop,tint,move))
      }
      points.push(...(s<0?left.reverse():left))
    }
    for(let i=1;i<12;i++){
      const t=i*Math.PI/12
      points.push(uv(w*width*Math.cos(t),y,-Math.sin(t)*w*.78,
        Math.cos(t)*w*.74,y,pigment.clone().multiplyScalar(.45)))
    }
    return points
  }
  const upper=def.rows.slice(0,ix+1).map(q=>row(...q))
  const under=def.rows.slice(ix).map(([y,w,z,n])=>row(y,w,z,n,true))
  surface.patch(upper,true).patch(under,true)
  const seam=[upper.at(-1),under[0]]
  if (light) {
    lightMouth(inside,seam[0],span)
  } else {
    const band=seam.map((points,i)=>points.map(([x,y,z,u,w,c,move])=>
      v(x,y,z-.15,Math.abs(x)>span*1.16?a.skin:i?'#411a23':'#170d16',.45,move)))
    inside.patch(band,true)
    const lip=seam[0].filter(q=>q[2]>0 && Math.abs(q[0])<=span)
    inside.patch([0,1,2].map(i=>lip.map(([x,y,z,,,c,move])=>v(x,y,z+.5,'#2e111a',.66,
      (p,b)=>{move(p,b);p.y+=(i-1)*(.6+a.lips*.96)}))))
    for (let i=0;i<8;i++) {
      const t=(i-3.5)/4, base=t*span*.78
      inside.patch([0,1].map(j=>[-1,1].map(s=>{
        const x=base+s*span*.092
        return v(x,line+curve*(x/span)**2,depth-(kr?46:31)*(x/span)**2+2,'#ecce9c',j?.75:.22,
          (p,b)=>{
            const show=Math.min(1,b.jaw*7)*b.teeth
            p.x+=pull(x,b)
            p.y+=j*show*(kr?9:5)+(b.frown-b.smile)*12*t*t
            p.z+=5*b.round-7*(1-show)
          })
      })))
    }
  }
  mount(r,surface,head,'Faceted cranium and hinged lower jaw',true)
  mount(r,inside,head,'Mouth lining, lip and teeth')
  eyes(r,def,width,dy)
}

function ornaments(r) {
  const {a,head}=r, shell=new Surface()
  const style=['bare','crop','swept','long','curled','braid'].indexOf(a.hair)
  if (a.species==='kraylor') {
    const top=9+(1-a.extra)*25
    facet(shell,[[0,top,47],[34,top+30,62],[56,89,82],[0,116,118],[-56,89,82],[-34,top+30,62]],a.skin,27,.86)
    facet(shell,[[-6,top+7,60],[0,top,66],[6,top+7,60],[0,109,140]],a.trim,10,1.15)
    for(const s of sides) {
      if(!style) continue
      const len=style===1 || style===4 && s===a.scarSide ? .56:style===3?1.44:1
      const px=98+len*47
      sweep(shell,[[s*64,105,41,24],[s*87,85,38,25],[s*110,74,28,18],[s*px,88-14*len,-32,.3]],a.hairColor)
      if (style===5) sweep(shell,[[s*88,85,40,26],[s*96,80,36,24]],a.trim)
    }
  } else if(a.species==='exuari') {
    for(const s of sides)for(let i=0;i<style;i++){
      const t=i*.53+.5
      bead(shell,s*(93+32*Math.sin(t))*(r.width+(a.cheeks-.5)*.16),154+24*Math.cos(t),79+3*Math.sin(t),2+5*a.extra,2+4*a.extra,2,a.hairColor,1.1)
    }
  } else {
    for(const s of sides) {
      const orbit=joint(head,'Orbit',0,155,0), shards=new Surface()
      for(let i=0;i<=style;i++){
        const angle=(i/Math.max(style,1)-.5)*1.38
        const point=(d,w,z)=>[s*(132+38*a.extra+w)*Math.cos(angle+d),150+(146+w)*Math.sin(angle+d),z]
        facet(shards,[point(-.22,0,9),point(0,17,17),point(.22,0,0),point(0,-23,16)],a.hairColor,18,1.8)
      }
      mount(r,shards,orbit.body,'Refraction')
      r.moves.push(p=>{orbit.bone.rotation.z=s*(.065*p.breath+.085*p.browRaise+.03*p.energy)})
    }
  }
  mount(r,shell,head,'Head ornaments')
}
export function speaker(r) {
  sculpt(r,faces[r.a.species])
  ornaments(r)
  if(r.a.species==='arlenian') mantle(r)
}
