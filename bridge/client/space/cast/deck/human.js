import {humanHair} from './human-hair.js'
import * as T from 'three'
import {features,bell,randomSequence} from '../human/model.js'
import {shade,sides,color} from './geometry.js'

const {cos,sin,abs,sqrt,PI}=Math
const smooth=T.MathUtils.smoothstep
const skinScale=.000992
const upper=(a,y)=>a.height*(174-y)*.892*skinScale

// Work in the portrait's native units before fitting the face to the
// skull. Keep one continuous field across all the little UV islands, so
// lashes, closed lids, whiskers and the lip seam take the same shape.
export function faceShape(appearance){
  const a=features(appearance),{male,width,height}=a
  const random=randomSequence(Math.imul(a.seed^0x7b36dd,0x817c9a73))
  const draw=()=>2*random()-1
  const breadth=draw(),cheek=draw(),length=draw(),bridge=draw(),nostril=draw()
  const spacing=draw(),aperture=draw(),slope=draw(),mouth=draw(),asym=draw()
  const chin=draw(),nose=draw(),bow=draw(),rise=draw(),turn=draw()
  // Width, pressure and the peaks of the upper lip vary independently.
  // Keep all mouth and moustache landmarks in the same coordinate field.
  const pressure=draw(),cupid=draw(),turnLip=draw()
  const openness=.155+.079*aperture+.057*male
  return p=>{
    const x=abs(p.x)/width,s=Math.sign(p.x),y=p.y/height,z=p.z
    const front=smooth(z,8,68),under=smooth(-y,7,61)
    const eye=bell(x,a.eyeX,31)*bell(y,23,19)*smooth(z,38,64)
    const brow=bell(y,48,14)*front
    const midline=bell(x,0,16)*bell(y,7,29)*front
    const tip=bell(x,0,17)*bell(y,-17,16)*smooth(z,87,115)
    const wing=bell(y,-20,16)*bell(x,16,12)*front
    // Round over the ridge into the tip. Drop the centre of the septum a
    // little below the wings, leaving two distinct recessed nostrils.
    const ridge=bell(x,0,10.8)*bell(y,-19,24)*smooth(z,94,114)
    const septum=bell(x,0,7.8)*bell(y,-35,9)*front
    const lip=bell(y,-60,19)*bell(x,0,52)*front
    const rest=bell(y,-60,10)
    const peak=bell(x,8+2.2*bow,5)*bell(y,-52,5)
    const point=smooth(-y,72,116)
    const corner=smooth(x,0,34)
    const spread=1+.042*breadth
    // Carry the original interocular distance and taper of the palpebral
    // fissure through the skull fit. Place the cheekbone under the lower
    // lid and recess the globe slightly behind the supraorbital ridge.
    const orbit=(.87+1.27*spacing+(x-a.eyeX)*(.047*aperture+.052))*eye
    const malar=bell(x,48,24)*bell(y,-3,15)*front
    p.x=p.x*(1+(spread-1)*front)
      +s*width*(orbit+(1.26*nostril-.53)*wing*corner+(mouth*4.55-2.55-1.35*male)*lip*corner)
      +asym*(.96*tip+point)
    p.y=height*(y*(.892+.028*length*front)
      +2.6*bell(y,26,34)*front+2.4*bell(y,-42,42)*front
      +brow*(bell(x,17,16)*(2.5-2*a.brow-1.76*male)-(1-male)*bell(x,51,17))
      +((y-23)*openness+(x-41)*(.051*slope-.019)+rise+asym*s*.72)*eye
      +(1-.8*male+1.6*turn)*tip-2.35*septum
      +lip*(corner*corner*(2.72+1.01*turnLip)
        -(.162+.277*pressure)*(y+60)*rest
        +(1.56-1.03*cupid)*bell(x,0,6.5)*bell(y,-51,6)
        +(1.15*cupid-1.46)*peak)
      +under*turn+point*(3.5*a.chin-2.7*chin))
    p.z=z*.912-.061*Math.max(0,z-101)
      +(-5.2+3.5*nose+1.5*male)*tip+(2.4*bridge+.8*male)*midline
      +wing*(nostril*1.54-.72)+.52*brow
      -(5.48+1.12*a.nose)*ridge+3.17*septum
      +(1.98+.8*aperture)*eye+3.22*bell(y,36,6)*bell(x,41,23)*front
      +malar*(2.1+cheek)-under*front*(1.5+turn)-3.4*smooth(-y,62,81)*front
      -(4*a.chin-2.5*chin)*point*front+lip*(bow-(.65+pressure)*rest+.45*cupid*peak)
  }
}

// Opposite winding renders acceptably under a double-sided diffuse shader,
// but normal-biased shadow passes displace the mirrored half *into* the face.
export function humanIndices(m,g,name,start,count){
  const indices=g.index.array
  for(let k=0;k<indices.length;k+=3){
    const i=indices[k],j=indices[k+1],l=indices[k+2]
    const first=i<count/2,local=i%(count/2)
    let flip=false
    if(name.startsWith('Face,')){
      // The last five quads of the chin meet a coarser neck loop.
      const base=(first?0:count/2)+count/2-21
      if(Math.max(i,j,l)>=base){
        const snap=v=>v<base?v:base+Math.round((v-base)/4)*4
        const a=snap(i),b=snap(j),c=snap(l)
        if(a!==b&&a!==c&&b!==c)m.faces.push(start+a,start+(first?c:b),start+(first?b:c))
        continue
      }
      flip=first
    }
    if(name.startsWith('Ears,')){
      // Open the underside of the skull for the continuous throat.
      const strip=Math.min(i,j,l)%(count/2)-(count/2-98-9*46)
      if(strip>=0&&strip<9*46&&(strip%46>20||strip%46===20&&j-i===46))continue
      flip=first!==(local>=84&&local<156||strip>=0&&strip<9*46)
    }
    if(name.startsWith('Sclera')){
      // Keep the globe to its equator, where it disappears into the socket.
      // Omit the zero-area fan faces at the pupil and each reflection.
      if(i>=12*36&&i<576)continue
      if(i<36&&l<36||i>=576&&(i-576)%24<8&&(l-576)%24<8)continue
      if(i<576){
        // The first internal pupil ring is solid black. The outer
        // sclera courses are hidden behind the lashes. Bridge
        // them without changing the limbus, highlight or silhouette.
        const snap=v=>(v>=36&&v<72||v>=396&&v<432)?v-36:v
        const a=snap(i),b=snap(j),c=snap(l)
        if(a!==b&&b!==c&&a!==c)m.faces.push(start+a,start+c,start+b)
        continue
      }
    }
    if(name==='Upper teeth')flip=first
    if(name==='Lower teeth')flip=!first
    m.faces.push(start+i,start+(flip?l:j),start+(flip?j:l))
  }
}

function ears(m,h,a,s,first,tint){
  const n=14,d=skinScale,side=s*a.width*d*(a.hair==='long'?.80:1)
  const base=tint.clone().multiply(new T.Color(1.04,.963,.897))
  // Ear helix, scapha, antihelix and a recessed bowl. The helix connects
  // to the mastoid on a return ring so the ear is solid in profile.
  const loop=[[-9,-16],[-6,-26],[1,-32],[11,-33],[18,-28],[21,-17],
    [20,-3],[17,9],[14,18],[10,26],[4,30],[-3,27],[-7,19],[-10,3]]
  const section=[[1,0,.72],[.91,6,1.06],[.74,6,.76],[.63,2.6,.52],[.49,4.5,.91],[.32,1.9,.43],[0,1.3,.21]]
  for(let k=0;k<7;k++)for(let j=0;j<n;j++){
    const [size,out,gain]=section[k],[u,v]=loop[j],i=first+n*k+j
    const tilt=v*size*1.03
    m.xyz[i*3]=side*(89.7+u*size*.40+out-tilt*.125+.56*k)
    m.xyz[i*3+1]=upper(a,170.5+tilt*(1+.04*a.age))
    m.xyz[i*3+2]=d*(-u*size*1.045+out*.6+2+tilt*.055)
    m.rgb[i*3]=base.r*gain*1.03
    m.rgb[i*3+1]=base.g*gain
    m.rgb[i*3+2]=base.b*gain
    m.uv[i]=null
  }
  const start=m.xyz.length/3
  for(const [radius,inset,gain] of [[.985,2.7,.71],[.79,8,.57],[.27,21,.39]]){
    for(let j=0;j<n;j++){
      const i=first+j
      m.vertex(h,(m.xyz[3*i]-side*90.4)*radius+side*(90.4-inset),m.xyz[3*i+1]*radius,
        m.xyz[3*i+2]*radius-inset*.00055,base,gain)
    }
  }
  const cut=m.faces.length
  for(let j=0;j<n;j++){
    const k=(j+1)%n
    m.faces.push(first+j,first+k,start+j,first+k,start+k,start+j)
  }
  m.strip(start,n,3)
  if(s<0)for(let i=cut;i<m.faces.length;i+=3){
    const a=m.faces[i+1]
    m.faces[i+1]=m.faces[i+2]
    m.faces[i+2]=a
  }
  m.oval(h,shade(base,.76),side*92.1,-.003,.007,.003,.0054,.0033,7)
}

// Replace the planar portrait's sharp cheek cut with a continuous arc.
// Each station sweeps from the nasolabial fold towards the ear. Below the
// corner of the mouth this becomes the mandibular arch and rounds under
// the chin. Use the same edge vertices for the throat and the rear skull.
function contours(m,a,s,face,start){
  const q=m.xyz
  const full=a.weight*.5+a.cheeks*.28+.22*(2*a.lips-1)
  const breadth=a.width*(.974+.048*full-.026*a.chin)
  const hinge=a.jaw*8+a.male*4+full*4+3*(2*a.extra-1)
  const range=[0,.094,.19,.294,.41,.54,.653,.769,.869,.951,1]
  const at=(i,j=0)=>3*(face+i+j)
  const copy=(to,from)=>{
    for(let d=0;d<3;d++)q[to+d]=q[from+d]
  }
  function row(idx,outer,width,height,depth,roll){
    const first=at(idx),x0=q[first],y0=q[first+1],z0=q[first+2]
    for(let j=1;j<=10;j++){
      const i=first+j*3,u=range[j]
      const angle=u*PI*.5
      const x=x0+(skinScale*s*breadth*width-x0)*sin(angle)
      const z=depth*skinScale+(z0-depth*skinScale)*cos(angle)*(1-u*roll)
      q[i]=x
      q[i+1]=y0+(height*skinScale-y0)*smooth(u,0,1)
      q[i+2]=z
    }
    copy(3*(start+outer),first+30)
  }
  // The apex of the cheek sits below the outer canthus. Roll the side
  // plane back in stages, preserving the lower edge of the eye socket.
  for(let k=0;k<8;k++){
    const i=243+k*21+10,h=q[at(i)+1]/skinScale
    row(i,11+k,85.2+a.male*1.8-.083*k*k+.16*full*k,h+6-.46*k,3,.07+.01*k-.035*full)
    const blend=.88*(1-smooth(k,0,6))
    for(let j=1;j<=10;j++){
      const a=at(i,j),b=at(232,j)
      q[a]+=blend*(q[b]-q[a])
      q[a+2]+=blend*(q[b+2]-q[a+2])
    }
    copy(3*(start+11+k),at(i,10))
  }
  for(let j=0;j<=10;j++)copy(at(477,j),at(400,j))
  // Follow the maxilla into the smile crease.
  q[at(488)+2]+=skinScale*2.6
  q[at(432)+2]=q[at(488)+2]
  row(488,19,79.8+full*2.5,-35,3,.094)
  row(499,20,73+.48*hinge,-44,3,.094)
  row(510,21,62+.64*hinge,-55,12,.126)
  for(let j=0;j<=10;j++)copy(at(531,j),at(510,j))
  // Constant width/depth landmarks beneath the lip keep narrow jaws from
  // collapsing into a spike and broad jaws from becoming a square block.
  const tip=3*(face+605),base=q[at(521)+1]/skinScale
  const length=17.7+3.95*a.male+3.2*a.chin
  const edge=[[51+.79*hinge,-65,27],[41+.78*hinge,-74,42],[30+.56*hinge,-82,52],[15+.39*hinge,-86,58]]
  for(let k=0;k<4;k++){
    const index=542+21*k
    const [w,h,z]=edge[k],y=base-length*[.33,.69,.93,1][k]
    const d=q[at(521)+2]+skinScale*([1.4,-.6,-5,-12][k]+a.chin*1.3)
    for(let j=0;j<=20;j++){
      const t=j/20,p=t**(1.94+.28*a.jaw),i=at(index,j)
      q[i]=s*skinScale*breadth*w*t+q[tip]*(1-p)
      q[i+1]=skinScale*(y+p*(h+86+(base-length)-y))
      q[i+2]=d+(skinScale*z-d)*p
    }
    copy(3*(start+22+k),at(index,20))
  }
  for(let j=0;j<=20;j++)copy(3*(start+45-j),at(605,j))
}

// A few local smoothing strokes over the cheek and chin as a single
// surface, welding coincident UV seams temporarily. Keep the nose, lips
// and all moving vertices out of the brush.
function polish(m,face,skull,a){
  const q=m.xyz,groups=new Map(),index=[]
  const end=skull.start+skull.count
  for(let i=face.start;i<end;i++){
    const x=q[i*3],y=q[i*3+1],z=q[i*3+2]
    const key=Math.round(x*1e6)*1e12+Math.round(y*1e6)*1e6+Math.round(z*1e6)
    let v=groups.get(key)
    if(!v){
      const pinna=i>=skull.start&&(i-skull.start)%(skull.count/2)>=skull.count/2-98
      // Ease the fixed side plane into the rim above the outer cheek.
      const roll=smooth(abs(x)/a.width,.064,.080)
      const cheek=smooth(abs(x),.025,.042)*smooth(-y,-.013-.024*roll,-.002-.018*roll)
      const chin=smooth(-y,.065,.077)
      const radius=pinna?0:Math.max(cheek,chin)*smooth(z,-.023,.015)
      groups.set(key,v={x,y,z,w:radius*.45,edges:[]})
    }
    index[i]=v
  }
  for(let k=0;k<m.faces.length;k+=3){
    const i=m.faces[k]
    if(i<face.start||i>=end||m.faces[k+1]>=end||m.faces[k+2]>=end)continue
    const a=index[i],b=index[m.faces[k+1]],c=index[m.faces[k+2]]
    a.edges.push(b,c)
    b.edges.push(c,a)
    c.edges.push(a,b)
  }
  const brush=Array.from(groups.values()).filter(v=>v.w&&v.edges.length)
  for(let i=0;i<6;i++){
    for(const v of brush){
      let x=0,y=0,z=0
      for(const p of v.edges){x+=p.x;y+=p.y;z+=p.z}
      const n=v.edges.length
      v.u=v.x+(x/n-v.x)*v.w
      v.v=v.y+(y/n-v.y)*v.w
      v.d=v.z+(z/n-v.z)*v.w
    }
    for(const v of brush){v.x=v.u;v.y=v.v;v.z=v.d}
  }
  // Lift the zygomatic arch above a flatter buccal plane. The arch rolls
  // into the masseter in profile, the dimple sits in front of it. Vary
  // the depth of that cut with soft tissue and the original cheek slider.
  for(const v of brush){
    const x=abs(v.x)/a.width,h=-v.y/a.height,z=v.z
    const plane=smooth(z,.013,.046)*smooth(x,.024,.041)*smooth(h,-.006,.006)
    const cheek=bell(x,.054,.024)*bell(h,.006-.004*a.cheeks,.017)
    const hollow=bell(x,.058,.022)*bell(h,.034+.005*a.weight,.021)
    const arch=.87+.83*a.cheeks
    const cut=-1.54+.75*a.cheeks-1.73*a.weight+.83*a.age
    const angle=bell(h,.056,.028)*smooth(x,.016,.043)*smooth(z,-.026,.024)
    v.z+=.0015*bell(x,.046,.019)*bell(h,-.006,.012)*smooth(z,.045,.078)
    v.z+=.001*plane*(arch*cheek-cut*hollow)+.00105*angle
    v.x+=Math.sign(v.x)*.001*(plane*((.047+.97*a.male)*cheek+1.72*hollow)+angle*(3.32+2.63*a.male+.54*a.jaw))
    // Give the chin its own forward plane, then round it underneath.
    // The last ring also anchors the throat and follows the same sweep.
    const chin=smooth(z,.022,.063)*smooth(h,.064,.088)
    v.y-=chin*(.0047+.00094*a.chin)
    v.z+=chin*((.0041+.0014*a.chin)*bell(x,0,.029)*bell(h,.077,.01)-.0018)
  }
  for(let j=face.start;j<end;j++){
    const p=index[j]
    q[j*3]=p.x;q[j*3+1]=p.y;q[j*3+2]=p.z
  }
}

// Ease and re-roll the eyelids around the fitted globes. Carry the
// same curvature through the added margin and every blink endpoint.
function eyes(m,h,a,skull){
  const delta=new Map(m.blink.map(move=>[move[0],move]))
  const q=m.xyz,white=[1-20/m.atlas.total,.5]
  const ink=color('#251820'),rim=a.skin.clone().lerp(color('#672e33'),.56)
  // Relax very tight lids and very wide openings toward the same
  // resting aperture. Preserve the full closure at the end of Blink.
  const edge=skull.start+78
  const gap=q[3*edge+1]-q[3*(edge+72)+1]
  const h0=(.0107+.00095*a.male+.00063*(a.eyeShape-.5))*a.height
  const ease=.087+T.MathUtils.clamp(.44*(1-h0/(gap*.91)),-.089,.085)
  for(const [i,d] of delta){
    if(i<skull.start||i>=skull.start+skull.count)continue
    for(let j=0;j<3;j++){
      q[3*i+j]+=ease*d[j+1]
      d[j+1]*=1-ease
    }
  }
  for(const s of sides){
    // Upper and lower lid strips have seven and six rows respectively.
    // Roll the edges inward to meet the eyeball, even at an oblique
    // angle. Every added point travels with its own source lash.
    const base=skull.start+(s>0?skull.count/2:0)
    for(const top of [true,false]){
      const edge=base+(top?72:144)
      for(let j=1;j<11;j++){
        const i=edge+j
        // Round the inner canthus back toward the corneal surface.
        // Carry the offset into the neighbouring folds as well.
        const inset=.0049*bell(j,2.05,1.16)
        for(let k=0;k<4;k++)q[3*(i-k*12)+2]-=inset*(1-k/4)
        if(top){
          // A flat portrait wing can fold back through the upper lid
          // when turned. Lay its root on the lid and curl the tip out.
          q[3*(i-12)+1]=.68*q[3*(i-24)+1]+.32*q[3*i+1]
          // Round the strip from the lash to the orbital crease.
          // At rest the inner lid cannot rise through its neighbour.
          const orbit=q[3*(i-72)+1]-q[3*i+1]
          const cap=sin(PI*j/11)
          for(let k=1;k<6;k++){
            const h=3*(i-12*k),t=k/6
            q[h+1]+=(q[3*i+1]+orbit*t-q[h+1])*.55
            q[h+2]+=(.00092+.0015*cap)*cap*sin(PI*t)
          }
          const dv=delta.get(i-12)
          if(dv)dv[2]=.68*(delta.get(i-24)?.[2]||0)+.32*(delta.get(i)?.[2]||0)
        }
      }
      const first=q.length/3
      for(let k=0;k<(top?3:2);k++)for(let j=0;j<12;j++){
        const col=s===(top?1:-1)?j:11-j,i=edge+col,p=3*i
        const wing=smooth(col,5,10),span=sin(PI*col/11)
        const flare=top&&k===2?(1.13-.81*a.male)*(.88*span+wing*(.8-.59*a.male)):0
        const x=q[p]+s*flare*wing*.00209
        const y=q[p+1]+flare*.00163
        const z=q[p+2]+(k===0?-.012:flare*.0017+.00019)
        const v=m.vertex(h,x,y,z,top&&k?ink:rim,k===0?.36:top?.49:.73)
        m.uv[v]=white
        const d=delta.get(i)
        if(d)m.blink.push([v,d[1],d[2],d[3]])
      }
      m.strip(first,12,top?3:2,false)
    }
  }
}

// Trace the five hailing scar placements on the rebuilt facial rings.
// A thin raised lip with a darker trough catches the deck lights from
// either side, without another material, decal texture or draw call.
function scars(m,h,a,face){
  if(a.scar==='none')return
  const q=m.xyz,s=a.scarSide,random=randomSequence(a.seed+1197)
  const at=(side,i)=>3*(face.start+(side>0?face.count/2:0)+i)
  const pale=a.skin.clone().lerp(color('#f3b6aa'),.61)
  const red=a.skin.clone().lerp(color('#802630'),.73)
  const tones=[red,pale,red,red]
  const cross=[-1,-.38,.4,1],tint=[.58,.67,.36,.64]
  function line(path,across){
    const start=q.length/3
    for(let j=0;j<path.length;j++){
      const [i,k,t]=path[j],u=j/(path.length-1)
      const dx=q[k]-q[i],dy=q[k+1]-q[i+1],dz=q[k+2]-q[i+2]
      const length=Math.hypot(dx,dy,dz)
      const width=.00148*sqrt(sin(PI*u))*(.84+.32*random())
      for(let d=0;d<4;d++){
        const b=across?d:3-d
        const v=t+width*cross[b]/length
        const lift=.00059+(b===1?.00033:0)
        m.vertex(h,q[i]+v*dx+(across?0:s*lift*.58),q[i+1]+v*dy,
          q[i+2]+v*dz+lift,tones[b],tint[b])
      }
    }
    m.strip(start,4,path.length,false)
  }
  if(a.scar==='nose'){
    const path=[]
    for(let j=-7;j<=8;j++){
      const t=.79+(j+7)*.138+random()*.17
      const i=at(j<0?-s:s,222+Math.floor(t)*21+abs(j))
      path.push([i,i+63,t%1])
    }
    line(s>0?path:path.reverse(),true)
    return
  }
  const path={
    brow:[[63,15],[84,14],[105,12.8],[126,11.7],[147,11.1],[168,10.4]],
    cheek:[[222,16.2],[243,14.5],[264,12.8],[285,12.3],[306,12],[327,11.7],
      [348,11.5],[369,11.1],[390,10.7],[488,.47]],
    jaw:[[348,16],[369,15],[390,14.1],[488,3.6],[499,2.9],[510,3.1],[542,15.3]],
    double:[[222,16.7],[243,15.4],[264,13.7],[285,12.9],[306,12.5],[327,11.8],[348,11.2]],
  }[a.scar]
  for(let j=0;j<(a.scar==='double'?2:1);j++){
    const points=path.map(([base,x])=>{
      const t=x+random()*.21-j*1.31
      const i=at(s,base+Math.floor(t))
      return [i,i+3,t%1]
    })
    line(s>0?points:points.reverse(),false)
  }
}

// Delicate colour changes confined to the front of the face. Include the
// duplicate lip loops so a smile doesn't leave a line at the island edge.
function expressionShading(m,a,face,skull){
  const age=smooth(a.age,.22,.95),beard=a.beard
  for(const part of [face,skull]){
    for(let i=0;i<part.count;i++){
      if(part===skull&&i%(part.count/2)>=266)continue
      const j=3*(part.start+i),x=abs(m.xyz[j])/a.width,y=m.xyz[j+1]/a.height
      if(m.xyz[j+2]<.038)continue
      const fold=bell(x,.025-.54*(y+.022),.0046)*bell(y,-.034,.018)
      const septum=bell(x,0,.0064)*bell(y,-.026-.002*a.male,.0051)
      const socket=bell(x,.039,.026)*bell(y,.036,.011)
      const furrow=bell(x,.012,.0036)*bell(y,.049,.014)
      let gain=1+2.76*septum+(.46-.12*age+.37*a.male)*socket-
        (.047+.29*age)*fold-.06*age*furrow
      if(beard==='stubble'||beard==='full'){
        const shadow=smooth(-y,.062,.074)+smooth(x,.034,.049)*smooth(-y+.54*x,.061,.081)
        const philtrum=bell(x,.016,.02)*bell(y,-.037,.005)
        gain*=1-(beard==='stubble'?.26:.45)*Math.min(1,shadow+philtrum)
      }
      for(let d=0;d<3;d++)m.rgb[j+d]*=gain
    }
  }
}

// Hair normally hides the widest intervals in the portrait's scalp.
// Split long exposed chords on shaved builds, preserving their original
// pigment, the forehead silhouette and both sides of the centre seam.
function crown(m,h,face,skull){
  const q=m.xyz,c=m.rgb,uv=m.uv,edges=new Map(),tint=new T.Color()
  const begin=face.start,end=skull.start+skull.count
  // Close the tiny polar slit that sits under the portrait hair. Duplicate
  // vertices still carry separate UVs on the way round to the nape.
  const back=skull.start+skull.count/2-98-46
  for(let side=0;side<2;side++){
    const front=begin+side*face.count/2,rear=back+side*skull.count/2
    for(let i=0;i<21;i++)q[3*(front+i)]=0
    for(let k=0;k<=8;k++)q[3*(rear-k*46)]=0
  }
  for(let j=0;j<=20;j++){
    const i=3*(back+j),k=i+3*skull.count/2
    q[i]=q[k]=0
    q[i+1]=q[k+1]=.5*(q[i+1]+q[k+1])
    q[i+2]=q[k+2]=.5*(q[i+2]+q[k+2])
  }
  const limit=.014**2,firstSplit=q.length/3
  const scalp=i=>(i>=begin&&i<end||i>=firstSplit)&&uv[i]
  const radius=i=>Math.hypot(q[3*i]/.092,(q[3*i+1]-.035)/.094,(q[3*i+2]+.009)/.102)
  function length(i,j){
    const u=3*i,v=3*j
    if(!scalp(i)||!scalp(j)||
       q[u+1]<.047||q[v+1]<.047||q[u+1]+q[v+1]<.112)return 0
    const d=(q[u]-q[v])**2+(q[u+1]-q[v+1])**2+(q[u+2]-q[v+2])**2
    // A long pole edge may still span more than 22 mm on a broad head
    // after the first split. Recheck new edges with a little more ease.
    return (i>=firstSplit||j>=firstSplit)&&d<.018**2?0:d
  }
  function midpoint(i,j){
    const key=Math.min(i,j)*65536+Math.max(i,j)
    if(edges.has(key))return edges.get(key)
    const u=3*i,v=3*j
    const x=(q[u]+q[v])*.5,y=(q[u+1]+q[v+1])*.5-.035,z=(q[u+2]+q[v+2])*.5+.009
    // Bow the midpoint onto the local skull arc. Keep the radius
    // differences from the underlying seed instead of imposing a sphere.
    const f=.5*(radius(i)+radius(j))/Math.hypot(x/.092,y/.094,z/.102)
    tint.setRGB(.5*(c[u]+c[v]),.5*(c[u+1]+c[v+1]),.5*(c[u+2]+c[v+2]))
    const k=m.vertex(h,x*f,.035+y*f,z*f-.009,tint)
    uv[k]=[(uv[i][0]+uv[j][0])*.5,(uv[i][1]+uv[j][1])*.5]
    edges.set(key,k)
    return k
  }
  const faces=m.faces
  m.faces=[]
  function triangle(a,b,c){
    const ab=length(a,b),bc=length(b,c),ca=length(c,a)
    if(Math.max(ab,bc,ca)<limit){m.faces.push(a,b,c);return}
    const [i,j,k]=ab>=bc&&ab>=ca?[a,b,c]:bc>=ca?[b,c,a]:[c,a,b]
    const p=midpoint(i,j)
    triangle(i,p,k)
    triangle(p,j,k)
  }
  for(let i=0;i<faces.length;i+=3)triangle(faces[i],faces[i+1],faces[i+2])
}

export function humanHead(r,parts){
  const {a:appearance,head:h,body:m}=r
  const a=features(appearance)
  const base=color(a.skin)
  const skull=parts.find(part=>part.name.startsWith('Ears,'))
  // The hailing sculpt groups one eye, both lip strips, a 9 by 46
  // temple return and a 7 by 14 ear per half. Take the perimeter itself
  // so identity sliders cannot tear a gap along the jaw.
  const face=parts.find(p=>p.name.startsWith('Face,'))
  const half=skull.count/2
  // Use the same linearized pigment as the painted face return. Taking
  // it from the atlas also accounts for the portrait's per-sex exposure.
  const tint=color(m.atlas.undertone[a.sex]).multiply(new T.Color().fromArray(m.rgb,3*face.start))
  const seams=[]
  const whiskers=parts.find(p=>p.name==='Facial hair')
  const before=whiskers&&a.beard!=='mustache'?m.xyz.slice(face.start*3,(face.start+face.count)*3):null
  for(const s of sides){
    const start=skull.start+(s===1?half:0)+half-98-9*46
    const front=face.start+(s>0?face.count/2:0)
    contours(m,a,s,front,start)
    const seam=[]
    for(let j=45;j>25;j-=4)seam.push(start+j)
    for(let j=25;j>=20;j--)seam.push(start+j)
    for(let k=1;k<=8;k++)seam.push(start+46*k+20)
    seams.push(seam)
    for(let k=0;k<9;k++)for(let j=0;j<46;j++){
      const i=start+46*k+j
      const edge=3*(start+j)
      const angle=k*PI/16,v=sin(angle)
      const y=m.xyz[edge+1]/skinScale
      const neck=smooth(-y,-18,75)
      const back=110*sqrt(Math.max(0,1-(Math.max(0,y-34)/96)**2))
      const z=-back+37*smooth(-y,-19,63)
      const width=abs(m.xyz[edge])/skinScale
      const at=3*i
      const rear=smooth(v,0,.55)
      const bank=width+rear*(89-21*smooth(-y,-4,56)-width)*smooth(-y,-8,13)
      if(k)m.xyz[at]=s*skinScale*cos(angle)*(bank+v*(.24*Math.max(0,85-bank)*smooth(bank,21,68)-10*neck))
      m.xyz[at+1]=skinScale*(y+neck*6*v+neck*2*sin(PI*v))
      m.xyz[at+2]=m.xyz[edge+2]*(1-v)+skinScale*z*v
      const gain=1-.09*neck-.05*v
      m.rgb[at]=tint.r*gain
      m.rgb[at+1]=tint.g*gain
      m.rgb[at+2]=tint.b*gain
      m.uv[i]=null
      if(j<=20){
        // Continue each row around the head. The texture feathers out
        // before the ear. Leave enough UV room for the grain at the nape.
        const edge=front+(j<9?20+21*j:j===9?215:j<19?242+21*(j-10):j===19?498:509)
        const [u,w]=m.uv[edge]
        const outer=((a.male?446:1327)+s*419)/m.atlas.total
        m.uv[i]=[u+(outer-u)*k/8,w]
        const shade=1-(.05+.056*neck)*v-.055*neck*smooth(v,0,.49)
        const shadeEar=smooth(v,0,.196)*smooth(-y,-42,3)*(.151*bell(v,.155,.142)+.11*bell(v,.33,.38))
        const warm=smooth(v,.02,.31)*smooth(-y,-46,-1)
        for(let d=0;d<3;d++)m.rgb[at+d]=m.rgb[edge*3+d]*shade*(1-shadeEar)*(1+(.057-d*.113)*warm)
      }
    }
    ears(m,h,a,s,start+9*46,tint)
  }
  polish(m,face,skull,a)
  if(whiskers)refitBeard(m,h,a,whiskers,face,before)
  expressionShading(m,a,face,skull)
  // The painted crease extends beyond both lip corners. Taper its
  // footprint into the cheek on both sides of each UV seam.
  const axis=a.male?446:1327,span=a.male?106:94,level=a.male?616:625
  for(let i=face.start;i<skull.start+skull.count;i++){
    const tex=m.uv[i]
    if(!tex)continue
    const dy=(1-tex[1])*887-level
    if(abs(dy)>39)continue
    const u=tex[0]*m.atlas.total-axis,v=abs(u)/span
    const tip=bell(v,1,.18)*bell(dy,0,13)
    tex[0]+=Math.sign(u)*tip*(v-.976)*span*.85/m.atlas.total
    tex[1]-=tip*dy*.58/887
    // Shade the curved top edge as it turns under the philtrum.
    const bow=bell(v,.19,.413)*bell(dy,-31,7)
    const gain=1+.57*bell(v,.976,.085)*bell(dy,0,6)-.19*bow
    for(let ch=0;ch<3;ch++)m.rgb[3*i+ch]*=gain
  }
  // Fold the frontal bone along the arc of the painted brow. Ease the
  // heavy inside corner up over the nose and leave a short hollow under it.
  const peak=1.07-.18*a.male+.2*sin(a.seed*.47),arch=.047+.003*cos(a.seed*.67)
  for(const side of [0,face.count/2])for(let col=0;col<19;col++){
    for(let row=4;row<=8;row++){
      const i=face.start+side+row*21+col
      const x=abs(m.xyz[3*i])/a.width,inner=bell(x,.019,.014)
      const crest=bell(x,.042,.017),outer=bell(x,.06,.01)
      const rise=inner*(a.male?.00317:.00338)+crest*(.00235-.0037*(a.brow-.5))-outer*.00122
      const knot=bell(row,6-.58*crest,.75)
      const browPeak=peak*bell(x,arch,.018)-.64*bell(x,.022,.014)
      m.xyz[3*i+1]+=.0042*browPeak*bell(row,5.71,1.54)-.0027*bell(x,.035,.035)*bell(row,6,1.29)
      m.xyz[3*i+1]+=rise*bell(row,6,1.81)
      // Ease the transition into the eye socket. Keep the highest
      // point of the brow above the crease, away from the nose.
      m.xyz[3*i+2]+=(.00028*crest+.00014*outer)*knot
        +(inner+.27*crest)*bell(row,6,.84)*(-.00116-.00262*a.male)
        +(crest+.53*inner)*bell(row,8,.86)*.00162
      m.uv[i][1]-=(inner*(a.male?4.7:7)+2.6*crest-2.7*outer)*bell(row,5.6,1.35)/887
      const grain=1.015+.039*cos(3.87*col)+.62*inner-.074*crest
      const bridge=bell(x,.010,.009)*bell(row,6,.72)
      m.xyz[3*i+2]-=.00123*bridge
      m.xyz[3*i+2]+=bell(x,.042,.021)*(.0011*bell(row,6.29,1.05)+.0018*bell(row,8,.78))
      for(let ch=0;ch<3;ch++)m.rgb[3*i+ch]*=1+(grain-1)*knot+.36*bridge
    }
  }
  for(let j=face.start;j<skull.start+skull.count;j++){
    const k=3*j,x=abs(m.xyz[k]),y=m.xyz[k+1]
    const notch=bell(y,-.062,.009)*bell(x,0,.025)
    const folds=bell(y,-.002,.007)*bell(x,.04,.019)
    const light=1+notch*.19+folds*(.19-.54*a.age)
    for(let i=k;i<k+3;i++)m.rgb[i]*=light
  }
  // Split texture coordinates at the hairline, keeping the coincident
  // positions in the normal weld. The neck uses the neutral skin tile.
  for(const seam of seams)for(let j=10;j<seam.length;j++){
    const k=3*seam[j]
    const id=m.vertex(h,m.xyz[k],m.xyz[k+1],m.xyz[k+2],tint)
    for(let c=0;c<3;c++)m.rgb[3*id+c]*=m.rgb[k+c]/m.rgb[3*face.start+c]
    seam[j]=id
  }
  const rim=seams[1].concat(seams[0].slice(1,-1).reverse())
  for(let j=0;j<rim.length;j++){
    const t=Math.min(j,rim.length-j)*2/rim.length
    const i=rim[j]
    m.uv[i]=[(m.atlas.w+22+372*t)/m.atlas.total,.57]
    // Match the lower face to the neutral grain in the throat.
    // Its temple return already carries the atlas exposure.
    const gain=1.315-.073*a.male-.17*bell(t,.561,.069)
    for(let d=0;d<3;d++)m.rgb[3*i+d]*=gain
  }
  r.jaw={rim,free:[],pigment:tint}
  if(a.hair==='bare')crown(m,h,face,skull)
  m.smoothSeams=[face.start,m.xyz.length/3]
  humanHair(m,h,a,parts,r.look?.cocktail,r.portrait)
  eyes(m,h,a,skull)
  scars(m,h,a,face)
  // The eyelid surround and the nose use separate strips. The brow
  // sculpt must move their common edge too, including its painted tint.
  function seam(to,from){
    for(let i=0;i<3;i++){
      m.xyz[3*to+i]=m.xyz[3*from+i]
      m.rgb[3*to+i]=m.rgb[3*from+i]
    }
    m.uv[to]=m.uv[from].slice()
  }
  // Per-column pixel centres of the portrait's two tapered brows.
  // Fold the UVs back over the forehead below the arch. This leaves
  // a natural strip of skin between the brow and the eyelid instead
  // of repeating the deep socket shadow painted on the source sheet.
  const browline=a.male?
    [263,268,268,291,324,330,329,327,322,320,315,310,302,298,293,276,269]:
    [270,270,277,295,331,335,333,331,327,325,320,312,304,300,303,292,279]
  const pigment=.48-.128*smooth(a.hairColor.g,.013,.39)
  const lid=[0,.323,.585,.701,.417,.164,.031]
  for(const side of [0,face.count/2]){
    const start=face.start+side
    const tone=3*(start+84) // Same linear skin exposure as the forehead.
    const axis=a.male?446:1327
    const edge=skull.start+(side?half:0)
    function sample(i,y,value,u,glaze=0){
      const ink=m.uv[i]
      ink[1]=1-y/887
      if(u!==undefined)ink[0]=(axis+(side?u:-u))/m.atlas.total
      for(let c=0;c<3;c++)m.rgb[3*i+c]=m.rgb[tone+c]*value*(1-glaze*(c===1?.25:c===2?.4:.125))
    }
    for(let col=0;col<17;col++){
      const center=bell(col,0,3.55)
      const end=smooth(col,12,17)
      const gap=1-.21*bell(col,8,4.8)
      const line=1-pigment*bell(col,8,5.4)
      sample(start+105+col,a.male?257:267,.973)
      sample(start+126+col,browline[col],line)
      sample(start+147+col,a.male?257:273,gap+.105*center)
      const u=col>13?172+25*(col-14):undefined
      sample(start+168+col,229+end*19,.53+.396*center+.432*end,u)
    }
    // Match the exposure on the five shared knots where this skin
    // swatch returns to the painted bridge of the nose.
    const bridge=a.male?
      side?[.89,.99,.45,.5,.492]:[.89,1.06,.65,.731,.593]:
      side?[.939,1,.687,.645,.576]:[.939,1.08,.795,.76,.649]
    for(let j=0;j<=4;j++){
      seam(start+189+j,start+168+j)
      const gain=smooth(j,1,3.6)
      sample(start+194+j,251,1-.483*gain)
      sample(start+199+j,270,bridge[j])
    }
    for(let j=0;j<6;j++)seam(start+204+j,start+183+j)
    for(let j=0;j<12;j++){
      seam(edge+j,start+172+j)
      const lip=smooth(j,8,11),inner=bell(j,0,1.15)
      const guard=.38*inner+.664*lip
      // Fade the lower orbit into the cheek. The upper lid is a soft
      // roll, darkest at the crease and the roots of the eyelashes.
      for(let n=8;n<12;n++){
        const i=edge+n*12+j
        const gain=1+.46*bell(j,5.5,4.4)*bell(n,9,1.7)
        for(let c=0;c<3;c++)m.rgb[3*i+c]*=gain
      }
      for(let n=1;n<=6;n++){
        const i=edge+n*12+j
        const dye=lid[n]
        const u=j===11?197:undefined
        const value=j===0?.513-.006*n:j===11?.862-.008*n:(dye+guard)*(1-inner*.14)
        sample(i,230+5*n+lip*4,value,u,(a.male?-.22:-.61)*bell(j,5.5,4)*bell(n,3,2.8))
      }
    }
  }
  // Centre the pupil between the actual corners of the opening. Follow
  // the same 23 mm globe tangent as GazeX, including both catchlights.
  for(const part of parts)if(part.name.startsWith('Sclera')){
    const axis=m.xyz[3*part.start],side=Math.sign(axis)
    const shift=.00084*side
    const rim=skull.start+(side>0?half:0)+72
    const neutral=.5*(m.xyz[rim*3]+m.xyz[3*(rim+11)])
    const offset=T.MathUtils.clamp(shift+neutral-axis,-.0023,.0023)
    for(let k=0;k<part.count;k++){
      const j=3*(part.start+k)
      const row=Math.floor(k/36)
      const dx=row>=16?offset:offset*(1-smooth(row,6.5,10))
      m.xyz[j+2]-=dx*(m.xyz[j]-axis+.5*dx)/.023
      m.xyz[j]+=dx
    }
  }
  const start=parts[0].start
  for(let j=start;j<m.xyz.length/3;j++){
    // Keep a short, rounded mandibular angle below the ear. Applying
    // the same field to duplicate rows and whisker roots lets the jaw
    // turn into the throat without leaving a straight diagonal wedge.
    const k=3*j,x=m.xyz[k],y=m.xyz[k+1],z=m.xyz[k+2]
    // Separate the angle below the earlobe from the rise at the mastoid.
    const side=smooth(abs(x),.018,.048)
    const arch=bell(y,-.057,.021)*bell(z,.008,.028)*side
    const hinge=bell(y,-.043,.019)*bell(z,-.021,.019)*side
    const temple=bell(y,.026,.038)*bell(z,.043,.034)*smooth(abs(x),.052,.075)
    const cheek=bell(y,-.005,.026)*smooth(abs(x),.046,.083)*bell(z,-.017,.067)
    m.xyz[k]=x*(.925-.047*arch-.055*hinge+.038*temple-.078*cheek*(1-.7*a.male))
    m.xyz[k+1]=y*.971-arch*(.0026+.001*a.male)+.0018*hinge
    m.xyz[k+2]=z*.937-.004*arch+.001*hinge
  }
  for(const delta of m.blink)if(delta[0]>=start){
    delta[1]*=.925
    delta[2]*=.971
    delta[3]*=.937
  }
}

// Retain the sculpted whisker tips but transplant each root to its new
// location on the jaw. Tufts are three-point strips along every ring.
function refitBeard(m,h,a,beard,face,before){
  const full=a.beard==='full',n=full?21:9,q=m.xyz
  const {w,total}=m.atlas
  function fibres(i,u,v,gain){
    m.uv[i]=[(w+936+368*u)/total,v]
    for(let d=0;d<3;d++)m.rgb[3*i+d]*=gain
  }
  for(let half=0;half<2;half++){
    const s=half?1:-1,start=beard.start+half*beard.count/2+85
    const offset=half*face.count/2
    const at=root=>3*(face.start+offset+root)
    // Wrap the last moustache locks around the commissures. Taper both
    // ends back to the skin so they don't float above the smiling cheek.
    for(let j=0;j<85;j++){
      const p=3*(start-85+j),col=j<55?j%11:1+Math.floor((j-55)/3)
      const tip=smooth(col,6,10),weight=j<55?Math.floor(j/11)/4:1
      q[p]+=s*tip*.0018*weight
      q[p+1]-=tip*weight*(full?.0032:.0014)
      q[p+2]-=tip*(.0027+.0022*weight)
      fibres(p/3,.09+.039*col+.053*weight,.16+.35*weight,1.87)
    }
    if(a.beard==='mustache')continue
    let i=start
    function jaw(row,col){
      const root=521+21*row+col,p=3*i++,t=3*(offset+root)
      const u=col/(n-1),turn=full?smooth(u,.46,.93):0
      const x=q[p]-before[t],y=q[p+1]-before[t+1],z=q[p+2]-before[t+2]
      // The final chin ring has every fourth point connected to the
      // throat. Root the intermediate tufts on those actual triangles.
      const k=row===4?col%4:0,j=at(root-k),v=k*.25
      const follow=d=>q[j+d]+(k?v*(q[j+12+d]-q[j+d]):0)
      q[p]=follow(0)+x+s*turn*(row?.0014:.0034)
      q[p+1]=follow(1)+y*(1-.65*turn)+.0047*u*u*(row/4)
      q[p+2]=follow(2)+z*(1-.61*turn)+.0012
      if(!row&&col<=10){
        // Start beneath the lower lip, crossing the sublabial crease
        // into the fuller centre of the beard. Keep the edges feathered.
        const rim=at(444+col),w=(full?.81:.58)-.13*bell(col,4.6,2.2)
        const drift=sin(2.83*col)*.00088
        q[p+1]+=w*(q[rim+1]-q[j+1])-y*.62+drift
        q[p+2]+=w*(q[rim+2]-q[j+2])-.0013
      }
      fibres(p/3,.08+.79*u-.008*row,.73-.13*row,row?1.8:2.12)
    }
    // Sweep across consecutive rings of the cheek. Moving between the
    // two jaw rows alone would cut through the convex side of the face.
    function cheek(top,col,tip=0){
      const p=3*i++,u=col/10
      const t=top?1.03-.94*smooth(u,.1,.95):1.58-.45*smooth(u,.26,1)-.41*bell(col,0,1)
      const j=at((t<1?488:499)+col),w=t%1
      const depth=top?.0025:.0045
      for(let d=0;d<3;d++)q[p+d]=q[j+d]+w*(q[j+33+d]-q[j+d])
      q[p]+=s*((depth+.00045*abs(tip))*(.59+.55*u)+.00083*tip)
      q[p+1]+=.0013*sin(col*2.7+s)+(tip?.00056*tip:0)
      q[p+2]+=(depth+.00058*abs(tip))*(1.15-.98*u)
      fibres(p/3,.475+.395*u,top?.96:.82,1.87)
    }
    for(let row=0;row<5;row++)for(let j=0;j<n;j++)jaw(row,j)
    for(let row=0;row<4;row++)for(let j=1;j<n;j++){
      jaw(row,j);jaw(row,j);jaw(row+1,j)
    }
    const side=i
    if(full){
      for(const top of [true,false])for(let col=0;col<=10;col++)cheek(top,col)
      // The cheek patch repeats the last eleven roots of the jaw strip.
      for(let j=10;j<n;j++)jaw(0,j)
      for(const top of [true,false]){
        for(let col=1;col<=10;col++){
          cheek(top,col,-1);cheek(top,col,1)
          if(top)cheek(false,col,-1)
          else jaw(0,10+col)
        }
      }
    }
    // Short tapered locks interrupt the straight border above the jaw.
    // Vary their tone with the same hair colour as the head.
    const random=randomSequence(a.seed+half*149)
    const hair=a.hairColor
    const fringe=(j,k,out)=>{
      const span=3*j,next=3*k
      for(let r=0;r<2;r++){
        const f=q.length/3,gain=.21+.23*random(),t=.18+.48*r+.16*random()
        const length=.0008+.0021*random()
        for(let z=0;z<3;z++){
          const tip=z===2,u=tip?t+.21*random():t+(z?1:-1)*.26
          const along=d=>q[span+d]+u*(q[next+d]-q[span+d])
          m.vertex(h,along(0)+s*(tip?.00014:.00084)*out,
            along(1)+(tip?length:-.002),along(2)+(tip?-.00068:.00092)*(1-out),
            hair,gain*(tip?.66:1))
        }
        if(s>0)m.faces.push(f,f+1,f+2)
        else m.faces.push(f,f+2,f+1)
      }
    }
    for(let j=0;j<(full?10:n-1);j++)fringe(start+j,start+j+1,0)
    if(full)for(let j=0;j<10;j++)fringe(side+j,side+j+1,j/10)
    // Close the underside and sideburn. The tips keep their irregular
    // silhouette when an officer turns away or lifts their head.
    const edge=[]
    for(let j=0;j<n;j++)edge.push(start+4*n+j)
    for(let j=3;j>=0;j--)edge.push(start+j*n+n-1)
    if(full)edge.push(side+21,side+10)
    const first=q.length/3
    for(const v of edge){
      const p=3*v,back=smooth(abs(q[p]),.015,.048)
      m.vertex(h,q[p]-s*.011*back,q[p+1]+.010,q[p+2]-.012,a.hairColor,.28)
    }
    for(let j=1;j<edge.length;j++){
      const lo=edge[j-1],hi=edge[j],k=first+j
      if(s>0)m.faces.push(lo,k-1,hi,hi,k-1,k)
      else m.faces.push(lo,hi,k-1,hi,k,k-1)
    }
  }
}
