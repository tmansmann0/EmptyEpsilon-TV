import {color,shade,tau} from './geometry.js'

// Stations run from wrist to shoulder. The elbow and upper seam share the
// same weights as the service sleeve, including when the arm is bare.
export function civilianSleeve(r,arm){
  const {look,fit:{osari:os}}=r,{side:s,A,B,w}=arm
  const {id,cloth,second,metal,trim,skin}=look
  const tee=id==='tee',day=tee||id==='casual',jacket=id==='jacket',suit=id==='suit'||id==='formal'
  const bare=look.skirt,glove=id==='evening'&&!os
  const cuff=-A-B
  const hand=glove?second:skin,outer=bare?skin:cloth
  const liner=suit?(os?second:look.light):second
  const topColor=day||bare?skin:cloth
  const armColor=glove?second:topColor
  const path=[],types=[]
  function row(y,rx,base,gain=1,dx=0,dz=0,depth=.004){
    path.push([y,rx*w,(rx+depth)*w,-dx*w*s,dz,base===skin?gain*.81:gain,color(base)])
    types.push(base)
  }
  row(cuff,.031,hand,.91,0,0,-.002)
  if(suit||jacket){
    // A flash of shirt beneath a tailored cuff, or a band of ribbing.
    row(cuff+.009,.032,skin,.82)
    row(cuff+.011,.036,liner,.68)
    row(cuff+.014,.041,liner,1.04)
    row(cuff+(jacket?.048:.028),.042,liner,.95)
    row(cuff+(jacket?.050:.029),.046,cloth,.54)
    row(cuff+(jacket?.057:.033),jacket?.052:.047,cloth,.93)
    if(os){
      row(cuff+.061,.051,cloth,.93)
      row(cuff+.062,.052,metal,.99)
      row(cuff+.069,.052,metal,1.16)
      row(cuff+.071,.051,cloth,.95)
    }
  }else if(!look.study&&(os||glove||bare&&s>0)){
    const edge=os?.026:.018
    row(cuff+edge-.004,.034,hand,.98)
    row(cuff+edge,.037,metal,.72)
    row(cuff+edge+.003,.039,metal,1.24)
    if(os){
      row(cuff+edge+.009,.040,second,.87)
      row(cuff+edge+.023,.042,trim,1.18)
      row(cuff+edge+.027,.041,metal,1.22)
    }
    row(cuff+edge+(os?.03:.009),.036,hand,.77)
  }
  const inset=path.length-1
  const fore=jacket?.057:suit?.05:look.study?.0415:.044
  row(cuff+.084,fore-.005,armColor,.98,0,0,0)
  row(-A-.14,fore,armColor,1,.001,.003)
  row(-A-.098,fore+.006,armColor,1.02,.002,.004)
  row(-A-.068,fore+.005,armColor,1,.002,.004)
  row(-A-.039,fore+.002,armColor,.91,.001,.002)
  row(-A-.019,fore+.001,armColor,1.01)
  row(-A,fore-.001,armColor,.88)
  row(-A+.024,fore+.001,armColor,.98)
  row(-A+.071,fore+.004,armColor,1)
  const size=bare?.057:jacket?.075:suit?.068:.071
  if(day){
    const hem=tee?-.181:-.166
    row(hem-.012,.053,skin,1)
    row(hem-.005,.058,skin,.65)
    row(hem,.069,tee?cloth:second,.63)
    row(hem+.003,.072,tee?cloth:second,.98)
    row(hem+.008,.072,tee?cloth:trim,1.07)
    row(hem+.016,.073,cloth,.84)
    if(tee)row(hem+.027,.071,cloth,.99)
  }else if(glove){
    row(-.197,.055,second,.97)
    row(-.176,.058,second,1)
    row(-.172,.058,metal,1.19)
    row(-.17,.057,second,.78)
    row(-.167,.054,skin,.91)
  }else if(bare&&os&&!look.study){
    row(-.178,.055,skin,.98)
    row(-.165,.057,metal,.86)
    row(-.159,.058,metal,1.1)
    row(-.157,.058,second,.81)
    row(-.141,.059,trim,1.13)
    row(-.136,.058,metal,.83)
    row(-.133,.056,skin,.93)
  }else{
    if(bare){
      row(-.218,.049,skin,1,.001,.002)
      row(-.183,.050,skin,1,.001,.003)
      row(-.151,.051,skin,1,.002,.003)
    }else{
      // The cuff and the lapel keep their own paint. Ease the padded
      // biceps into the cloth at the outside of the armhole.
      row(-.222,size-.012,cloth,.99,.001,.003)
      row(-.19,size-.006,cloth,1,.001,.004)
      if(!jacket)row(-.151,size-.002,cloth,1,.001,.004)
    }
    if(jacket){
      row(-.172,size+.003,second,.82)
      row(-.167,size+.004,second,1)
      row(-.161,size+.001,cloth,.84)
    }
  }
  row(-.112,size,outer,1,.001,.004)
  row(-.085,size-.001,outer,.98,.003,.002)
  // Last seven rows are the clavicle cap. A tailored shoulder has a
  // defined corner and a bare one returns to the trapezius sooner.
  const cap=bare?.069:day?.075:jacket?.085:.077
  row(-.062,cap-.005,outer,.98,.001)
  row(-.043,cap,outer,1.01,.002)
  row(-.019,cap,outer,1,.006)
  row(.004,cap-.007,outer,1.02,.012)
  row(.022,cap-.017,outer,1.04,.022)
  row(bare?.031:.035,cap-.038,outer,1.01,.033)
  row(bare?.034:.04,0,outer,.99,.042,0,0)
  if(bare){
    const {shoulders,chest,weight}=r.fit.build
    const male=!r.fit.female
    const power=(male?.85:.38)+.36*shoulders+.29*chest-.31*weight
    const belly=male?(look.study?.0044:.0066):.0040
    for(let j=0;j<path.length;j++){
      const v=path[j],h=-v[0],upper=Math.exp(-(((h-.178)/.078)**2))
      const forearm=Math.exp(-(((h-.412)/.062)**2))
      const at=Math.min(1,Math.max(0,(h-.112)/.044))
      const taper=1-(look.study?.053:.068)*Math.exp(-(((h-.237)/.050)**2))
      v[1]*=taper
      v[2]*=taper
      v[1]+=power*at*(.59*belly*upper+.0036*forearm)
      v[2]+=power*at*(belly*upper+.0018*forearm)
      v[4]+=power*at*(.0022*upper+.0011*forearm)
      if(look.study){
        const biceps=Math.exp(-(((h-.164)/.068)**2))
        const crest=Math.exp(-(((h-.384)/.053)**2))
        v[1]+=power*at*(-.0018*biceps+.0021*crest)
        v[2]+=power*at*(.0006*biceps+.0016*crest)
        v[4]+=power*at*(.0006*biceps-.0015*crest)
      }
    }
  }
  // The ulna stays close to the back edge. The flexors and extensors
  // emerge gradually on the thumb side instead of stepping out at the
  // elbow. Keep the crease and the sleeve's socket at their old stations.
  if(armColor===skin){
    const power=.25+.38*r.fit.build.chest+.42*r.fit.build.shoulders+.19*r.fit.build.weight
    const mass=.64+.36*w
    const gain=(r.fit.female?.001:.0024)*r.fit.build.shoulders
    const sections=[
      [.088,.0338,.0307,.0005,.001,.988],
      [.135,.0388,.036,.001,.001,.998],
      [.174,.0422,.0382,.0014,.0018,1.003],
      [.213,.0404,.0362,.0019,.0019,1.006],
      [.239,.039,.0349,.0016,.0021,.995],
      [.260,.0377,.0339,.001,.001,.981],
      [.278,.0385,.033,0,-.001,.971],
      [.303,.0365,.034,0,.0006,.999]]
    for(let j=0;j<sections.length;j++){
      const [along,rx,rz,dx,dz,tone]=sections[j]
      const v=path[inset+1+j],strength=Math.min(1,.34+.36*j)
      v[0]=cuff+along;v[1]=rx*mass+gain*strength;v[2]=rz*mass+gain*strength
      v[3]=s*dx;v[4]=dz;v[5]=.81*tone
      v[2]*=.979
      if(j<3)v[1]*=.958
    }
    // Taper the underside of the biceps into the crook of the arm.
    // A short sleeve or bracelet may replace the last few skin rows.
    const upper=[[.0395,.038,.003],[.043,.0418,.004],[.046,.045,.005],[.0485,.047,.004]]
    const fullness=(r.fit.female?.004:.011)*power
    for(let i=0;i<upper.length;i++){
      if(types[inset+9+i]!==skin||day&&i>0||bare&&os&&!look.study&&i>0)break
      const v=path[inset+9+i],at=.30+.213*i,[x,z,dz]=upper[i]
      v[1]=x*mass+at*fullness*.80
      v[2]=z*mass+at*fullness
      v[4]=dz*at
    }
  }
  return {path,inset,types}
}

// Keep the skin, knots and bright metal out of the woven part of the atlas.
export function finishSleeve(r,arm,pattern,start,n){
  const {body:m,look,fit}=r,{side:s,w,A,B,sleeve}=arm
  const {types}=pattern,{total,w:atlas}=m.atlas
  const os=fit.osari
  for(let k=0;k<types.length;k++){
    const skin=types[k]===look.skin,metal=types[k]===look.metal
    for(let j=0;j<=n;j++){
      const i=start+(n+1)*k+j
      if(skin&&look.skirt){
        // Front and back have different muscle insertions. Carry each
        // belly across several rings, ending above the elbow crease.
        const h=-m.xyz[i*3+1]
        const a=(j%n/n-.5)*tau,f=Math.cos(a),out=s*Math.sin(a)
        const tone=(fit.female?.65:1)*(1-.54*fit.build.weight)
        const bell=(centre,spread)=>Math.exp(-(((h-centre)/spread)**2))
        const roll=f>0?(look.study?bell(.189,.061):bell(.201,.052)):bell(.18,.067)
        const divide=bell(.155,.034)*Math.max(0,out)
        const elbow=bell(.285,.032)
        const extensor=bell(.401+.023*f,.068)
        const ease=Math.min(1,Math.max(0,(h-.113)/.033))
        m.xyz[i*3]+=s*w*tone*ease*(out*(.0022*roll-.0020*divide-.0021*elbow)+.0021*extensor)
        m.xyz[i*3+2]+=w*tone*ease*(.006*f*roll+.0014*extensor-.0032*elbow)
        for(let k=0;k<3;k++)m.rgb[i*3+k]*=1+tone*(.045*roll-.083*divide-.04*elbow)
      }
      if(skin)m.uv[i]=[(atlas+22+366*j/n)/total,.07+1.27*(.04-m.xyz[i*3+1])]
      if(metal)m.uv[i]=[1-19/total,.52]
      if(os){
        const theta=((j%n)+.5)*tau/n
        const along=m.xyz[i*3+1]+A+B
        const slope=along>.0375&&along<.084&&!look.study?Math.sin(Math.PI*(along-.0375)/.0465):0
        m.xyz[i*3+1]+=slope*.008*Math.cos(theta+s)
      }
    }
  }
  if(!os&&(look.id==='formal'||look.id==='suit')){
    // Three cuff buttons and a folded vent turn with the forearm.
    const gold=color(look.metal)
    for(let j=0;j<3;j++){
      const y=-A-B+.046+j*.013,x=s*w*(.046+.0002*j)
      m.rod(sleeve,j===0?gold:shade(gold,.79),[x-s*.004,y,-.011],[x+s*.002,y,-.011],.005,.0045,6)
    }
  }
}

export function handPigment(r,start){
  const m=r.body,{w,total}=m.atlas
  for(let i=start;i<m.xyz.length/3;i++){
    const x=m.xyz[3*i],y=m.xyz[3*i+1],z=m.xyz[3*i+2]
    m.uv[i]=[(w+207+142*Math.sin(14*x+9*z))/total,.51+.38*Math.sin(5*y)]
    for(let k=0;k<3;k++)m.rgb[i*3+k]*=1.2
  }
}
