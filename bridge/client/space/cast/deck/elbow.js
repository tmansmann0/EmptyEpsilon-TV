import {Quaternion,Vector3} from 'three'

const {min,max,abs,sqrt}=Math
const full=new Quaternion(),line=new Vector3(),inside=new Vector3()

// Shape the exposed elbow in the arm's rest frame. Rows run from
// the wrist to the biceps. Offsets are millimetres along each spoke.
const flexors=[0,-.8,.2,4,6.5,6.8,5,0,1,4]
const radialBelly=[0,-.9,.8,5,6.5,6.5,4,1,1,-1]
const ulna=[0,-1,-1,0,-1,2.95,3.5,.68,2.7,2.45]
const cleft=[0,0,0,0,0,1,1,3,1,0]
const triceps=[0,0,0,0,0,0,2,-1,-.7,-3.8]

function carveElbow(r,a,start,n,inset,types){
  const m=r.body,s=a.side
  const {chest,weight,shoulders}=r.fit.build
  // Continue the long head of triceps into exposed upper arm rows.
  // Stop before a short sleeve or armband, which has its own edge.
  if(types[inset+12]===r.look.skin){
    for(let k=10;k<=12;k++)for(let j=0;j<=n;j++){
      const i=3*(start+(k+inset)*(n+1)+j)
      const phi=2*Math.PI*((j%n)/n-.5)
      const x=Math.sin(phi),z=Math.cos(phi)
      const sweep=max(0,.21*x*s-.978*z)**2
      const rise=(k===10?.0049:k===11?.0054:.0032)*sweep
      m.xyz[i]+=x*rise
      m.xyz[i+2]+=z*rise
    }
  }
  const tone=(r.fit.female?.77:1)*(.86+.25*chest+.20*shoulders-.42*weight)
  for(let k=1;k<=9;k++)for(let j=0;j<=n;j++){
    const i=3*(start+(k+inset)*(n+1)+j)
    const phi=2*Math.PI*(((j%n)+(r.armholes||a.service?0:.5))/n-.5)
    const x=Math.sin(phi),z=Math.cos(phi),out=x*s
    const palm=max(0,z),back=max(0,-z)
    const roll=max(0,.84*out+.54*z)**3
    const belly=max(0,-.53*out+.85*z)**3
    const bone=max(0,-.12*out-.993*z)**4
    const tendon=max(0,.94*out-.34*z)**5
    const groove=max(0,.56*out-.82*z)**4
    const rim=k===7?1:k===8?.63:k===6?.35:0
    const sweep=max(0,.23*out-.973*z)**3
    const relief=(k===8?.3:k===9?3.5:0)*sweep+ulna[k]*bone+rim*(3.4-out*1.6)*out**6
    const muscle=tone*(radialBelly[k]*roll+flexors[k]*belly
      +.8*flexors[k]*tendon-.61*radialBelly[k]*groove)
    m.xyz[i]+=.001*x*(relief+muscle)
    m.xyz[i+2]+=.001*(z*(relief+muscle)+cleft[k]*palm**3)
    // Across the inner crook the flexor mass runs diagonally down
    // the arm. On the back, carry the triceps off the point of the ulna.
    m.xyz[i+1]+=.001*(cleft[k]*palm*(1.3*out+.16)+triceps[k]*back**2)
    const cut=k===7?.206:k===8?.076:k===6?.047:0
    const gain=1+.014*muscle+.018*relief-.169*rim*tendon-cut*palm**1.2
      -.016*radialBelly[k]*groove-.14*rim*max(0,.62*out+.79*z)**6
    m.rgb[i]*=gain+.046*rim
    m.rgb[i+1]*=gain
    m.rgb[i+2]*=gain
  }
}

// Keep each section of the forearm centred on the radius and ulna. A
// weighted average of two rotations also moves the centre of each ring.
// In a bent arm this pushes the elbow up into the middle of the forearm.
// Give the crease a few independent cross sections, on the same mesh.
export function sewElbow(r,a,pattern,start,n){
  const {body:m,joint}=r,{path,inset}=pattern
  const {A,upper,label}=a
  a.fold=[]
  a.exposed=!!r.look&&pattern.types[inset+7]===r.look.skin
  if(a.exposed)carveElbow(r,a,start,n,inset,pattern.types)
  a.fore=station(path[inset+3],A)
  a.crown=station(path[inset+10],A)
  if(!a.service){
    a.lowArm=station(path[inset+11],A)
    a.highArm=station(path[inset+12],A)
  }
  a.mid=station(path[inset+2],A)
  a.endFold=station(path[inset+1],A)
  // Skin and cloth both have to give above the crook. The same
  // joint also carries the first turn of the biceps in joinShoulders.
  a.clothFold=joint(upper,'Upper fold'+label)
  if(!a.exposed){
    // finishSleeve adds the buttons after the panel. Keep them rigid
    // with the cuff even when the radius and sleeve compress below it.
    const first=start+path.length*(n+1)
    if(first<m.xyz.length/3){
      a.coatCuff=joint(a.lower,'Cuff buttons'+label,0,A,0)
      for(let j=first*4;j<m.joints.length;j+=4){
        if(m.joints[j]===a.sleeve.slot)m.joints[j]=a.coatCuff.slot
      }
    }
  }
  for(let k=4;k<=9;k++){
    const t=-path[inset+k][0]-A
    const bone=k===7?a.elbow:joint(upper,'Cubital '+k+label)
    const first=start+(k+inset)*(n+1)
    a.fold.push({bone,t,x:path[inset+k][1],z:path[inset+k][2]})
    for(let j=0;j<=n;j++){
      const i=first+j,p=i*3
      m.joints[4*i]=bone.slot
      // Stagger the heads of the radius and ulna by only a few mm.
      if(a.exposed)m.xyz[p+1]+=.042*a.side*m.xyz[p]-.018*m.xyz[p+2]
    }
  }
  outerElbow(r,a,start,n,inset)
}

// Give the outside more resolution where the upper arm turns fastest.
// Each added half-loop follows its own frame instead of a chord between
// two rotated rings. Keep the extra spokes off the inside of the crease.
function outerElbow(r,a,start,n,inset){
  const m=r.body
  const crossing=m.faces.lastIndexOf(start+(inset+5)*(n+1))
  // The shoulder fitter finds the last use of the first biceps
  // vertex. Keep its face run after the new elbows.
  const tail=m.faces.splice(crossing+6*4*n)
  for(let k=6;k<=8;k++){
    const first=start+(k+inset)*(n+1)
    const mid=[],l0=a.fold[k-4],l1=a.fold[k-3]
    const bone=r.joint(a.upper,'Elbow arc '+k+a.label)
    a.fold.push({bone,t:(l0.t+l1.t)/2,x:(l0.x+l1.x)/2,z:(l0.z+l1.z)/2})
    for(let j=0;j<=n;j++){
      const col=min(j,n-j)
      if(col>4)continue
      const i=first+j,p=i*3,h=(n+1)*3
      const value=d=>.5*(m.xyz[p+d]+m.xyz[p+d+h])
      const hue=d=>.5*(m.rgb[p+d]+m.rgb[p+d+h])
      const dye={r:hue(0),g:hue(1),b:hue(2)}
      // Carry the narrow ulnar ridge over the point of the elbow.
      const back=max(0,min(1,-value(2)/l0.z))
      const round=a.exposed?(k===6?.00056:k===7?.00055:.00161)*back**3:0
      const v=mid[j]=m.vertex(bone,value(0),value(1),value(2)-round,dye)
      const ua=m.uv[i],ub=m.uv[i+n+1]
      m.uv[v]=[(ua[0]+ub[0])*.5,(ua[1]+ub[1])*.5]
    }
    m.panelSeams.push([mid[0],mid[n]])
    for(let j=0;j<n;j++){
      const l=mid[j],u=mid[j+1]
      if(!l&&!u)continue
      const face=crossing+6*((k-5)*n+j)
      const c=first+j+n+1,d=c+1
      if(l){m.faces[face+2]=l;m.faces[face+5]=l}
      if(u)m.faces[face+4]=u
      if(l)m.faces.push(l,u??d,c)
      if(u)m.faces.push(u,d,c)
    }
  }
  a.elbowEnd=m.xyz.length/3
  m.faces.push(...tail)
}

// Each sleeve section spans two different curves. The outside rolls
// around the point of the elbow. Inside, cloth gathers into a short
// crease before either side crowds the other. Work in the flexion
// plane so changes of wrist orientation cannot move the crease.
const axis=new Vector3(),spiral=new Quaternion(),twist=new Quaternion()
const tangent=new Vector3(),radial=new Vector3(),normal=new Vector3()

function station(row,A){
  const [y,x,z]=row
  return {x,z,d:abs(A+y)}
}

const radius=(row,side)=>row.z+side*(row.x-row.z)

function flatten(bone,dir,y,depth,width){
  const f=1-.5*depth/width
  bone.scale.set(f,1,f)
  bone.position.copy(dir).multiplyScalar(-.51*depth)
  bone.position.y+=y
}

// In a tight curl the forearm reaches past the elbow rows. Take
// pressure on the two existing upper-arm twist frames. Only move a
// station that crosses its allowed plane, even after a blended pose.
function press(bone,row,c,s,side,gap){
  const width=radius(row,side)+.004
  const plane=((row.d+bone.position.y)*c-gap)/s
  const depth=width*bone.scale.x+bone.position.dot(radial)-plane
  if(depth<=0)return
  const size=max(.71,bone.scale.x-.48*depth/width)
  bone.scale.set(size,1,size)
  const shift=plane-width*size-bone.position.dot(radial)
  if(shift<0)bone.position.addScaledVector(radial,shift)
}

function yieldSleeve(arm,c,s,side){
  const {A,clothFold,sleeve}=arm
  // Allow room for the flexor belly added by carveElbow. These
  // stations describe the underlying panel before its relief.
  const pad=arm.exposed?.006:0
  const top=radius(arm.crown,side)+pad,fore=radius(arm.fore,side)+pad
  const middle=radius(arm.mid,side),end=radius(arm.endFold,side)
  const sin=max(.001,s)
  flatten(clothFold,radial,0,max(0,top-(arm.crown.d*c-.0053)/sin),top)
  normal.copy(radial).applyQuaternion(sleeve.quaternion)
  flatten(arm.proximal,normal,A,max(0,fore-(arm.fore.d*c-.0056)/sin),fore)
  flatten(arm.radius,normal,A,max(0,middle-(arm.mid.d*c-.011)/sin),middle)
  const cuffGap=arm.exposed||arm.service?.015:.021
  flatten(arm.roll,normal,A,max(0,end-(arm.endFold.d*c-cuffGap)/sin),end)
  if(arm.lowArm&&arm.twist){
    press(arm.twist[0],arm.lowArm,c,sin,side,.004)
    press(arm.twist[1],arm.highArm,c,sin,side,.008)
  }
  if(arm.coatCuff)arm.coatCuff.quaternion.copy(sleeve.quaternion)
}

export function flexElbow(arm){
  const {lower,sleeve,A,fold}=arm
  full.copy(lower.quaternion).multiply(sleeve.quaternion)
  if(full.w<0)full.set(-full.x,-full.y,-full.z,-full.w)
  const c=min(1,full.w),s=sqrt(max(0,1-c*c)),h=Math.atan2(s,c)
  line.set(0,-1,0).applyQuaternion(full)
  radial.set(line.x,0,line.z).normalize()
  if(radial.lengthSq()<.5)radial.set(0,0,1)
  axis.set(-radial.z,0,radial.x)
  tangent.set(radial.x*s,-c,radial.z*s)
  inside.set(radial.x*c,s,radial.z*c)
  const side=radial.x*radial.x
  yieldSleeve(arm,c,s,side)
  const R=radius(fold[3],side)
  // At contact the two muscle bellies meet sooner than fabric.
  // Raise the bed of the crease, conserving the rounded flank of
  // the upper arm without pushing the tip farther out.
  const tip=R*(1+(arm.exposed?.1:.012)*s*s)
  const root=min((arm.exposed?2:1.46)*R,.080,R/max(.48,c)+(arm.exposed?.013:.002)*s*s)
  const a=min(1,s*1.8),load=a*a*(3-2*a)
  twist.copy(sleeve.quaternion).invert().multiply(arm.wrist.quaternion)
  for(let k=0;k<fold.length;k++){
    const row=fold[k],{bone,t}=row
    const fore=t>0,sign=fore?1:-1,span=fore?arm.fore:arm.crown
    const D=span.d,p=abs(t)/D,W=radius(row,side),end=radius(span,side)
    // u is measured across the crook, v along the angle bisector.
    const clearance=max(arm.exposed?.009:fore?.0056:.0053,D*c-s*end)
    const free=min(end,(D*c-clearance)/max(.001,s))
    const q1=p*(1-(arm.exposed?.44:.22)*(1-p))
    const iv=(1-q1)*root+q1*(D*s+free*c)
    const iu=clearance*p*(arm.exposed?1+.36*s*s*(1-p)**2:1)
    // Follow a circular arc until its tangent matches the arm shaft.
    const r=tip+(end-tip)*p*p
    const d=(D+r*h)*(p-.32*s*s*Math.sin(Math.PI*p)/Math.PI)
    const beta=min(h,d/r),straight=max(0,d-r*h)
    const ou=r*Math.sin(beta)+c*straight
    const ov=-r*Math.cos(beta)+s*straight
    const turn=h+sign*Math.atan2(ou-iu,iv-ov)
    const q=bone.quaternion.setFromAxisAngle(axis,turn)
    if(k<2)q.multiply(spiral.identity().slerp(twist,k===0?.184:.062))
    const size=1+load*(.5*Math.hypot(iv-ov,ou-iu)/W-1)
    const safe=min(1.035,size)
    const dx=min(1,side*2),dz=min(1,(1-side)*2)
    bone.scale.set(safe+(size-safe)*dx,1,safe+(size-safe)*dz)
    const pos=bone.position.set(0,A+t,0).applyQuaternion(q)
    pos.y-=A
    pos.addScaledVector(tangent,sign*((ou+iu)*.5*load+abs(t)*c*(1-load)))
    pos.addScaledVector(inside,(ov+iv)*.5*load+abs(t)*s*(1-load))
  }
}
