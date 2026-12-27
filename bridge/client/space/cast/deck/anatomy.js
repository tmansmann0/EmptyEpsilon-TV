import {Euler,Vector3} from 'three'

const {sin,cos,sqrt}=Math
const angles=new Euler(0,0,0,'ZXY'),palm=new Vector3()

// Trace a wrist arc at a chosen elbow bend. A fixed reach radius prevents
// the elbow locking as the wrist passes the hips or changes direction.
// Convert to the palm-centre convention used by the equipment solver.
function arc(a,reach,width,z,bend,roll,pitch,turn,curl,flare){
  const {A,B,side:s,upper}=a
  const x=s*width,dx=x-upper.position.x,dz=z-upper.position.z
  const y=upper.position.y-sqrt(A*A+B*B+2*A*B*cos(bend)-dx*dx-dz*dz)
  palm.set(0,-.09,.037).applyEuler(angles.set(pitch,-s*turn,-s*roll))
  reach(a,x+palm.x,y+palm.y,z+palm.z,-s*roll,pitch,-s*turn,curl,flare)
}

export function restArm(a,action,t,phase,r,reach){
  const street=r.armholes!==undefined
  const offhand=street&&a.side>0&&(action==='greet'||action==='salute')
  if(r.ghost||(!offhand&&action!=='walk'&&action!=='idle'))return false
  const s=a.side,walk=action==='walk'
  const drift=sin(t*(1.68+.24*r.a.weight)+s),breath=sin(2.28*t-.6*s)
  if(action==='idle'&&r.fit&&(!r.look?.skirt||r.look.study)){
    // Relax the arm on the supporting side. The free arm sits in front
    // of the thigh, palm turned in, with the elbow following the ribs.
    const {hipWidth,shoulder,build,waist,female}=r.fit
    const lead=s*(r.a.seed&1?1:-1)
    const uniform=!r.look
    const loose=sin(.76*t+s*.49),rock=sin(1.12*t+s)
    const outer=Math.max(0,waist+.054-shoulder)
    const ease=(uniform?.038:r.look.study?0:r.fit.osari?.035:.015)
    const width=Math.max(shoulder+.033,hipWidth+.055+.017*build.weight)+ease
      -.013*lead+.005*loose+.003*drift
    const depth=.062+.055*lead+.011*drift+.005*rock+(uniform?.008:0)
    const fold=(female?.363:.422)+.116*lead+.040*breath+1.64*outer
    arc(a,reach,width,depth,fold,
      -.076-.042*lead-.031*rock,-.191-.112*lead-.036*breath,
      1.297-.182*lead+.072*loose,.377+.074*lead+.047*drift,
      .419+.073*lead+.042*rock+5.3*outer)
  }else if(action==='idle'&&r.look?.skirt){
    // Let one hand hang at the side seam while the other rests farther
    // forward with a softer elbow. Follow the width of the skirt.
    const {hipWidth,shoulder,waist,build}=r.fit
    const lead=s*(r.a.seed&1?1:-1),loose=sin(.71*t+s)
    const room=Math.max(.012*build.weight,.045+.008*build.weight+waist-shoulder)
    const full=Math.max(0,room-.022,.78*(waist-hipWidth+.037))
    // The forward foot lifts the left half of the skirt towards the fingers.
    const stagger=s>0&&lead>0?.020:0
    // The cocktail skirt has a minimum flare even on a narrow frame.
    // Keep the trailing right hand just outside the raised fold.
    const fold=s<0?(lead<0?.023:.009):0
    const ease=r.look.cocktail?Math.max(0,.181-hipWidth)+fold:r.fit.osari?.038:0
    const width=hipWidth+.078-.010*lead+.003*loose+.31*full+stagger+ease
    const inhale=sin(1.47*t-.54*s)
    const z=.064+.046*lead+.008*loose+.004*inhale
    arc(a,reach,width,z,.369+.129*lead+.03*loose+1.55*room+1.8*full,
      -.124-.036*lead,-.254-.116*lead-.03*inhale,
      1.36-.131*lead+.062*loose,.315+.075*lead+.04*drift,.174+6.4*room+6*full)
  }else if(r.kt){
    // Sweep below the breastplate in opposition to the front tarsi.
    const swing=walk?s*cos(phase-.38):0
    arc(a,reach,.283+.009*drift,.186+.135*swing+.013*breath,
      .64+.16*swing+.047*breath,.13,-.29-.32*swing,1.29,.54+.13*drift,.83)
  }else if(r.sk){
    // The S2 control rig remaps these wrists to two shorter chains.
    // Upper hands travel outside and ahead of the trailing lower pair.
    const swing=walk?s*cos(phase-(a.aux?.61:.14)):0
    if(a.aux)arc(a,reach,.375+.008*drift,-.061+.168*swing+.013*breath,
      .56+.08*drift,.04,-.15-.38*swing,1.49,.68+.09*breath,.29)
    else arc(a,reach,.414+.009*breath,.101+.182*swing+.012*drift,
      .67+.13*swing,.09,-.22-.33*swing,1.45,.66+.11*drift,.4)
  }else if(r.ar){
    // Suspended crystals trail the body as it glides.
    arc(a,reach,.318+.019*drift,(walk?-.113:.026)+.029*breath,
      .47+.094*drift,.08,walk?.36:-.17,1.27,.38+.13*breath,.52)
  }else{
    // The lead hand drifts inward, the elbow flexes and the wrist
    // follows the advancing shoulder a little after the heel strike.
    const swing=walk?s*cos(phase-.17):0,lead=Math.max(0,swing)
    const pocket=r.ex||!r.look&&r.a.uniform==='engineering'
    // Keep a relaxed wrist near a narrow hip. On a broad waist lead
    // with the elbow, leaving room for the arm to pass the jacket.
    const tuck=r.fit?.008+Math.max(0,.18-r.fit.belt)*(walk?.23:.42)-.011*r.fit.build.thigh:0
    const spread=r.fit?Math.max(.012*r.fit.build.weight,.045+.008*r.fit.build.weight+r.fit.waist-r.fit.shoulder):0
    // The widest part of a skirt is below the belt. Follow the hip
    // through the middle of each stride, then tuck the lead hand in.
    const pass=walk?(1-swing*swing)**2:0
    const sideSeam=walk&&r.look?.cocktail?Math.max(.181,r.fit.hipWidth):r.fit?.hipWidth
    const handSpan=street?sideSeam+(a.knit?.064:r.fit.osari?.119:.087)
        +(r.fit.osari?.049:.034)*pass
      :(r.kr?.31:pocket?.314:.297)+(a.clearance??0)-tuck
    const width=handSpan+.005*drift-(street?.018:.055)*lead*lead
    const z=.045+.013*breath+(r.kr?.213:.241)*swing
    arc(a,reach,width,z,(street?.30:.39)+.19*swing+.036*breath+(r.kr?.08:0)+1.68*spread,
      (street?-.117:.037)+.082*lead,-.22-.505*swing-.045*drift,
      (street?1.43:1.33)+.075*drift,(street?.29:.45)+.092*drift,(street?.22:.32)+6.4*spread)
  }
  return true
}
