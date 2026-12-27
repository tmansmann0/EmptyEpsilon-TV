import {color} from './geometry.js'
import {muscleTone} from './frame.js'
import {MathUtils,Vector3} from 'three'

const {smoothstep:step,lerp}=MathUtils
const {abs,exp,min}=Math
const bell=t=>exp(-t*t)

// Evening bodice, from the shoulder to the lower ribs. Each row spans
// a quarter of the 32-sided shell, from the sternum to the side seam.
// Offsets are in units of the wearer's fitted front projection. The
// upper slope broadens toward the arm. Below the fullest row the centre
// bridges both sides as the cloth returns to the ribs.
const flare=[0,-.014,.048,.126,.170,.128,.069,.016,0]
const shape=[
  [0,0,0,0,0,0,0,0,0],
  [.007,.041,.066,.086,.088,.068,.024,0,0],
  [.031,.140,.201,.238,.239,.172,.078,.021,0],
  [.071,.325,.414,.461,.485,.303,.123,.030,0],
  [.135,.528,.677,.728,.681,.396,.153,.035,0],
  [.235,.734,.914,.962,.816,.489,.184,.042,0],
  [.396,.821,1.036,1.089,.856,.462,.148,.036,0],
  [.558,.758,1.004,1.021,.723,.322,.096,.013,0],
  [.413,.495,.668,.583,.342,.117,.021,.002,0],
  [.148,.161,.185,.164,.081,.023,.006,0,0],
  [.022,.021,.022,.019,.01,.003,0,0,0],
  [0,0,0,0,0,0,0,0,0]
]
// Interpolate between the sections as the apex descends, without
// changing the ring heights used by the neckline and animation.
function course(j,p){
  const r=p+6,i=Math.floor(r),t=r-i
  if(i<0||i>=shape.length-1)return 0
  const a=shape[i-1]?.[j]??0,b=shape[i][j],c=shape[i+1][j],d=shape[i+2]?.[j]??0
  return Math.max(0,b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a))))
}

// Fit the open tunic below the collar. Each course retains its original
// angle around the body so trim pinned to the cloth keeps its registration.
export function fitBodice(r,fit){
  const {body:m,glow,chest}=r
  const {build,female,osari,shoulder,belt,front,rear,waist,belly,back}=fit
  const {weight,shoulders,chest:cage,bust,bustHeight}=build
  const mass=weight*(.64+.36*weight)
  const breadth=(female?.129:.141)+.033*cage+.031*mass+.007*shoulders-(osari?.005:0)
  const sternum=(female?.099:.104)+.019*cage+.022*mass
  const blades=.097+.017*cage+.023*mass
  // Save most of the extra projection for the upper end of the range.
  // Spread it across the side panels and ease the fabric under the bust.
  const tee=r.look?.id==='tee'
  const fuller=female?step(bust,.44,1):0
  const gown=female&&(r.look?.id==='evening'||(!osari&&r.look?.skirt))
  const evening=gown&&!osari&&r.look.id!=='dress'
  // Fit the same cup range on a narrow and a broad frame. This adjusts
  // projection only, leaving the rib cage and natural waist independent.
  const frame=female?.89+.094*cage+.078*weight+.045*shoulders:1
  const ease=female?frame*(.013+.060*bust+.009*bust*(1-bust)+.012*fuller):(.010+.014*bust)*(osari?.94:1)
  const tone=muscleTone(fit)
  const settle=.173+.020*bust+.009*fuller-.026*bustHeight
  const spacing=.026+.007*bust
  const jacket=r.look?.id==='jacket'||r.look?.id==='suit'||r.look?.id==='formal'
  const {xyz}=m
  for(const [start,end] of m.panelSeams){
    if(start<m.skinEnd||m.joints[4*start]!==chest.slot)continue
    const h=-xyz[3*start+1]
    if(h<-.015)continue
    const half=(end-start)/2
    const span=abs(xyz[3*(start+half/2)])
    const far=xyz[3*start+2],near=xyz[3*(start+half)+2]
    const mid=(near+far)/2,depth=(near-far)/2
    const upper=step(h,.002,.139),lower=step(h,.143,.31)
    // Leave room for a sleeve at the underarm. Blend to the belt inside
    // the waistband so the lining and the fasteners stay clear on a bend.
    const hem=step(h,.298,.403),tuck=.010*step(h,.39,.434)
    const side=lerp(shoulder,min(breadth,shoulder-.008),upper)
    // Follow the underlying rib cage before rounding into the belt.
    const shape=step(h,.069,.136)*(1-step(h,.174,.313))
    const muscle=female?0:tone*shape
    const width=lerp(lerp(side,waist,lower),belt-.016,hem)-tuck+.008*muscle
    const rib=lerp(.091,sternum,step(h,-.024,.113))
    // A fuller abdomen returns to the belt over a longer curve.
    const full=step(belly-front,-.004,.019)
    const roll=step(h,.298-.016*full,.403)
    const anterior=lerp(lerp(rib,belly,step(h,.143,.31-.008*full)),front-.014,roll)-tuck
    const posterior=lerp(lerp(lerp(.100,blades,upper),back,lower),rear-.014,hem)-tuck
    // A longer upper drape and shorter return. The placket bridges the
    // centre while the side panels ease into the armhole and waist.

    const cinch=evening?(.010-.006*mass)*step(h,.122,.272)*(1-step(h,.278,.422)):0
    const arch=evening?(.007-.005*mass)*step(h,.157,.289)*(1-step(h,.298,.406)):0
    const profile=(h-settle)/spacing
    const sideEase=evening?ease*step(h,.058,settle+.005)*(1-step(h,settle+.01,settle+.111)):0
    for(let i=3*start;i<=3*end;i+=3){
      const u=xyz[i]/span,v=(xyz[i+2]-mid)/depth,s=abs(u)
      const yoke=(1-step(h,-.015,.069))*(1-step(s,.61,1))
      // Settle the fuller front into the belt. Keep the back seam and
      // zipper ends at the same height even at maximum forward reach.
      const drop=full*.011*step(v,0,.96)*bell((h-.308)/.062)
      xyz[i+1]-=(evening?drop:.25*drop)+(.022-.009*shoulders)*step(s,.45,.96)*(1-step(h,.006,.119))
      if(evening){
        const j=abs(i/3-start-half)
        xyz[i]=u*lerp(width-cinch,span,yoke)
        xyz[i+2]=v*(v>0?anterior-.37*cinch:posterior-.75*cinch-arch*v*v)
        if(v>0&&j<flare.length){
          xyz[i]+=Math.sign(u)*flare[j]*sideEase
          xyz[i+2]+=ease*course(j,profile)*step(h,.002,.058)
        }
        continue
      }
      // Use the same rib, high hip and sternum sections as the
      // exercise top. The only added depth is the cloth allowance.
      const j=abs(i/3-start-half)
      const k=(start-m.skinEnd)/33
      const jersey=tee?.009:jacket?.005:.003
      const atBelt=step(h,.302,tee?.445:.421)
      const smooth=step(h,.078,.156)
      const flank=(.006-.003*mass)*bell((h-.244)/.050)
      const ribWidth=lerp(breadth+.004,fit.waistSpan,step(h,.176,.306))+flank
      const topWidth=lerp(width,ribWidth,smooth)+jersey*step(h,.041,.22)
      const free=tee?.010:-.012
      const spanHere=lerp(topWidth,belt+free,atBelt)
      const shoulderCurve=lerp(spanHere,span,yoke)
      const hollow=lerp(blades+.003,fit.waistBack,step(h,.160,.312))+.55*flank
      const backDepth=lerp(lerp(blades,hollow,smooth)+jersey*smooth,rear+free,atBelt)
      const slope=female?lerp(rib,fit.waistDepth,step(h,.239,.308+.035*full)):
        lerp(rib+.006*mass,fit.waistDepth,step(h,.158,.317))
      const stomach=lerp(slope+jersey*smooth,front+free,step(h,.32,tee?.439:.406))
      let x=u*shoulderCurve,z=v*(v>0?stomach:backDepth)
      if(female&&k>=4&&k<=11&&v>0&&j<8){
        const centre=1-step(j,0,3.7)
        const focus=step(h,.058,.147)*(1-step(h,.222,.278))
        const margin=(1-step(j,2,7.5))*step(h,.078,.138)
        const fall=step(h,.178,.266)
        const shape=fittedSections[k-4]
        const projection=shape[j]*ease
        // A T-shirt hangs clear of the band. A fitted tunic or
        // jacket follows more of the return to the lower ribs.
        const bridge=centre*ease*(tee?.335:jacket?.32:.266)*focus
        const underneath=step(h,.16,.219)*(1-step(h,.227,tee?.314:.301))
        const pad=ease*underneath*(tee?.61:jacket?.505:.415)*margin
        const lift=(settle-.177)*(1-step(j,3,7))*fittedLift[k-4]
        const fill=step(h,.169,.27)*Math.max(0,fit.waistDepth-rib)*.31
        const web=v*(rib+.61*jersey+fill)+projection+bridge
        z=lerp(z,Math.max(z,web),1-.85*step(h,.219,.272))
        z=Math.max(z,v*(rib+.58*jersey+fill)+pad)
        const splay=(bust*.009+.005)*flareOut[j]*focus
        const tailor=lerp(u,Math.sign(u)*fittedWidth[j],.68*focus)
        x=tailor*shoulderCurve+Math.sign(u)*splay
        xyz[i+1]-=lift*(1-.2*fall)
      }
      if(tee){
        const a=Math.atan2(u,v),flow=step(h,.225,.347)
        const crease=flow*(.0035*Math.sin(a*9+h*27)+.002*Math.cos(a*13-h*43))
        x+=u*crease
        z+=v*crease
        xyz[i+1]+=.0035*flow*Math.sin(3*a+.4)
        if(h>.39){
          const k=i/3,{w,total}=m.atlas
          m.uv[k]=[(w+672+482*a/(2*Math.PI))/total,.058]
          for(let j=0;j<3;j++)m.rgb[i+j]*=1.64
        }
      }
      xyz[i]=x
      xyz[i+2]=z
    }
  }
  if(r.look?.cocktail)fallSilk(r,fit,settle,ease,breadth,sternum,blades)
  // Rigid pack, tanks and lamp share a mounting plane at the scapulae.
  const shift=.119-blades
  for(let i=m.packStart;i<m.packEnd;i++)xyz[3*i+2]+=shift
  for(let i=0;i<glow.joints.length;i+=4)
    if(glow.joints[i]===chest.slot)glow.xyz[3*i/4+2]+=shift
}

// Tension down the length of the cloth softens abrupt changes at the
// lower ribs. Sample in metres, since the courses are unevenly spaced.
// Keep the collar, armholes, belt and facing seams fixed. A sleeve or
// strap pinned to this panel will inherit the final drape in settle().
export function tension(r){
  if(r.look?.study)return
  const {skinEnd:start,xyz}=r.body
  const tee=r.look?.id==='tee',skirt=r.look?.skirt
  const full=step(r.fit.waistDepth,.113,.194)
  const lift=skirt?.41:tee?.94:.79
  const count=33
  for(let j=0;j<count;j++){
    const d=abs(j-16)
    const front=1-step(d,3,8)
    const back=step(d,8,14)
    const wrap=.18*back+.27*(1-back-front)
    // Bridge the lower breastbone to the apex of the abdomen. While
    // leaning the extra length folds near the belt rather than the ribs.
    const base=3*(start+j),row=3*count
    if(!skirt&&front>0){
      const a=base+7*row,b=base+3*row
      for(let k=4;k<7;k++){
        const p=base+k*row
        const t=(xyz[p+1]-xyz[a+1])/(xyz[b+1]-xyz[a+1])
        const span=lerp(xyz[a+2],xyz[b+2],t)
        const sag=(tee?.004:.008)*(1-.42*full)
        const reach=Math.max(0,span-sag-xyz[p+2])
        xyz[p+2]+=front*(.53+.45*full)*reach
      }
      xyz[base+row*2+2]+=front*full*(tee?.004:.007)
    }
    for(let pass=0;pass<2;pass++){
      let previous=xyz[base+row*2+2]
      for(let k=3;k<=11;k++){
        const p=base+k*row
        const a=xyz[p-row+1],b=xyz[p+row+1],v=xyz[p+2]
        const t=min(1,Math.max(0,(xyz[p+1]-a)/(b-a)))
        const gap=lerp(previous,xyz[p+row+2],t)-v
        const strength=(front*lift+wrap)*(gap>0?.677:.295)
        xyz[p+2]+=strength*gap
        previous=v
      }
    }
  }
}

// Measure after the pins settle. A case held against the uniform needs
// to clear the buckles and badge as well as the fabric.
export function measureBodice(r,fit){
  const {xyz,skinEnd,packStart}=r.body
  let front=0
  for(let i=3*skinEnd;i<3*packStart;i+=3){
    if(xyz[i+1]<=0&&xyz[i+1]>=-.315&&xyz[i+2]>front)front=xyz[i+2]
  }
  fit.chestFront=front
}

// Round the upper chest at the exposed part of a low neckline. Extra
// samples run just beside the sternum and taper out before the necklace.
// Only split interior edges. The outer, fitted seam stays exactly on its
// matching textile edge, including where the two materials share a cut.
export function modelNeckline(r,edgeStart){
  if(!r.look?.skirt||!r.fit.female||(r.fit.osari&&r.look.id==='dress'))return
  const {body:m,chest,fit:{build:{bust,bustHeight}}}=r
  const {skinEnd:first,packStart,xyz,rgb,uv,faces,atlas:{w,total}}=m
  const end=xyz.length/3
  const skin=new Set(),edges=new Map()
  const outer=first+21*33
  for(let i=first;i<end;i++){
    if(i===packStart&&edgeStart>i)i=edgeStart
    if(i>=end)break
    const j=3*i,u=uv[i]?.[0]*total
    if(u>w&&u<w+414&&xyz[j+2]>.045&&abs(xyz[j])<.10&&xyz[j+1]<.023&&xyz[j+1]>-.224)skin.add(i)
  }
  const fitted=r.look.study
  const evening=fitted||!r.fit.osari&&r.look.id!=='dress'
  const skinColor=color(r.look.skin)
  const band=.151-.025*(bustHeight-.5)+.007*bust
  const curve=y=>step(-y,.035,.13)*bell((y+band)/.079)
  function split(a,b){
    if(a>=outer&&b>=outer)return
    if(abs(xyz[3*a])>abs(xyz[3*b]))[a,b]=[b,a]
    const x=abs(xyz[3*a]),dx=abs(xyz[3*b])-x
    if(x>.007||dx<.016||xyz[3*a+1]>-.047||xyz[3*b+1]>-.047)return
    const key=a*end+b
    if(edges.has(key))return edges.get(key)
    const t=min(.51,((evening?.012:.013)-x)/dx)
    const mix=k=>lerp(xyz[3*a+k],xyz[3*b+k],t)
    const y=mix(1),lift=(evening?.001+.0078*bust:.0006+.003*bust)*curve(y)*min(1,dx/.037)
    const k=m.vertex(chest,mix(0),y,mix(2)+lift,skinColor)
    for(let d=0;d<3;d++)rgb[3*k+d]=lerp(rgb[3*a+d],rgb[3*b+d],t)
    uv[k]=[lerp(uv[a][0],uv[b][0],t),lerp(uv[a][1],uv[b][1],t)]
    edges.set(key,k)
    skin.add(k)
    return k
  }
  // Round coarse chords in the fabric using the tangent plane at each
  // end. Rows 5 through 11 sit above the waist joint. Only split edges
  // between original pattern vertices so the clipped binding stays put.
  function eligible(i){
    const k=i-first
    if(k<(r.look.study?6:5)*33||k>=11*33)return false
    const j=abs(k%33-16)
    return j<=5&&(k<7*33||j>0)&&(k<9*33||j>1)&&!skin.has(i)
  }
  const normals=new Map(),diff=new Vector3()
  const point=i=>new Vector3().fromArray(xyz,3*i)
  function normal(i){
    if(normals.has(i))return normals.get(i)
    const side=point(i+1).sub(point(i-1)),up=point(i+33).sub(point(i-33))
    const n=side.cross(up).normalize()
    normals.set(i,n)
    return n
  }
  function round(a,b){
    if(!eligible(a)||!eligible(b))return
    const key=min(a,b)*end+Math.max(a,b)
    if(edges.has(key))return edges.get(key)
    const p=point(a),q=point(b),n=normal(a),o=normal(b)
    diff.subVectors(q,p)
    p.lerp(q,.5).addScaledVector(o,diff.dot(o)*.125).addScaledVector(n,-diff.dot(n)*.125)
    const k=m.vertex(chest,p.x,p.y,p.z,skinColor)
    for(let d=0;d<3;d++)rgb[3*k+d]=(rgb[3*a+d]+rgb[3*b+d])*.5
    uv[k]=[(uv[a][0]+uv[b][0])*.5,(uv[a][1]+uv[b][1])*.5]
    edges.set(key,k)
    return k
  }
  // A detailed top already has the extra courses integrated into
  // the cut. Keep the same skin shading on both mesh resolutions.
  const count=fitted?0:faces.length
  for(let i=0;i<count;i+=3){
    const a=faces[i],b=faces[i+1],c=faces[i+2]
    const exposed=skin.has(a)&&skin.has(b)&&skin.has(c)
    if(!exposed&&(!evening||!eligible(a)&&!eligible(b)&&!eligible(c)))continue
    const edge=exposed?split:round
    const cut=[edge(a,b),edge(b,c),edge(c,a)]
    if(cut[0]!==undefined&&cut[1]!==undefined&&cut[2]!==undefined){
      const [e,f,g]=cut
      faces[i]=a;faces[i+1]=e;faces[i+2]=g
      faces.push(e,b,f,g,f,c,e,f,g)
      continue
    }
    const j=cut.findIndex((v,k)=>v!==undefined&&cut[(k+2)%3]===undefined)
    if(j<0)continue
    const old=[a,b,c],p=old[j],q=old[(j+1)%3],d=old[(j+2)%3],e=cut[j],f=cut[(j+1)%3]
    faces[i]=p;faces[i+1]=e;faces[i+2]=d
    if(f===undefined)faces.push(e,q,d)
    else faces.push(e,q,f,e,f,d)
  }
  for(const i of skin){
    const p=3*i,x=abs(xyz[p]),y=xyz[p+1],level=curve(y)
    const width=evening?.007+.012*step(y,-.160,-.080):.015
    const shade=level*((fitted?.154+.345*bust:evening?.21+.66*bust:.28+.23*bust)*bell(x/width)-(evening?.13:.069)*bell((x-.053)/.034))
    rgb[p]*=1-.92*shade
    rgb[p+1]*=1-shade
    rgb[p+2]*=1-shade
  }
}

// A bias-cut shell. The side seam stays on the ribs and the volume sits
// in front of the arm, where the cloth has space to round out. The two
// curves are measured from the centre front out to the side. Across the
// lower one, the silk bridges the sternum and settles to the waist.
const lift=[.315,.635,.94,1.071,.982,.703,.355,.079,0]
const sling=[.694,.767,.936,1.023,.863,.61,.317,.077,0]
const flareOut=[0,.014,.072,.162,.244,.274,.203,.068,0]

function liftShape(j,tension){
  return j<lift.length?lerp(lift[j],sling[j],tension):0
}

// Supported cross-sections from the band up to the clavicle.
// The middle stations sit on the rib cage. The fabric rises gradually
// from there on each side and returns to the armhole on a long arc.
const fittedSections=[
  [0,0,0,0,0,0,0,0],
  [.051,.139,.239,.249,.145,.064,.021,0],
  [.283,.462,.763,.837,.689,.381,.11,.02],
  [.523,.733,.977,1.068,.94,.651,.317,.062],
  [.495,.742,1.018,1.104,1.005,.703,.362,.071],
  [.318,.633,.945,1.016,.936,.637,.298,.058],
  [.130,.473,.788,.868,.793,.526,.222,.049],
  [.024,.281,.454,.524,.467,.316,.147,.031]
]
const fittedWidth=[0,.164,.401,.612,.786,.899,.959,.985]
const fittedUpper=[.005,.071,.186,.242]
const fittedLift=[0,.135,.294,.513,.675,.44,.25,.01]

function fallSilk(r,fit,crown,ease,breadth,sternum,blades){
  const {body:{xyz},armholes:first}=r
  const {belt,front,rear,female,waist,belly,back,build}=fit
  const {sin,cos,sign}=Math
  const study=r.look.study,fitted=female&&r.look.study
  const fullness=step(build.weight,.18,.86)
  const narrow=waist-.007+.011*fullness
  const middle=belly+.002+.007*fullness
  const hollow=back-.017+.015*fullness
  crown=female?crown+.010:.162
  for(let j=0;j<=32;j++){
    const a=(j-16)*Math.PI/16,s=sin(a),c=cos(a),d=abs(j-16)
    const sx=sign(s)*abs(s)**.89,cz=sign(c)*abs(c)**.90
    for(let k=1;k<=11;k++){
      const p=(first+k*33+j)*3,h=-xyz[p+1]
      // The skirt starts at 403 mm. Make a single curve out to the hip
      // with the deepest point of the small of the back slightly higher.
      const hip=step(h,.302,.417),hipBack=step(h,.296,.433)
      const waves=sin(8*a+.9*hip)+.36*cos(13*a-.8*hip)
      const swirl=.0042*waves+.0025*cos(5*a-.76)
      const ribs=(.009-.004*fullness)*bell((h-.250)/.048)
      const rib=lerp(breadth+.004,narrow,step(h,.176,.296))+ribs
      const span=lerp(rib,study?belt:belt+.008+swirl,hip)
      const depth=lerp(lerp(sternum,middle,step(h,.174,.285)),study?front:front+.022+swirl,hip)
      const dorsal=lerp(lerp(blades+.003,hollow,step(h,.165,.313))+.55*ribs,study?rear:rear+.009+swirl,hipBack)
      let x=sx*span,z=cz*(c>0?depth:dorsal)
      if(d<8&&k>2){
        const lower=step(h,crown-.057,crown+.032)
        const fall=h<crown?.107:.073
        const amount=ease*bell((h-crown)/fall)*step(h,.006,.092)*(1-step(h,.227,study?.276:.295))
        x+=sign(s)*amount*flareOut[d]*(1-.38*lower)
        z+=amount*liftShape(d,lower)
        if(fitted&&k>=4){
          // Bias samples toward the sternum. Vary the heights of
          // the courses, independently of each section's projection.
          const focus=step(h,.056,.155)*(1-step(h,.211,.272))
          const front=1-step(d,3,7)
          const lift=(crown-.187)*front*fittedLift[k-4]
          const arc=step(h,.167,.24)*(.007*bell(s/.236)-.0055*bell((abs(s)-.474)/.29))
          xyz[p+1]+=arc-lift
          x=lerp(x,sign(s)*(span*fittedWidth[d]+ease*flareOut[d]*.35),focus)
          // On a full waist, let the abdomen reach forward below the
          // band. Its depth must not lower the crown or pull on the cups.
          const abdomen=Math.max(0,middle-sternum)
          const returnToRibs=step(h,.174,.285)-.32*step(h,.170,.265)
          z=cz*(depth-abdomen*returnToRibs)+ease*fittedSections[k-4][d]
        }
      }
      if(!study&&k<4){
        const arch=step(h,.271,.343)*(1-step(h,.359,.420))
        z+=.006*arch*step(c,.44,.95) - .003*arch*bell((abs(s)-.67)/.23)*step(c,0,.28)
        x-=.001*arch*s
      }
      // Soften the last turn into the existing collar and arm opening.
      const t=k===11?(fitted&&d<5?1:.52):k===10?(fitted?.95:.91):1
      if(fitted&&k===11&&d<4){
        const i=p+99
        xyz[i+2]=lerp(xyz[i+2],cz*sternum+ease*fittedUpper[d],.82)
      }
      xyz[p]=lerp(xyz[p],x,t)
      xyz[p+2]=lerp(xyz[p+2],z,t)
    }
  }
}
