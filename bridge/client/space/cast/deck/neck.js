import * as T from 'three'
import {skinPoint} from './wardrobe.js'
import {color,mix,tau} from './geometry.js'

const {sin,cos,abs,max,min,exp,PI}=Math
const smooth=T.MathUtils.smoothstep

// Same bind frame as Thorax, but parented to the skull. This lets a row
// of neck vertices inherit any fraction of a nod, twist or sideways tilt.
// Pivot beneath the skull. A nod carries the crown forward, not the throat
// backward through the coat.
function cervical(r){
  const p=r.head.position
  const bone=r.joint(r.head,'Cervical',-p.x,-p.y,-p.z)
  r.lever=new T.Vector3(0,r.kt?.065:r.kr?.075:.043,r.kt?.027:.018)
  r.pivot=p.clone().sub(r.lever)
  return bone
}

const lerp=(a,b,t)=>a+t*(b-a)
const bell=(x,w)=>exp(-(x*x)/(w*w))

// Size the complete head in its bind frame before stitching the open jaw
// to the neck. Bone scaling would also stretch the fixed end of the throat.
// Keep the chin at the same height and let long hair rest on the jacket.
function sizeHead(r){
  const {body:m,head:h,fit:{headWidth:x,headHeight:y,headDepth:z,osari}}=r
  const chin=osari?.1:.084
  for(let i=0,j=0;i<m.xyz.length;i+=3,j+=4){
    if(m.joints[j]!==h.slot)continue
    m.xyz[i]*=x
    m.xyz[i+1]+=Math.max(m.xyz[i+1],-chin)*(y-1)
    m.xyz[i+2]*=z
  }
  for(const shape of [m.blink,...Object.values(m.faceKeys??{})])for(const delta of shape){
    delta[1]*=x
    delta[2]*=y
    delta[3]*=z
  }
  const lift=chin*(y-1)
  h.position.y+=lift
  return lift
}

// The mandibular rim is open. Continue its exact vertex loop into
// the coat, so a grazing light can travel from the cheek to the throat.
function throat(r){
  const {body:m,head:h,chest:b,jaw:{rim,free,ear},a,kr,ex}=r
  const human=a.species==='human',male=a.sex==='male',os=a.species==='osari'
  const lift=r.fit?sizeHead(r):0
  const {x,y,z}=h.position
  // Author in head space, so the seam shares its vertex normals. A second
  // copy of this bind frame stays with the chest as the head turns.
  const anchor=r.joint(b,'Cervical',x,y,z)
  // Long locks root on the head but settle against the stationary yoke.
  if(m.hairWeights)for(const [i,weight] of m.hairWeights)m.blend.push([i,anchor.slot,weight])
  r.lever=new T.Vector3(0,kr?.102:ex?.096:human?.082:.088,human?-.023:kr?-.006:-.016)
  r.lever.y+=lift
  r.pivot=h.position.clone().sub(r.lever)
  const study=r.look?.study,bare=human&&r.look?.skirt
  const torso=(bare||study)&&color(r.look.skin)
  const skin=human?r.jaw.pigment.clone().multiplyScalar(1.28):color(a.skin).clone().multiplyScalar(os?1.18:1)
  const build=.64*(a.weight-.5)+.36*(a.cheeks-.5)
  const neck=r.fit?.neck??1
  const width=((kr?.094:ex?.074:human?male?.059:.052:male?.061:.055)+.012*build)*neck
  const depth=((kr?.085:ex?.071:human?male?.058:.052:male?.061:.056)+.009*build)*neck
  const exposed=r.look?.skirt
  // The athlete carries more muscle at the sides of the neck. Blend
  // back to the shirt opening without widening the collar itself.
  const strength=r.fit?.build.shoulders??0
  const fill=r.look?(male?.055:.023)+.039*strength:0
  const n=rim.length,chin=m.xyz[3*rim[0]+1]+y
  let prev=rim
  const columns=rim.map((id,j)=>{
    const k=min(j,n-j)
    const temple=kr?1.21:1.36
    const rad=ear?(k>ear?lerp(temple,PI,(k-ear)/(n/2-ear)):temple*(k/ear)**1.31):
      PI*(k/(n/2))**(human?1.29:1.26)
    const s=sin(rad)*(j>n/2?-1:1),f=cos(rad)
    return {s,f,rad,x0:m.xyz[3*id],y0:m.xyz[3*id+1]+y,z0:m.xyz[3*id+2]+z}
  })
  // The first four rows tuck below the jaw and turn at the hyoid.
  // The columns follow the sternocleidomastoid up from the sternum.
  // Each ring sets jaw transition, descent, width, depth, forward offset,
  // proportion carried by the head, and occlusion under the jaw.
  for(const [t,level,w,d,shift,v,gain] of [
    [.18,0,.817,.856,.008,.99,.68],[.44,0,.815,.856,.008,.963,.61],
    [.75,0,.814,.855,.008,.932,.58],[1,0,.807,.859,.008,.854,.64],
    [1,.215,.79,.861,.007,.73,.73],[1,.426,.806,.889,.006,.51,.81],
    [1,.656,.857,.919,.004,.25,.83],[1,.85,.93,.954,.002,.074,.78],
    [1,1,1,.98,0,0,.72],[1,1.25,1.08,1,-.002,0,.61],
    [1,1.6,1.177,1.05,-.004,0,.49],[1,2,1.3,1.11,-.005,0,.4]
  ]){
    if(r.look&&level>1)break
    const next=[]
    for(const {s,f,rad,x0,y0,z0} of columns){
      const anterior=max(0,f),back=max(0,-f)
      const hyoid=kr?.092+.008*(1-f):(human?exposed?.088:.096:.109)+.012*(1-f)
      // The jaw ends just under the ear. Ease the return of the skull
      // into the nape over a longer run than the fold below the chin.
      const nape=human||os?smooth(rad,1.18,2.29):0
      // The soft underside of the jaw turns into the neck before the
      // ear, letting the jaw keep its edge as the head rotates.
      const lower=study?(os?.012:.007)*smooth(f,-.62,.32):0
      const join=hyoid-((os?.024:.022)*nape)-lower
      const root=bare?.0515-.0125*f:exposed?.054-.016*f:r.look?.061-.006*f:(ear?.081:.069)-.010*f
      // Roll the underside of the chin into the larynx. Follow the
      // height of the actual jaw and arc upwards towards its angle.
      const under=human?smooth(f,-.17,.73):0
      const crest=lerp(join,max(root+.017+.021*(1-f),chin-.009+.025*(1-f)),under)
      const yy=lerp(crest,root,min(1,level))-.05*max(0,level-1)
      const side=bell(rad-(.45+1.17*v),.232)
      const ridge=side*bell(level-.55,.5)
      const tendon=1+(exposed?.043:.078)*ridge-(exposed?.014:.031)*bell(rad-(.78+1.18*v),.3)
      const cartilage=bell(rad,.328)*bell(level-.435,.21)
      const taperX=bare?w+.018-.05*level:exposed?w+.029-.036*level:r.look?w-.12*level:w
      const x1=s*width*(taperX+fill*(1-(study?.32:1)*level)+(kr?-.067:ex?.084:0)*v)*tendon
      const arch=kr?.006:ex?.003:bare?-.003-.001*level:-.003
      const trap=study?(os?.001:.005)*back*back*smooth(level,.16,1):0
      const scale=d-(exposed?.012*level:r.look?.08*level:0)
      const larynx=male?(study||human?.0026:.004):.002
      const z1=f*depth*scale*tendon+shift+arch*back+trap+larynx*cartilage+(kr?.022:ex?.01:0)*v
      // Round under the angle of the jaw and smooth the nape into the
      // sternomastoid. Leave the broad nonhuman snouts on their own arc.
      const round=human||os?bell(rad-1.68,.66):0
      const bend=t-.082*sin(tau*t)*round*(1-nape)
      const blend=bend+nape*(t*(.926+t*(.861-.787*t))-bend)
      const taper=human||os?bell(rad-1.876,.403)*t*(1-t):0
      const posX=lerp(x0,x1,blend)-(exposed?.008:.017)*taper*s
      const drop=kr?.022:ex?.029:os?.014:exposed?.012:.009
      const underside=lerp(y0,yy,t+t*(1-t)*(.76-1.95*t))
      const edge=lerp(y0,yy,t)-t*(1-t)*(.003+drop*anterior+(study?.008:.014)*round*(1-nape))+.005*anterior*sin(PI*t)*t
      const posY=lerp(edge,underside,under)
      const posZ=lerp(z0,z1,blend+(ear?.084:os?.35:.52)*t*(1-t)*anterior)+
        under*(.004*t*(1-t)+.0014*t*t)*(1-smooth(level,0,.4))
      const gain0=(exposed?.114*level:0)+(kr?.302:ex?.383:human?1:.88)*(gain+nape*.093*bell(t-.66,.38)*(1-min(1,level)))
        *(1+.128*ridge-.117*back+.078*cartilage)
      let i=free.pop()
      if(i===undefined)i=m.vertex(anchor,posX,posY-y,posZ-z,skin,gain0)
      else{
        m.xyz[3*i]=posX;m.xyz[3*i+1]=posY-y;m.xyz[3*i+2]=posZ-z
        m.rgb[3*i]=skin.r*gain0;m.rgb[3*i+1]=skin.g*gain0;m.rgb[3*i+2]=skin.b*gain0
        m.joints[4*i]=anchor.slot
      }
      // Let the temple pigment fall away gradually under the jaw.
      if(human)m.uv[i]=[m.uv[rim[next.length]][0],.57-.105*t-.164*level]
      if(human&&t<.75){
        const edge=3*rim[next.length],fade=1-smooth(t,0,.73)
        for(let j=0;j<3;j++)m.rgb[3*i+j]=lerp(m.rgb[3*i+j],m.rgb[edge+j]*(1-.28*t*anterior),fade)
      }
      if(human){
        const warmth=smooth(rad,.78,1.97)*smooth(t,.02,.78)*(bare?1-level:1)
        m.rgb[3*i]*=1+.061*warmth
        m.rgb[3*i+1]*=1-.075*warmth
        m.rgb[3*i+2]*=1-.165*warmth
      }
      if((bare||study)&&level>.4){
        const fade=smooth(level,.4,1),g=1.04-.069*back
        m.rgb[3*i]=lerp(m.rgb[3*i],torso.r*g,fade)
        m.rgb[3*i+1]=lerp(m.rgb[3*i+1],torso.g*g,fade)
        m.rgb[3*i+2]=lerp(m.rgb[3*i+2],torso.b*g,fade)
      }
      if(ear)m.uv[i]=null
      if(os)m.uv[i]=[m.uv[rim[next.length]][0],.333-.10*t-.093*level]
      if(study&&t===1)skinPoint(m,i,posX,posY,posZ)
      // Keep the angle under the ear turning with the jaw on a head tilt.
      const hinge=human&&t===1&&level===0?.075*bell(rad-1.17,.45):0
      if(v)m.blend.push([i,h.slot,v+hinge])
      next.push(i)
    }
    for(let j=0;j<n;j++){
      const k=(j+1)%n
      m.faces.push(next[j],next[k],prev[j],next[k],prev[k],prev[j])
    }
    if(study&&t===.75){
      // Continue the shoulder grain around the moving neck. Keep the
      // head atlas separate at the dark turn just beneath the jaw.
      prev=next.map(i=>{
        const p=3*i,k=m.vertex(anchor,m.xyz[p],m.xyz[p+1],m.xyz[p+2],skin)
        for(let c=0;c<3;c++)m.rgb[3*k+c]=m.rgb[p+c]
        skinPoint(m,k,m.xyz[p]+x,m.xyz[p+1]+y,m.xyz[p+2]+z)
        m.blend.push([k,h.slot,v])
        ;(m.panelSeams??=[]).push([i,k])
        return k
      })
    }else prev=next
  }
  if(r.look){
    // The last ring no longer moves with the head. Duplicate it in
    // chest space, sharing the normals across both bind frames. Start
    // at the nape to match the shoulder panel's unwrapped texture.
    const stitch=[]
    for(let k=0;k<n;k++){
      const j=(k+n/2)%n,i=prev[j],p=i*3
      const point=m.vertex(b,m.xyz[p]+x,m.xyz[p+1]+y,m.xyz[p+2]+z,skin)
      for(let d=0;d<3;d++)m.rgb[point*3+d]=m.rgb[p+d]
      // The copy belongs to the body atlas. Interpolating from the head
      // island here would draw a light band across the throat.
      if(bare){
        const {w,total}=m.atlas
        const u=k===0?0:.5+Math.atan2(m.xyz[p]+x,m.xyz[p+2]+z)/tau
        m.uv[point]=[(w+18+380*u)/total,.9]
      }else m.uv[point]=m.uv[i]
      ;(m.panelSeams??=[]).push([i,point])
      const angle=k===0?-PI:j>n/2?-columns[j].rad:columns[j].rad
      stitch.push([point,angle])
    }
    r.collar=stitch
  }
  r.jaw=null
  return width
}

export function fitNeck(r){
  const {body:m,head:h,chest:b,a,kr,ex,kt,ar}=r
  if(r.jaw){
    const male=a.sex==='male'
    h.position.y-=kr?.012:ex?.007:a.species==='human'?male?.018:.024:male?.013:.017
    return throat(r)
  }
  const joint=cervical(r),top=h.position.y,z=h.position.z
  const os=a.species==='osari',human=a.species==='human'
  const flesh=color(a.skin),build=a.weight-.5
  const span=kr?.096:ex?.074:os?.057:kt?.095:ar?.057:a.sex==='female'?.047:.054
  const width=span*(1+.23*build+.10*(a.cheeks-.5))
  const n=kt?20:ar?12:28
  const neck=mix(flesh,r.second,kt?.19:0)
  const lower=kt?.077:ar?.054:.047,upper=top-(kt?.046:.038)
  const tone=human?.74:kr?.57:ex?.69:kt?.43:os?.81:.96
  // Rings of muscle run from the upper sternum into the jaw hinge.
  // The wider rear sweep carries the nape into the back of the skull.
  function tube(stations,dye,armour=false){
    const start=m.xyz.length/3
    for(const [y,w,d,g] of stations){
      const v=smooth(y,lower,upper)
      for(let j=0;j<n;j++){
        const angle=tau*j/n,x=sin(angle),f=cos(angle)
        const tendon=Math.exp(-(((abs(x)-(.39+.51*v))/.19)**2))*max(0,f)
        const base=width*(1+(ar?.034:kt?0:.092)*tendon)
        const off=(z-(kt?.018:ar?.014:.009))*v-(1-v)*.005
        const back=max(0,-f)
        const depth=base*d*(1+back*(kt?.03:.125))
        const height=y+(armour?.012:0)*back
        const i=m.vertex(b,base*w*x,height,off+depth*f,dye,g*(1+.084*tendon-.04*back))
        if(v)m.blend.push([i,joint.slot,v])
      }
    }
    m.strip(start,n,stations.length)
  }
  if(kt){
    tube([[.004,1.02,.92,.67],[.063,1,.93,.98],[.092,.89,.89,.74],[.125,.9,.91,.79],
      [.154,.97,.98,.8],[.186,1,1,.64],[.221,1.03,1,.73],[top-.012,.94,.91,.4]],neck.clone().multiplyScalar(tone))
    // Overlap the socket with the thorax, then stack three telescoping
    // plates over the soft tissue, all using the same continuous bend.
    tube([[.022,1.34,1.25,.36],[.058,1.29,1.19,.75],[.075,1.17,1.1,.82],
      [.084,1.08,1.06,.43],[.081,.84,.8,.2]],neck)
    for(let j=0;j<3;j++){
      const y=.089+.043*j,w=1.012+.05*j
      tube([[y-.016,w-.09,w-.09,.31],[y+.008,w+.055,w+.025,.49],
        [y+.02,w+.068,w+.05,.78],[y+.026,w+.02,w,.64],[y+.034,w-.074,w-.09,.41]],neck,true)
    }
    return
  }
  const rows=[
    [.0,1.45,1.06,.54],[.035,1.32,1.05,.64],[.058,1.19,1.01,.81],
    [.077,1.055,.964,.93],[.098,.996,.964,.97],
    [top-.078,1.012,1.01,.88],[top-.059,1.13,1.08,.71],
    [top-.039,1.17,1.11,.58],[top-.015,1.02,.95,.41],[top,.74,.79,.34]]
  if(ar)for(const row of rows)row[1]*=.92
  if(os)for(const row of rows)row[2]*=.94
  tube(rows,neck.clone().multiplyScalar(tone))
  return width
}

// Exposed upper torso. Let the front of the throat reach the hollow
// between the clavicles, with the trapezius rising higher at the nape.
export function clavicles(r){
  if(!r.fit.osari)return humanYoke(r)
  const {body:{xyz},armholes:first,fit:{build}}=r
  const definition=1-.68*build.weight
  const reach=abs(xyz[3*(first+16*33+24)])
  for(let j=0;j<=32;j++){
    const a=(j/32-.5)*tau,f=cos(a)
    const front=smooth(f,.08,.88)
    for(let k=13;k<=20;k++){
      const i=3*(first+k*33+j),x=abs(xyz[i])
      const notch=bell(x,.020),arc=bell(x-.055,.051)
      const shape=front*(1-smooth(x,.110,.149))
      // Ease the ridge into the deltoid, including the back of the strap.
      const side=smooth(1-abs(f),.36,.88)
      if(k===17||k===18)xyz[i+1]-=side*(k===17?.0085:.004)
      const low=[-.045,-.027,-.016,-.009,-.002,.004,.012,.024][k-13]
      const bone=k===16||k===17
      const tendon=bell(x-(.016+.006*(k-17)),.012)
      xyz[i+1]=lerp(xyz[i+1],low+(bone?.005*arc-.003*notch:0)*definition,shape)
      const roll=bone?.0042*arc-.004*notch:k===15?-.0025*arc:k>17?.002*tendon:0
      xyz[i+2]+=shape*roll*definition
      if(k===14)xyz[i+2]+=shape*max(0,xyz[i+2+33*3]+.005-xyz[i+2])
      // The trapezius flattens towards the acromion. Grade the shoulder
      // blade into the back of that arc as well as the front.
      if(k>=17){
        if(k===17)xyz[i]+=Math.sign(xyz[i])*side*.009
        if(f<0){
          // Carry the nape down to the shoulder blades on a single arc.
          const arc=smooth(-f,.22,.98)
          const nape=[.044,.046,.054,.064][k-17]
          xyz[i+1]=lerp(xyz[i+1],nape,arc)
          xyz[i+2]+=f*f*[.005,.001,.001,.002][k-17]
        }
      }
      const z=xyz[i+2]
      const t=smooth(x,.045,reach),hollow=z+.014
      const crown=.047-.037*t-(.40-.33*t)*hollow-4.6*hollow*hollow
      const cap=smooth(x,.048,reach-.003)*smooth(k,12,15)
      // Ease the scapula into the back of the shirt.
      xyz[i+1]-=.011*smooth(-z,.032,.074)*smooth(x,.026,.071)*(1-smooth(x,.09,.149))*smooth(k,13,16)*(1-smooth(k,17,19))
      xyz[i+1]-=cap*max(0,xyz[i+1]-crown)
      // Fair the rear courses into one continuous descent under the
      // shoulder binding, with no change to the moving armhole.
      if(f<0&&k>=15&&k<=18&&(k>16||min(j,32-j)<6)){
        const slope=smooth(x,.029,.071),outer=smooth(x,.080,.124)
        const drop=[-.004,-.006-.003*outer,.0035-.014*outer,-.0025][k-15]
        xyz[i+1]+=slope*smooth(-z,.022,.051)*drop
      }
    }
  }
}

// From the ribs to the shoulder ridge, each row goes from the sternum
// or spine to the fixed rim of the moving armhole. The next four rings
// turn up the neck, highest at the nape. Keep these indices for the
// fitted chain, binding and seams running over the bare shoulder.
function humanYoke(r){
  const {body:{xyz},armholes:first,fit:{build}}=r
  const definition=1-.44*build.weight
  const neck=xyz[3*(first+19*33+24)]-.013
  const reach=xyz[3*(first+16*33+24)]
  const full=max(0,neck-.053)
  const frontY=[-.046,-.027,-.016,-.009],backY=[-.042,-.019,.003,.018]
  const frontZ=[0,.092+.70*full,.085+.79*full,.079+.85*full]
  const backZ=[-.100,-.095,-.087-.55*full,-.080-.87*full]
  const crown=[.015,.026,.034,.043],throat=[-.001,.005,.013,.024],nape=[.030,.040,.049,.059]
  for(let j=0;j<=32;j++){
    const a=(j/32-.5)*tau,s=sin(a),f=cos(a),front=f>0
    const d=min(j,abs(j-16),32-j)
    if(d===5&&!front){
      // Roll the base of the shoulder blade into the back of the arm.
      const i=3*(first+12*33+j)+2
      xyz[i]=lerp(xyz[i],xyz[i+3*33],.43)
    }
    if(d<6){
      const u=sin(d*.191)/sin(6*.191),v=(1-cos(d*.21))/(1-cos(6*.21))
      const rimOffset=3*(6-d)*(s>=0?1:-1)*(front?1:-1)
      for(let h=0;h<4;h++){
        const i=3*(first+(13+h)*33+j),rim=i+rimOffset
        const x=lerp(abs(xyz[i]),abs(xyz[rim])*u,min(1,.4+.3*h))
        const y=lerp((front?frontY:backY)[h],xyz[rim+1],u**3)
        const z=lerp((front?frontZ:backZ)[h],xyz[rim+2],v)
        xyz[i]=Math.sign(s)*x
        xyz[i+1]=h?y:lerp(xyz[i+1],y,.82)
        // Retain the fitted depth of the upper chest below the clavicle.
        if(!front||h===3)xyz[i+2]=z
        else if(h)xyz[i+2]=lerp(z,xyz[i+2-3*33],h===1?.37:.13)
        // Carry the shoulder blade under the lower two rings of the
        // trapezius. The outside of this arc meets the armhole at v=1.
        if(!front&&r.look.skirt&&h>=2){
          const slope=bell(x-.042,.031)
          xyz[i+2]+=(h===3?.0048*slope-.0028:.0042*slope-.003)*(1-v)
        }
        if(front&&h===3){
          const ridge=bell(x-.052,.053),notch=bell(x,.018)
          xyz[i+1]+=(.005*ridge-.003*notch)*definition
          xyz[i+2]+=(.0057*ridge-.002*notch)*definition
        }
      }
    }
    const arc=abs(f)**1.18
    for(let h=0;h<4;h++){
      const i=3*(first+(17+h)*33+j),x=abs(xyz[i])
      xyz[i+1]=lerp(crown[h],(front?throat:nape)[h],arc)
      if(h===0){
        const hollow=bell(x,.019),bone=bell(x-.048,.049)
        xyz[i]=s*max(neck+.037,.79*reach)
        xyz[i+1]+=max(0,f)*(.004*bone-.002*hollow)*definition
        xyz[i+2]=f*(front?.074+.82*full:.071+.96*full)-.003
        xyz[i+2]+=max(0,f)*(.004*bone-.001*hollow)*definition
      }else if(front){
        xyz[i+2]+=.0016*bell(x-(.014+.005*h),.014)*definition
      }
      if(!front&&r.look.skirt){
        const ridge=bell(x-.038,.034)
        xyz[i+2]+=f*f*([-.0028,.004,.0058,.0075][h]-.004*(1-h/3)*ridge)
        xyz[i+1]+=f*f*[-.001,-.002,-.001,-.001][h]
      }else if(!front&&h===1)xyz[i+2]-=.0015*f
    }
  }
}
