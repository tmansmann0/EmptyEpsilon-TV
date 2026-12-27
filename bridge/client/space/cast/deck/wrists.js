import {Vector3} from 'three'
import {mix} from './geometry.js'

// Shared surface from the lower sleeve through the wrist to the knuckles.
// Rest coordinates are those of the upper arm, including at the fingertips'
// attachment to the palm. This also keeps the normal field continuous.
export function palmCuff(arm,pattern,glove){
  const {A,B,w,side}=arm,{path,types}=pattern
  const end=-A-B
  const skin=types?.[0],dye=types?path[0][6]:glove
  const band=pattern.inset===4
  // The distal radius flares just ahead of the wrist crease. Keep the
  // profile oval all the way through to the base of the thumb. Narrow
  // frames still need enough room for both bones under the wristband.
  const size=.58+.42*w
  if(!types){
    // The rank tape turns with the cuff. Leave the first 30 mm for
    // the wrist bend so that the leather cannot fold across the palm.
    const edge=[.0375,.0405,.047,.049,.059,.061,.072,.075]
    for(let i=0;i<edge.length;i++)path[i][0]=end+edge[i]
  }else if(pattern.inset&&!band){
    // Preserve the layered shirt, jacket or Osari bracelet.
    for(let i=0;i<=pattern.inset;i++)path[i][0]=end+.0375+(path[i][0]-end)*.50
  }
  const radii=band?
    [[.041,.031,.0265],[.044,.032,.027],[.046,.035,.030],[.052,.035,.030],[.054,.032,.0275]]:
    [[pattern.inset?.0375:.049,.0315,.027]]
  for(let i=0;i<radii.length;i++){
    const [h,rx,rz]=radii[i]
    path[i][0]=end+h
    path[i][1]=rx*size
    path[i][2]=rz*size
  }
  // The back is gently arched. The little finger starts a little above
  // the others. The thumb and curled fingers move with their own joints.
  const rows=[
    [-.082,.038,.011,.002*side,.001],[-.068,.040,.0155,.002*side,.001],[-.056,.038,.018,0,.001],
    [-.043,.035,.019,.001*side,.001],[-.026,.0328*size,.0215*size,0,.0005],
    [-.012,.0312*size,.0227*size],[.002,.030*size,.0238*size],
    [.016,.030*size,.0247*size],[.030,.0307*size,.0255*size]]
  const fit=rows.map(([y,x,z,dx=0,dz=0])=>[end+y,x,z,dx,dz,.81,dye])
  path.unshift(...fit)
  types?.unshift(...Array(fit.length).fill(skin))
  pattern.inset+=fit.length
  arm.wristCuff=pattern.inset
}

const bareHand=r=>r.look&&(r.look.id!=='evening'||r.fit.osari)
const tendon=[0,.0006,.00125,.00125,.0011,.00085]
const wristLine=[1,.978,1.016,1.03,1,.966,.964,.985]

export function bindWrist(r,arm,start,n,faceStart){
  const {body:m,joint}=r,{lower,end,label,A,B,side}=arm
  arm.fingerBase=start
  arm.palmFaces=faceStart
  const bare=bareHand(r)
  const ulnarRise=[.0007,.0017,.0022,.0011]
  // Mirror the bias of the diagonal stitches. On the right forearm
  // the original strip direction made the long edges span two sectors.
  if(side<0)for(let k=arm.wristCuff;k<arm.wristCuff+3;k++)for(let j=0;j<n;j++){
    const a=start+k*(n+1)+j,face=faceStart+6*(k*n+j)
    m.faces[face+2]=a+n+2
    m.faces[face+3]=a
  }
  thumbBase(m,arm,faceStart,n)
  const forearm=arm.roll=joint(lower,'ForearmRoll'+label,0,A)
  const wrist=arm.wrist=joint(lower,'Wrist'+label,0,A)
  const palm=arm.palm=joint(end,'Palm'+label,0,A+B)
  const crease=arm.crease=joint(lower,'Carpus'+label)
  const radius=arm.radius=joint(lower,'Radius'+label,0,A)
  const rings=[[palm],[palm],[palm],[palm],[palm,crease,.28],
    [palm,crease,.645],[wrist,crease,.919],[wrist,crease,.544],[wrist,crease,.211]]
  // One rigid band around the distal forearm. The bracelet must
  // roll as one, even when the hand turns over a work surface.
  while(rings.length<=arm.wristCuff)rings.push([wrist])
  // Supply a rotation at each station. Linear interpolation of matrices
  // nearly a quarter turn apart collapses the middle of the forearm.
  arm.proximal=joint(lower,'Proximal radius'+label,0,A)
  rings.push([forearm],[arm.sleeve,radius,.96],[arm.proximal])
  for(let k=0;k<rings.length;k++)for(let j=0;j<=n;j++){
    const i=start+(n+1)*k+j
    const [bone,other,gain]=rings[k]
    m.joints[4*i]=bone.slot
    if(other)m.blend.push([i,other.slot,gain])
    // Slight hollows between the knuckles and either side of
    // the extensor tendons. Keep both edges of the UV seam together.
    if(bare&&k<=7){
      const col=Math.min(j,n-j),p=3*i
      let shade=k===0&&col<=2?.951:1
      if(col<=2&&k>0&&k<=5){
        const lift=tendon[k]
        m.xyz[p+2]+=lift*(col===1?-1.24:col===2?-.285:.53)
        if(col===1)m.xyz[p]*=.872
        shade=col===1?1.073:col===0?.943:.973
      }
      if(col===3)m.xyz[p]*=wristLine[k]
      if(k===5&&col>=2)shade=.864
      for(let c=0;c<3;c++)m.rgb[p+c]*=shade
    }
    // Let the small ulnar head rise behind the little finger.
    if(k>=5&&k<=8){
      const thumb=m.xyz[3*i]*side/(.031*arm.w)
      const ulnar=Math.max(0,-thumb)
      m.xyz[3*i]-=side*ulnarRise[k-5]*ulnar**3
      m.xyz[3*i+2]-=.001*ulnar**2
    }
    if(k>0&&k<4){
      const x=m.xyz[3*i]*side/.04
      m.xyz[3*i+1]+=(.011*Math.max(0,-x)+.003*x*x)*(k<3?.75:.35)
      m.xyz[3*i+2]+=.002*x*x
    }
  }
}

const offset=new Vector3()
// Pinky to index. The short outer fingers uncurl as they come under
// load, while the longer index closes around the edge of the case.
const resting=[-.092,-.039,.024,.077],braced=[.098,.021,-.016,-.067]
const fan=[-.151,-.036,.021,.095]
// Keep the first part of a small relaxed curl at the palm. As the
// grip closes, bend the next joint instead of folding a rigid finger
// through the palm. The pointing index has a separate curl.
function flex(base,tips,angle,hinge,x,spread,open,i,side,brace,loose){
  const bend=.51*Math.min(0,angle+.29)
  if(base){
    base.rotation.x=-bend-spread*(angle+.035)
    base.position.set(x,hinge,0).applyQuaternion(base.quaternion)
  }
  // Fan the pads from their own knuckles. The index and middle
  // fingers carry most of the weight, leaving the outer pair looser.
  const finger=(i-1.5)*side
  const relax=i===0?-.065:i===1?.028:i===2?.035:0
  tips.rotation.set(bend*1.26+spread*(open+relax)+brace*braced[i]+loose*resting[i],
    0,finger*spread*.222+(brace+.204*loose)*fan[i]*side,'ZXY')
  offset.set(.019*finger,-hinge-.029+.011*brace+spread*(i===0?.011:i===1?.002:0),.003)
  tips.position.copy(offset).applyQuaternion(tips.quaternion).negate().add(offset)
}

export function fitWrist(arm){
  const {roll,wrist,end,sleeve,radius,crease,A,B,side,opposition}=arm
  const grip=arm.fingers.rotation.x,hinge=A+B+.081
  // Positive extension opens the built-in distal curve. A 0.60
  // command produces a flat, outstretched hand for carrying a load.
  const u=Math.min(1,Math.max(0,(grip-.15)/.45)),spread=u*u*(3-2*u)
  // The lateral tilt of a supporting hand spreads its fingertips as
  // it braces the case. Leave the smaller walking rotations alone.
  const brace=Math.min(1,Math.max(0,(arm.fingers.rotation.z-.03)/.056))
  // Let a hanging hand soften, with the outer fingers curling first.
  // A firm grip or pointed index takes over entirely for equipment.
  const loose=Math.max(0,Math.min(1,-grip*8,(grip+.51)*5))*(1-brace)
  for(let i=0;i<4;i++){
    const {base,tips,open,point}=arm.flexors[i]
    flex(base,tips,point?grip+arm.index.rotation.x:grip,hinge,
      point?-arm.index.position.x:0,spread,open,i,side,brace,loose)
  }
  const tuck=Math.min(0,grip+.27)
  // Curl the thumb over the middle finger when pointing, or oppose
  // the parcel edge with the thumb pad when supporting a load.
  const point=Math.min(1,Math.max(0,(arm.index?.rotation.x??0)-.73))
  opposition.rotation.set(.142*tuck+.073*loose-.035*point-.452*spread+.204*brace,
    side*(.156*tuck-.74*point+.075*spread+.098*brace),side*(.314*brace-.05*spread+.114*loose))
  offset.set((.03+.006*spread)*side,-A-B-.042-.016*spread+.012*brace,.012)
  opposition.position.copy(offset).applyQuaternion(opposition.quaternion).negate().add(offset)
  // First distribute pronation up the radius. Then bisect the remaining
  // swing around the actual wrist and round the bend toward the palm.
  const q=end.quaternion,t=wrist.quaternion
  t.set(0,q.y,0,q.w).normalize()
  arm.proximal.quaternion.copy(sleeve.quaternion).slerp(t,.394)
  radius.quaternion.copy(sleeve.quaternion).slerp(t,.615)
  roll.quaternion.copy(sleeve.quaternion).slerp(t,.800)
  const bend=crease.quaternion.copy(t).slerp(q,.5)
  offset.set(0,-.011,0).applyQuaternion(q)
  offset.y+=.011
  crease.position.set(0,A+B,0).applyQuaternion(bend).add(end.position).add(offset)
}

// Cut four hexagonal openings into the palm edge. Each pair of adjacent
// digits shares a short web. The opening rotates in part with the grip,
// so the knuckles round over the bend and never separate from the palm.
export function knuckles(r,arm,dye){
  const {A,B,fingers,label,side:s,fingerBase:first}=arm
  const {body:m,joint}=r
  const hinge=A+B+.081
  const finger=joint(fingers,'Digits'+label,0,hinge)
  const midX=.0016*s
  const top=[],bottom=[],web=[]
  for(let j=0;j<=4;j++){
    const x=midX+.0187*(j-2)
    const t=(x-midX)*s/.0374
    const y=-hinge+.006*Math.max(0,-t)+.002*t*t
    const z=.0031*t*t
    const next=j===0||j===4?first+(j===0?3:9):
      m.vertex(finger,x,y-.0041,z+.0013,dye,.721)
    web.push(next)
    top.push(first+4+j)
    bottom.push(first+(14-j)%12)
    for(const i of [top[j],bottom[j],next]){
      if(i>=first+13)continue
      const edge=i===next
      m.xyz[3*i]=x*(edge?1.044:.98)
      m.xyz[3*i+1]=y-(edge?.002:.0001)
      m.xyz[3*i+2]=z+(edge?0:(i===top[j]?.012:-.0089)*(1-.184*t*t))
      m.blend.push([i,finger.slot,edge?.67:.4])
    }
  }
  // The panel's UV seam runs down the back of the middle knuckle.
  for(let j=0;j<3;j++)m.xyz[3*(first+12)+j]=m.xyz[3*first+j]
  m.blend.push([first+12,finger.slot,.4])
  // Crown the four metacarpal heads on the back, either side of the
  // stitched UV seam. Keep the palm edge between them slightly recessed.
  const pads=!r.look&&mix('#586982',r.second,.29)
  for(const j of [0,1,10,11]){
    const a=first+j,b=a+1,c=a+13,d=c+1
    const middle=k=>.25*(m.xyz[3*a+k]+m.xyz[3*b+k]+m.xyz[3*c+k]+m.xyz[3*d+k])
    if(pads){
      // Inset each reinforced knuckle into the glove. Its leading
      // edge follows the finger and the trailing edge stays on the hand.
      const rim=[a,b,d,c],firstPad=m.xyz.length/3
      const at=(p,k)=>m.xyz[3*p+k]*.72+middle(k)*.28
      for(let k=0;k<4;k++){
        const p=rim[k]
        const i=m.vertex(arm.palm,at(p,0),at(p,1),at(p,2)-.0023,pads,k<2?.66:.91)
        m.blend.push([i,finger.slot,k<2?.327:.054])
      }
      const hub=m.vertex(arm.palm,middle(0),middle(1),middle(2)-.005,pads,1.12)
      m.blend.push([hub,finger.slot,.18])
      for(let k=0;k<4;k++){
        const next=(k+1)%4,u=firstPad+k,v=firstPad+next
        const p=rim[k],q=rim[next]
        if(!k)m.faces.splice(arm.palmFaces+6*j,6,p,q,u,q,v,u)
        else m.faces.push(p,q,u,q,v,u)
        m.faces.push(u,v,hub)
      }
      continue
    }
    const i=bareHand(r)?m.vertex(arm.palm,middle(0),middle(1)-.0014,middle(2)-.00495,dye,1.151):
      m.vertex(arm.palm,middle(0),middle(1)-.0007,middle(2)-.0035,dye,1.056)
    m.blend.push([i,finger.slot,.16])
    m.faces.splice(arm.palmFaces+6*j,6,a,b,i,b,d,i)
    m.faces.push(d,c,i,c,a,i)
  }
  function opening(i){
    const j=s===1?i:3-i
    return [web[j+1],top[j+1],top[j],web[j],j===2?first+12:bottom[j],bottom[j+1]]
  }
  return {finger,opening,hinge}
}

// Replace two palm cells with the base of the thumb. The inside edge
// rounds into the pad, and the outer edge flows toward the wrist.
function thumbBase(m,arm,faceStart,n){
  const {side:s,A,B,fingerBase:start}=arm
  const column=s>0?7:4
  for(let k=3;k>=2;k--)m.faces.splice(faceStart+6*(n*k+column),6)
  const rim=[]
  for(const [k,j,x,y,z] of [
    [4,8,.029,-.027,.014],[4,7,.015,-.029,.021],
    [3,7,.019,-.046,.026],[2,7,.026,-.060,.017],
    [2,8,.0364,-.056,.011],[3,8,.038,-.042,.009]]){
    const i=start+k*(n+1)+(s>0?j:n-j)
    m.xyz[3*i]=s*x
    m.xyz[3*i+1]=y-A-B
    m.xyz[3*i+2]=z
    rim.push(i)
  }
  arm.thumb=s>0?rim:rim.map((_,j)=>rim[(9-j)%6])
}
