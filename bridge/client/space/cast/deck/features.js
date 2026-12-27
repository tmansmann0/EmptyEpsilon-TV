// The two deck sculpts share the short acting vocabulary of distant
// crew. Work in head space before sizeHead scales every key together.
import {human,osari} from './relief.js'
import {finishPortrait} from './portrait.js'
import {color,mix} from './geometry.js'

const {floor,sin,cos,abs,exp,sign,PI}=Math
const bell=(x,w)=>exp(-x*x/(w*w))
const ramp=x=>x<=0?0:x>=1?1:x*x*(3-2*x)

// The subdivision cages cover a 240 mm square in front view. Their
// mirrored offsets move the edges of a patch and its UV copies together.
function sculpt(grid,x,y,z,p,weight=1){
  const u=100*abs(x),v=100*y+12
  if(z<=.008||u>=12||v>=24||v<0)return p
  const i=floor(u),j=floor(v),a=u-i,b=v-j,k=(13*j+i)*3
  const f=weight*ramp((z-.008)/.041)/16000
  for(let c=0;c<3;c++){
    const h=k+c
    const near=grid[h]+a*(grid[h+3]-grid[h])
    const far=grid[h+39]+a*(grid[h+42]-grid[h+39])
    p[c]+=f*(near+b*(far-near))*(c?1:sign(x))
  }
  return p
}

function glaze(m,eye,keys,sea,hue){
  const count=sea?28:36,rows=sea?13:16,first=eye.start,q=m.xyz,rgb=m.rgb
  const iris=color(hue),body=mix(iris,sea?'#b6fcdf':'#ffdfac',sea?.061:.052)
  const white=color(sea?'#aeebfb':'#ffefe5')
  const x=q[3*first],y=q[3*first+1],s=sign(x)
  for(let k=0;k<eye.count;k++){
    const row=floor(k/count),i=first+k,j=3*i,glint=row>=rows
    const dx=q[j]-x,dy=q[j+1]-y
    const t=(k%count)*2*PI/count
    if(glint){
      const strong=k-count*rows<(sea?9:24)
      q[j+2]+=sea?.00079:.00036
      if(sea)q[j+1]-=.00068
      if(!sea){
        const center=3*(first+rows*count+(strong?0:24))
        q[j]+=(q[j]-q[center])*.21
        q[j+1]+=(q[j+1]-q[center+1])*.20
      }
      const gain=strong?(sea?1.57:1.6):.97
      rgb[j]=gain*(sea?.75:1)
      rgb[j+1]=gain
      rgb[j+2]=gain*(sea?1.1:.96)
    }else{
      const light=sea?.73+.375*sin(t):.74+.38*sin(t)
      const rays=(1+.31*sin(t*9)+.18*cos(t*11))*light
      if(row<3){
        rgb[j]=.0038;rgb[j+1]=.0023;rgb[j+2]=.005
      }else if(row<=6){
        const gain=(sea?[.57,.99,.47,.044]:[.77,1.21,.52,.089])[row-3]*rays
        rgb[j]=body.r*gain;rgb[j+1]=body.g*gain;rgb[j+2]=body.b*gain
      }else if(row<=(sea?8:11)){
        const gain=(sea?[.25,.16]:[.155,.348,.392,.25,.112])[row-7]*light
        rgb[j]=white.r*gain;rgb[j+1]=white.g*gain;rgb[j+2]=white.b*gain
      }
      // Cover more of the cornea without shifting the limbus through
      // the side wall. Both species retain the inherited pupil shape.
      const f=sea?(row<3?.19:.079):.101
      const scale=f*(1-ramp((row-(sea?3:6))/(sea?4:6)))
      if(scale){
        q[j]+=dx*scale
        q[j+1]+=dy*scale
        q[j+2]-=scale*((dx*dx+dy*dy)/(sea?.029:.023)+(sea?.236*s*dx:0))
      }
    }
    // Tangent to the globe, fading into the unlit back of the socket.
    // The slanted Osari limbus follows the shear of the gill plates.
    const w=glint?1:1-ramp((row-(sea?5:7))/(sea?4:6))
    const R=sea?.029:.023,f=w*(sea?.0046:.00305)
    if(w>0){
      keys.GazeX.push([i,f,0,-f*(dx/R+(sea?.236*s:0))])
      keys.GazeY.push([i,0,.63*f,-.63*f*dy/R])
    }
  }
}

// Join the two live lip margins to a shallow inner arch. Its corners
// follow the smile, while the reflected light on the lower lip recedes
// with the jaw. Keep the colour break at the edge of the upper arch.
function aperture(r,start,cols,twin,keys,sea){
  const m=r.body,xyz=m.xyz,first=xyz.length/3
  const smile=new Map(keys.Smile.map(d=>[d[0],d]))
  const signed=i=>start+Math.abs(i)+(i>0?twin:0)
  const count=cols*2-1
  const dark=sea?'#121524':'#210e18',bounce=sea?'#3f4860':'#773738'
  const n=sea?'#8eb1bf':'#b3a297'
  const arch=[[-.001,-.002,bounce,-.009,.001],[-.0035,-.0007,dark,-.0062,0],
    [-.004,-.0004,dark,-.00165,-.0006],[-.0035,-.00025,n,-.00145,-.0001],[-.0015,.003,n,.001,0]]
  for(const [depth,h,tone,drop,step] of arch){
    const dye=color(tone)
    for(let k=1-cols;k<cols;k++){
      const i=signed(k),v=3*i,t=k/(cols-1),fall=1-t*t
      const s=smile.get(i)
      const j=m.vertex(r.head,xyz[v],xyz[v+1]+h*fall,xyz[v+2]+depth-.003*t*t,dye,(.83-.7*t*t)*(tone===n&&abs(k)%3===2?.91:1))
      m.uv[j]=[1-20/m.atlas.total,.5]
      if(s)keys.Smile.push([j,s[1],s[2],s[3]])
      keys.Signal.push([j,-.002*t*fall,drop*fall,step*fall])
    }
  }
  m.strip(first,count,arch.length,false)
}

export function deckPortrait(r,parts){
  const {a,body:m}=r,sea=a.species==='osari',male=a.sex==='male'
  const q=m.xyz,c=m.rgb,grid=sea?osari:human
  const eyes=parts.filter(part=>part.name.startsWith(sea?'Pearlescent iris':'Sclera'))
  const lips=parts.find(p=>p.name.startsWith(sea?'Cranium':'Ears,')).start+(sea?268:200)
  const mouthY=q[3*lips+1],span=abs(q[(lips+(sea?8:10))*3])
  const eyeX=.5*(q[3*eyes[1].start]-q[3*eyes[0].start]),eyeY=q[3*eyes[1].start+1]
  const offset=(sea?.17:.18)*sin(a.seed*1.813),mood=sea?.133+.11*cos(a.seed*4.173):.196+.056*cos(a.seed*4.173)
  const keys=m.faceKeys={Smile:[],Brow:[],GazeX:[],GazeY:[],Focus:[],Signal:[]}
  const p=[0,0,0],shut=[0,0,0]
  const lipCols=sea?9:11,twin=sea?680:778
  // Narrow central line, cooler under the bow, warm reflected colour
  // across the full lower lip. Match the duplicate seam on each side.
  for(const side of [0,twin]){
    for(let row=sea?-2:-4;row<=(sea?3:5);row++){
      for(let k=0;k<lipCols;k++){
        const i=lips+side+row*lipCols+k,t=k/(lipCols-1)
        const edge=sea?1-t*t*t:1-ramp((t-.42)/.56)
        const tone=sea?[.39,.96,1,1,.82,.28][row+2]:
          [0,.58,.94,1,1,1,.79,.89,.61,0][row+4]
        const pigment=tone*edge*(male?.22:sea?.72:.47)
        const line=row===0||row===1
        c[i*3]*=line?(sea?.69:1-.21*edge):1+pigment*.125
        c[i*3+1]*=1-pigment*(sea?.33:.54)
        c[i*3+2]*=1-pigment*(sea?.025:.35)
        if(!sea){
          const bow=bell(t-.24,.19),pad=bell(t-.31,.35)
          const lift=(row===-3?.00013:row===-2?.00022:0)*bow
          const shape=row===3?.00029*pad:0
          const centre=bell(t,.215)
          q[i*3+1]+=(lift-shape)*edge+(.00039+.00054*a.lips)*centre*bell(row-.5,1.4)*edge
          q[i*3+2]+=((.00027+.00021*pad)*tone+(line?.0013:0))*edge
          // Soften the central pinch where the two strips meet.
          const crease=k===10?0:bell(t-.79,.138)*bell(row-.5,2.03)
          // Blend the two folded, grazing normals back into the
          // cheek at the corners, leaving the meeting line live.
          if(k<10&&(line||k>5&&(row===-1||row===2))){
            const corner=ramp((t-.51)/.5),fold=line?.205:0
            const lip=lips+side+(row>0?3:-2)*lipCols+k
            const end=lips+side+10
            ;(m.markNormals??=[]).push([i,i,lip,end,(1-corner)*(1-fold),fold*(1-corner)])
          }
          const light=1+pad*(row===3?.17:row===-2?.091:0)+centre*(line?.59:.078*tone)+(male?.72:.58)*crease
          if(line)m.uv[i][1]+=(row?-.85:1.24)*edge/887
          c[i*3]*=light*(1+.072*pigment)
          c[i*3+1]*=light
          c[i*3+2]*=light*(1+.071*pigment)
        }
      }
    }
  }
  const blink=new Map(m.blink.map(d=>[d[0],d]))
  const graft=(x,y,z,p)=>{
    p[0]=x;p[1]=y;p[2]=z
    return sculpt(grid,x,y,z,p,sea?.54:.116)
  }
  for(let i=parts[0].start;i<q.length/3;i++){
    if(i===eyes[0].start||i===eyes[1].start){
      i+=eyes[0].count-1
      continue
    }
    const j=i*3,x=q[j],y=q[j+1],z=q[j+2]
    if(z<=.008||y>.12||abs(x)>.12)continue
    const d=blink.get(i)
    if(d){
      const open=sea?(male?.22:.023)+.133*(.5-a.eyeShape)+.064*(a.age-.5):.026
      graft(x+d[1],y+d[2],z+d[3],shut)
      graft(x-d[1]*open,y-d[2]*open,z-d[3]*open,p)
      for(let h=0;h<3;h++)d[h+1]=shut[h]-p[h]
    }else graft(x,y,z,p)
    q[j]=p[0];q[j+1]=p[1];q[j+2]=p[2]
    const ax=abs(x),s=sign(x),u=ax-eyeX,v=y-eyeY
    const faceSide=ramp((z-.022)/.052)
    if(!faceSide||y>.096||ax>.093)continue
    // Draw a smile back towards the cheekbone, lifting the cheek and
    // the lower edge of the lid. Keep both lip margins pressed together.
    const corner=bell(ax-span,.026)*bell(y-mouthY,.019)*ramp(ax/span)*faceSide
    const cheek=bell(u-.008,.023)*bell(v+.032,.028)*faceSide
    const lid=bell(v+.008,.012)*bell(u,.021)*faceSide
    const pull=1+offset*s*ramp(ax/.03)
    const dx=s*((sea?.00325:.00387)*corner+.00068*cheek)*pull
    const dy=(sea?.00785*corner+.0031*cheek+.00105*lid:.0063*corner+.00256*cheek+.00164*lid)*pull
    const dz=(-.00277*corner+.00168*cheek)*pull
    if(dy>.000012){
      keys.Smile.push([i,dx,dy,dz])
      q[j]+=mood*dx;q[j+1]+=mood*dy;q[j+2]+=mood*dz
    }
    // A relaxed arch lifts just beside the bridge, then tips down
    // over the temple. Leave the iris and lid margins stationary.
    const forehead=bell(v-.023,.018)*faceSide*ramp((v-.002)/.016)
    if(sea)q[j+1]+=forehead*((male?.0067:.0045)*bell(ax-.018,.021)-.0022*bell(u-.016,.022))
    const brow=bell(u+.008,.032)*forehead
    if(brow>.002){
      const amount=brow*(1+offset*s*ramp(ax/.017))*(sea?1:.8)
      keys.Brow.push([i,s*.0012*amount,.0094*amount,-.0022*amount])
      q[j+1]+=.0055*brow*offset*s*ramp(ax/.017)
    }
    // Blink displacement already contains the swept volume of each
    // eyelid and its lash. Follow it to narrow or widen the opening.
    const lidGain=d?(.31+.05*ramp((eyeY-y)/.009)):0
    const inward=bell(u+.014,.025)*forehead
    if(lidGain||inward>.001||lid>.003){
      keys.Focus.push([i,(d?.[1]??0)*lidGain-s*.0019*inward,
        (d?.[2]??0)*lidGain-.003*inward+.0008*lid,
        (d?.[3]??0)*lidGain+.0019*inward+.00062*lid])
    }
    // Articulate the actual split between upper and lower lip. Ease the
    // jaw back into the hinge, keeping hair, jaw paint and scars aligned.
    const local=i-lips-(i>=lips+twin-4*lipCols?twin:0)
    const lip=local>=(sea?-2:-4)*lipCols&&local<(sea?4:6)*lipCols
    const margin=lip?local>=lipCols:y<mouthY
    const dyM=y-mouthY,depth=ramp((z-.034)/.034)
    const f=ramp(1-ax/(span+.027))*depth
    if(dyM<.021&&f>.002){
      const arch=lip?1-((local+4*lipCols)%lipCols/(lipCols-1))**2:
        Math.max(0,1-(ax/span)**2)*depth
      const hinge=ramp(-dyM/.026),chasm=arch*bell(dyM,.015)
      const open=margin?-.0099*chasm-.0063*f*hinge:.0017*chasm
      keys.Signal.push([i,-.002*x/span*chasm,open,-.0023*hinge*f+.00074*chasm])
    }
    const upper=bell(u,.024)*bell(v-.008,.014)*faceSide
    const bridge=bell(ax,.014)*bell(v-.021,.017)*faceSide
    const socket=bell(u,.026)*bell(v,.022)*faceSide
    const flush=bell(u-.015,.026)*bell(v+.034,.024)*faceSide
    const shine=sea?1+.30*upper+.24*socket+.091*cheek+.53*bridge:1+.16*upper+.23*socket+.085*cheek+.56*bridge
    c[j]*=shine*(1+flush*.122)
    c[j+1]*=shine*(1-flush*(male?.02:.089))
    c[j+2]*=shine*(1-flush*(male?.016:.054))
  }
  for(const eye of eyes){
    for(let i=eye.start;i<eye.start+eye.count;i++){
      const j=3*i
      graft(q[j],q[j+1],q[j+2],p)
      for(let h=0;h<3;h++)q[j+h]=p[h]
    }
    glaze(m,eye,keys,sea,a.eyes)
  }
  if(sea){
    // Drive the folds from the cheek and brow. At their mobile edges
    // the blink arc owns the motion, even during a grin or a frown.
    for(const track of [keys.Smile,keys.Brow])for(const d of track){
      const k=d[0]-lips+268
      if(k<0||k>=twin*2||k%twin>=72)continue
      const layer=floor((k%twin)%36/9)
      const f=[0,.13,.56,1][layer]
      for(let c=1;c<=3;c++)d[c]*=f
    }
  }
  if(r.portrait)finishPortrait(r,parts,eyes,lips,sculpt)
  if(sea){
    // The smiling cheek moves the lower rim farther than the upper
    // one. Seat the blink after both sculpts on a single closing arc.
    for(const side of [0,twin])for(let k=1;k<8;k++){
      const upper=lips-268+side+k,lower=upper+36
      const a=blink.get(upper),b=blink.get(lower)
      for(let j=0;j<3;j++)b[1+j]=q[3*upper+j]+a[1+j]-q[3*lower+j]
      b[2]+=.00013
    }
  }
  aperture(r,lips,lipCols,twin,keys,sea)
}
