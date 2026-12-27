import {MathUtils,Quaternion,Vector3} from 'three'
import {color,tau} from './geometry.js'
import {yokeCount} from './yoke.js'

const row=yokeCount+1
// Each pair traces the edge of the cut, starting above the clavicle and
// advancing around the front of the shoulder, the axilla and the scapula.
const rim=[
  [16,0],[16,1],[16,2],[15,2],[14,2],[13,2],[12,2],[12,1],
  [12,0],[12,-1],[12,-2],[13,-2],[14,-2],[15,-2],[16,-2],[16,-1]
]

export function cutSockets(r,first,panel){
  r.armholes=first
  // Leave the underlying grid addresses intact for pinned neckline trim.
  const {faces}=r.body
  function inside(i){
    const t=i-first
    return t>=12*row&&t<17*row&&Math.abs(t%row%16-8)<=2
  }
  let dst=panel
  for(let i=panel;i<faces.length;i+=3){
    if(inside(faces[i])&&inside(faces[i+1])&&inside(faces[i+2]))continue
    faces[dst++]=faces[i]
    faces[dst++]=faces[i+1]
    faces[dst++]=faces[i+2]
  }
  faces.length=dst
}

// Join different tessellations without T-junctions. The opposite arm
// uses the same cross sections with reversed winding.
export function bridge(faces,a,b,s){
  let i=0,j=0
  const n=a.length,m=b.length
  while(i<n||j<m){
    const x=a[i%n],z=b[j%m]
    const y=(i+1)*m<=(j+1)*n?a[++i%n]:b[++j%m]
    if(s>0)faces.push(x,y,z)
    else faces.push(z,y,x)
  }
}

const curve=(a,b,c,d,t)=>{
  const u=1-t
  return u*u*u*a+3*t*u*(u*b+t*c)+t*t*t*d
}

export function joinShoulders(r){
  const {body:m,chest,joint,armholes:first}=r
  const {xyz,rgb,atlas:{w:atlas,total}}=m
  const bare=r.look.skirt
  const fabric=!bare,coat=fabric&&!['tee','casual'].includes(r.look.id)
  const dye=color(fabric?r.look.cloth:r.look.skin)
  for(const arm of r.arms){
    const {upper,cap,label,side:s,w,rim:start}=arm
    // Author in chest space for smooth normals from neck to upper arm.
    // Both children rotate about the arm pivot. The clavicle lifts early,
    // while the last ring of the deltoid follows the humerus precisely.
    const {x,y}=upper.position,rx=coat?(r.look.id==='jacket'?.075:.068):fabric?.071:.057,rz=rx+.004
    const compress=r.look.id==='jacket'?.022:.017
    // The upper sleeve can untwist independently of the forearm.
    // Ease back to the elbow frame before the crease begins.
    const biceps=arm.biceps=joint(upper,'Biceps'+label)
    // A raised arm can rotate 160 degrees between elbow and socket.
    // Two intermediate frames keep each skin blend within 60 degrees.
    const twist=arm.twist=[joint(upper,'HumerusLow'+label),joint(upper,'HumerusHigh'+label)]
    const frames=[arm.clothFold??upper,...twist,biceps]
    for(let i=arm.firstSoft;i<start+13;i++){
      const h=-xyz[3*i+1]
      if(bare){
        // Continue the roll of the shoulder into a slightly narrower arm.
        const t=MathUtils.smoothstep(h,.112,.19)
        const taper=.954+.046*t
        xyz[3*i]*=taper
        xyz[3*i+2]=.004+taper*(xyz[3*i+2]-.004)
      }
      if(fabric){
        const inner=Math.max(0,-s*xyz[3*i]/(w*rx))
        xyz[3*i]+=s*compress*w*inner*inner*(1-MathUtils.smoothstep(h,coat?.213:.181,.249))
      }
      if(h<.1121)m.joints[i*4]=biceps.slot
      else if(h<.245){
        const span=arm.clothFold?.222:.245
        const t=Math.max(0,(span-h)/(span-.112))*(frames.length-1),j=Math.floor(t)
        m.joints[i*4]=frames[j].slot
        m.blend.push([i,frames[j+1].slot,t-j])
      }
    }
    // Mirror the short diagonal across the left biceps. On overhead
    // reaches this avoids a long chord cutting across the turning rings.
    if(s>0){
      const first=arm.firstSoft-13
      // The last use of the seam point starts the strip to the next row.
      let face=m.faces.lastIndexOf(first)
      for(let k=first;k<start;k+=13)for(let j=0;j<12;j++,face+=6){
        const a=k+j
        m.faces[face+2]=a+14
        m.faces[face+3]=a
      }
    }
    arm.knit=fabric
    arm.shrug=r.look.skirt?(r.fit.female?.011:.015):.012
    arm.raise=!fabric&&!r.fit.osari?.28:.225
    const socket=joint(biceps,'Socket'+label,-x,-y)
    const deltoid=joint(cap,'Deltoid'+label,-x,-y)
    // The scapula lifts the shoulder seam and its trim. Give the skin
    // below the arm an additional roll around the side of the rib cage.
    arm.blade=joint(chest,'Scapula'+label)
    arm.axilla=joint(arm.blade,'Axilla'+label)
    arm.gills=r.fit.osari
    const from=rim.map(([k,j])=>first+k*row+16+s*(8-j))
    // A square cut only preserves the pattern addresses. Ease that
    // opening into an oval with the side of the ribcage tucked inside
    // the arm. Blend the neighbouring columns into the new profile.
    for(let k=12;k<=16;k++)for(const side of [-1,1]){
      const a=first+k*row+16+s*(8+side*2)
      const outer=Math.abs(x)-w*(.04+.006*(k-12))
      const bend=Math.sin((k-12)*Math.PI/4)
      const edge=outer-.008+.008*bend
      for(let d=3;d<=5;d++){
        const u=3*(a+side*s*(d-2))
        const f=(6-d)/4
        xyz[u]=s*(f*(edge-.006*(d-2))+(1-f)*Math.min(edge,Math.abs(xyz[u])))
        const slope=fabric&&side<0?.008:0
        xyz[u+1]+=f*((.017*(k-14)-.018+.004*side-slope)-xyz[u+1])
        xyz[u+2]-=side*.006*f
      }
    }
    const give=fabric?.011*w:0
    // Roll the side of the rib cage in beneath the arm. Allow room
    // for the extra thickness of a knitted sleeve at the armpit.
    const axilla=bare?.067:coat?.085:.082
    for(let k=6;k<=11;k++)for(let d=-3;d<=3;d++){
      const i=3*(first+k*row+16+s*8+d)
      const h=(bare?[0,.04,.19,.44,.7,.87]:[0,0,.025,.132,.346,.70])[k-6]
      const cross=(fabric&&s*d<0?[1,.953,.68,.363]:[1,.965,.76,.22])[Math.abs(d)]
      // The evening drape curves ahead of the sleeve. Keep the socket
      // tucked in, easing the forward edge out above the upper ribs.
      const satin=r.look.cocktail&&s*d<0
      const release=satin?[0,.014,.031,.043][-s*d]*MathUtils.smoothstep(13-k,1,5):0
      const limit=Math.abs(x)-w*axilla-.007+release+give
      xyz[i]-=s*h*cross*Math.max(0,Math.abs(xyz[i])-limit)
      if(fabric&&s*d===-3&&k>=9){
        const next=Math.abs(xyz[i+(12-k)*row*3])
        xyz[i]-=s*(k-8)*.21*Math.max(0,Math.abs(xyz[i])-next-.009)
      }
      if(bare&&k===11)xyz[i+1]-=.013*cross
    }
    if(fabric){
      // The inside of a cloth sleeve presses against the side of the
      // torso. Hollow only its contact patch, leaving the chest broad.
      for(let k=2;k<=11;k++)for(let d=-3;d<=3;d++){
        const i=3*(first+k*row+16+s*8+d)
        const room=[-.006,.012,.027,.034,.038,.040,.043,.050,.061,.075][k-2]
        const limit=Math.abs(x)-w*room+[0,.004,.012,.026][Math.abs(d)]
        xyz[i]-=s*Math.max(0,Math.abs(xyz[i])-limit)
      }
      // Ease the pressed area back into the fuller waist below it.
      for(let k=2;k<=8;k++)for(let d=-3;d<=3;d++){
        const i=3*(first+k*row+16+s*8+d)
        const t=(xyz[i+1]-xyz[i-3*row+1])/(xyz[i+3*row+1]-xyz[i-3*row+1])
        if(t>0&&t<1)xyz[i]+=.58*((1-t)*xyz[i-3*row]+t*xyz[i+3*row]-xyz[i])
      }
      arm.gusset=.008*MathUtils.smoothstep(w,.81,1.08)
    }
    for(let j=0;j<from.length;j++){
      const q=Math.cos(j*tau/16),f=Math.sin(j*tau/16),a=from[j]*3
      const hollow=Math.max(0,-q)
      xyz[a]=x-s*w*(.051+.012*q+.006*f*f+(axilla-.039)*hollow*hollow)
      xyz[a+1]=-.035+.040*q+.004*Math.max(0,q)**2-.002*f+.007*Math.sin(2*j*tau/16)**2*Math.max(0,1-(.7-q)**2*5)
      xyz[a+2]=.055*w*f-.002
      if(fabric){
        // The leading fold runs down into the chest. Follow the cloth
        // around the front of the armhole without hollowing the seam.
        xyz[a]+=s*(w*(.007*f*f+.002*hollow)+give*(.51+.49*hollow))
        xyz[a+1]-=.014*hollow
        xyz[a+2]+=f*(f>0?.016-.011*q:.009)
      }
      if(bare){
        // Carry the fold of the armpit down the side of the ribs.
        // The back edge begins slightly behind the more mobile front.
        xyz[a]+=s*w*(.006*f*f+.004*hollow)
        xyz[a+2]+=(.007*f+.001)*Math.max(q+.8,0)-.0025+(f<0?.0045*f:0)
        xyz[a+1]+=.002*Math.max(q,0)-.020*hollow-.004*hollow*hollow
        // Continue the leading fold onto the upper ribs and the
        // trailing fold onto the shoulder blade. The low rim follows
        // the arch between them, leaving room for the arm to swing.
        const front=Math.max(0,f)
        xyz[a+2]+=front*(.005-.008*q)+.006*front*hollow
        xyz[a]+=s*.004*hollow**2*front
        xyz[a+1]+=.004*hollow**2
        const rear=Math.max(0,-f)
        xyz[a]+=s*w*rear*(.007+.009*q)
        xyz[a+1]-=.002*Math.max(0,q)
        xyz[a+2]-=rear**1.6*(.016-.005*q)
      }
    }
    // At the broadest shoulder widths, keep the chest side of the
    // opening inside the first course of the sleeve, front and back.
    const broad=MathUtils.smoothstep(w,.86,1.04)
    for(let k=12;k<=15;k++)for(const side of [-1,1]){
      const a=first+k*row+16+s*(8+side*2)
      for(let j=1;j<=3;j++){
        const i=3*(a+side*s*j)
        const inset=.007*j+(side<0?(fabric?.004:.011):.002)
        const limit=Math.abs(xyz[3*a])-inset
        xyz[i]-=s*broad*Math.max(0,Math.abs(xyz[i])-limit)
        if(fabric&&side<0){
          // The front of a broad sleeve rolls forward of the opening.
          // Ease the supporting courses over it, away from the chest.
          const floor=xyz[3*a+2]+(j===1?.009:j===2?.014:.018)
          xyz[i+2]+=Math.max(0,floor-xyz[i+2])*(j===1?1:j===2?.61:.24)
        }
      }
    }
    // Ease the rear socket into the scapula. At the upper corner the
    // vertical spine of the pattern turns nearly perpendicular to the arm.
    // The posterior deltoid carries a little light across that turn.
    if(bare)for(let k=13;k<=16;k++){
      const v=first+k*row+16+10*s
      const inner=v+s
      const arc=(k===14||k===15)?.46:.34
      ;(m.markNormals??=[]).push([v,v,inner,v-row,.58,arc*.68],[inner,inner,inner+s,v,.55,.21])
    }
    // The front of the shoulder has long, narrow triangles
    // near the crease. Average the chest-side normals toward the sternum.
    if(fabric||bare&&(r.look.cocktail||r.look.id==='evening'&&!r.fit.osari&&s<0)){
      const marks=m.markNormals??=[]
      for(let k=fabric?11:12;k<=15;k++){
        const v=first+k*row+16+5*s
        if(fabric)marks.push([v+s,v+s,v,v+s-row,.48,.19])
        marks.push([v,v,v-s,v-row,.39,.34],[v-s,v-s,v-2*s,v-s-row,.54,.31])
      }
    }
    // Reduce the cap height and the front and rear bulges over a bare
    // arm. The final section tapers into the narrower biceps ring.
    const radius=bare?.05438:rx
    const depthIn=rz*((fabric?1.19:1.215)-(fabric?.163:.09)*broad)*w
    const depthOut=rz*((fabric?1.18:1.195)-(fabric?.116:.063)*broad)*w
    arm.seamStart=xyz.length/3
    let prev=from
    // Roll from scapula to deltoid and finally to the upper arm.
    // Distribute the bend across a wider arc near the collarbone.
    // The third value is the correction at the crest of the shoulder.
    const stations=!bare?[[.21,.39],[.41,.82],[.61,1.24],[.82,1.69]]:
      [[.163,.305,.078],[.309,.596,-.190],[.451,.902,-.041],
       [.58,1.18,.032],[.715,1.464,-.011],[.853,1.739,-.018]]
    for(const [t,base,crest=0] of stations){
      const next=from.map((a,j)=>{
        const q=Math.cos(j*tau/16),f=Math.sin(j*tau/16)
        const top=Math.max(0,q),under=Math.max(0,-q)
        let u=curve(xyz[3*a],x+s*w*(-.015-.002*q-(rx-.010)*under*under),x+s*rx*(bare?1.446:coat?1.44:1.52)*w*Math.max(q,-.62),x+s*(q*radius-.001)*w,t)
        let v=curve(xyz[3*a+1],xyz[3*a+1]-(bare?.008:.013)*top-(bare?.009:.006)*under,
          y+(bare?.012:.026)*top-(bare?.088:.068)*under-.002,y-.112,t)
        let z=curve(xyz[3*a+2],f*depthIn,f*depthOut+.003,f*(radius+.004)*w+.004,t)
        let light=1-.13*under+.04*top
        if(fabric){
          u+=s*give*under*(1-t)+s*w*compress*under*under*t
          // Roll the leading fold forward as it turns out over
          // the arm. Leave both the chest and cuff seams pinned.
          const lead=(1-t)*Math.max(0,f)*(under+.22)
          z+=lead*.32*t*(t-.48)
          u+=s*lead*(.36*t*(t-.45)+.004)
          v+=.005*top*Math.sin(Math.PI*t)
          z+=(.006+.004*Math.max(0,f))*w*f*Math.sin(Math.PI*t)
        }
        if(bare){
          const power=(r.fit.female?.82:1.09)*(1-.32*r.fit.build.weight)
          const bell=(cx,spread)=>Math.exp(-(((t-cx)/spread)**2))
          const arch=bell(.433,.248)*Math.sin(Math.PI*t)
          const belly=bell(.629,.206)*Math.sin(Math.PI*t)
          const hollow=bell(.18,.126)*Math.sin(Math.PI*t)
          // Flatten the outer clavicle, then roll over the shoulder.
          // Each head of the deltoid tapers to the same insertion.
          u+=s*w*power*(.004*belly*top+.001*arch-.002*under*belly)
          v+=power*(.009*arch*top+.004*belly-.005*hollow*f*f)
          z+=w*power*f*((f<0?.011:.008)*belly-.004*hollow+.004*arch)
          light+=power*(.048*belly-.094*hollow*f*f-.19*under)
          // The deltoid starts beneath the outer collarbone and wraps
          // the upper arm, its lateral head reaching farthest down.
          const slope=bell(.35,.182),roll=bell(.734,.166)
          const round=power*(r.fit.osari?1.17:1)
          u+=s*w*top*round*(.003*roll-.005*slope)
          v-=top*(.002*arch+.003*belly-.003*bell(.264,.153))
          z+=w*f*round*(.0016*roll-.0018*slope)
          light+=round*(.075*roll-.067*slope*f*f)
          const rear=Math.max(0,-f)
          const fall=Math.sin(Math.PI*t)
          v-=.007*top*fall
          z-=w*rear*rear*(.003*arch+.0005*belly+.007*slope)
          u+=s*w*top*(.003*fall+.002*roll)
          z+=w*f*f*Math.max(0,f)*(.005*arch-.006*belly)
          light+=.051*rear*arch+.176*under*(1-.52*t)
        }
        const weight=base+top*crest
        const inner=under>.65?arm.axilla:arm.blade
        const k=m.vertex(weight<1?inner:deltoid,u,v,z,dye,light*(fabric?1.41:1.18))
        m.uv[k]=fabric?[(atlas+640+142*s-72*f*s)/total,.94-.19*t+.057*q]:[(atlas+202+144*s-36*f*s)/total,.78-.47*t+.037*q]
        m.blend.push([k,weight<1?deltoid.slot:socket.slot,weight%1])
        return k
      })
      bridge(m.faces,prev,next,s)
      prev=next
    }
    const end=[]
    for(let j=0;j<12;j++){
      const a=start+(18+s*(3-j))%12
      const k=m.vertex(socket,x+xyz[3*a],y+xyz[3*a+1],xyz[3*a+2],dye)
      for(let l=0;l<3;l++)rgb[3*k+l]=rgb[3*a+l]
      m.uv[k]=m.uv[a]
      m.panelSeams.push([a,k])
      end.push(k)
    }
    bridge(m.faces,prev,end,s)
    arm.seamEnd=xyz.length/3
  }
}

const forward=new Vector3(),out=new Vector3()
const pose=new Quaternion(),axis=new Quaternion()
const quarter=Math.SQRT1_2

// At the shoulder the top of the arm faces the collarbone. Transport
// that frame from the horizontal across a forward lift or an overhead
// reach. An elbow may still roll independently further down the arm.
export function rotateShoulder(a){
  const {upper,cap,biceps,side:s}=a,q=upper.quaternion
  forward.set(0,-1,0).applyQuaternion(q)
  out.set(s,0,0)
  pose.setFromUnitVectors(out,forward).multiply(axis.set(0,0,s*quarter,quarter))
  biceps.quaternion.copy(q).invert().multiply(pose)
  const draw=MathUtils.smoothstep(forward.z,.38,.92)
  const high=MathUtils.smoothstep(forward.y,.41,.84)
  // Rotate the uncovered deltoid a little farther on an overhead clap
  // to spread its bend across both sides of the shoulder.
  const shrug=a.shrug?MathUtils.smoothstep(forward.y,-.50,.67):0
  // A side lift shortens the upper edge of the deltoid. Raise the
  // biceps with it, easing the correction out on a forward reach.
  const lift=a.blade?shrug*(1-draw):0
  const overhead=lift?lift*MathUtils.smoothstep(forward.y,.62,.95):0
  // Tilt back and rotate upward as the upper arm rises. Both frames
  // return to their bind pose when the arm drops. Neither changes IK.
  const glide=a.blade?.32*shrug+.39*high+.29*overhead:0
  if(a.blade){
    a.blade.rotation.set(-.09*glide,s*.043*glide,s*.283*glide)
    a.blade.position.set(-s*.009*glide,.009*glide,.001*glide)
    a.blade.scale.y=1+.236*glide
    const cx=upper.position.x-s*.060*a.w,cy=-.086
    a.axilla.rotation.z=s*.61*glide
    a.axilla.position.set(cx+s*.008*glide,cy+.004*glide,0)
    out.set(cx,cy,0).applyQuaternion(a.axilla.quaternion)
    a.axilla.position.sub(out)
  }
  cap.quaternion.identity().slerp(pose,.225+.27*draw+a.raise*high+.23*shrug*(1-high)*(1-draw)+.079*lift-.029*overhead)
  const reach=draw*(1-MathUtils.smoothstep(s*forward.x,0,.40))
  const broad=MathUtils.smoothstep(a.w,.82,1.08)
  const stretch=draw*(.5+.5*broad)
  // In a forward reach the upper arm turns inward. Roll the deltoid
  // around the rib cage and keep volume along its front, rather than
  // extending the end of the clavicle straight out to the side.
  const around=a.blade&&!a.knit?reach*(1-high):0
  const squeeze=1-(a.knit?.155:.088)*reach
  biceps.scale.set(squeeze,1,squeeze)
  // Restore the width lost when skinning around a raised shoulder.
  const size=1-.115*draw-.16*high-.065*lift+.15*glide-(a.knit?.081:.025)*reach
  cap.scale.set(size+.218*glide,size-.04*glide,size)
  cap.position.copy(upper.position)
  cap.position.y+=.0145*(1+forward.y)+.003*draw
  // Lift the outer end of the collarbone. An Osari's raised arm
  // sweeps slightly forward and outward to clear the gill tips.
  const fins=a.gills?overhead:0
  if(shrug)cap.position.y+=a.shrug*shrug+.008*lift+.006*overhead+.019*glide
  cap.position.x+=s*(.013*draw-.006*high+.006*reach+.002*lift-.011*overhead+.009*fins)
  cap.position.z+=(a.blade?.011:.016)*draw+.004*high+.008*fins
  // Under a cross-body reach the deltoid rolls clear of the ribs.
  // The skeletal wrist, trigger and grip stay on their IK targets.
  const offset=(.025+.009*broad)*stretch-.012*around+.015*overhead+.017*fins+(a.gusset||0)*(1-shrug)*(1-draw)
  const depth=(a.blade?.041:.011)*stretch-.013*around+.024*fins
  biceps.position.set(s*offset,.011*lift+.008*overhead+.018*glide,depth)
    .applyQuaternion(axis.copy(q).invert())
  cap.position.x+=s*((.012+.008*broad)*stretch-.024*around)
  cap.position.y-=.0065*around
  cap.scale.z+=.084*around
  cap.position.z+=.003*stretch
  for(let j=0;j<a.twist.length;j++){
    const t=(j+1)/(a.twist.length+1),bone=a.twist[j]
    bone.quaternion.identity().slerp(biceps.quaternion,t)
    bone.position.copy(biceps.position).multiplyScalar(t+glide*.48*t*(1-t))
    const scale=1-(1-squeeze)*t
    bone.scale.set(scale,1,scale)
  }
}
