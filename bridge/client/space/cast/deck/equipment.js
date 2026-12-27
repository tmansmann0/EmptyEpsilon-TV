import {saurianSleeve,flexTalons} from './saurian-limbs.js'
import {gauntlet} from './regalia.js'
import {Vector3} from 'three'
import {sewElbow,flexElbow} from './elbow.js'
import {servicePattern} from './uniform-sleeve.js'
import {knuckles,palmCuff,bindWrist,fitWrist} from './wrists.js'
import {civilianSleeve,finishSleeve,handPigment} from './sleeves.js'
import {shade,sides,mix,color} from './geometry.js'

const black='#1c2531',steel='#657384',silver='#bcc7ca',amber='#f69b38',ice='#74ffff'

// Keep the sleeve independent of wrist rotation, including when the
// resulting pose was sampled between actions by the transition mixer.
export function fitSleeves(r){
  if(r.kr||r.ex)return flexTalons(r)
  if(!r.fit)return
  for(let i=0;i<r.arms.length;i++){
    const arm=r.arms[i],q=arm.lower.quaternion
    arm.sleeve.quaternion.set(0,-q.y,0,q.w).normalize()
    if(arm.wrist)fitWrist(arm)
    flexElbow(arm)
  }
}

// The elbow and wrist share the same joint frames across civilian
// and duty clothes. Fit the upper sleeve after the tunic takes shape.
function uniformSleeve(r,arm,glove){
  const {body:m,cloth}=r,{upper:b,lower,side:s,A,label}=arm
  const pattern=r.look?civilianSleeve(r,arm):servicePattern(r,arm)
  const {path}=pattern
  palmCuff(arm,pattern,glove)
  const start=m.xyz.length/3
  const n=12
  if(!r.look){
    arm.rim=start+(path.length-1)*(n+1)
    arm.firstSoft=start+(pattern.inset+pattern.ease.length)*(n+1)
  }
  if(r.armholes){
    // Stop at the biceps. The exposed shoulder is part of the torso.
    path.length-=8
    pattern.types.length=path.length
    arm.firstSoft=start+(pattern.inset+10)*(n+1)
    arm.rim=start+(path.length-1)*(n+1)
  }
  const faceStart=m.faces.length
  m.panel(b,cloth,path,n,.95,!r.look||r.armholes?0:.5)
  // Skin the elbow crease to the angle bisector. The forearm pivots
  // about the elbow in upper-arm space, through the gauntlet.
  const sleeve=arm.sleeve=r.joint(lower,'Sleeve'+label,0,A,0)
  const elbow=arm.elbow=r.joint(b,'Elbow'+label)
  if(r.look)finishSleeve(r,arm,pattern,start,n)
  // The lower span is rigid up to the last section of the forearm.
  const shaftEnd=start+(pattern.inset+4)*(n+1)
  for(let i=start;i<shaftEnd;i++)m.joints[4*i]=sleeve.slot
  sewElbow(r,arm,pattern,start,n)
  bindWrist(r,arm,start,n,faceStart)
  // Let the clavicle take the weight of the upper sleeve. The armpit
  // travels with the arm while the seam at the yoke rises only slightly.
  const cap=arm.cap=r.joint(r.chest,'Shoulder'+arm.label)
  if(r.armholes||!r.look)return
  const weights=[.046,.126,.268,.502,.735,.921,.989]
  const top=start+(path.length-weights.length)*(n+1)
  for(let k=0;k<weights.length;k++)for(let j=0;j<=n;j++){
    const i=top+(n+1)*k+j
    m.blend.push([i,cap.slot,weights[k]])
  }
}

export function sleeve(r,arm){
  const {a,body:m,glow:g,cloth,second,kr,sk,ex,ghost,kt,ar,accent,light}=r
  const {upper:u,lower:l,end:h,side:s,aux,A,B}=arm
  const slim=aux||ex||sk, w=arm.w=kr?1.2:slim?.84:kt||ar||ghost?1:r.fit?.sleeve??(a.sex==='female'?.837:.945)
  if(kr||ex)return saurianSleeve(r,arm)
  const natural=sk||kt||ar,outer=ghost?second:natural?a.skin:cloth
  const tailored=!!r.fit
  const skinHand=r.look&&!(r.look.id==='evening'&&!r.fit.osari)
  const glove=skinHand?r.look.skin:r.look?r.look.second:natural||kr?a.skin:ghost?steel:mix(tailored?'#314159':black,second,.24)
  const band=sk?a.cloth:a.trim
  if(!ar&&!ghost&&!tailored)m.oval(u,shade(outer,.71),0,0,0,.063*w,.048*w,.056*w)
  if(ar||ghost)gauntlet(r,arm)
  else{
    const cap=kr||kt||a.uniform==='flight'
    const c=kr&&s===1&&a.uniform==='command'?accent:second
    if(tailored)uniformSleeve(r,arm,glove)
    else{
      m.panel(u,outer,[[-A,.043*w,.043*w],[-A+.033,.053*w,.054*w],[-A*.82,.054*w,.056*w],[-A*.58,.068*w,.068*w],
        [-A*.36,.073*w,.075*w],[-.015,.077*w,.079*w],[.036,.066*w,.067*w]],10)
      m.oval(l,shade(outer,.76),0,0,0,.056*w,.058*w,.059*w,12)
      m.panel(l,natural?a.skin:second,[[-B,.036*w,.036*w],[-B*.62,.042*w,.046*w],
        [-B*.31,.057*w,.064*w],[-.044,.061*w,.061*w],[-.012,.054*w,.056*w],[.008,.041*w,.043*w]],12)
      m.panel(u,c,[[-.129*w,.08*w,.082*w],[-.081*w,.094*w,.095*w],
        [-.036*w,.094*w,.095*w],[.004*w,.087*w,.092*w],[.031*w,.077*w,.081*w],
        [.051*w,.053,.058],[.059*w,.022,.029],[.06*w,0,0]],16,cap?.78:1)
      m.loft(u,kt?a.hairColor:band,[[-.134*w,.083*w,.084*w],[-.112*w,.09*w,.091*w]],16,cap?.72:1)
      if(!kt&&!sk){
        m.loft(u,shade(c,.8),[[-.101*w,.096*w,.096*w],[-.082*w,.098*w,.098*w]],12,cap?.72:1)
        if(!kr){
          // Wrap the rank tape to the sleeve curvature.
          m.loft(u,band,[[-.066*w,.096*w,.097*w],[-.058*w,.096*w,.097*w]],16,.88)
          m.loft(u,shade(band,.66),[[-.076*w,.096*w,.097*w],[-.072*w,.096*w,.097*w]],16,.88)
        }
        if(kr)m.loft(u,band,[[.017*w,.101*w,.101*w],[.036*w,.096*w,.095*w]],12,.88)
        if(kr){
          // Roll the plated shoulder into its guard instead of letting
          // the upper arm protrude as the signal arm rises.
          m.panel(u,c,[[-.009,.105,.108],[.006,.128,.129],[.056,.119,.116],[.094,.093,.096],[.118,.052,.063,s*.02],[.13,0,0,s*.032]],12,.72)
          m.loft(u,accent,[[.003,.129,.133],[.017,.13,.133]],12,.72)
        }
      }
    }
    if(kr){
      m.plate(l,second,[[-.053,-.029,.045],[0,.009,.068],[.053,-.029,.045],
        [.051,-B+.048,.046],[0,-B,.048],[-.051,-B+.048,.046]],.045)
    }
    if(!r.look){
      if(!tailored){
        m.loft(l,sk?(aux?shade(cloth,1.25):band):black,[[-B-.004,.027*w,.027*w,0,0,.63],[-B,.043*w,.046*w],[-B+.067,.049*w,.052*w]],10)
        m.loft(l,band,[[-B+.044,.051*w,.055*w],[-B+.058,.052*w,.055*w]],10)
      }
      if(tailored&&s===1){
        // The small display sits on the back of the service cuff and
        // follows its roll. Keep the glass behind the wrist crease.
        const y=-A-B+.056,z=-.051*w
        m.box(arm.wrist,black,0,y,z,.042,.039,.022*w)
        m.box(arm.wrist,steel,0,y,z-.011*w,.034,.031,.003)
        m.box(arm.wrist,black,0,y,z-.012*w,.031,.028,.003)
        const glass=z-.014*w
        g.box(arm.wrist,ice,0,y+.004,glass,.023,.012,.003)
        g.box(arm.wrist,ice,-.004,y-.007,glass,.015,.003,.003)
        g.box(arm.wrist,light,.009,y-.007,glass,.005,.003,.003)
      }else if(!aux&&!kt&&s===1){
        m.box(l,black,.032,-B+.057,.02,.047,.084,.066)
        g.box(l,ice,.058,-B+.057,.02,.01,.049,.035)
      }
    }
  }
  if(kt)gauntlet(r,arm)
  if(tailored)return sculptHand(r,arm,glove,skinHand)
  // Palm faces local +Z. The left thumb lies on +X with fingers down.
  // Fill the sleeve opening at extreme wrist flexion.
  m.oval(l,ar?glove:shade(glove,.78),0,-B,0,.035*w,.037*w,.035*w,8)
  const digits=kt||ghost?2:sk||kr||ex||ar?3:4
  m.loft(h,glove,[[-.095,.037,.019],[-.074,.043,.025],[-.041,.044,.027],[0,.034,.026],[.021,.027,.024]],8,.72)
  if(!r.look)m.box(h,sk?shade(a.skin,.88):second,0,-.055,-.022,.062,.052,.015)
  m.rod(h,glove,[s*.026,-.028,.006],[s*.055,-.063,.035],.021,.016,6)
  m.rod(h,glove,[s*.055,-.063,.035],[s*.041,-.097,.053],.016,.01,6)
  const fingers=arm.fingers=r.joint(h,'Grip'+arm.label,0,-.081,0)
  for(let i=0;i<digits;i++){
    const t=2*i/(digits-1)-1,x=t*.031*s
    const d=.047-.009*Math.abs(t-.24),rad=.04/digits
    const pointer=s<0&&i===digits-1
    if(pointer)arm.index=r.joint(fingers,'Index'+arm.label,x,0,0)
    const b=pointer?arm.index:fingers,u=pointer?0:x,knuckle=[u+x*.06,-d,.006]
    m.rod(b,glove,[u,0,0],knuckle,rad*1.1,rad,5)
    m.rod(b,kr?'#d6b994':glove,knuckle,[u,-d-.025,.026],rad,kr?.003:rad*.7,5)
  }
}

// Pick the shorter diagonal at each web to avoid a long sliver across
// the angle between the side of the thumb and the heel of the palm.
function edge(p,a,b){
  const i=3*a,j=3*b
  return (p[i]-p[j])**2+(p[i+1]-p[j+1])**2+(p[i+2]-p[j+2])**2
}

// Shared six-sided loops preserve the palm openings. Slightly rounder
// pads and a flatter dorsal edge place volume at the joint and fingertip.
function digit(m,b,c,stations,opening,tipBone,thumb,skin){
  const n=6
  const tangent=new Vector3(),side=new Vector3(),face=new Vector3(),pos=new Vector3()
  const first=m.xyz.length/3,N=stations.length-1
  for(let i=0;i<=N;i++){
    const [x,y,z,r]=stations[i]
    if(!i)continue
    const weight=thumb?(i===1?.13:i===2?.45:i===3?.86:1):i===1?0:i===2?.6:1
    if(!r){
      // A small end loop rounds over the nail and pad. Retain the
      // original apex for precise contact with the tablet.
      const tip=m.vertex(b,x,y,z,c,1.03)
      m.blend.push([tip,tipBone.slot,1])
      const [px,py,pz,w]=stations[i-1]
      for(let j=0;j<4;j++){
        const nail=skin&&j>=2
        const t=nail?.297:.24,a=Math.PI*(.5*j+.145)
        pos.set(x+t*(px-x),y+t*(py-y),z+t*(pz-z))
          .addScaledVector(side,w*(nail?(j===2?-.359:.322):.62*Math.cos(a)))
          .addScaledVector(face,w*(nail?-.549:.63*Math.sin(a)))
        const slot=m.vertex(b,pos.x,pos.y,pos.z,c,nail?1.43:j===3?1.141:1.023)
        m.blend.push([slot,tipBone.slot,1])
      }
      continue
    }
    tangent.fromArray(stations[i+1]).sub(pos.fromArray(stations[i-1])).normalize()
    side.set(-tangent.y,tangent.x,0).normalize()
    face.crossVectors(tangent,side)
    // Rotate successive facets into the silhouette of their neighbours
    // as the shaft rounds into the fingertip.
    const round=(i-1)/(N-2)
    for(let j=0;j<n;j++){
      const a=2*Math.PI*j/n+.45*round*round
      const pad=Math.sin(a)>.28,nail=Math.sin(a)<-.47
      // The last two dorsal rows form a shallow nail bed and a
      // narrow cuticle. The pads retain their grip and tap contacts.
      const bed=skin&&i===N-1&&j>=3
      let value
      pos.set(x,y,z)
      if(bed){
        const edge=j!==4
        pos.addScaledVector(side,(j-4)*.751*r)
          .addScaledVector(face,edge?-.68*r:-1.026*r)
          .addScaledVector(tangent,edge?-.32*r:-.29*r)
        value=edge?1.124:1.611
      }else if(skin&&i===N-2&&j>=4){
        pos.addScaledVector(side,(j-4.5)*.982*r)
          .addScaledVector(face,-.913*r).addScaledVector(tangent,(thumb?.152:.527)*r)
        value=.725
      }else{
        const depth=thumb&&i<=2&&!pad?.866:pad?(i===3?1.13:1.085):i===1?1.13:i===2?1.077:1
        pos.addScaledVector(side,r*Math.cos(a)).addScaledVector(face,r*Math.sin(a)*depth)
        value=nail?(i===N-1?1.132:i===N-2?.894:i===1?.92:skin&&i===2?1.241:1.138):
          pad?(i===2?.915:i===N-1?1.06:1.01):i===1?.845:i===2?1.015:.922
        if(skin&&i===1)value*=.883
      }
      const slot=m.vertex(b,pos.x,pos.y,pos.z,c,value)
      if(bed){
        m.rgb[slot*3+1]*=.884
        m.rgb[slot*3+2]*=1.12
      }
      if(weight)m.blend.push([slot,tipBone.slot,weight])
    }
  }
  m.strip(first,n,N-1)
  const tip=first+(N-1)*n,tail=tip-n
  if(skin){
    const align=m.markNormals??=[]
    // Carry the centre highlight towards the narrower free edge.
    for(const i of [tail+3,tail+5])align.push([i,i,tail+4,tip,.62,.38])
    for(const i of [tip+3,tip+4])align.push([i,i,tail+4,tip,.34,.54])
  }
  for(let i=0;i<n;i++){
    const j=(i+1)%n
    const a=opening[i],next=opening[j]
    const u=first+i,v=first+j
    if(edge(m.xyz,a,v)<edge(m.xyz,next,u))m.faces.push(a,next,v,a,v,u)
    else m.faces.push(a,next,u,next,v,u)
    const p=Math.round(4*i/n)%4,q=Math.round(4*j/n)%4
    m.faces.push(tail+i,tail+j,tip+1+p)
    if(p!==q)m.faces.push(tail+j,tip+1+q,tip+1+p,tip,tip+1+p,tip+1+q)
  }
}

function sculptHand(r,arm,cloth,skinHand){
  const {body:m}=r,{side:s,end:h,label}=arm,c=color(cloth),palm=m.xyz.length/3
  const y=-arm.A-arm.B
  const thumb=arm.opposition=r.joint(arm.palm,'Thumb'+label)
  digit(m,arm.palm,c,[[.026*s,y-.042,.014,0],[.036*s,y-.046,.022,.0133],
    [.045*s,y-.054,.025,.0125],[.052*s,y-.064,.030,.0112],
    [.0557*s,y-.074,.0349,.0106],[.056*s,y-.083,.039,.00825],
    [.054*s,y-.090,.041,0]],arm.thumb,thumb,true,skinHand)
  // The right index pivots separately. Its tip is the tablet contact in utensils.js.
  const fingers=arm.fingers=r.joint(h,'Grip'+label,0,-.081,0)
  const {finger,opening,hinge}=knuckles(r,arm,c)
  arm.flexors=[]
  // Offset, reach, curl, width, splay and straightening angle, from
  // the short, naturally cupped little finger to the pointing index.
  const digits=[[-.0269,.052,.033,.00845,-.005,.902],[-.0082,.066,.030,.00905,-.002,.628],
    [.0108,.073,.027,.00967,.001,.485],[.031,.06516,.026,.0096,.0013,.568]]
  for(let i=0;i<digits.length;i++){
    const [base,tip,z,rad,drift,open]=digits[i]
    const x=s*base,offset=s*drift,tap=s<0&&i===3
    if(tap)arm.index=r.joint(fingers,'Index'+label,x,0,0)
    const root=tap?r.joint(arm.index,'Pointer'+label,-x,hinge):finger
    const tips=r.joint(root,'Fingertip '+i+label)
    // Only the pointer needs its own proximal transform.
    arm.flexors.push({base:!i||tap?root:null,tips,open,point:tap})
    digit(m,root,c,[[x,-hinge,.001,0],
      [x+offset*.33,-hinge-.171*tip,.0006,rad*.903],
      [x+offset*.61,-hinge-.467*tip,.143*z,rad*1.021],
      [x+offset*.879,-hinge-.721*tip,.44*z,.862*rad],
      [x+offset,-hinge-.920*tip,.815*z,.772*rad],
      [x+offset,-hinge-tip,z,0]],opening(i),tips,false,skinHand)
  }
  if(skinHand)handPigment(r,palm)
}

// A raised panel bonded to a solid housing only needs its bevel and
// front face. Use a signed depth so both sides of the tablet can share
// the profile, with the inner rim slightly recessed into the housing.
function inset(m,b,paint,x,y,z,w,h,depth){
  const first=m.xyz.length/3,tint=color(paint)
  const flip=Math.sign(depth),lip=Math.min(.004,.17*h,.14*w)
  for(const edge of [0,lip])for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
    m.vertex(b,x+flip*u*(w*.5-edge),y+v*(h*.5-edge),z+(edge?depth:0),tint,(edge?1:.84)+.073*v)
  }
  m.strip(first,4,2)
  const i=first+4
  m.faces.push(i,i+1,i+2,i,i+2,i+3)
}

// Flush case rails sit inside the two raised rims. Keep the bevels
// on the exposed bumpers, and use square, flat-shaded sheet for the
// straps under them. These props share the crew's single draw call.
function rail(m,b,paint,x,y,z,w,h,d){
  const dye=color(paint)
  for(let i=0;i<3;i++)for(const side of sides){
    const first=m.xyz.length/3
    for(const u of sides)for(const v of sides){
      const a=i===0?side:i===1?v:u,c=i===0?u:i===1?side:v,e=i===0?v:i===1?u:side
      m.vertex(b,x+a*w*.5,y+c*h*.5,z+e*d*.5,dye,1+.08*c+.04*e)
    }
    if(side>0)m.faces.push(first,first+2,first+1,first+1,first+2,first+3)
    else m.faces.push(first,first+1,first+2,first+1,first+3,first+2)
  }
}

export function tools(r){
  const {body:m,glow:g,chest,joint,second,accent}=r
  for(const arm of r.arms){
    if(arm.aux)continue
    const s=arm.side,b=arm.baton=joint(arm.end,'Signal'+arm.label,0,-.09,.037)
    const stem=(x,y,c,w)=>m.rod(b,c,[s*x,0,0],[s*y,0,0],w)
    stem(-.108,.092,black,.024)
    stem(.057,.099,amber,.034)
    stem(-.109,-.088,steel,.03)
    g.rod(b,s>0?'#ff5c24':'#ff952e',[s*.099,0,0],[s*.414,0,0],.027,.021,9)
    g.rod(b,'#ffed97',[s*.104,0,.023],[s*.398,0,.019],.009,.007,5)
    stem(.412,.426,silver,.024)
  }
  if(r.sk){
    r.balls=[]
    for(const c of ['#f64b77','#39ccd8','#f4b12c','#3ba980','#8a67ef','#e85d40']){
      const b=joint(chest,'Cascade '+(r.balls.length+1))
      r.balls.push(b)
      m.oval(b,c,0,0,0,.059,.059,.059,10)
      g.arc(b,'#ffdf95',0,0,0,.059,.0034,0,Math.PI*2,14)
    }
  }
  const crate=r.crate=joint(chest,'Transit case')
  m.box(crate,second,0,0,0,.469,.295,.317)
  for(const s of sides){
    rail(m,crate,black,0,.138*s,0,.484,.037,.324)
    rail(m,crate,steel,.181*s,0,0,.055,.319,.336)
    m.box(crate,black,.242*s,0,0,.05,.122,.129)
    m.rod(crate,steel,[.266*s,-.071,0],[.266*s,.071,0],.016)
    for(const j of sides){
      rail(m,crate,steel,.222*s,j*.113,0,.05,.089,.351)
      inset(m,crate,amber,.181*s,j*.096,.166,.051,.033,.0125)
    }
  }
  rail(m,crate,black,0,0,.163,.272,.225,.02)
  for(const s of sides){
    const x=s*.049
    inset(m,crate,silver,x,-.001,.171,.021,.117,.0155)
    m.plate(crate,silver,[[x,.086,.182],[x-.045,.029,.182],[x+.045,.029,.182]])
  }
  inset(m,crate,accent,0,-.072,.172,.208,.014,.0105)
  inset(g,crate,ice,0,.129,.161,.055,.009,.015)
  const pad=r.pad=joint(chest,'Work order')
  m.box(pad,black,0,0,0,.27,.183,.025)
  inset(m,pad,steel,0,0,.011,.194,.093,.009)
  inset(m,pad,second,0,0,-.010,.244,.155,-.0075)
  // Display graphics are printed on the glass. Avoid entire boxes for
  // each lighted pixel strip, and give the moving scan line clearance.
  const display=(c,x,y,z,w,h)=>{
    const i=g.xyz.length/3,tint=color(c)
    for(const a of sides)for(const b of sides)g.vertex(pad,x+a*w/2,y+b*h/2,z,tint)
    g.faces.push(i,i+1,i+2,i+2,i+1,i+3)
  }
  for(let i=0;i<5;i++)display(i?ice:'#fca222',-.044,.053-.026*i,-.02,.08+.046*Math.sin(i),.008)
  display(ice,.073,.017,-.02,.058,.082)
  display(ice,0,0,.0215,.058,.01)
  const tool=r.driver=joint(r.arms[0].end,'Torque driver',0,-.091,.036)
  // The grip is upright in the closed right hand, barrel along the approach.
  tool.rotation.set(Math.PI/2,-Math.PI/2,0,'YXZ')
  m.rod(tool,black,[0,-.103,0],[0,.095,0],.027)
  m.rod(tool,amber,[0,.078,-.071],[0,.078,.096],.057,.048,8)
  m.rod(tool,black,[0,.078,.075],[0,.078,.142],.049,.03)
  m.rod(tool,steel,[0,.078,.141],[0,.078,.222],.019,.011)
  g.rod(tool,ice,[0,.078,.113],[0,.078,.12],.041)
  m.box(tool,black,0,-.104,0,.084,.036,.115)
  r.spark=joint(tool,'Arc',0,.078,.224)
  for(let i=0;i<7;i++){
    const a=6.283*i/7
    g.rod(r.spark,i%2?ice:'#ffcb67',[0,0,0],[.073*Math.cos(a),.068*Math.sin(a),-.051],.006,0,4)
  }
}
