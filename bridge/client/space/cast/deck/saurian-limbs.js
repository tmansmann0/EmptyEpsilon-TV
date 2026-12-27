import {Vector3} from 'three'
import {mix,shade,sides,tau} from './geometry.js'
import {inlay,regalia} from './saurian-garb.js'

const {sin,cos,abs,pow}=Math

// Keep the hock in upper-limb coordinates for skinning and export.
function hock(r,limb,rows,dye,n){
  const {upper,lower,A,label}=limb,m=r.body
  const joint=r.joint(lower,'Hock'+label,0,A)
  const start=m.xyz.length/3
  m.panel(upper,dye,rows,n,.929,0)
  for(let k=0;k<rows.length;k++)for(let j=0;j<=n;j++){
    const i=start+(n+1)*k+j
    const amount=rows[k][7]
    if(amount===1)m.joints[4*i]=joint.slot
    else if(amount)m.blend.push([i,joint.slot,amount])
  }
}

// A recessed crest stamped into the cap. Each station follows a facet
// of the underlying pauldron, including its slope towards the elbow.
function stamp(m,b,first,bronze,edge,shell,ink){
  const start=m.xyz.length/3,bright=bronze?shell:edge
  for(const [row,span,gain] of [[3,.009,.61],[4,.41,1],[5,.55,1],[6,.16,.78],[6.2,.004,.55]]){
    const low=Math.floor(row),v=row-low
    const left=first+low*12+11,right=left-11
    for(const [t,h,col] of [[-1,.002,ink],[-.73,.005,bright],[0,.008,bronze?ink:shell],[.73,.005,bright],[1,.002,ink]]){
      const u=.5+.5*t*span
      const at=k=>{
        const i=3*left+k,j=3*right+k
        const p=m.xyz
        return (1-u)*((1-v)*p[i]+v*p[i+36])+u*((1-v)*p[j]+v*p[j+36])
      }
      m.vertex(b,at(0),at(1)+h*(row-3)*.16,at(2)+h,col,gain)
    }
  }
  m.strip(start,5,5,false)
}

function pauldron(r,arm){
  const {body:m,kr}=r,{upper:b,side:s}=arm
  const {command,edge,dark,ink,shell,tape,base}=regalia(r)
  const bronze=kr&&command&&s>0
  if(kr){
    const metal=bronze?edge:shell
    for(let k=0;k<3;k++){
      const height=-.055*k,rad=.129-.012*k
      const first=m.xyz.length/3
      const path=[[-.048,.68,.44,ink],[-.045,.987,.85,edge],[-.035,1,1.28,edge],[-.026,1,1.04,metal],
        [.017,.97,1.03,metal],[.058,.85,1.11,metal],[.081,.68,1.16,metal],[.097,.33,1.04,metal],[.102,.073,1.03,metal]]
      if(k)path.splice(5,4,[.051,.88,.7,metal])
      inlay(m,()=>m.loft(b,metal,path.map(([h,q,g])=>[height+h,rad*q,(rad+.004)*q,0,0,g]),12,.86),bronze)
      for(let j=0;j<path.length;j++)for(let u=0;u<12;u++){
        const i=first+j*12+u,t=tau*(u+.5)/12,x=sin(t)
        m.xyz[i*3]+=s*(.012+.023*(k===0?j/8:0))
        m.xyz[i*3+1]-=.041*pow(abs(cos(t)),4)*(1-j/8)+.025*s*x*(1-j/8)
        shade(path[j][3],path[j][2]).toArray(m.rgb,3*i)
      }
      if(!k){
        const cap=first+8*12
        for(let j=1;j<11;j++)m.faces.push(cap,cap+j,cap+j+1)
        inlay(m,()=>stamp(m,b,first,bronze,edge,shell,ink))
      }
    }
  }else{
    // Concentric folded fans fall past the deltoid; the open
    // side faces the shuttle so the cuff can rise freely.
    const t=m.xyz.length/3
    const layers=[[0,.068,.88,base],[.26,.081,1.05,base],[.48,.084,1.15,tape],[.54,.083,.93,ink],
      [.75,.08,1.04,shell],[.90,.071,1.07,shell],[.93,.066,.94,tape],[1,.059,.82,dark]]
    for(const [u,h,g,c]of layers)for(let j=0;j<16;j++){
      const a=tau*j/16,fold=.009*cos(3*a)*u
      const x=sin(a)*(.087*u+.012*sin(u*3.14)+.009*u)+s*.01*u
      const y=h-.032*u-.131*u*u+.038*sin(a)*s*u+fold
      const z=cos(a)*(.097*u+.014*sin(u*3.14))
      m.vertex(b,x,y,z,c,g*(1+fold*5))
    }
    // Close the underside against the shoulder in an overhead signal.
    for(let j=0;j<16;j++){
      const a=tau*j/16
      m.vertex(b,.049*sin(a),-.065,.048*cos(a),ink,.67)
    }
    m.strip(t,16,layers.length+1)
  }
}

function claws(r,arm){
  const {body:m,a,kr}=r,{side:s,end:h,label}=arm
  const skin=kr?mix(a.skin,'#51322a',.45):mix(a.skin,'#573460',.24)
  const ivory=kr?mix('#dec492',a.skin,.21):mix(a.hairColor,a.skin,.49)
  const grip=arm.fingers=r.joint(h,'Grip'+label,0,-.081)
  arm.talons=[]
  const thumb=arm.dew=r.joint(h,'Dewclaw'+label,s*.025,-.031,.004)
  m.loft(h,skin,[[-.094,.036,.019],[-.069,.048,.025],[-.037,.043,.026],[0,.034,.026],[.016,.031,.024],[.032,0,0]],9,.72)
  m.rod(thumb,skin,[0,0,0],[s*.029,-.032,.028],.021,.018,7)
  m.rod(thumb,skin,[s*.029,-.032,.028],[s*.019,-.058,.048],.017,.012,6)
  m.rod(thumb,ivory,[s*.021,-.056,.043],[s*.009,-.063,.057],.011,kr?.002:.009,5)
  for(const i of [-1,0,1]){
    const x=s*.032*i,d=.052-.01*abs(i-.12)
    const b=r.joint(grip,(i===1?'Index':i===0?'Middle':'Outer')+label,x,0)
    if(s<0&&i===1)arm.index=b
    const tip=r.joint(b,(i===1?'Index.Talon':'Talon '+(i+2))+label,.06*x,-d,.011)
    arm.talons.push(tip)
    m.loft(b,skin,[[-d-.005,.012,.012,x*.06,.01],[-d+.007,.014,.015,x*.05,.006],
      [-.012,.015,.016,0,.002],[.008,.013,.015]],7)
    m.rod(tip,skin,[0,.003,-.002],[x*.02,-.016,.012],.014,.011,6)
    m.rod(tip,ivory,[x*.02,-.013,.009],[x*.01,-.027,.027],.012,kr?.001:.008,6)
  }
  if(!kr)for(const side of sides)m.plate(grip,shade(skin,1.28),[[0,0,.005],[side*.031,0,.006],
    [side*.033,-.036,.014],[side*.016,-.025,.009],[0,-.041,.013]],-.004)
}

const pole=new Vector3()

// Cancel forearm roll before turning the crease, then take half of
// the swing. Large wrist rotations cannot wind the sleeve inside out.
function flexBend(arm){
  const {lower,sleeve,elbow,A}=arm
  const q=lower.quaternion
  sleeve.quaternion.set(0,-q.y,0,q.w).normalize()
  const swing=elbow.quaternion.copy(q).multiply(sleeve.quaternion)
  const t=1-swing.w
  pole.set(0,-1,0).applyQuaternion(swing)
  pole.y=0
  pole.normalize()
  swing.w+=1
  swing.normalize()
  const swell=1+.105*t
  elbow.scale.set(swell,1,swell)
  elbow.position.copy(pole).multiplyScalar(.008*t)
  elbow.position.y+=A
  elbow.position.applyQuaternion(swing)
  elbow.position.y-=A
}

function elbow(r,arm,dark,base){
  const {body:m}=r,{upper,lower,A,B,w,label}=arm
  const sleeve=arm.sleeve=r.joint(lower,'Sleeve'+label,0,A)
  const hinge=arm.elbow=r.joint(upper,'Elbow'+label)
  const n=12,start=m.xyz.length/3
  // The outer turn rides the elbow. The straight stretches follow the
  // radius and humerus. An extra station keeps the crook off the cuff.
  const rows=[[-B+.004,.031,-1],[-.091,.055,-1],[-.046,.054,-1],
    [-.027,.057,-.46],[-.012,.055,-.14],[0,.054,0],[.015,.055,.15],
    [.029,.057,.49],[.048,.053,1],[.097,.055,1],[.154,.062,1],[.229,.077,1],
    [A-.02,.086,1],[A+.027,.082,1],[A+.059,.056,1],[A+.079,0,1]]
  m.panel(upper,dark,rows.map(([y,radius])=>[y-A,w*radius,w*radius,0,0,1,y<.085?dark:base]),n,.96,0)
  for(let k=0;k<rows.length;k++)for(let j=0;j<=n;j++){
    const i=start+k*(n+1)+j,t=rows[k][2]
    const driver=t<0?sleeve:upper
    if(abs(t)===1)m.joints[4*i]=driver.slot
    else{
      m.joints[4*i]=hinge.slot
      if(t)m.blend.push([i,driver.slot,abs(t)])
    }
  }
}

// Derive flexion from the final blended grip on every sample. A tap
// deliberately extends the forefinger without opening the whole hand.
export function flexTalons(r){
  for(let i=0;i<r.arms.length;i++){
    const arm=r.arms[i]
    flexBend(arm)
    const grip=Math.max(0,Math.min(1.35,-arm.fingers.rotation.x))
    arm.dew.rotation.set(-.11*grip,-arm.side*.28*grip,0)
    for(let j=0;j<3;j++){
      const flex=j===2&&arm.index?Math.max(0,grip-arm.index.rotation.x):grip
      arm.talons[j].rotation.x=-(.31-.05*j)*flex
    }
  }
}

export function saurianSleeve(r,arm){
  const {body:m,kr}=r,{lower:l,w,side:s}=arm
  const {base,dark,edge,ink,shell,tape,fire}=regalia(r)
  elbow(r,arm,dark,base)
  pauldron(r,arm)
  const gauntlet=kr?shell:base,n=10,first=m.xyz.length/3
  const rows=[[-.294,.03,.029],[-.275,.045,.044],[-.251,.05,.05],[-.239,.05,.05],
    [-.189,.055,.055],[-.133,.064,.064],[-.106,.066,.065],[-.094,.067,.065],
    [-.077,.064,.062],[-.071,.049,.049]]
  m.loft(l,gauntlet,rows,n,.86)
  for(let i=0;i<rows.length;i++)for(let j=0;j<n;j++){
    const k=first+i*n+j,front=cos(tau*(j+.5)/n),sweep=Math.max(0,(i-4)/5)
    const width=i<2?.24*w+.76:w
    m.xyz[3*k]*=width
    m.xyz[3*k+2]*=width
    m.xyz[3*k+1]-=.023*front*sweep
  }
  const begin=m.faces.length-n*6*(rows.length-1)
  for(const row of [2,6]){
    const offset=m.xyz.length/3-first-row*n
    for(let i=0;i<2*n;i++){
      const k=3*(first+row*n+i),v=m.xyz
      const p=m.vertex(l,v[k],v[k+1],v[k+2],tape)
      m.uv[p]=[1-20/m.atlas.total,kr?.20:.81]
    }
    for(let i=0;i<n*6;i++)m.faces[begin+row*n*6+i]+=offset
  }
  if(kr){
    // Trace the facets at the front of the sleeve, then lift the
    // centre into a continuous brass ridge. Both ends return to cloth.
    const v=m.xyz
    inlay(m,()=>{
      const offset=v.length/3
      for(let row=3;row<=6;row++){
        const p=3*(first+row*n),end=row===3||row===6
        for(const u of [-1,-.4,-.068,.068,.4,1]){
          const x=u*v[p+3]*(end?.23:.97)
          const t=Math.max(0,(abs(x)-v[p])/(v[p+3]-v[p]))
          const y=v[p+1]+t*(v[p+4]-v[p+1])
          const z=v[p+2]+t*(v[p+5]-v[p+2])
          const h=abs(u)<.1?.012:abs(u)<1?.006:-.001
          m.vertex(l,x,y,z+(end?.37:1)*h,abs(u)<.1?edge:u>0?shell:dark)
        }
      }
      m.strip(offset,6,4,false)
    },false)
  }
  if(s>0){
    const q=w*.064
    m.plate(l,ink,[[q,-.108,0],[q*.79,-.166,.033],[q*.81,-.218,0],[q*.79,-.166,-.033]],.003)
    r.glow.rod(l,fire,[q,-.139,0],[q*.88,-.206,0],.008,.005,5)
  }
  claws(r,arm)
}

function shoes(r,leg){
  const {body:m,kr,a}=r,{end:f}=leg
  const {ink,edge,pale,dark}=regalia(r)
  f.scale.set(kr?1:.9,1,kr?1:.9)
  // Preserve the measured heel, sole and toe roll used by gait.js.
  const first=m.xyz.length/3
  m.loft(f,ink,[[-.087,.071,.14,0,.046,.51],[-.068,.073,.14,0,.046,.78],
    [-.063,.074,.14,0,.046,1.14],[-.032,.071,.137,0,.046,1.06],[-.009,.068,.108,0,.022],
    [.021,.064,.093,0,.01],[.043,.057,.074,0,.002],[.056,.045,.054],[.063,0,0]],12,.55)
  for(let i=1;i<11;i++)m.faces.push(first,first+i+1,first+i)
  for(let j=0;j<12;j++){
    const u=cos(tau*(j+.5)/12)
    for(let k=2;k<=4;k++){
      const i=first+k*12+j
      if(k===2||u>.6)shade(k===2?edge:dark,u>.6?.92:.45).toArray(m.rgb,i*3)
    }
  }
  for(let j=-1;j<=1;j++){
    const x=j*.046
    const bone=r.joint(f,'Spur '+(j+2)+leg.label,x,-.04,.131)
    m.loft(bone,kr?mix(a.skin,pale,.71):a.skin,
      [[-.020,.002,.002,.19*x,.076],[-.019,.014,.023,.18*x,.052],[-.01,.024,.042,.11*x,.036],[.012,.024,.023,0,.014],[.021,.018,.012,0,-.003]],7)
  }
}

export function saurianBoots(r,leg){
  const {body:m,kr}=r,{upper:b,lower:l,side:s,A}=leg
  const {dark,ink,tape,shell,base,edge}=regalia(r)
  const rows=[[-.447,.053,.059,1],[-.251,.059,.063,1],[-.14,.069,.08,1],
    [-.064,.063,.071,1],[-.028,.067,.073,.9],[0,.069,.077,.5],[.029,.07,.078,.09],
    [.081,.075,.083,0],[.157,.08,.09,0],[.246,.09,.107,0],[.346,.095,.115,0],[.446,.085,.1,0],[.49,.054,.058,0]]
  hock(r,leg,rows.map(([y,w,d,t])=>[y-A,w,d,0,0,1,y>.028?dark:ink,t]),dark,12)
  // The greave and knee shield follow the shin. The long open
  // side panels ride with the thigh, leaving room for a high step.
  const n=16,first=m.xyz.length/3
  const apron=kr?shade(base,.74):shade(shell,.63)
  for(const [u,rad,dye] of [[0,.093,ink],[.037,.098,tape],[.068,.098,apron],[.53,.101,base],[.92,.088,shell],[1,.061,dark]]){
    for(let j=0;j<n;j++){
      const a=tau*j/n,q=cos(a),outer=s*sin(a)
      const length=kr?.241+.081*outer+.011*q:.231+.127*outer-.047*q
      const y=.022-length*(1-u)
      const x=(rad+(kr?.002:.009)*(1-u))*sin(a)+s*.009-.009*s*u**6
      m.vertex(b,x,y,rad*1.25*q,dye,1+.128*q+.081*cos(4*a))
    }
  }
  m.strip(first,n,6)
  if(kr){
    // Set a second floating thigh plate over each side.
    const offset=m.xyz.length/3
    for(const [u,rad,dye]of[[0,.109,edge],[.082,.111,dark],[.19,.111,shell],[.79,.094,base],[1,.061,dark]]){
      for(let j=0;j<=10;j++){
        const a=-1.51+.299*j,front=sin(a),outer=cos(a)
        m.vertex(b,s*(.015+outer*rad),.012-(.147+.101*outer)*(1-u),front*rad*1.18,dye)
      }
    }
    m.strip(offset,11,5,false)
  }
  const stations=[[-.391,.053,.066,ink],[-.35,.064,.079,ink],[-.343,.065,.079,tape],
    [-.33,.064,.078,dark],[-.268,.066,.079,shell],[-.172,.072,.084,shell],
    [-.114,.078,.089,shell],[-.107,.078,.089,tape],[-.097,.078,.089,tape],[-.051,.068,.074,ink]]
  const start=m.xyz.length/3
  for(const [y,w,d,c] of stations)for(let j=0;j<12;j++){
    const u=tau*j/12
    m.vertex(l,sin(u)*w,y,cos(u)*d,c,1+.13*cos(u))
  }
  m.strip(start,12,stations.length)
  const baseKnee=m.xyz.length/3
  const border=kr?edge:tape
  for(const [h,w,d,c] of [[-.293,.002,.073,dark],[-.203,.031,.094,dark],
    [-.101,.058,.101,shell],[-.036,.073,.111,shell],[.013,.072,.111,shell],
    [.026,.071,.11,border],[.052,.03,.089,border],[.061,.002,.071,ink],[.056,.002,.046,ink]]){
    for(let j=0;j<=8;j++){
      const x=sin((j/8-.5)*Math.PI)
      const flute=h<.018&&h>-.29&&abs(j-4)===1
      const groove=flute?.009*w/.073:0
      const i=m.vertex(l,x*w,h-.022*x*x,d-w*.68*x*x-groove,flute?dark:c,1+.151*(1-abs(x)))
      if(kr)m.uv[i]=[1-20/m.atlas.total,c===border?.20:.81]
    }
  }
  m.strip(baseKnee,9,9,false)
  inlay(m,()=>m.plate(l,edge,[[0,.049,.101],[-.02,-.011,.114],[0,-.092,.108],[.02,-.011,.114]],.012))
  shoes(r,leg)
}
