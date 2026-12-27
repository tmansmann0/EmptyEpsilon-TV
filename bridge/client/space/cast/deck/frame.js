import {tau} from './geometry.js'
import {paintFashion,skinPoint} from './wardrobe.js'

const {abs,sin,cos,sign,exp,max,min}=Math
const bell=x=>exp(-x*x)
const mix1=(a,b,t)=>a+(b-a)*t
const ease=(x,a,b)=>{
  const t=min(1,max(0,(x-a)/(b-a)))
  return t*t*(3-2*t)
}

// The shoulder span and the depth of the ribs are separate controls.
// A soft build obscures some of the surface landmarks, without removing
// the underlying taper or changing the location of the arm pivots.
export function muscleTone(fit){
  const {weight,shoulders,chest,thigh}=fit.build
  return (.41+.32*shoulders+.22*chest+.12*thigh)*(1-.91*ease(weight,.14,.95))
}

// Continue the curve of the lower ribs past the waistband of the top.
// The groove follows the spine. Its depth fades before the rear seam.
function lumbar(fit,tone,h,u){
  const c=Math.sqrt(max(0,1-u*u)),mass=fit.build.weight
  const width=fit.back-.009+.005*mass,reach=fit.rear
  const curve=ease(h,.291,.432)
  const depth=mix1(width,reach+.003,curve)
  const groove=(.006+.004*tone)*bell(u/.141)-.006*tone*bell((u-.304)/.203)
  return -(c**.89)*depth+groove*(1-ease(h,.313,.403))
}

export function thorax(r){
  const {fit,body:{xyz,skinEnd:start}}=r
  const exercise=r.look?.study,tee=r.look?.id==='tee'
  const layer=exercise?0:tee?.007:r.look?.suit||r.look?.id==='jacket'?.006:.004
  const {chest,shoulders,weight,bust,bustHeight}=fit.build
  const tone=muscleTone(fit),girth=weight*(.58+.42*weight)
  const frame=.133+.031*chest+.027*girth+.013*shoulders
  const breastbone=.097+.019*chest+.022*girth+.012*ease(girth,.34,.91)
  const scapula=.100+.018*chest+.023*girth
  const volume=.006+.012*tone+.005*bust+.004*chest+.006*girth
  const shelf=.152-.016*bustHeight+.017*weight
  const waist=fit.waistSpan
  // A broad pectoral surface fans up to the anterior deltoid. Its outside
  // edge turns in above the ribs, with a shallower return at the sternum.
  for(let k=4;k<=11;k++)for(let j=0;j<=32;j++){
    const p=(start+k*33+j)*3
    const y=-xyz[p+1],a=tau*(j/32-.5),s=sin(a),c=cos(a),u=abs(s)
    const arm=1-ease(y,.062,.154),lower=ease(y,.139,.304)
    const span=mix1(frame,waist,lower)+.015*tone*bell((y-.145)/.065)
    const sternum=ease(u,0,.18)*bell((u-.189)/.14)*bell((y-.127)/.084)
    const width=sign(s)*(u**.958*(span-.008*arm)-(c>0?.010:.006)*sternum)
    const flank=.0035*bell((y-.222+.059*u)/.054)*bell((u-.8)/.23)
    const rib=mix1(breastbone,fit.belly+.006*weight,lower)
    const edge=shelf+.012*bell((u-.39)/.31)-.057*u**3
    const turn=1-ease(y,edge-.026,edge+.044+.041*weight)
    const crest=ease(y+.054*u,.006,.129)*turn
    const plane=(.22+1.07*bell((u-.453)/.42))*(1-ease(u,.58,.952))
    const pec=volume*crest*plane
    const fold=bell((y-edge-.025)/.021)*plane
    const ribs=bell((u-.722)/.182)*bell((y-.198-.041*u)/.056)
    const centre=bell(u/.102),pad=bell((u-.232)/.218)
    const division=bell((y-.237+.014*u)/.010)
    const absZ=ease(y,.162,.203)*(.014*pad-.005*centre-.007*division*pad)
    const chestZ=abs(c)**.842*rib+pec+tone*(absZ+.009*ribs-.009*fold-.014*centre*turn)
    const sweep=bell((u-.476)/.326)*bell((y-.122)/.071)
    const backZ=mix1(-(abs(c)**.855)*scapula-.005*tone*sweep,lumbar(fit,tone,y,u),ease(y,.122,.302))
    const join=ease(y,.052,.098),rim=arm*ease(u,.38,.994)
    // Cloth bridges the groove at the sternum and hangs off the
    // pectoral plane. Side seams still follow the same rib cage.
    const transition=exercise?1:1-ease(y,.188,.275)
    const shirt=layer*(.8+.4*lower)
    const centreFront=chestZ+shirt*c+tone*(.012*centre*turn+.007*fold-.007*ribs-.73*absZ)
    const z=c>0?(exercise?chestZ:centreFront):backZ+c*shirt
    xyz[p]=mix1(xyz[p],width+s*(flank+shirt),join*(1-rim)*transition)
    xyz[p+2]=mix1(xyz[p+2],z,join*(1-.84*rim)*transition)
  }
}

// Carry the acromion inward over the scapula. On Osari the upper
// rows inherit the steep throat flange, so ease their fall into the
// socket instead of letting the inner shoulder jump above the collar.
function shoulderSlope(r){
  const {fit,armholes:first,body:{xyz}}=r
  const tone=muscleTone(fit)*(fit.female?.69:1)
  const drop=[0,.006,.018,.027,.022]
  // Ease the lateral root of the neck into the slope of the trapezius.
  for(let k=17;k<20;k++)for(let j=0;j<=32;j++){
    const p=3*(first+33*k+j),side=abs(sin(tau*j/32))
    xyz[p]+=sign(xyz[p])*(k===17?.005:k===18?.008:.004)*side**4
    xyz[p+1]-=.001*side**4
  }
  if(fit.osari){
    // Spread the advance of the sternal head over the four courses
    // between the neck root and the clavicle. The old front courses
    // turned through the same depth twice at the inner ends of the bone.
    const throat=[.0027,.0065,.0067,.0038]
    for(let k=15;k<=18;k++)for(let j=-5;j<=5;j++){
      const p=3*(first+33*k+16+j)
      xyz[p+2]-=throat[k-15]*bell(xyz[p]/.091)
    }
  }
  for(const s of [-1,1])for(const back of [false,true]){
    for(let k=12;k<=16;k++){
      const centre=first+k*33+(back?s>0?32:0:16),step=back?-s:s
      const root=3*centre,outer=3*(centre+6*step)
      const h=xyz[root+1],reach=abs(xyz[outer])
      for(let j=back||s>0?0:1;j<6;j++){
        const p=3*(centre+j*step),t=j/6
        const x=abs(xyz[p])
        if(fit.osari){
          const f=k===12?.21:k===13?.61:.79
          const y=mix1(back?h-drop[k-12]:h,xyz[outer+1],t**1.41)
          xyz[p+1]=mix1(xyz[p+1],y,f)
          xyz[p]=s*mix1(x,reach*sin(t*1.411)/.987,f)
        }
        if(!back){
          const arc=bell((x-.069)/.064)
          const ridge=bell((k-15.43+.42*(x/.132)**2)/.61)
          const notch=bell(x/.022)
          xyz[p+2]+=tone*arc*(.007*ridge-.004*bell((k-14.4)/.75))
          if(!fit.female){
            const b=1-ease(k,12,15.5)
            const blend=bell((x-.055)/.059)
            xyz[p]-=s*b*min(.015,x*.34)*blend
            xyz[p+2]+=tone*b*(.005*arc-.011*notch)-.007*b*bell((k-12)/.66)*arc
          }
        }
      }
    }
  }
}

// Let the blades meet the rib cage on a diagonal. The narrow hollow
// down the back broadens at the waist. Leave the 16 socket vertices
// exactly as authored so that a moving arm always seals the aperture.
export function upperBack(r){
  const {body:{xyz,skinEnd:first},fit}=r
  const open=r.look?.skirt
  if(open)shoulderSlope(r)
  const muscle=muscleTone(fit)
  const tone=(fit.female?.9:1)*(.43+.76*muscle)*(open?1:r.look?.id==='tee'?.52:.325)
  const width=fit.shoulder/.186
  for(let k=5;k<=(open?19:14);k++)for(let j=0;j<=32;j++){
    const col=min(j,32-j)
    if(col>8||k>=12&&k<=16&&col>=6)continue
    const p=3*(first+k*33+j),x=abs(xyz[p])/width,h=-xyz[p+1]
    if(fit.osari&&k>=17){
      if(k===17)xyz[p+1]-=.010*bell(x/.086)
      xyz[p+2]+=(k===18?.0027:k===17?.0017:0)*bell(x/.063)
    }
    const side=sign(xyz[p]),nape=ease(h,-.044,-.001)
    const low=1-ease(h,.182,.256),gate=nape*low
    const flank=ease(col,3,7.5)*(1-ease(h,.182,.239))*ease(h,.055,.124)
    const spine=bell(x/.024)*(.73+.27*bell((h-.106)/.061))
    const traps=bell((x-.032-.36*max(0,.09-h))/.041)*bell((h-.018)/.063)
    const ridge=bell((x-.102+.245*(h-.049))/.045)
    const blade=ridge*bell((h-.078-.30*(.100-x))/.067)
    const hollow=ridge*bell((h-.150+.42*(x-.079))/.035)
    const long=bell((x-.036)/.029)*bell((h-.161)/.104)
    const lat=bell((x-.137+.18*(h-.080))/.050)*bell((h-.142)/.076)
    let relief=.014*spine-.011*traps-.020*blade+.009*hollow-.010*long-.011*lat
    if(r.look?.study){
      // The top of the blade carries into the rear head of the deltoid.
      const sweep=bell((h-.052+.39*(x-.109))/.038)*bell((x-.109)/.058)
      const fold=bell((h-.122+.28*(x-.119))/.037)*bell((x-.124)/.044)
      const inner=bell((x-.056-.167*(.123-h))/.023)*bell((h-.079)/.046)
      const diagonal=bell((h-.144+.84*(x-.074))/.038)*bell((x-.086)/.059)
      relief+=muscle*(.012*inner-.009*sweep+.010*fold-.009*diagonal-.003*long)
    }
    xyz[p+2]+=tone*gate*relief*(1-ease(col,5,8))
    const spread=.009*lat+.008*bell((h-.120)/.058)
    xyz[p]+=side*tone*flank*spread*(r.look?.study?1-ease(col,5.5,9):1)
  }
  if(r.look?.study)armFolds(r)
  if(fit.osari&&open){
    // Let the ribs turn inwards below the armhole, keeping its edge
    // fixed. Fade into the flank over three rows as the arm descends.
    const row=3*33
    for(const {side:s} of r.arms)for(let j=-2;j<=2;j++){
      const p=3*(first+12*33+16+s*8+j)
      const inset=s*max(0,.012+s*(xyz[p-row]-xyz[p]))*(1-.17*j*j)
      xyz[p-row]-=inset
      xyz[p-2*row]-=.57*inset
      xyz[p-3*row]-=.23*inset
    }
  }
}

// The front and rear heads of the deltoid sit between two different
// surfaces. Ease the depth across those junctions before cutting trim.
function armFolds(r){
  const {body:{xyz},armholes:first}=r
  for(const {side:s,seamStart} of r.arms){
    // Continue the edge of the latissimus into the outside of the rib
    // cage. A high reach exposes the short underarm strips below it.
    if(!r.fit.female)for(let k=8;k<=11;k++)for(let j=-2;j<=2;j++){
      const i=3*(first+k*33+16+s*(8+j)),row=3*33
      const side=.5*(xyz[i-row]+xyz[i+row])
      const curve=.5*(xyz[i-3]+xyz[i+3])
      const arch=bell((k-10.48)/1.26)*bell(j/2.2)
      xyz[i]=mix1(xyz[i],.66*side+.34*curve,.83)+s*.007*arch
    }
    // Descend into the front fold over two columns. Leave the centre
    // of the chest and the top of the shoulder in their original frames.
    for(let k=11;k<=14;k++){
      for(let j=4;j<=5;j++){
        const i=3*(first+k*33+16+s*j),t=bell((k-12)/1.12)*(j===5?1:.42)
        xyz[i]-=s*t*.0045
        xyz[i+1]-=t*.010
      }
    }
    const marks=r.body.markNormals??=[]
    for(const j of [3,4,5,6,10,11,12,13,14]){
      const front=j<=6,step=front?-s:s
      const rim=first+(front?18-j:j+2)*33+16+s*8+step*2
      const p=seamStart+j
      const arc=[rim+step*3,rim+step*2,rim+step,rim,p,p+16,p+32,p+48,p+64]
      const blend=front?(j===3?.27:.49):(j===10?.29:.59)
      // At the front the narrow folds meet much broader chest facets.
      // Average along each row and down the turn beneath the arm.
      if(front){
        const a=rim-s
        marks.push([a,a,a-s,a-2*s,.48,.42],[rim,rim,a,p,.29,.36],[p,p,rim,p+16,.43,.44])
        if(j===6){
          for(const v of [a-s,a,rim]){
            marks.push([v,v,v-33,v+33,.50,.31],[v-33,v-33,v,v-66,.46,.41])
          }
          marks.push([a,a,a-s,a+33,.38,.39],[rim,rim,a,rim+33,.38,.48])
          marks.push([a-33,a-33,a-33-s,a,.59,.21],[rim-33,rim-33,a-33,rim,.53,.24])
          marks.push([rim+s,rim+s,rim,rim+2*s,.55,.35],[p,p,rim,p-1,.48,.30],[p+1,p+1,p,p+2,.56,.33])
        }
      }
      for(let pass=0;pass<3;pass++){
        let a=xyz[3*arc[0]+2]
        for(let i=1;i<arc.length-1;i++){
          const b=3*arc[i]+2,t=xyz[b],c=xyz[3*arc[i+1]+2]
          xyz[b]=mix1(t,(a+c)*.5,blend)
          a=t
        }
      }
    }
    // The compressed underside expands into a long arch when the arm
    // lifts. Orient its normals along that arch using the opposing folds.
    const arch=[.67,.66,.56,.40,.22,.11]
    for(let i=0;i<arch.length;i++){
      const mid=seamStart+16*i+8,w=arch[i]
      marks.push([mid,mid,seamStart+6,seamStart+10,1-w,w*.44])
      for(const d of [-1,1]){
        marks.push([mid+d,mid+d,mid,mid+2*d,1-w,.69*w])
        marks.push([mid+2*d,mid+2*d,mid+d,mid+3*d,1-w*.56,.29*w])
      }
    }
  }
}

// Close the torso directly onto the 24-point rise in the pelvis frame.
// The waistband and the skin share positions, but have independent UVs.
export function closeBody(r,last,covered=false){
  const {body:m,look,skirtJoin:rise}=r
  // Align the exposed waist with the dorsal slope at the base of the
  // training top.
  if(!r.fit.female){
    const tone=muscleTone(r.fit)
    for(let k=0;k<9;k++)for(let j=0;j<=32;j++){
      if(j>=8&&j<=24)continue
      const p=3*(last-33*k+j)
      m.xyz[p+2]=lumbar(r.fit,tone,-m.xyz[p+1],abs(sin(tau*j/32)))
    }
  }
  if(!covered)for(const i of rise){
    paintFashion(r,i,look.skin,.956,true)
    skinPoint(m,i,m.xyz[3*i],m.xyz[3*i+1],m.xyz[3*i+2])
  }
  let p=0,q=0
  while(p<rise.length-1||q<32){
    const a=rise[p],b=last+q
    if((p+1)*32<=(q+1)*(rise.length-1))m.faces.push(a,rise[++p],b)
    else{m.faces.push(a,b+1,b);q++}
  }
  delete r.skirtJoin
}
