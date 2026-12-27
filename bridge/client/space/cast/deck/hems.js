import {flounce,fitLeg} from './flounce.js'
import {shoe} from './shoes.js'
import {trousers,mount} from './trousers.js'
import {color,mix,tau} from './geometry.js'

const {sin,cos,abs,max,min,sign}=Math
const round=(v,p=.91)=>sign(v)*abs(v)**p
const lerp=(a,b,t)=>a+(b-a)*t
const step=(a,b,x)=>{
  const t=min(1,max(0,(x-a)/(b-a)))
  return t*t*(3-2*t)
}

export function civilBelt(r){
  const {body:m,hip,fit:{belt,front,rear,osari},look:l}=r
  const {id,cloth,trim,metal,pants,second}=l
  const skirt=id==='evening'||id==='dress'
  const tailored=id==='suit'||id==='formal',street=id==='casual'
  if(l.cocktail||id==='tee'||(!osari&&(skirt||tailored)))return
  const plain=!osari&&id==='jacket'
  const base=color(plain?second:skirt?cloth:pants)
  const band=color(osari?second:street?l.shoe:cloth)
  const edge=mix(band,trim,osari?.71:.23)
  // A dipped sash on the Osari, a leather belt with jeans.
  // Recess the ribbing under the bomber jacket.
  const start=m.xyz.length/3,n=24
  const path=plain?[[.028,-.011,base,.78],[.039,.002,base,1],[.061,.002,base,1],
    [.095,-.008,base,1],[.103,-.016,base,.94]]:[[.039,-.008,base,.62],[.043,.005,base,.87],[.05,.005,base,1.09],
    [.051,.007,edge,.84],[.055,.007,band,1.12],[.079,.005,band,.94],
    [.083,.005,edge,1.09],[.085,.002,base,.93],[.094,-.004,base,1.05],[.102,-.016,base,.75]]
  // The sash rises in a single line from its piping to the hidden edge.
  if(osari)path.splice(8,1)
  for(const [y,d,c,g] of path){
    for(let j=0;j<n;j++){
      const a=j*tau/n,s=sin(a),q=cos(a)
      const tilt=osari?(.011*s-.007*q+.005*sin(2*a))*(1-step(.08,.102,y)):0
      m.vertex(hip,(belt+d)*round(s),y+tilt-.003*q,((q>0?front:rear)+d)*round(q),c,g)
    }
  }
  m.strip(start,n,path.length)
  if(plain)return
  const offset=osari?.67:0
  mount(r,offset,()=>{
    if(osari){
      // A polished, split shell and a suspended pearl.
      m.plate(hip,metal,[[-.034,.067,.008],[-.018,.088,.009],[.027,.093,.007],
        [.012,.068,.01],[-.012,.056,.008]],.014)
      m.plate(hip,trim,[[-.023,.069,.017],[-.014,.079,.018],[.012,.085,.014],
        [0,.071,.018]],.009)
      m.oval(hip,metal,.008,.054,.013,.009,.011,.008,6)
    }else if(id!=='jacket'){
      m.box(hip,metal,0,.064,.009,.052,.025,.006)
      m.box(hip,band,.002,.064,.013,.035,.016,.004)
    }
  })
}

function cut(r){
  const {look:l,fit:{osari}}=r
  const evening=l.id==='evening',formal=l.id==='formal'
  const casual=l.id==='casual'||l.id==='tee',jacket=l.id==='jacket'
  const skirt=l.skirt,suit=formal||l.id==='suit'
  const fabric=l.study?color(l.cloth):skirt?mix(l.ink,l.cloth,.19):color(l.pants)
  return {evening,skirt,formal,casual,jacket,suit,osari,fabric}
}

function pockets(r,leg,style,pattern){
  const {body:m,look:l}=r,{side:s}=leg
  const {casual,fabric}=style
  const {stitch,rows}=pattern
  // Slanted pockets follow the actual seat. The thread and flap share
  // the same blended points as the trousers, even in a long stride.
  function seam(indices,dx,dz,paint){
    let prev
    for(const [k,j] of indices){
      const [row]=rows[k],a=row[j],p=3*a,x=m.xyz[p]*s,z=m.xyz[p+2],y=m.xyz[p+1]
      const top=stitch(j,x+dx,y+.003,z+dz,paint,1.27,0)
      const base=stitch(j,x+dx,y-.003,z+dz,fabric,.39,0)
      pattern.follow(top,a);pattern.follow(base,a)
      if(prev)m.faces.push(...prev,base,prev[0],base,top)
      prev=[top,base]
    }
  }
  const thread=mix(fabric,l.trim,casual?.52:.16)
  seam([[2,3],[4,4],[5,5],[6,6]],.003,.003,thread)
  seam([[4,8],[4,9],[4,10]],.001,-.004,thread)
}

// Sew the top of the skirt or coat directly to the shaped torso. The
// two patterns need not have equal counts at the waist.
function closeWaist(r,start,count,side){
  const {body:m,chest}=r
  const [first,last]=m.panelSeams.find(([i])=>m.joints[4*i]===chest.slot&&abs(m.xyz[3*i+1]+.39)<1e-5)
  const n=last-first,half=n/2
  const shift=side===undefined?0:r.look.id==='formal'?2:1
  const steps=side===undefined?n:side?half-shift:half+shift
  const across=i=>first+((side===undefined?half:side?n:half+shift)-i+n)%n
  // Duplicate the join in torso coordinates for normal generation. Both
  // copies still move exactly together after skinning in the two frames.
  const waist=r.hip.children.find(b=>b.name==='Waist')
  const begin=m.xyz.length/3
  for(let j=0;j<count+(side===undefined?0:1);j++){
    const k=Array.isArray(start)?start[j]:start+j,p=3*k
    const i=m.vertex(waist,m.xyz[p],m.xyz[p+1]-waist.position.y,m.xyz[p+2],color(r.look.cloth))
    for(let c=0;c<3;c++)m.rgb[3*i+c]=m.rgb[p+c]
    m.uv[i]=m.uv[k]
    m.panelSeams.push([k,i])
  }
  if(r.look.cocktail){
    // The bias drape goes directly to this ring, without a waistband.
    r.skirtJoin=Array.from({length:count+1},(_,j)=>begin+(count*1.5-j)%count)
    return
  }
  const below=i=>begin+(side===undefined?i%count:i)
  let i=0,j=0
  while(i<steps||j<count){
    const a=across(i),b=below(j)
    if((i+1)*count<=(j+1)*steps)m.faces.push(a,across(++i),b)
    else m.faces.push(a,below(++j),b)
  }
  if(r.placket&&side!==undefined){
    // Run the last two centimetres of braid from the front placket
    // to the outer corners of the vent, over the waist join.
    const k=3*(side?begin+count:begin)
    const corner=m.vertex(waist,m.xyz[k],m.xyz[k+1],m.xyz[k+2]+.002,color(r.look.second))
    m.uv[corner]=m.uv[r.placket[side]]
    r.placket.push(corner)
    if(side){
      const [a,b,c,d]=r.placket
      m.faces.push(a,c,b,b,c,d)
      delete r.placket
    }
  }
}

// On the evening dress the cloth is gathered into a brooch just above
// the wrap. The waist and the skirt share this curved line of stitches.
const knot=3*tau/32
const pinch=a=>Math.exp(-18*(1-cos(a-knot)))
const bias=a=>.032+.015*sin(a+.18)-.013*cos(2*a+.39)+.023*pinch(a)

function satin(r,start,cols){
  const {body:m,hip,look,fit:{belt,front,rear}}=r
  const {w,total}=m.atlas
  const n=32,begin=m.xyz.length/3
  const silk=color(look.cloth),shadow=mix(silk,look.second,.42)
  const glint=mix(silk,look.trim,.093)
  const courses=[
    [0,0,silk,.96],[.30,.004,silk,1.25],[.49,-.001,shadow,.74],
    [.83,.005,silk,1.23],[.93,.004,glint,1.36]]
  for(const [t,d,dye,gain] of courses)for(let j=0;j<n;j++){
    const a=-j*tau/n,s=sin(a),c=cos(a),pull=pinch(a)
    const y=lerp(.087+.005*sin(a-.24),bias(a),t)+.004*sin(3*a+t*1.63)*sin(t*Math.PI)*(1-pull)
    const ease=(.1-y)/.089
    const fold=d*(1+.34*pull)
    const x=round(s,.85)*(belt-.016+.022*ease+fold)
    const z=round(c,.86)*((c>0?front:rear)-.014+.021*ease+fold)
    const i=m.vertex(hip,x,y,z,dye,1.49*gain)
    m.uv[i]=[(w+433+476*abs(2*j/n-1))/total,.08+1.39*(.08-y)]
  }
  m.strip(begin,n,courses.length)
  closeWaist(r,begin,n)
  const above=i=>begin+n*(courses.length-1)+(i+n-3)%n
  const below=j=>start+j
  let i=0,j=0
  while(i<n||j<cols-1){
    const a=above(i),b=below(j)
    if((i+1)*(cols-1)<=(j+1)*n)m.faces.push(a,above(++i),b)
    else m.faces.push(a,below(++j),b)
  }
  for(let k=0;k<8;k++)m.panelSeams.push([start+k*cols,start+k*cols+cols-1])
  // Faceted gold lozenge set flush against the gathered cloth.
  const x=m.xyz[3*above(0)],y=m.xyz[3*above(0)+1]+.008,z=m.xyz[3*above(0)+2]+.002
  const point=(dx,dy,dz)=>[x+.91*dx+.42*dz,y+dy,z-.42*dx+.91*dz]
  m.plate(hip,look.metal,[point(-.019,0,0),point(.003,.018,0),
    point(.02,.007,0),point(-.002,-.018,.001)],.009)
  m.plate(hip,look.trim,[point(-.011,0,.005),point(.002,.012,.005),
    point(.013,.005,.005),point(-.002,-.011,.006)],.008)
}

// The two Trouser joints have matching pelvis-space bind frames. Pin
// the waist to the pelvis, ease over the outer thighs, then bridge the
// unsupported cloth across the knees with weights from both sides.
function skirt(r,style,pair){
  const {body:m,look:l,fit:{belt,front,rear,build:{weight}},hip}=r
  const {evening,osari}=style
  const gown=evening&&!osari
  const {width,projection,depth}=pair[0]
  const fabric=color(l.cloth),shadow=color(l.second)
  const piping=color(osari?l.trim:l.metal)
  const {w,total}=m.atlas
  const n=48,cols=evening?n+1:n,start=m.xyz.length/3
  const hemWidth=max(width+.004,.197+.017*weight)+(osari?evening?.113:.101:evening?.014:.052)
  const hipDepth=min(front+.009,depth+.031)
  const profile=[
    [.065,belt-.003,front-.007,rear-.002,0],
    [.036,belt+.004,front+.003,rear+.007,.008],
    [.006,lerp(belt,width,.51)+.005,front+.004,lerp(rear,projection,.66)+.008,.065],
    [-.025,lerp(belt,width,.88)+.005,lerp(front,hipDepth,.47)+.008,projection+.005,.24],
    [-.061,width+.008,hipDepth+.006,projection+.008,.47],
    [-.093,width+.009,depth+.018,lerp(projection,depth,.31)+.011,.78],
    [-.139,width+.009,depth+.014,depth+.006,1],
    [-.192,lerp(width+.007,hemWidth,.31),depth+.01,depth+.001,1],
    [-.257,lerp(width+.008,hemWidth,.63),depth+.01,depth,1],
    [-.322,lerp(width+.008,hemWidth,.84),depth+.013,depth+.002,1],
    [-.377,hemWidth-.003,depth+.017,depth+.007,1],
    [-.389,hemWidth-.001,depth+.018,depth+.01,1],
    [-.395,hemWidth,depth+.019,depth+.01,1],
    [-.404,hemWidth+.001,depth+.02,depth+.011,1],
    [-.406,hemWidth-.004,depth+.014,depth+.005,1]]
  // Ease the cloth over the flexing hip in even increments instead
  // of transferring the full weight of the fold at the hip crease.
  if(gown){
    const flex=[0,.046,.15,.31,.53,.745]
    for(let k=1;k<flex.length;k++)profile[k][4]=flex[k]
  }
  const crown=[]
  for(let k=0;k<profile.length;k++){
    const [h,side,f,b,flex]=profile[k]
    const flare=step(.086,.4,-h),fall=step(0,.365,-h)
    for(let j=0;j<cols;j++){
      // The upper yoke of a fin skirt is smooth down to the hip.
      // Keep all samples at the slit and through the pleated train.
      if(osari&&k<4){
        if(j>3&&j<n-3&&j%2)continue
        if(!k)crown.push(j)
      }
      const t=gown?lerp(.17,.33,step(.18,.31,-h)):.33
      const u=evening&&j>0&&j<n?(t+(j-1)*(n-2*t)/(n-2))/n:j/n
      // The evening wrap crosses on the hip and opens over one knee.
      const slit=step(osari?.114:.173,.396,-h)
      // Keep the piped seam closed from the brooch to the split.
      // Above the split both edges have identical position and weights.
      const angle=gown?knot-.107*step(0,.163,.065-h)-.072*fall-tau*u-(1-2*u)*max(0,.52*slit-.14):
        evening?-.68-tau*u+(1-2*u)*(.14-.612*slit)+.128*fall:-tau*u
      const c=cos(angle),s=sin(angle)
      const edge=evening&&(!j||j===n)
      const lap=gown?(edge?.0016:0):evening?.011*(step(.87,1,u)-step(0,.13,.13-u))*(1-slit):0
      const drop=osari?evening?.356*step(-.02,.99,c)-.239-.066*s:
        .195*step(.05,.97,c)-.135+.069*s:evening?.081*s+.055*c:.032+.008*c
      const fin=osari?(evening?.098:.087)*(.5+.5*sin((evening?5:6)*angle+.43))**2:0
      const y=gown&&k<3?(k===0?bias(angle):k===1?.44*bias(angle):-.005+.11*bias(angle)):
        h+step(.183,.41,-h)*(drop-fin+.005*sin(angle*8))
      // One narrow valley and two unequal ridges in each knife pleat.
      const groove=evening?cos(8*angle+fall):[-.95,.57,1,-.03][j%4]
      const wave=step(.213,.424,-y)
      const fold=(.003+.008*flare)*fall*groove+lap
      // Drop close to the thigh until the folds pass the resting hand.
      const narrow=lerp(width+.003,side,wave)
      const radius=lerp(side,narrow,step(.068,.164,-y))+fold+(osari?.027*wave*sin(5*angle+.65):0)
      const ease=(.1-y)/.089
      const biasWidth=gown&&k===2?lerp(belt+.004,side,.68):side
      const x=round(s,.85)*(gown&&k<2?belt-.016+.022*ease+fold:radius+(biasWidth-side))
      const reach=(c>0?f:b)+.019*fall+.014*(gown?step(.006,.134,-h):step(.04,.12,-h))*(1-step(.214,.31,-h))+(osari?.108*flare*step(0,1,-c):0)
      const z=round(c,.88-.29*step(.021,.19,-h))*((gown&&k<2?(c>0?front:rear)-.014+.021*ease:reach)+fold)
      const contrast=osari&&(k===10||k===11||evening&&(j<3||j>n-3))
      const dye=gown&&k===0?shadow:edge?piping:k===12||k===13?evening||osari?piping:shadow:contrast||k===14?shadow:fabric
      const gain=(k===14?.56:.97+.055*c)*(1+groove*fall*(evening?.105:.19))
      const positive=s>0?1:0,a=pair[positive],other=pair[1-positive]
      const lift=step(-.25,.48,-c)
      const rearFold=lift===1
      const forward=gown&&c>.075&&k<8
      const bone=rearFold?a.hem:forward?a.gather:a.thighBone
      const i=m.vertex(flex<1?hip:bone,x,y,z,dye,1.49*gain)
      if(flex<1){
        if(flex>0)m.blend.push([i,(forward?a.gather:a.thighBone).slot,flex*(.45+.55*step(0,.062,abs(x)))])
      }else{
        const span=.5*(1-step(0,.019,abs(x)))
        const sideFall=osari?step(.151,.287,abs(x))*step(.145,.348,-y):0
        if(span>0)m.blend.push([i,(rearFold?other.hem:forward?other.gather:other.thighBone).slot,span])
        else if(sideFall>0)m.blend.push([i,a.train.slot,sideFall])
        else if(lift>0&&!rearFold)m.blend.push([i,a.hem.slot,lift])
        if(lift>0&&abs(x)<.181)a.hem.length=max(a.hem.length,-y)
      }
      m.uv[i]=[(w+433+476*abs(2*u-1))/total,.08+(osari?.95:1.39)*(.08-y)]
    }
  }
  if(osari){
    const width=crown.length,upper=start+3*width,lower=upper+width
    m.strip(start,width,4,!evening)
    if(!evening)crown.push(n)
    for(let j=0;j<crown.length-1;j++){
      const a=upper+j,b=upper+(j+1)%width
      const c=lower+crown[j],d=lower+crown[j+1]%cols
      if(crown[j+1]-crown[j]===1)m.faces.push(a,b,c,b,d,c)
      else m.faces.push(a,b,c+1,a,c+1,c,b,d,c+1)
    }
    m.strip(lower,cols,profile.length-4,!evening)
  }else m.strip(start,cols,profile.length,!evening)
  if(gown)satin(r,start,cols)
  else if(!osari)closeWaist(r,start,n)
}

// Cut the quarters separately so the front and rear vents can part as
// one thigh lifts. Osari ceremonial tails lengthen into a folded fin.
function quarters(r,style,pair){
  const {hip,body:m,fit:{belt,front,rear},look:l}=r
  const {osari,skirt,evening,formal}=style
  const {width,projection,depth}=pair[0],{w,total}=m.atlas
  const fabric=color(l.cloth),facing=color(l.second),braid=color(l.trim)
  const metal=color(l.metal)
  const n=osari?16:14
  if(osari&&!skirt)r.coatGather=r.joint(hip,'Train.Coat')
  const left=m.xyz.length/3
  for(let side=0;side<2;side++){
    const s=side?1:-1,thigh=pair[side].thighBone
    const vane=pair[side].vane
    const start=m.xyz.length/3
    const stations=osari?[0,.13,.31,.53,.75,.914,.938,.983,1]:
      [0,.12,.28,.41,.59,.76,.93,.978,1]
    for(const t of stations){
      for(let j=0;j<=n;j++){
        const v=side?n-j:j
        const u=v===0?0:v===n?1:.018+.964*(v-1)/(n-2)
        let y,x,z,edge=0
        const vent=(formal?.405:.1)*s*(1-step(.1,.9,t))
        const turn=step(.63,1,t)
        if(osari){
          // Overlap the pleated skirt at the flanks and sweep back. The
          // outermost point follows the fins on the crest and epaulets.
          const fin=sin(Math.PI*u)
          const crest=max(0,sin(tau*u-.45))**2
          const tail=step(.3,.78,u)*(1-step(.78,1,u))
          const long=skirt?evening?.415:.348:formal?.267:.151
          const hem=.02-long*(.24*fin+.54*tail+.73*crest+.36*u)
          y=lerp(.054,hem,t)
          const a=.34+.29*t+(Math.PI-.43-.4*t)*u
          x=sin(a);z=cos(a)
          edge=.008*t*(sin(4*tau*u+.5*t)+fin)
        }else{
          const notch=max(0,1-u*9)**2
          const hem=-(formal?.124:.099)-.008*u+.035*notch
          y=lerp(.077,hem,t)
          const opening=.016+.20*turn
          const a=lerp(opening+vent,Math.PI-.047*turn,u)
          x=sin(a);z=cos(a)
        }
        const fall=step(-.043,.045,-y)
        const back=step(-.051,.009,-y)
        const flare=step(.021,skirt?.365:.214,-y)
        const coat=osari?.014+.01*flare:.011
        const lip=coat+edge-(t===1?.006:0)
        const waist=osari?step(-.071,-.035,-y):step(-.104,-.031,-y)
        const breadth=lerp(belt-.018,belt+lip,waist)
        const f=lerp(front-.016,front+lip,waist)
        const b=lerp(rear-.016,rear+lip,waist)
        const room=!osari?0:skirt?.121*step(.197,.453,-y):
          .027*flare+.012*step(.019,.064,-y)*step(-.65,.33,z)
        const rx=lerp(breadth,width+lip,fall)+room
        const rz=z>=0?lerp(f,max(front,depth)+lip+.012,fall):lerp(b,projection+lip+.006,back)
        const px=s*round(x,.91-.14*fall)*rx
        const pz=round(z,.9-.31*(z>0?fall:back))*(rz+room*.32+(skirt?.022*flare:0))+(!osari&&!v?.003:0)
        const trim=osari&&(t===.938||t===.983||v===1||v===n-1)
        const dye=trim?(t===.938||v===1?braid:metal):v===0||v===n||t===1?facing:skirt?facing:fabric
        const shade=t===1?.55:v===0||v===n?.64:osari?.98+.16*cos(4*tau*u):.98+.04*z
        const hang=skirt?step(.052,.327,-y)*step(.093,.225,abs(px)):0
        // The rear vent follows the leg everywhere except on the stool.
        // Keep the lining and the sweeping outer fin independent.
        const lining=pair[side].vent&&pz<-.063?pair[side].vent:thigh
        // Keep the rear clear of the seat. Turn each front fin
        // around the haunch before letting the thigh carry its tip.
        const lift=vane?step(-.011,.16,-y)*lerp(.103,1,step(-.131,.003,pz)):0
        const roll=.4
        const gathered=vane&&y<0?r.coatGather:hip
        const i=m.vertex(hang?lining:lift>roll?vane.haunch:gathered,px,y,pz,dye,1.49*shade*(osari?1:.9))
        const follow=step(-.024,.151,-y)*(.65+.35*step(0,.063,abs(px)))
        if(vane){
          if(lift>roll)m.blend.push([i,vane.rearThigh.slot,(lift-roll)/(1-roll)])
          else if(lift)m.blend.push([i,vane.haunch.slot,lift/roll])
        }else if(hang>0)m.blend.push([i,pair[side].train.slot,hang])
        else if(follow>0)m.blend.push([i,lining.slot,follow])
        m.uv[i]=[(w+433+476*u)/total,.07+.86*t]
      }
    }
    m.strip(start,n+1,stations.length,false)
    if(!osari){
      closeWaist(r,start,n,side)
      // Buttoned through the high hip, then open below the waist.
      if(side)for(let k=0;k<4;k++){
        const i=left+k*(n+1),j=start+n+k*(n+1)
        m.faces.push(i,i+n+1,j,j,i+n+1,j+n+1)
      }
    }
  }
}

export function civilLeg(r,leg){
  const style=cut(r)
  const pattern=trousers(r,leg,style)
  if(!style.skirt&&!style.suit)pockets(r,leg,style,pattern)
  shoe(r,leg,style)
  if(style.skirt||style.suit){
    if(style.osari&&style.suit)pattern.vane=leg
    if(style.skirt&&!r.look.study){
      pattern.hem=leg.hem=r.joint(leg.upper,'Hem'+leg.label,-leg.upper.position.x)
      leg.hem.length=.362
      if((style.evening||r.look.cocktail)&&!style.osari)pattern.gather=leg.gather=r.joint(leg.upper,'Hem.Gather'+leg.label,-leg.upper.position.x)
      if(style.osari){
        pattern.train=leg.train=r.joint(leg.upper,'Train'+leg.label,-leg.upper.position.x)
        pattern.vent=leg.vent=r.joint(leg.upper,'Hem.Vent'+leg.label,-leg.upper.position.x)
      }
    }
    if(leg.side<0)r.firstPanel=pattern
    else{
      const pair=[r.firstPanel,pattern]
      if(r.look.study){
        // The shorts are the outside layer. Use their actual 24-point
        // waist ring in the same order as the cut of the bodice.
        const right=pair[0].rows[0][0],left=pair[1].rows[0][0]
        const band=[...right,...left.slice(1,-1).reverse()]
        closeWaist(r,band,band.length)
      }else if(r.look.cocktail)flounce(r,pair,closeWaist)
      else if(style.skirt)skirt(r,style,pair)
      if(style.suit||style.osari&&!r.look.study)quarters(r,style,pair)
      delete r.firstPanel
    }
  }
}

// Gather the back over the knees when they fold. The shin sweeps in
// toward the thigh as the foot lifts, leaving a shorter free length.
export function fitHem(r,seat=0){
  if(r.coatGather){
    r.coatGather.scale.y=1-.74*seat
    r.coatGather.position.y=.011*seat
  }
  for(let i=0;i<r.legs.length;i++){
    const {hem,lower,train,upper}=r.legs[i]
    fitLeg(r.legs[i],r.look?.cocktail)
    if(!hem)continue
    // Take up the back of the skirt at the seat. Keep the front on
    // the normal knee controls throughout the transition.
    if(r.look.cocktail){
      hem.scale.y=1-.51*seat
      hem.scale.z=1-.21*seat
      continue
    }
    hem.scale.z=1-(r.fit.osari?.648:.312)*seat
    const q=lower.quaternion
    const c=1-2*(q.x*q.x+q.z*q.z),s=Math.sqrt(max(.0001,1-c*c))
    const limit=.418-(.084-(r.fit.osari?c>0?.208:.224:c>0?.119:.163)*c)/s
    const gather=min(1,max(.18,(limit-.13)/(hem.length-.13)))
    hem.scale.y=gather
    hem.position.y=-.13*(1-gather)
    hem.position.z=(r.fit.osari?.023:.046)*seat
    // Roll the cloth toward the knee as it comes up to sit. The
    // transfer stops at the first open row, 257 mm from the hip,
    // preserving the fit at the kneecap and the free lower edge.
    const front=r.legs[i].gather
    if(front){
      const bend=step(.29,.695,-upper.quaternion.x)*(.545+.285*step(.103,.174,r.fit.front))
      front.scale.y=1-bend
      front.position.y=-.257*bend
    }
    // The long outside fins are free to hang behind the knee. Counter
    // a rising thigh around a pivot just below the high hip.
    if(train){
      // Leave the gold vent over the seat while the side panels
      // fall clear of the cushion. At zero it matches Trouser exactly.
      const {vent,femur,side}=r.legs[i]
      vent.quaternion.copy(upper.quaternion).invert().slerp(femur.quaternion,1-.88*seat)
      vent.position.set(-upper.position.x,.014*seat,.008*seat).applyQuaternion(vent.quaternion)
      vent.scale.set(1+.178*seat,1-.743*seat,1+.011*seat)
      const tilt=upper.quaternion,fall=step(.07,.54,tilt.x*tilt.x+tilt.z*tilt.z)
      const turn=train.quaternion
      turn.set(-tilt.x*(.68+.155*seat)*fall,0,-tilt.z*.16*fall,tilt.w).normalize()
      train.scale.set(1-.16*fall-.435*seat,1-.21*fall-.164*seat,1-.221*seat)
      train.position.set(-upper.position.x*train.scale.x,.114*train.scale.y,0).applyQuaternion(turn)
      train.position.y-=.114
      train.position.z+=.077*seat
      train.position.x+=side*.182*seat
    }
  }
}
