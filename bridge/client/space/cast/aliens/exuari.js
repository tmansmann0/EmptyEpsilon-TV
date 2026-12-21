import { Surface, mount, v, sides, sample, mix, clamp, bell } from './mesh.js'

// Exuari keep their stage smile even while threatening someone. A warning
// exposes the teeth, a bluff pulls just one corner, and real distress drops
// the whole performance. Derive the muscle weights once per rendered pose.
function perform(face,p,a) {
  const resolve=p.moodResolve??0, wary=p.moodWary??0, concern=p.moodConcern??0
  const anger=p.moodAnger??0, relief=p.moodRelief??0, surprise=p.moodSurprise??0, grief=p.moodGrief??0
  face.lift=7*p.frown-5*p.smile+10*resolve+14*concern-12*anger-13*relief+17*surprise+20*grief
  face.smirk=(a.seed%2?1:-1)*(15*wary+7*anger+3*relief)+3*p.browBias
  face.snout=4*grief+2*concern-9*anger-5*relief-5*surprise-3*p.flare
  face.flush=.78+.34*p.energy+1.15*relief+.84*surprise+.6*anger-.59*grief
  face.cheek=-8*relief-4*anger+4*grief
  face.slant=10*anger+3*resolve-21*concern-23*grief-9*surprise-8*relief
  face.open=1-.48*p.squint-.25*resolve-.18*anger-.38*grief-.45*relief+.24*concern+.42*surprise
  face.arch=7*anger-12*relief+4*grief+4*resolve
  face.pupil=1-.4*surprise-.23*anger+.24*concern+.11*grief
  face.round=clamp(p.round+surprise*.89*(1-p.wide))
  face.spread=.105*p.wide-.43*face.round-.055*p.jaw+.09*relief+.06*anger-.12*concern-.09*grief
  const part=16*anger+13*relief+21*surprise+3*concern+2*grief
  face.gap=part*(1-.8*p.jaw)+p.jaw*(30+8*a.lips)*(1-.31*p.wide)+5*p.round
  face.teeth=clamp(p.teeth+.95*anger+.66*relief)*(1-face.round)
  face.bite=.5*anger+.15*relief
}

function eyes(r,face,def,width,dy) {
  const {a,head}=r, eyes=new Surface()
  const [x,y,z,rx,ry,lean]=def.eye
  const w=rx*(.86+.25*a.eyeShape), h=ry*(.8+.33*a.eyeShape)
  for(const s of sides) {
    // Skin, cornea, horizontal pupil and catchlight share an almond-shaped
    // coordinate system. Gaze and dilation happen before eyelid closure.
    const point=(t,b,depth,color,gain,rim=0,iris=false)=>
      v(s*(x*width+w*t),y+dy+b*h,z+depth,color,gain,(q,p)=>{
        const side=s*p.browBias
        const u=iris?t*face.pupil+s*.4*Math.max(-1,Math.min(1,p.gazeX)):t
        const edge=Math.sqrt(Math.max(0,1-u*u))
        const slope=lean*(.7+.6*a.brow)+face.slant+side*9
        const size=Math.max(.16,face.open-side*.66)
        const lid=(1-p.blink)*size*h
        const offset=iris?b*face.pupil+p.gazeY*.5:b
        q.x=s*(x*width+w*u)
        q.y=y+dy-slope*u+edge*(face.arch+side*6+offset*lid+rim)
        q.z=z+10+edge*(depth+6)-24*u-16*u*u
      })
    const shell=([b,rim,d,c,g])=>sample(19,(_,t)=>point(2*t-1,b,d,c,g,rim))
    eyes.patch([[-1,-2,1,a.skin,.13],[-1,0,2,a.eyes,.20],[-.57,0,4,a.eyes,.65],
      [-.15,0,5,a.eyes,1.24],[.4,0,4,a.eyes,1],[.94,0,1,a.eyes,.36],[1,2,0,a.skin,.09]].map(shell))
    eyes.patch([[-1,1,7,a.skin,.09],[-1,-3,9,a.skin,.35],[-1,-13,7,a.skin,1.04],
      [-1,-21,1,a.skin,.74],[-1,-27,-20,a.skin,.36]].map(shell))
    eyes.patch([[1,-1,6,a.skin,.09],[1,3,6,a.skin,.26],[1,8,1,a.skin,.5],[1,13,-17,a.skin,.24]].map(shell))
    eyes.patch([-.22,-.13,.04,.16,.22].map(b=>sample(9,(_,i)=>
      point(.39*(2*i-1)*Math.sqrt(1-(b/.22)**2),b,8,'#130d1c',1,0,true))))
    eyes.patch([-.33,-.09].map(b=>[-.2,-.07].map(t=>point(s*t,b,11,'#fff5cb',1.24,0,true))))
  }
  mount(r,eyes,head,'Lids, irises and brow plates')
}

export function exuari(r,def,width,dy,corner) {
  const {a}=r, face={}
  const [line,span]=def.lip
  const count=['bare','crop','swept','long','curled','braid'].indexOf(a.hair)
  r.moves.push(p=>{
    perform(face,p,a)
    r.skin.uniforms.spots.value.set(count,3.9+2.6*a.extra,face.flush,.47*p.browBias)
  })
  eyes(r,face,def,width,dy)

  function move(s,t,y,lower) {
    const rim=Math.min(1,t/corner), cheek=Math.min(1,(1-t)/(1-corner))
    const curve=bell(y,line,39)*rim**2*cheek
    const mouth=bell(y,line,22)*cheek
    const tip=bell(y,212,30)*bell(t,0,.24)
    const flare=bell(y,162,32)*clamp((t-.35)/.38)
    const chin=clamp((y-line-10)/29)
    const aperture=1-rim**2, rounded=Math.sqrt(clamp(1-(rim/.72)**2))
    // f traverses the mouth from the upper lip to the lower lip. All
    // surfaces meet at the two corners, regardless of jaw or smile width.
    return (q,p,f=lower?1:0)=>{
      const stretch=mouth*face.spread
      q.x*=1+stretch
      q.y+=curve*(face.lift+s*face.smirk)+face.snout*tip+face.cheek*flare
      q.z+=mouth*(9*face.round-98*t*t*face.spread)-face.snout*tip*.3
      const gap=face.gap*mix(aperture,rounded,face.round)
      const lift=-Math.min(3,.12*face.gap)*aperture*mouth
      q.y+=mix(lift+gap*f,face.gap*.65*(1-t*t),chin)
      q.z-=mix(6*p.jaw*aperture*f,10*p.jaw*(1-t*t),chin)
      q.z-=.82*f*(1-f)*gap
    }
  }

  function mouth(inside,row) {
    const lip=row.filter(p=>p[2]>0 && Math.abs(p[3]-416)<=span)
    // Each tooth and its shadow are part of the lining. A silent closed
    // mouth has no exposed enamel, even at the widest smile setting.
    const bands=[[0,'#401922'],[.23,'#ac836a'],[.84,'#ffe4bf'],[1,'#e0a986'],
      [1,'#1c0b19'],[1.49,'#230e1b'],[1.75,'#763044'],[2,'#471628']]
    inside.patch(bands.map(([k,color])=>lip.flatMap(([x,y,z,u,,,bind],i)=>{
      const [x1,y1,z1,u1,,,next]=lip[i+1]||lip[i]
      // Interpolate the two animated corners to seat each tooth directly
      // against the lip. The lateral teeth show first in a threat display.
      return (next===bind?[0]:[0,.23,.52,.8]).map(t=>{
        const lateral=Math.abs(mix(u,u1,t)-416)/span
        const peak=4*t*(1-t), fang=bell(lateral,.62,.15)
        const gain=(1-.85*lateral**2)*(k<=1?.57+.43*peak:1)
        return v(x,y,z,color,gain,(q,p)=>{
          const height=6+peak*(2+10*fang*face.bite)
          const tooth=face.teeth*Math.min(.8,height/Math.max(1,face.gap))
          const f=k<=1?k*tooth:mix(tooth,1,k-1)
          bind(q,p,f)
          if(!t) return
          const px=q.x,py=q.y,pz=q.z
          q.set(x1,y1,z1)
          next(q,p,f)
          q.set(mix(px,q.x,t),mix(py,q.y,t),mix(pz,q.z,t))
        })
      })
    })))
  }
  return {move,mouth}
}
