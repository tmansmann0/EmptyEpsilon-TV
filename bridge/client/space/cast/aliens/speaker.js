import {Surface, sides, sample, bell, mix, clamp, uv, v, mount, ratio, facet, joint} from './mesh.js'
import { mantle } from './wardrobe.js'

// Per-row bind landmarks [sheet Y, half width, brow/cheek depth, nose relief].
// The front section continues around the temples to a closed occipital arc.
const arlenian={
    tone:'#ffa32b',eye:[45,158,81,22,6,7],lip:[238,30.5,97,4],
    rows:[[9,2,16],[45,28,45],[80,66,76],[108,72,89],[137,90,98],[149,82,94],
      [160,79,93,5],[177,77,98,10],[185,76,99,18],[197,68,95,22],[212,63,91,26],
      [222,62,96,7],[231,61,98],[238,61,97],[245,60,97],[264,41,80],[284,20,68],[301,2,57]]
}

function eyes(r,def,width,dy) {
  const {a,head}=r, surface=new Surface()
  const [ex,ey,ez,rx,ry,lean]=def.eye
  for (const s of sides) {
    const x=s*ex*width, y=ey+dy, w=rx*(.83+.34*a.eyeShape), h=ry*(.72+.54*a.eyeShape)
    const slope=lean*(.6+.8*a.brow)
    // The margins of the glowing Arlenian lens close on the same seam.
    const point=(t,b,z,c,k)=> {
      const edge=Math.sqrt(Math.max(0,1-t*t))
      const upper=b<0
      return v(x+s*w*t,y-slope*t+h*b*edge,ez+6+z-13*t-4*t*t,c,k,
        (p,f)=>{
          const fear=f.moodFear??0, concern=f.moodConcern??0
          const aperture=(1-f.blink)*(1-.49*f.squint+.32*fear)
          p.y+=h*b*edge*(aperture-1)+h*f.blink*.08
             + (upper?-3*f.browRaise:0)*edge*aperture+2.5*f.browFurrow*(1-t)*edge
             + (t-.25)*(5*concern+7*fear)
          p.z+=edge*3
        })
    }
    surface.patch([[-1.22,0,.016],[-1,1,.14],[-.57,3,.65],[0,4,1.08],[.7,2,.87],[1,1,.23],[1.21,0,.045]]
      .map(([b,z,k])=>sample(15,(_,t)=>point(2*t-1,b,z,a.eyes,k*1.9))))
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
  const width=(r.group?.width??1)+(a.weight-.5)*.18
  r.width=width
  const cheek=(a.cheeks-.5)*.2, dy=(a.brow-.5)*6
  const [line,span,,curve]=def.lip
  const ix=def.rows.findIndex(q=>q[0]===line)
  const corner=span/def.rows[ix][1]
  const surface=new Surface(), inside=new Surface()
  const pigment=ratio(a.skin,def.tone)
  const xs=[0,.1,.19,.28,.36,.44,corner,.58,.66,.74,.81,.89,.96,1]
  const row=(y,w,z,nose=0,lower=false)=> {
    const points=[]
    for (const s of sides) {
      const left=[]
      for(const t of xs) {
        if(!t && s<0) continue
        const u=t*w, lip=Math.min(1,u/span), f=bell(y,line,19)
        const swell=cheek*bell(y,183,35)
        const taper=(a.jaw-.5)*.32*bell(y,277,45)
        const noseWidth=.265*(.76+.48*a.nose)
        const d=nose*Math.max(0,1-(t/noseWidth)**2)*(.65+.7*a.nose)
        const relief=z*(1-.61*t*t-.4*t**8)
        const jaw=(lower || y>line)
        const px=s*u*(width+swell+taper)
        const bend=curve*cornerWeight(lip)*f
        const py=y+dy*bell(y,def.eye[1],24)+bend+
          (jaw?Math.max(0,y-line)*(a.jaw-.5)*.31:0)
        const tint=pigment.clone().multiplyScalar(t>.92?.74:1)
        const move=y>=222 ? aperture(a,t,y,line,corner,jaw) : (p,b)=>{
          const expression=f*(1-t**5)
          p.x+=s*u*(b.wide*.205-b.round*.24+.14*b.smile)*expression
          p.y+=((b.frown-b.smile)*14*lip**2-(1-lip*lip)*b.round*4)*expression
          p.z+=b.round*6*expression
          p.y+=bell(y,def.eye[1]-14,14)*(-10*b.browRaise+9*b.browFurrow*(1-t)+s*7*b.browBias)
        }
        left.push(uv(px,py,relief+d,s*u,y+bend,tint,move))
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
  lightMouth(inside,upper.at(-1),span)
  mount(r,surface,head,'Faceted cranium and hinged lower jaw',r.skin)
  mount(r,inside,head,'Mouth lining, lip and teeth')
  eyes(r,def,width,dy)
}

function ornaments(r) {
  const {a,head}=r
  const style=['bare','crop','swept','long','curled','braid'].indexOf(a.hair)
  for(const s of sides) {
    const orbit=joint(head,'Orbit',0,155,0), shards=new Surface()
    for(let i=0;i<=style;i++){
      const angle=(i/Math.max(style,1)-.5)*1.38
      const point=(d,w,z)=>[s*(132+38*a.extra+w)*Math.cos(angle+d),150+(146+w)*Math.sin(angle+d),z]
      facet(shards,[point(-.22,0,9),point(0,17,17),point(.22,0,0),point(0,-23,16)],a.hairColor,18,1.8)
    }
    mount(r,shards,orbit.body,'Refraction',r.detail)
    r.moves.push(p=>{
      orbit.bone.rotation.z=s*(.065*p.breath+.085*p.browRaise+.03*p.energy-.12*(p.moodConcern??0))
      orbit.bone.position.x=s*(21*(p.moodFear??0)-6*(p.moodConcern??0))
    })
  }
}
export function speaker(r) {
  sculpt(r,arlenian)
  ornaments(r)
  mantle(r)
}
