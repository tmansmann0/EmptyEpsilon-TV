// Optional treatments for adult deck crew. Sculpt in head space, after
// likeness and expression keys, before mounting the neck and mouth.
import {dawn,dusk,dawnMale,duskMale} from './portrait-offsets.js'
import {color,mix} from './geometry.js'

const {abs,sin,cos,exp,sign,PI}=Math
const bell=(x,width)=>exp(-x*x/(width*width))
const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x)

// A fin is a closed ten-point section. Keep the root and the pendent
// strands at the neck fixed. Work before the fairing adds its half rows.
export function crestProfile(m,a,base,count,look){
  if(look!=='dawn'&&look!=='dusk')return
  const warm=look==='dawn',q=m.xyz,c=m.rgb
  const center=q[3*(base+5)],side=abs(center)>.013?sign(center):0
  const lift=(a.hair==='bare'||a.hair==='curled')?.52:1
  const direction=sin(a.seed*1.917)
  const wind=.73*sign(direction)+.27*direction
  for(let k=1;k<count;k++){
    const t=k/(count-1),arch=sin(t*PI),tip=ease(t)
    for(let j=0;j<10;j++){
      const i=3*(base+10*k+j),v=ease((q[i+1]-.055)/.081)*lift
      const spine=j===5,edge=j===1||j===7
      const rib=spine?1:edge?.5:0
      q[i]+=v*((warm?.039:.006)*side*arch+(warm?.013:.034)*wind*t*t)
      q[i+1]+=v*((warm?.032:.024)*tip+(warm?.011:.022)*arch+.006*arch*rib)
      q[i+2]+=v*((warm?.018:.008)*arch-(warm?.009:.052)*t*t)
      const tint=v*tip*(spine?.77:edge?.39:.10)
      const gain=1+v*arch*(spine?.6:edge?.27:-.19)
      c[i]=c[i]*gain+tint*a.pearl.r*(warm?1.13:.29)
      c[i+1]=c[i+1]*gain+tint*a.pearl.g*(warm?.76:.93)
      c[i+2]=c[i+2]*gain+tint*a.pearl.b*(warm?.47:1.27)
    }
  }
}

// Reuse the points of the upper lid. A few tapered lashes separate at
// the outer edge and close on the same arc as the underlying margin.
function lashes(r,start,sea,warm,maps){
  const m=r.body,q=m.xyz,n=sea?9:12,stride=sea?680:778
  const ink=color(sea?'#100e26':'#211318')
  const margin=sea?0:72
  const l=sea?warm?.61:.83:warm?.35:.62
  for(const s of [-1,1]){
    const edge=start+(s>0?stride:0)+margin
    function point(i,x,y,z){
      const j=3*i
      const v=m.vertex(r.head,q[j]+s*x,q[j+1]+y,q[j+2]+z,ink)
      m.uv[v]=[1-20/m.atlas.total,.5]
      for(const [track,map] of maps){
        const d=map.get(i)
        if(d)track.push([v,d[1],d[2],d[3]])
      }
      return v
    }
    const first=q.length/3
    for(let j=2;j<n;j++){
      const t=(j-2)/(n-3),curved=t*t
      const h=.00028+.0021*l*sin(PI*t*.81)
      const dx=curved*(.00025+.0038*l*t)
      const a=point(edge+j,0,-.00007,.00038)
      const b=point(edge+j,dx,h+.0016*l*curved,.00072+.0011*l*t)
      if(j>2){
        const j0=a-2
        if(s>0)m.faces.push(j0,a,b,j0,b,j0+1)
        else m.faces.push(j0,b,a,j0,j0+1,b)
      }
    }
    for(let k=0;k<3;k++){
      const j=n-2-k,b=first+2*(j-2)+1
      const tip=point(edge+j,l*(.0064-.00145*k),l*(.0051-.00044*k),l*.0035)
      if(s>0)m.faces.push(b-2,b,tip)
      else m.faces.push(b-2,tip,b)
    }
  }
}

function bow(m,lips,sea,warm,male){
  const q=m.xyz,c=m.rgb,count=sea?9:11,half=sea?680:778
  const height=sea?[0,.89,.58,.58,1,0]:[.22,.97,.8,.5,.5,.86,1,.2]
  const paint=(male?.10:sea?1:.47)*(warm?.90:1.06)
  for(const off of [0,half])for(let row=sea?-2:-3;row<=(sea?3:4);row++){
    const lower=row>1,line=row===0||row===1
    for(let k=0;k<count-1;k++){
      const i=3*(lips+off+row*count+k)
      const t=k/(count-1),w=1-t*t
      const volume=height[row+(sea?2:3)]*w
      const sheen=(row===(sea?2:3)?1:row===-2?.31:0)*bell(t-.24,.21)
      q[i+1]+=.00115*volume*(line?0:lower?-.69:.6+.86*bell(t-.23,.18))
      q[i+2]+=.00075*volume*(male?.60:1)
      const dye=volume*paint,light=1+(lower?.16:-.08)*dye+(line?-.18:0)*w+sheen*(male?.08:.26)
      c[i]*=light*(1+dye*(sea?.36:.19))
      c[i+1]*=light*(1-dye*(warm?.43:.57))
      c[i+2]*=light*(1+dye*(warm?-.25:.17))
    }
  }
}

// The lower lip and the cheek return meet along an edge with the same
// pigment and expression deltas. Share the indices for continuous shading.
function joinCorners(m,face){
  const a=face.start+465,b=a+face.count/2
  for(let k=0;k<m.faces.length;k++){
    const i=m.faces[k]
    if(i===a||i===a+11||i===b||i===b+11)m.faces[k]+=34
  }
}

// Two rails trace the Osari supraorbital ridge and follow the lids.
function ridge(r,skull,warm,maps){
  const {a,body:m}=r,q=m.xyz
  const width=13
  const tint=mix(a.skin,warm?'#fff0c7':'#95f8ff',.68)
  const count=10,stride=2
  for(const side of [0,1]){
    const sign=side?1:-1
    const base=skull.start+680*side
    for(let j=0;j<count;j++){
      const t=j/(count-1)
      const root=base+152+j
      const curve=.04+.96*(1-t*t)**.54*(.12+.88*ease(t*6))
      const widthY= .00214*curve*(warm?.90:1)
      for(let k=-1;k<=1;k+=2){
        const i=root-width*k
        const f=k?Math.min(.91,widthY/Math.max(.0001,abs(q[i*3+1]-q[root*3+1]))):0
        const at=a=>q[3*root+a]*(1-f)+q[3*i+a]*f
        const grain=.96+.1*cos(j*1.34)
        const gain=(k<0?.81:1.9)*grain
        const v=m.vertex(r.head,at(0),at(1),at(2)+(k?.00051:.00085),tint,gain)
        m.uv[v]=[1-20/m.atlas.total,.5]
        for(const [track,map] of maps){
          const left=map.get(root),right=map.get(i)
          if(!left&&!right)continue
          const delta=n=>(left?.[n]||0)*(1-f)+(right?.[n]||0)*f
          track.push([v,delta(1),delta(2),delta(3)])
        }
        if(j&&k>=0){
          const prev=v-stride
          if(sign>0)m.faces.push(prev-1,v-1,v,prev-1,v,prev)
          else m.faces.push(prev-1,v,v-1,prev-1,prev,v)
        }
      }
    }
  }
}

export function finishPortrait(r,parts,eyes,lips,sculpt){
  const {a,body:m,portrait:look}=r
  if(look!=='dawn'&&look!=='dusk')return
  const warm=look==='dawn',sea=a.species==='osari',male=a.sex==='male'
  const q=m.xyz,c=m.rgb,grid=male?(warm?dawnMale:duskMale):(warm?dawn:dusk)
  const eyeX=.5*(q[3*eyes[1].start]-q[3*eyes[0].start]),eyeY=q[3*eyes[1].start+1]
  const sgn=sin(3.11*a.seed)<0?1:-1
  const blink=new Map(m.blink.map(d=>[d[0],d]))
  const smile=new Map(m.faceKeys.Smile.map(d=>[d[0],d]))
  const scale=.86
  const mouthY=q[3*lips+1]
  function shape(x,y,z,out){
    const ax=abs(x),s=sign(x),u=ax-eyeX,v=y-eyeY
    const skin=ease((z-.024)/.036),orbit=bell(u,.035)*bell(v,.020)*skin
    const turn=bell(ax-.038,.027)*bell(y+.076,.018)*skin
    if(sea){
      // Keep each seeded eye aperture. Differentiate the softer and
      // more angular cuts mostly below the socket and at the crest.
      const jaw=bell(ax-.049,.024)*bell(y+.066,.027)*skin
      const arch=bell(u-.010,.016)*bell(v-.027,.015)*skin
      const inner=bell(u+.017,.016)*bell(v-.025,.018)*skin
      const chin=bell(ax,.030)*bell(y+.068,.013)*skin
      const root=bell(ax,.012)*bell(v-.003,.035)*skin
      const cheek=bell(ax-.046,.028)*bell(y+.035,.025)*skin
      const tilt=warm?.002:sgn*s*.032
      out[0]=x+s*(u*orbit*.039+jaw*(warm?.0037:-.0021)
        +chin*(warm?.0017:-.0014)*ease(ax/.013)-turn*(warm?-.0007:.0019))
      out[1]=y+orbit*((warm?.038:.012)*v+(warm?-.016:.025)*u)+arch*((-.001)+tilt*.038)
        +inner*.0024*(warm?1:.84)+turn*(warm?-.0006:.0018)+chin*(warm?.0033:-.0015)
      out[2]=z+.00089*arch+chin*(male?.0006:.0027)+cheek*(warm?.0045:.0014)+root*(warm?-.0018:.0032)
      const nose=bell(ax,.015)*bell(v+.045,.017)*skin
      out[1]+=nose*(warm?.0032:-.0015)
      out[2]+=nose*(warm?-.0034:.0023)
      out[0]+=s*(cheek*(warm?.0024:-.0005)+nose*(warm?.003:-.0013)*ease(ax/.016))
      sculpt(grid,x*scale,y*scale,z,out,.39)
    }else{
      // Leave the painted expressions and the eyelid aperture intact.
      // Restrict the cage displacements to a fraction of the Osari scale.
      out[0]=x;out[1]=y;out[2]=z
      const brow=bell(u,.034)*bell(v-.025,.011)*skin
      out[1]+=brow*(.0017*ease((ax-.016)/.025)-.0013)
      out[1]+=orbit*(.021*u+.017*v)
      // A soft, short oval with a lifted tip, or a long, sculptural
      // profile. Use the eye line and mouth of this particular face.
      const tip=bell(ax,.018)*bell(v+.039,.016)*ease((z-.066)/.024)
      const ridge=bell(ax,.011)*bell(v+.017,.025)*skin
      const ramus=bell(ax-.048,.037)*bell(y-mouthY+.011,.029)*ease((z-.008)/.034)
      const chinPad=bell(ax,.036)*ease((mouthY-y-.008)/.022)*skin
      const side=bell(ax-.060,.026)*bell(y-mouthY-.037,.033)*skin
      const oval=ease(ax/.018)*chinPad
      if(male&&!warm){
        out[0]+=s*(.0042*ramus+.0031*oval)
        out[1]+=.0033*chinPad
        out[2]-=.002*tip+.002*chinPad
      }
      if(!male){
        out[0]+=s*(warm?-.001:.0019)*ramus
        out[1]+=warm?-.0012*chinPad:.0028*chinPad
      }
      out[0]+=s*(warm?side*.0027+ramus*(male?.0041:.003)-oval*.0003:
        -ramus*(male?.003:.0033)-oval*.0006+side*.00084)
      out[1]+=warm?.0031*tip+.0027*chinPad-.00087*ramus:
        -.0025*tip-.0037*chinPad+.00086*ramus+.0013*side
      out[2]+=warm?-.0032*tip-.0026*ridge-.0017*chinPad+.0011*side:
        .0037*tip+.0042*ridge+.0033*chinPad-.0011*ramus
      out[0]+=(x-out[0])*.5
      out[1]+=(y-out[1])*.43
      out[2]+=(z-out[2])*.63
      sculpt(grid,x,y,z,out,warm?.37:.31)
      out[0]+=s*(male?.0013:-.0019)*ramus
      out[0]+=s*(male?-.0017:-.0026)*side
      out[1]-=turn*(male?.0005:.001)
      out[2]+=warm?.0003*ramus:.0019*ramus
    }
  }
  const p=[0,0,0],closed=[0,0,0]
  for(let i=parts[0].start;i<q.length/3;i++){
    const j=3*i,x=q[j],y=q[j+1],z=q[j+2]
    if(z<=.008||y>.116||abs(x)>.123)continue
    const d=blink.get(i)
    if(d){
      const easeLid=sea?(warm?-.012:.013):warm?-.028:.014
      shape(x+d[1],y+d[2],z+d[3],closed)
      shape(x+easeLid*d[1],y+easeLid*d[2],z+easeLid*d[3],p)
      for(let k=0;k<3;k++)d[k+1]=closed[k]-p[k]
    }else shape(x,y,z,p)
    const smileDelta=smile.get(i)
    const bias=sgn*sign(x)*ease(abs(x)/.029)
    const rest=sea?warm?.178+.046*bias:.009+.042*bias:warm?.089+.044*bias:.031+.067*bias
    for(let k=0;k<3;k++)q[j+k]=p[k]+(smileDelta?rest*smileDelta[k+1]:0)
    if(i>=eyes[0].start&&i<eyes[1].start+eyes[1].count)continue
    const u=abs(x)-eyeX,v=y-eyeY
    const skin=ease((z-.024)/.043)
    const cheek=bell(u-.012,.029)*bell(v+.033,.019)*skin
    const shadow=bell(u-.011,.025)*bell(v+.064,.017)*skin
    const lid=bell(u,.025)*bell(v-.011,.011)*skin
    const shelf=bell(u,.028)*bell(v-.027,.014)*skin
    const chin=bell(x,.030)*bell(y+.067,.012)*skin
    // A cool beard shadow follows the jaw and upper lip on the
    // close-cropped cut. Feather the upper edge under the cheekbone.
    if(male&&!warm&&!sea&&z>.014){
      const edge=ease((z-.014)/.032)
      const cheekline=ease((-.048-y+.026*ease((abs(x)-.02)/.054))/.026)
      const lip=bell(y-mouthY,.009)*ease((.04-abs(x))/.02)
      const upper=bell(y-mouthY-.014,.008)*bell(x,.031)
      const beard=edge*(cheekline*(1-lip)+.43*upper)
      c[j]*=1-.263*beard
      c[j+1]*=1-.169*beard
      c[j+2]*=1-.071*beard
    }
    const shine=sea?1+cheek*.073-shadow*(warm?.027:.086)+shelf*.24+lid*.13+chin*(male?.12:.34):1+cheek*.024-shadow*.015+shelf*.097+lid*.06+chin*.055
    c[j]*=shine*(1+cheek*(warm?(sea?.29:.12):.04)+lid*(warm?.065:-.08))
    c[j+1]*=shine*(1-cheek*.039-lid*(warm?.08:.042))
    c[j+2]*=shine*(1+cheek*(warm?(sea?-.146:-.061):.034)+lid*(warm?.075:(sea?.77:.42)))
  }
  for(const eye of eyes){
    const n=sea?28:36,end=eye.start+n*7
    for(let i=eye.start+3*n;i<end;i++){
      const j=i*3,t=(i-eye.start)*2*PI/n
      const gain=sea?(1.09-.1*sin(t))*(1+.14*cos(13*t)):(1.35-.39*sin(t))*(1+.19*cos(13*t))
      c[j]*=gain;c[j+1]*=gain;c[j+2]*=gain
    }
  }
  const skull=parts.find(p=>p.name.startsWith(sea?'Cranium':'Ears,'))
  const face=parts.find(p=>p.name.startsWith('Face,'))
  const maps=[[m.faceKeys.Smile,smile]]
  for(const track of [m.faceKeys.Brow,m.faceKeys.Focus])maps.push([track,new Map(track.map(d=>[d[0],d]))])
  if(!sea)joinCorners(m,face)
  if(sea)ridge(r,skull,warm,maps)
  bow(m,lips,sea,warm,male)
  maps.push([m.blink,blink])
  if(!male)lashes(r,skull.start,sea,warm,maps)
}
