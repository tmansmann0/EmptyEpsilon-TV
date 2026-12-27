import contour from './leg-guide.js'
import {color,mix,tau} from './geometry.js'

const {sin,cos,abs,max,min,sign}=Math
const lerp=(a,b,t)=>a+(b-a)*t
const round=(v,p)=>sign(v)*abs(v)**p
const step=(a,b,v)=>{
  const t=max(0,min(1,(v-a)/(b-a)))
  return t*t*(3-2*t)
}

const hipShare=.43

// The athletic close-up doubles the angular samples over the knee.
// Interpolate the original 16 pairs around the closed Blender cage.
function fair(row,j,axis){
  const i=j*2+axis
  if(Number.isInteger(j))return row[i]
  return (9*(row[(i+31)%32]+row[(i+1)%32])-row[(i+29)%32]-row[(i+3)%32])/16
}

// Four extra cross-sections at the sharpest part of the turn. Sample
// cubic midpoints with the actual vertical spacing of the source loops.
// Reuse these for every build, with a separate glide for each midpoint.
const dome=[
  [391,399,414,423,.016],
  [399,414,423,431,-.001],
  [414,423,431,448,.009],
  [423,431,448,456,.052]
].map(([a,b,c,d,pull])=>({
  pull,
  row:contour[b].map((x,j)=>{
    const y=contour[c][j]
    return (x+y)/2+(c-b)*((y-contour[a][j])/(c-a)-(contour[d][j]-x)/(d-b))/8
  })
}))

// Keep the top of the quadriceps full while the inner thigh flattens
// against the pelvis. These three sectors meet above the kneecap.
function thighDriver(leg,j){
  // A single tensioned panel runs over both front thigh muscles.
  if(leg.shortFront)return j<6||j>14?leg.shortFront:leg.rearThigh
  return j<2||j===15?leg.innerThigh:j<=5?leg.quad:leg.rearThigh
}

// The rise and thigh share the same bones through the crease.
// The training shorts also have two UV islands along their hem.
function fitRise(m,hip,pattern,course,leg){
  const {hipFold}=leg
  // A deep abdomen reduces the available space above a seated thigh.
  // Give a slim leg the same easing as the matching full build.
  const freedom=.89-.45*step(.109,.13,max(pattern.depth,pattern.front-.044))
  const {rows,thighBone}=pattern
  const {xyz,joints,blend,atlas:{w,total}}=m
  const weights=new Map()
  for(let k=pattern.begin;k<blend.length;k++)weights.set(blend[k][0],blend[k])
  for(let j=0;j<16;j++){
    const outer=j>=2&&j<=5
    const frontArc=j===2||j===3
    const fold=frontArc?leg.ridge:outer?leg.tensor:j>=6&&j<=8?leg.haunch:j>=9&&j<=11?leg.seat:hipFold
    const active=thighDriver(leg,j)
    const column=rows.slice(j>0&&j<12?-5:-1).map(([row])=>row[j])
    for(const row of course)column.push(row[j])
    const samples=column.map(i=>{
      const entry=weights.get(i)
      const t=entry&&entry[1]!==active.slot?entry[2]:0
      return [-xyz[3*i+1],xyz[3*i],xyz[3*i+2],joints[4*i]===hip.slot?1-t:t]
    })
    // Carry the front into the stride without dragging the inseam.
    // Apply a separate falloff over the point of the hip.
    const angle=tau*(j-2)/16
    const flank=j===9?.17:step(.47,.935,sin(angle))
    const soften=step(.2,.87,cos(angle))*step(-.53,-.09,sin(angle))
    const startLift=-.024+.125*step(.17,.71,-sin(angle))
    function place(i,h){
      let k=1
      while(k<samples.length-1&&samples[k][0]<h)k++
      const a=samples[k-1],b=samples[k]
      const t=max(0,min(1,(h-a[0])/(b[0]-a[0])))
      xyz[3*i]=lerp(a[1],b[1],t)
      xyz[3*i+1]=-h
      xyz[3*i+2]=lerp(a[2],b[2],t)
      const skin=m.uv[i][0]*total<w+416
      // The sports pattern keeps its original course in V even where
      // the hem is cut on a bias. Fit that flat pattern to the thigh.
      if(leg.shortFront)h=(m.uv[i][1]-.05)/.96-.08
      else m.uv[i][1]=skin?.04+.93*h:.05+.96*(.08+h)
      const support=lerp(a[3],b[3],t)
      const front=lerp(support,1-step(startLift,.207,h),soften*step(.008,.098,h)*freedom)
      const sideHold=lerp(front,1-step(-.013,.224,h),flank)
      let hold=sideHold
      if(outer){
        // The centre of the quadriceps turns up earlier than either
        // edge. Carry that turn round the pelvic crest without moving
        // the waistband, including on low-rise cuts.
        hold=lerp(hold,1-step(.004,.164,h),leg.room*.452)
        if(frontArc){
          const swell=step(.009,.038,h)*(1-step(.048,.083,h))
          hold=lerp(hold,1-step(-.04,.164,h),.31*leg.room**3*swell)
        }else{
          const anchor=samples[0][0]
          // A wider pelvis needs a gentler roll to keep the flank open.
          const turn=j===4?step(-.026,.166,h):step(-.074,.238,h)
          const roll=lerp(turn,step(-.052,.229,h),step(.194,.211,pattern.width))
          hold=lerp(hold,1-roll,leg.room*step(anchor,anchor+.067,h))
        }
      }
      if(leg.shortFront){
        // Ease the front over the crest, then let the outside edge turn
        // earlier. Release the whole rise before the doubled binding.
        if(outer){
          const ease=frontArc?.061:j===4?.022:.013
          hold=min(1,hold+ease*leg.room*step(.01,.05,h)*(1-step(frontArc?.079:.05,.122,h)))
        }else if(j===6)hold-=.021*leg.room*step(.02,.05,h)*(1-step(.05,.079,h))
        hold*=1-step(.143,.196,h)
      }
      const rise=joints[4*i]===hip.slot
      let bone=rise?thighBone:hip,amount=rise?1-hold:hold
      const lift=1-hold
      // Let the front and side roll over the hip crease. Leave the
      // underside of the seat against the stool as the thigh comes up.
      if((j<=11||j>13)&&lift>0&&lift<1){
        if(lift<hipShare){
          joints[4*i]=hip.slot
          bone=fold
          amount=lift/hipShare
        }else{
          joints[4*i]=thighBone.slot
          bone=fold
          amount=hold/(1-hipShare)
        }
      }
      if(joints[4*i]===thighBone.slot)joints[4*i]=active.slot
      if(bone===thighBone)bone=active
      const bind=weights.get(i)
      if(bind){bind[1]=bone.slot;bind[2]=amount}
      else if(amount)blend.push([i,bone.slot,amount])
    }
    const end=column.length-(leg.shortFront?0:1)
    for(let k=1;k<end;k++)place(column[k],samples[k][0])
  }
}

// One set of measurements and bend weights from the hip to the ankle.
// Cloth offsets the surface of the leg, never the pivot underneath.
export function shapeLeg(r,leg,pattern,style){
  const {body:m,hip,fit:{build:{weight,thigh}},look}=r
  const {side:s,upper,lower,label,A}=leg
  const {rows,join,thighBone,shinBone,mid,depth,calf,projection}=pattern
  const {w,total}=m.atlas
  const x0=upper.position.x
  leg.quad=r.joint(hip,'Quadriceps'+label)
  leg.innerThigh=r.joint(hip,'Adductors'+label)
  leg.rearThigh=r.joint(hip,'UpperThigh'+label)
  leg.femur=thighBone
  leg.tibia=shinBone
  const knee=leg.knee=r.joint(upper,'Knee'+label,-x0)
  const cap=leg.kneecap=r.joint(upper,'Kneecap'+label,-x0)
  const instep=leg.instep=r.joint(lower,'Instep'+label,-x0,A)
  const study=look?.study,covered=!look?.cocktail
  const {fabric,skirt,osari,formal,suit,jacket,casual,uniform}=style
  const lining=covered&&skirt
  const skin=!covered&&color(look.skin)
  const binding=study&&color(look.trim)
  if(study)leg.shortFront=r.joint(hip,'Shorts'+label)
  const cuff=uniform?style.cuff:mix(fabric,look.second,casual?.38:.23)
  const piping=formal&&mix(look.trim,fabric,.31)
  const edge=6,course=[]
  const hemline=[.396,.78,1,1,1,.45,.09]
  let liningSeam
  // Ease the lining in under each skirt. The visible knee and calf
  // still follow the same length and contours as the other outfits.
  if(skirt&&!study||suit&&!osari){
    for(let k=0;k<rows.length;k++)for(const i of rows[k][0]){
      if(s>0&&m.xyz[3*i]===0)continue
      const first=max(0,3-k)
      m.xyz[3*i]*=skirt?(lining?0.74:.77+.11*step(3,8,k)):1-.041*first
      m.xyz[3*i+2]*=skirt?(lining?0.57:.57+.19*step(3,8,k)):1-.054*first
    }
  }
  // Preserve the individual weight and thigh controls on either frame.
  const male=!r.fit.female
  const muscle=male?(.61+.39*thigh)*(1-.31*weight):0
  const top=mid*.5-.003
  const joint=.045+.007*thigh+.008*weight+.003*muscle
  const shin=calf-.009+.004*muscle
  const ankle=.028+.005*weight+.002*thigh+.0025*muscle
  const pad=.009*thigh+.012*weight
  // Cross sections in the pelvis frame. The femur runs slightly inward
  // to the knee. The tibia returns under the heel. Front and back get
  // separate tracks along the thigh, knee bisector and shin (0–2).
  // Drop, axis, radius, front, back, tone, extensor and flexor weights.
  const rear=lerp(depth,projection,.47)
  const sections=[
    [.124,.098,top*.997,depth*.972,rear,1,0],
    [.138,.098,top*1.006,depth*.968,lerp(rear,depth,.35),1,0],
    [.155,.098,top*1.011,depth*.961,depth*.985,1,0],
    [.174,.098,top*1.008,depth*.947,depth*.925,1,0],
    [.196,.098,top,depth*.933,depth*.88,.97,0],
    [.203,.098,top+.0003,depth*.932,depth*.872,1,0],
    [covered?.207:.208,.098,top-.001,depth*.921,depth*.86,.964,0],
    [.245,.099,lerp(top,joint,.115),.09+pad,.075+pad,1,0,.09],
    [.285,.098,lerp(top,joint,.315),.083+pad,.063+pad,1,0,.33],
    [.328,.096,joint+.014,.072+pad*.81,.055+pad*.83,1,.024,.79],
    [.358,.094,joint+.006,.062+pad*.7,.051+pad*.66,.99,.267,.993],
    [.371,.0935,joint+.0023,.0573+pad*.65,.05+pad*.60,.986,.49,1],
    [.382,.093,joint+.001,.055+pad*.61,.049+pad*.54,.982,.681,1],
    [.391,.093,joint+.0006,.055+pad*.58,.0475+pad*.51,.984,.816,1],
    [.399,.093,joint+.001,.056+pad*.55,.046+pad*.48,.991,.9,1],
    [.414,.093,joint+.0003,.057+pad*.52,.045+pad*.46,1,.988,1],
    [.423,.093,joint,.0565+pad*.51,.0448+pad*.46,1,1,1],
    [.431,.093,joint-.001,.055+pad*.51,.045+pad*.46,.99,1.012,1],
    [.448,.094,joint-.003,.0505+pad*.46,.046+pad*.48,.96,1.178,1],
    [.456,.0945,joint-.004,.050+pad*.45,.0465+pad*.55,.97,1.316,1],
    [.464,.095,joint-.004,.050+pad*.44,.047+pad*.64,.98,1.488,1],
    [.484,.097,joint-.003,.048+pad*.36,.051+pad*.74,.998,1.797,1.009],
    [.510,.099,shin-.004,.043+pad*.32,.057+pad*.82,1,1.979,1.106],
    [.527,.10,shin-.002,.041+pad*.31,.060+pad*.9,1,1.995,1.239],
    [.544,.101,shin-.001,.040+pad*.3,.063+pad*.97,1,2,1.415],
    [.573,.102,shin+.001,.037+pad*.3,.065+pad*.96,1,2,1.76],
    [.601,.103,shin-.002,.033+pad*.28,.064+pad*.93,1,2,1.952],
    [.619,.103,shin-.005,.0325+pad*.27,.062+pad*.89,1,2,1.987],
    [.635,.103,lerp(shin,ankle,.32),.032+pad*.25,.059+pad*.82,1,2,1.997],
    [.676,.103,lerp(shin,ankle,.62),.031+pad*.21,.05+pad*.68,1,2],
    [.701,.103,lerp(shin,ankle,.784),.0303+pad*.16,.045+pad*.54,1,2.007],
    // Ease the shoe into plantar flexion over three stations.
    // Leave the last row on the original seam around the instep.
    [.725,.102,ankle+.003,.03+pad*.12,.041+pad*.42,.993,2.03],
    [.765,.102,ankle-.001,.029,.038,.986,2.19],
    [.805,.102,ankle,.031,.035,.99,2.526],
    [.825,.102,ankle+.003,.037,.036,1,2.82]]
  if(uniform){
    // The reinforced gaiter disappears under the top of the boot.
    sections.length=23
  }else if(covered){
    // Roll the cuff around the ankle without changing the shoe last.
    const rim=lining?.035:jacket?.043:suit?(osari?.048:.055):.054
    const lip=lining?0:casual?.007:suit?.004:.003
    sections.splice(31,4,
      [.727,.102,rim+(lining?.003:.006),lining?.039:.054,lining?.045:.06,.92,2.03],
      [.761,.102,rim+lip,rim+.011,rim+.004,.83,2.17],
      [.774,.102,rim+lip*1.7,rim+.014,rim+.012,1.13,2.26],
      [.785,.102,rim+.002,rim+.006,rim+.005,.72,2.35],
      [.790,.102,rim+lip,rim+.01,rim+.008,1.04,2.39],
      [.818,.102,rim+lip,rim+.013,rim+.008,.92,2.73],
      [.824,.102,.038,.047,.048,.65,2.81],
      [.865,.102,.034,.045,.044,.80,3])
  }
  const extensor=[thighBone,cap,shinBone,instep],flexor=[thighBone,knee,shinBone,instep]
  // Give the front of the kneecap its own glide over the femur.
  // The sides and back still compress around the original hinge.
  const glide=leg.patella=r.joint(cap,'Patella'+label)
  const anterior=[thighBone,glide,shinBone,instep]
  // Shorten only the soft tissue facing the opposite segment. A deep
  // squat should never move either end of the leg or the shin ridge.
  const femoral=leg.hamstring=r.joint(leg.rearThigh,'Hamstring'+label)
  const low=leg.calf=r.joint(shinBone,'Calf'+label)
  leg.padding=.47*thigh+.53*weight
  const contact=[femoral,knee,low,instep]
  // Soft relief, strongest on lean builds. Shapes cross several loops so
  // no separate knee, ankle or tendon shells can pull away during a bend.
  const definition=1-.48*weight
  const ease=(pattern.width-.003-.098-top)*.17
  // Ease both ends of the cap into the thigh and shin. Drawing the
  // middle loops too far forward here makes a point in deep flexion.
  const capPull=[-.036,-.04,.038,.028,.026,-.002,0,.044,.058,.086,.077,.012,-.01]
  const release=[.019,.053,.072,.024]
  const seatHold=[.87,.746,.536,.295,.078,.037,0]
  for(let k=0;k<sections.length;k+=(study&&k>=14&&k<18?.5:1)){
    // Use fewer loops inside boots, trouser legs and long linings.
    if(!study&&(k===5||k===23||k===27||k===30))continue
    if(!covered&&!study&&(k===0||k===1||k===4))continue
    if(covered&&(k===1||k===3||k===13||k===16||k===19))continue
    if(lining&&(k===0||k===4||k===7||k===9||k===11||k===14||k===18||k===20||k===25||k===32||k===34||k===35))continue
    const base=Math.floor(k),extra=base===k?null:dome[base-14]
    const section=sections[base]
    const [h,cx,rx,front,back,gain,station,fold=station]=extra?
      section.map((value,i)=>(value+sections[base+1][i])*.5):section
    const row=[],before=m.blend.length
    // Leave the garment socket, compressed calf and shorts seam intact.
    const rounded=study&&k>=edge-2&&k<=edge
    const count=rounded||(study&&k>=11&&k<=20)?32:16
    const arch=(center,radius)=>max(0,1-((h-center)/radius)**2)**2
    const shaping=h>=.328&&h<=.765
    const taper=arch(.252,.14)*step(.146,.198,h)*definition*(.68+.32*muscle)
    const tibia=arch(.585,.196),rim=arch(.412,.041)
    const guide=extra?.row??contour[Math.round(h*1000)]
    // Keep the hip seam and ankle last. Scale the fairing locally to meet
    // the individual's thigh, joint width, calf and Achilles in order.
    const upperMass=1-step(.245,.386,h)
    const lowerMass=step(.438,.566,h)
    const heel=step(.573,.708,h)
    const width=lerp(lerp(top-.090,joint-.05156,1-upperMass),
      lerp(shin-.05548,ankle-.03058,heel),lowerMass)
    const forward=(pad-.00888)*lerp(.44+.55*upperMass,.25,lowerMass)+.0025*muscle
    const posterior=(pad-.00888)*(.54+.42*(upperMass+lowerMass))
    const offset=muscle*(.003*upperMass+.004*arch(.376,.21))
    for(let l=0;l<count;l++){
      const j=l*16/count,angle=tau*(j-2)/16,u=sin(angle),c=cos(angle)
      const opposing=h>=.245&&h<.635&&c<-.10
      const joints=opposing?contact:shaping&&c>.4?anterior:c>.1?extensor:flexor
      // Let the inner hamstring unroll into the hinge instead of
      // folding its last two loops on top of each other in a crouch.
      const slip=k>=8&&k<=11?release[k-8]*step(.76,.1,abs(c+.39)):0
      const rise=k>=10&&k<=22?(extra?.pull??capPull[k-10])*step(.18,.69,c):0
      const roll=(k===9?.034:k===10?.018:0)*step(.58,.887,-c)
      const stationAt=lerp(station,fold,h>=.45?step(-.66,.55,-c):step(-.86,.484,-c))-slip+rise-roll
      const a=Math.floor(stationAt),t=stationAt-a
      const inside=max(0,-u),outside=max(0,u),f=max(0,c),b=max(0,-c)
      // The Blender cage owns both sides of the flexion line. Ease it
      // into the fitted shorts and the existing shoe last at the ends.
      const smooth=guide?step(.211,.323,h)*(1-step(.604,.705,h)):0
      let x=0,y=-h,z=0,light=1
      if(smooth<1){
        const bone=arch(.822+.007*u,.023)
        const tendon=arch(.721,.087),ankle=arch(.786,.054)
        const rear=arch(.695,.119),hollow=arch(.704,.117)*b*step(.07,.54,abs(u))
        const body=arch(.271,.136),outsideCalf=arch(.573,.127)*step(-.6,.34,-c)
        const calf=.005*outside*arch(.551,.11)+.007*inside*arch(.581,.113)
        const relief=definition*(.005*arch(.258,.107)*outside*step(-.36,.65,c)+
          calf*step(-.71,.38,-c)+.002*bone*u*u-.003*arch(.725,.102)*b*u*u)
        const bulk=muscle*(.003*body+.003*outsideCalf+.003*arch(.296,.115)*outside*step(-.44,.66,c))
        x=cx+u*(rx+relief+bulk-.012*taper)+muscle*(.005*arch(.387,.207)+.001*u*rear)
        x+=definition*(u*(.0038*arch(.62,.108)*inside-.0034*arch(.668,.126)*outside-
          .003*tendon+.0021*ankle-.003*hollow)-.0025*tibia*f**9)
        y-=.003*u*bone
        z=c*((c>0?front:back)+relief+bulk)+.003*tibia*f**9-.002*arch(.725,.102)*b**8
        z+=muscle*(.003*body*f**5-.004*body*b**3-.006*outsideCalf*b**2-.0015*rear*b**7)
        z+=definition*(.0028*hollow-.003*tendon*b+.0022*tendon*b**15+.0022*tibia*f**9-
          .0039*tibia*f*inside+.0025*tibia*outside*f**3+.0021*tibia*f**14)
        z-=(.011*f-.005*b)*taper
        light=gain*(.98+.036*c+.021*u)*(1+muscle*(.021*body*f**5-.036*arch(.604,.096)*b**9-
          .037*rear*b**4)+definition*(.072*tibia*f**9-.119*hollow-.116*tendon*b*u*u))
      }
      if(guide){
        // A broad superior facet tapers into a narrow tendon. Offset
        // the paired condyles and keep the lower edge off a single row.
        const side=abs(u)
        const widthAt=.56-.24*step(.385,.438,h)
        const plate=arch(.405-.018*u*u,.039)*f**(h<.413?4:8)
        const pocket=arch(.427-.031*side,.039)*f*max(0,1-((side-widthAt)/.29)**2)**2
        const notch=arch(.44-.03*side,.02)*f**4,tip=arch(.466,.021)*f**7
        const shear=arch(.404,.103)*(.006*u-.006*inside*step(.1,.58,c))
        const rollOff=arch(.371,.041)*f**8
        const dip=arch(.461-.055*side,.041)*f*side*side
        const bone=arch(.405+.007*inside,.045)*side**3*step(-.87,-.11,c)
        const groove=arch(.439+.007*outside,.031)*side**3*step(-.66,-.11,c)
        const head=arch(.479-.015*b,.044)*side**3*step(-.72,.02,c)
        const tendon=arch(.447,.032)*f**13
        const pit=arch(.436,.079)*b**7
        const upperHead=arch(.535+.03*outside,.117)*outside
        const contourX=fair(guide,j,0)*.0001+offset+u*(width+
          muscle*(.005*arch(.298,.106)*outside+.002*arch(.355,.066)*inside))
        const contourZ=fair(guide,j,1)*.0001+c*(c>0?forward:posterior)+
          .002*muscle*(f*arch(.297,.102)-b*arch(.548,.101))
        x=lerp(x,contourX,smooth)
        z=lerp(z,contourZ,smooth)
        y=lerp(y,-h+.0019*u*rim,smooth)
        // A lower medial teardrop offsets the outer quadriceps. The
        // two calf heads end at different heights. Carry the tendons
        // either side of a shallow oblique crease behind the joint.
        const vastus=arch(.309-.063*u,.062)*inside*step(-.17,.61,c)
        const sweep=arch(.242+.06*u,.11)*outside*step(-.33,.43,c)
        const line=arch(.385-.019*u,.037)*side**2*step(-.66,.19,c)
        const heads=arch(.568-.027*u,.1)*side*step(-.21,.54,-c)
        const ridge=arch(.615-.125*u,.103)*f*outside
        const crease=arch(.426-.013*u,.023)*b*step(-.08,.29,-c)
        const cord=arch(.39+.008*u,.081)*b*side**2
        const lowerEdge=arch(.446-.012*u,.024)*f**6
        if(!covered){
          const sculpt=.38+.56*definition
          y+=sculpt*shear
          x+=sculpt*u*(.0019*bone-.0007*groove+.0017*head+.0039*vastus+.0045*sweep-
            .0011*line+.006*heads+.0036*ridge-.0009*outside*arch(.486,.072))
          z+=sculpt*(-.0026*plate-.0018*pocket-.00064*notch+.0011*tip+
            .0032*tendon+.0014*rollOff+.0033*pit+.0013*bone+.006*vastus+.005*sweep+
            .0054*ridge+.0032*crease-.0031*cord-.0041*heads)
        }
        const tone=1+.028*c+.014*u+definition*(
          .162*plate-.236*pocket-.041*notch+.026*tip+.024*tendon-
          .075*lowerEdge+.184*vastus-.034*rollOff+.058*bone-.231*dip-.04*groove+.056*head-
          .074*pit+.156*tibia*f**10-.269*upperHead*f-.291*tibia*f*inside+
          .137*sweep+.152*heads+.156*ridge-.283*crease+.292*cord-.063*line)
        light=lerp(light,tone,smooth)
      }
      let support=0
      // Carry the inner arc just clear of the inseam on fuller builds.
      x+=max(0,.016-(cx-rx))*inside**3*(1-step(.198,.304,h))
      if(k<=edge){
        // Lead the side of the hip smoothly into the lateral thigh.
        x+=ease*outside*(1-step(.107,.177,h))
        const gusset=(male?step(.21,.86,inside):step(.16,.81,inside))*(1-step(.103,.204,h))
        const seat=seatHold[k]*step(-.13,.747,-c)
        const crease=.69*step(-.08,.715,c)*(1-step(.11,.207,h))
        support=max(gusset,seat,crease)
      }
      const cloth=covered||k<(study?edge:3)
      let dye=cloth?(study&&k===edge-1?binding:fabric):skin
      if(skirt&&!study){
        const conceal=1-step(.105,lining?.346:.206,h)
        x*=1-(lining?0.26:.16)*conceal
        z*=1-(lining?0.43000000000000005:.24)*conceal
      }
      if(covered){
        // Ease over the kneecap; let the calf fill the back seam.
        // A pressed crease runs to the cuff, before the ankle rolls.
        const fall=step(.486,.727,h)
        const allowance=lining?.004:uniform?.006:suit?.012:.009
        const drape=allowance*step(.118,.245,h)*(1-step(.69,.727,h))
        const pressed=suit&&(j===2||j===10)&&h<.82
        const hem=(casual||jacket)&&h>=.79
        x+=drape*u*(1-.635*inside*step(.29,.104,h))
        // Taper the seam allowance and pressed crease where the cloth
        // folds against the calf. Preserve the full rise and front crease.
        const easeBack=1-.82*arch(.346,.134)*step(.03,.42,-c)
        z+=c*drape*(1.18+.36*fall)*easeBack
        if(!skirt&&h<.31){
          // A little extra material on the inner seam closes the
          // fitted trousers without pushing the legs farther apart.
          const slack=arch(.207,.081)*inside**4
          x=lerp(x,.005+(rx+.011)*(1+u),slack)
        }
        if(pressed)z+=.005*c*step(.171,.332,h)*easeBack
        if(!uniform&&h>=.6&&h<.727){
          const drop=step(.6,.727,h)
          const last=sections[31]
          x=lerp(x,last[1]+last[2]*u,drop*.82)
          z=lerp(z,c*(c>0?last[3]:last[4]),drop*.82)
        }
        if(osari&&h<.37)z+=.008*sin(-10*h)*outside*step(.107,.198,h)
        if(h>=.761&&h<=.790)y+=(h===.761?.008:h===.774?.006:osari?.005:.002)*u
        else if(hem&&osari&&h===.818)y+=.003*u
        light=lerp(gain,light,lining?.64:.34)
        if(uniform){
          if(h>=.414){dye=cuff;light*=.81}
          else if(h>=.328&&h<=.358){dye=style.knee;light*=h===.328?1.07:.86}
        }else if(formal&&j===6&&h<.82){dye=piping;light*=1.26}
        else if(hem)dye=cuff
        if(pressed)light*=1.13
      }else light*=1-(k===5?.042:k===6?.019:0)*step(.25,.76,-c)
      // A slightly longer inseam carries the binding around the thigh.
      // Turn the lip out, then shade the skin immediately under it.
      if(study&&k>=2&&k<=8){
        const allowance=.023+.009*inside-.006*outside+.005*b
        const drop=allowance*hemline[k-2]
        y-=drop
        const lip=(k===5?.0016:k===4?.0011:0)-drop*.096
        x+=u*lip
        z+=c*(lip-drop*.055)
        if(k===6)light*=.885
      }
      // Blend the rear thigh directly into the turning knee. A rigid
      // thigh here would skip all three stages of the posterior fold.
      const bend=k>=7&&k<=9&&c<.1
      const seam=covered&&k===6
      const driver=rounded||seam?thighDriver(leg,j):bend?(opposing?femoral:leg.rearThigh):joints[a]
      const i=m.vertex(driver,s*x,y,z,dye,light*(cloth?1.49:1.2))
      if(rounded){
        if(c>.001&&c<.61)m.blend.push([i,leg.rearThigh.slot,1-step(0,.61,c)])
      }else if(seam)m.blend.push([i,thighBone.slot,.06])
      else if(bend)m.blend.push([i,knee.slot,stationAt])
      // Carry the two flanks of the kneecap into the quadriceps.
      else if(k===9&&c<.5)m.blend.push([i,cap.slot,.195])
      else if(k>=6&&k<=9){
        m.blend.push([i,thighDriver(leg,j).slot,[1,.88,.58,.245][k-6]])
      }else if(support)m.blend.push([i,hip.slot,support])
      else if(h===.635&&c<-.1)m.joints[i*4]=low.slot
      // Let the calf flatten under the thigh, fading before the ankle.
      else if((h===.676||h===.701)&&c<-.1)m.blend.push([i,low.slot,h===.676?.82:.54])
      else if(t)m.blend.push([i,joints[a+1].slot,t])
      m.uv[i]=cloth?[(w+432+481*j/16)/total,.05+.96*(.08+h)]:[(w+202+178*u)/total,.04+.93*h]
      row.push(i)
    }
    if(!covered&&k===sections.length-1){
      leg.ankle=row
      leg.ankleRadius=ankle
      leg.strap=shinBone
    }
    if(k<=edge&&!rounded)course.push(row)
    if(uniform&&k<=9)pattern.stripe.push(row)
    if(!covered&&(study?k===edge-1||k===edge:k===3)){
      const weights=new Map(m.blend.slice(before).map(v=>[v[0],v]))
      const cuff=row.map((i,j)=>{
        const p=i*3
        const a=m.vertex(rounded?{slot:m.joints[4*i]}:thighBone,m.xyz[p],m.xyz[p+1],m.xyz[p+2],k===edge?binding:fabric,1.49)
        m.uv[a]=[(w+432+481*j/count)/total,.05+.96*(.08+h)]
        const bind=weights.get(i)
        if(bind)m.blend.push([a,bind[1],bind[2]])
        m.panelSeams.push([i,a])
        return a
      })
      // join() retains the row for the next strip. Switch those indices
      // to their skin duplicates so the colour stops at the lining edge.
      if(!study)liningSeam=cuff.slice()
      join(cuff)
      for(let j=0;j<count;j++)cuff[j]=row[j]
    }else join(row)
  }
  leg.hipFold=r.joint(hip,'HipFold'+label)
  leg.haunch=r.joint(hip,'OuterHip'+label)
  leg.seat=r.joint(hip,'Seat'+label)
  leg.ridge=r.joint(hip,'HipCrest'+label)
  leg.tensor=r.joint(hip,'Tensor'+label)
  // Account for independent waist and thigh sizes. Where the lower
  // abdomen overhangs a slim thigh, move the fold forward as it rises.
  const overlap=pattern.front-depth
  leg.room=(r.fit.female?1:.84)*(1-step(.111,.129,max(depth,pattern.front-.023)))*(1-step(.009,.026,overlap))
  leg.clearance=min(.008,max(0,overlap-.026)*.45)
  leg.outerEase=.012*step(.01,.032,pattern.width-.098-top)*step(.012,.025,overlap)*(1-step(.108,.121,depth))
  leg.frontEase=r.fit.female?.005:.009
  leg.flexion=.18+.82*step(.094,.122,depth)
  fitRise(m,hip,pattern,course,leg)
  if(liningSeam)pattern.liningSeam=[course[1],liningSeam]
}

// Fractional rotations about an existing joint, with a common pelvis
// bind frame so the two sides of a sewn edge always move together.
function pivot(bone,q,x,y,t){
  const turn=bone.quaternion.identity().slerp(q,t)
  bone.position.set(-x,y,0).applyQuaternion(turn)
}

export function fitLeg(leg,drape){
  const {upper,lower,end,knee,instep,hem,gather,A,B}=leg
  const x=upper.position.x
  const turnKnee=knee.quaternion.identity().slerp(lower.quaternion,.5)
  const q=lower.quaternion
  const fold=min(1,q.x*q.x+q.z*q.z)
  {
    // Each segment has an independent IK rotation. Resolve the
    // bend plane in both local frames and aim the patella midway.
    // Fade the roll on extension, when the plane is ill-defined.
    const above=q.x*q.w+q.y*q.z,below=q.x*q.w-q.y*q.z
    const steer=step(.055,.225,fold)*step(0,.13,min(above,below))
    const yaw=steer?Math.atan2(q.x*q.y-q.z*q.w,above):0
    const tibia=steer?Math.atan2(-q.x*q.y-q.z*q.w,below):0
    leg.femur.rotation.y=.59*steer*yaw
    leg.femur.position.set(-x,0,0).applyQuaternion(leg.femur.quaternion)
    leg.tibia.rotation.y=.59*steer*tibia
    leg.tibia.position.set(-x,A,0).applyQuaternion(leg.tibia.quaternion)
    const d=.25*steer*(yaw+tibia)
    turnKnee.multiply(leg.kneecap.quaternion.set(0,sin(d),0,cos(d)))
  }
  // Shorten the fold while preserving fullness behind the patella.
  // Keep the pivot at the knee after scaling its pelvis-space vertices.
  const closed=Math.sqrt(1-fold)
  const inset=.427+.107*leg.padding
  const contact=max(0,inset-closed)
  const pressure=contact*(1.87+.6*step(.104,.26,contact))
  leg.hamstring.scale.z=1-min(.69,1.41*pressure)
  leg.calf.scale.z=1-min(.73,1.29*pressure)
  const compress=max(.075,1-1.081*fold)
  knee.scale.y=compress
  const depth=.25*fold
  knee.scale.z=1+depth
  knee.position.set(-x,A*compress,-.048*depth).applyQuaternion(turnKnee)
  knee.position.y-=A
  // The patella slides about the knee without shortening with the
  // skin of the inner fold. Its outside edge rides the shin on extension.
  const cap=leg.kneecap
  cap.quaternion.copy(turnKnee)
  cap.position.set(-x,A,.006*fold).applyQuaternion(turnKnee)
  cap.position.y-=A
  // As the knee bends, the cap descends toward the tibial tendon
  // while the stretched quadriceps still support its upper edge.
  // Stretch the plane of the cap over the straightening patellar tendon.
  // Keep its pivot fixed in the knee's frame while the ends slide.
  const length=.034*fold
  leg.patella.scale.y=1+length
  leg.patella.position.set(0,A*length-.002*fold,.0049*fold)
  pivot(instep,end.quaternion,x,A+B,1)
  instep.position.y-=B
  {
    const helper=leg.hipFold
    const back=leg.rearThigh
    // Turn the upper thigh out slightly on a high lift. This swing
    // fades above the knee, leaving foot placement and IK unchanged.
    const q=back.quaternion.copy(upper.quaternion)
    const swing=step(.522,.689,-q.x)
    if(swing){
      q.z+=leg.side*max(0,.214-leg.side*q.z)*swing
      q.x+=.006*swing
      q.w=Math.sqrt(max(0,1-q.x*q.x-q.y*q.y-q.z*q.z))
      if(!q.w)q.normalize()
    }
    back.position.set(-x,0,0).applyQuaternion(q)
    back.position.x+=x
    pivot(helper,q,x,0,hipShare)
    // Move the compressed fold clear of the lower abdomen in sitting
    // and crouching poses, without shifting the knee or foot.
    const sit=step(.34,.704,-upper.quaternion.x)
    helper.position.x+=x*(1-.106*sit)
    helper.position.y+=.014*sit
    helper.position.z+=.012*sit
    // Raise and round the outer arc separately from the compressed
    // front. On the highest lifts the thigh rolls clear of the belly.
    const high=step(.59,.69,-upper.quaternion.x)*leg.flexion
    const peak=step(.604,.729,-upper.quaternion.x)
    const wide=step(.39,.609,-upper.quaternion.x)*(1-peak)
    const seat=leg.seat
    seat.quaternion.copy(helper.quaternion)
    seat.position.copy(helper.position)
    seat.position.x+=leg.side*.008*sit
    seat.position.y+=.017*peak+.014*wide
    seat.position.z-=.034*peak+.011*wide
    seat.scale.z=1-.31*peak-.09*wide
    // Only at heel-to-thigh closure (>138 degrees), spread pressure
    // into the upper hamstring so the thigh clears the compressed calf.
    back.scale.z=1+.08*peak-.333*step(.874,.952,fold)
    seat.scale.y=1-.15*peak
    const ridge=leg.ridge
    ridge.quaternion.copy(helper.quaternion)
    ridge.position.copy(helper.position)
    ridge.position.y+=(.058*peak+.029*wide)*leg.room-leg.frontEase*high*(1-leg.room)
    ridge.position.x+=x*.02*high
    ridge.position.z+=leg.clearance*peak
    ridge.position.z-=.002*sit*leg.room+.008*peak*leg.room**3
    ridge.scale.z=1+(.18*peak+.093*wide)*leg.room
    // The tensor fasciae latae spans the outer front hip. Let the
    // muscle shorten over the joint as the side of the thigh rolls up.
    const tensor=leg.tensor
    tensor.quaternion.copy(ridge.quaternion)
    tensor.position.copy(ridge.position)
    tensor.position.x+=leg.side*leg.outerEase*sit
    tensor.position.x+=leg.side*(.008*peak+.006*wide)*leg.room
    tensor.position.y-=(.001*wide+.008*peak)*leg.room
    tensor.position.z+=(.031*peak+.028*wide)*leg.room
    tensor.scale.z=ridge.scale.z-(.492*peak+.402*wide)*leg.room
    tensor.scale.y=1-(.37*peak+.22*wide)*leg.room
    const side=leg.haunch
    side.quaternion.copy(helper.quaternion)
    side.position.copy(helper.position)
    side.position.x+=x*(.032*high+.079*sit)
    side.position.y+=(.008+.014*high+.003*leg.room)*sit
    side.position.z+=.010*sit
    side.position.x+=leg.side*leg.outerEase*sit
    side.position.y+=(.037*peak+.021*wide)*leg.room
    side.position.z+=(.014*peak+.008*wide)*leg.room
    side.scale.z=1-.121*sit+(.55*peak+.32*wide)*leg.room
    helper.position.x+=x*.02*high
    helper.position.y-=leg.frontEase*high
    // When a raised thigh opens out, lift the adductors into the
    // inner edge of the shorts and take up slack along the inseam.
    const spread=step(.131,.219,leg.side*upper.quaternion.z)*sit*step(.08,.58,leg.room)
    helper.position.y+=.018*spread
    helper.position.z-=.003*spread
    helper.scale.z=1+.043*spread
    // Compress the front of a flexed thigh. Its influence tapers
    // off above the kneecap and leaves the underside of the seat free.
    const sink=step(.362,.663,-upper.quaternion.x)
    if(leg.shortFront){
      // Preserve the cuff diameter as it rounds the front. The back
      // still shares the hamstring compression on deep knee bends.
      const roll=leg.shortFront
      roll.quaternion.copy(q)
      roll.position.copy(back.position)
      roll.position.z+=.014*sink
      roll.scale.z=1-.14*sink
    }
    const guide=leg.quad
    pivot(guide,q,x,0,1)
    guide.position.x+=x*(1-.036*sink+.072*high)
    guide.position.z+=.035*high
    const adductor=leg.innerThigh
    adductor.quaternion.copy(q)
    adductor.position.copy(guide.position)
    adductor.position.x+=leg.side*.003*spread
    adductor.position.y+=.002*spread
    adductor.position.z-=.005*spread
    adductor.position.z+=.002*leg.flexion*wide
    adductor.scale.z=1-.205*sink-.155*step(.1,.375,-upper.quaternion.x)
    guide.position.y+=(.008*wide-.006*peak)*leg.room
    guide.position.z-=(.015*peak+.005*wide)*leg.room
    guide.position.x+=leg.side*.006*peak*leg.room
    guide.scale.z=adductor.scale.z+(.166*peak+.084*wide)*leg.room
  }
  if(!drape||!hem||!gather)return
  // A backward stride carries the trailing hem. On a high step the
  // front gathers above the thigh while the back remains free to hang.
  const lift=step(.13,.6,-upper.quaternion.x)
  const turn=upper.quaternion
  const back=hem.quaternion.set(-(turn.x>0?.41:.832)*turn.x,0,-.12*turn.z,turn.w).normalize()
  hem.position.set(-x,0,0).applyQuaternion(back)
  const pull=gather.quaternion.set(.163*lift,0,0,1).normalize()
  gather.scale.set(1,1-.384*lift,1-.095*lift)
  gather.position.set(-x,.056*lift,-.103*lift).applyQuaternion(pull)
  gather.position.y-=.196*lift
  gather.position.z+=.11*lift
}

// A single unbroken silk skirt. The cut rises toward the left thigh,
// while the back keeps its length and fans out into a shallow flounce.
export function flounce(r,pair,closeWaist){
  if(r.look.study)return
  const {body:m,hip,look,fit:{belt,front,rear}}=r
  const {width,projection,depth}=pair[0]
  const {w,total}=m.atlas
  const silk=color(look.cloth),inside=mix(silk,look.second,.57)
  const start=m.xyz.length/3,n=48
  const breadth=max(.201,width+.02)
  const f=max(front+.032,depth+.04),b=max(rear+.025,projection+.007)
  const rows=[0,.145,.283,.419,.551,.699,.858,.965,.991,1]
  for(const [k,t] of rows.entries()){
    for(let j=0;j<n;j++){
      const angle=-tau*j/n,s=sin(angle),c=cos(angle)
      const scallop=.097*step(.33,.88,s)*(1-step(.02,.69,abs(c+.48)))
      const drop=.205-.029*s-.012*c+.008*sin(3*angle+.32)+.004*cos(7*angle)-scallop
      const y=lerp(.087,-drop,t)
      const spread=step(.23,.98,t),waist=step(-.09,.6,t)
      const phase=angle+.036*sin(3*angle+3*t)+.038*t
      const crease=.65*sin(9*phase+.6)+.31*sin(12*phase-.38)+.2*cos(17*phase-.64)
      const roll=k===rows.length-1?-.004:0
      const ridge=(.005+.018*spread)*crease*(1-.64*step(.55,1,c))+roll
      const side=lerp(belt+.008,breadth,waist)+.014*spread+.005*step(0,.283,t)*(1-spread)
      const allowance=step(.12,.78,-c)*step(.046,.455,t)*(.027+.014*(1-step(.119,.156,projection)))
      const reach=allowance+lerp(c>0?front+.023:rear+.011,c>0?f:b,waist)+.023*spread
      // Echo the last row of fallSilk at the upper seam. Let its wide
      // folds divide into finer ones as the flounce opens.
      const waves=sin(8*angle+.9)+.36*cos(13*angle-.8)
      const swirl=.0042*waves+.0025*cos(5*angle-.76)
      const flow=step(-.05,.309,t)
      const x=lerp(round(s,.85)*(belt+.005+swirl),round(s,.89)*(side+ridge),flow)
      const z=lerp(round(c,.86)*((c>0?front+.022:rear+.009)+swirl),
        round(c,.91-.265*waist)*(reach+ridge),flow)
      const right=s>0?1:0,a=pair[right],other=pair[1-right]
      const flex=step(-.073,.405,t)*step(0,.13,t)
      const back=step(-.46,.62,c)
      const primary=c>=-.01?a.gather:a.hem
      const lining=k===rows.length-1
      const gain=(lining?.67:k===rows.length-2?1.28:1)*lerp(1+.13*waves,.97+.32*crease+.069*c,flow)
      const i=m.vertex(flex<1?hip:primary,x,y,z,lining?inside:silk,1.49*gain)
      if(flex>0&&flex<1)m.blend.push([i,primary.slot,flex*(c<-.01?.74:.24+.76*back)])
      if(flex===1){
        const join=.5*(1-step(0,.113,abs(x)))
        if(join)m.blend.push([i,(c>0?other.gather:other.hem).slot,join])
        else if(back>0&&back<1)m.blend.push([i,primary===a.gather?a.hem.slot:a.gather.slot,primary===a.gather?1-back:back])
      }
      m.uv[i]=[(w+432+479*abs(2*j/n-1))/total,.24+.58*t]
    }
  }
  m.strip(start,n,rows.length)
  closeWaist(r,start,n)
}
