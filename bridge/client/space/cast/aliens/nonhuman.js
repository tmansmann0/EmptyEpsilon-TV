import { Surface, joint, sample, sides, uv, v, mount, ratio, bead, facet, sweep } from './mesh.js'

const styles=['bare','crop','swept','long','curled','braid']
const duty=['command','flight','civilian','engineering']

// A scout listens with one half of its face while the other guards the nest.
// Read the continuous acting weights once per side, before moving any joints.
function posture(r,s) {
  const pose={}
  r.moves.push(p=>{
    const resolve=p.moodResolve??0, wary=p.moodWary??0, concern=p.moodConcern??0
    const anger=p.moodAnger??0, relief=p.moodRelief??0, shock=p.moodSurprise??0, grief=p.moodGrief??0
    const guard=s<0?wary*.38:0, scout=s>0?wary*.38:0, fear=p.moodFear??0
    // The main eye is a curved lens. Armored shutters sweep across it.
    pose.lean=14+6*resolve+10*anger+5*guard-8*scout-15*concern-12*relief-10*shock-23*grief-26*fear
    pose.width=1+.12*shock-.06*guard-.04*fear
    pose.height=1+.15*shock+.07*scout+.18*fear
    pose.bend=.82*relief-.54*grief-.17*concern
    pose.level=.17*p.browFurrow-.1*p.browRaise+.08*anger+.32*relief-.14*grief
    pose.taper=.28*anger+.17*resolve-.15*concern-.23*grief+.11*guard-.16*fear
    pose.open=.94-.24*p.squint-.27*resolve-.44*guard+.11*scout-.29*concern-.44*anger-.5*relief+.06*shock-.72*grief+.05*fear
    pose.listen=.95-.42*guard+.05*scout-.26*relief-.62*grief+.18*shock-.18*concern+.23*fear
    // Threats bare the fangs, questions extend the soft palps. A spoken
    // syllable still has room to articulate at the peak of either display.
    pose.fang=.12*resolve+.28*scout+.095*concern+.77*anger+.19*relief+.48*shock+.32*fear
    pose.lift=-.41*anger-.13*resolve-.18*scout-.23*shock+.16*relief+.24*grief+.31*fear
    pose.palp=.33*scout+.27*concern+.29*anger+.17*relief+.46*shock+.04*fear
    pose.retract=.26*resolve+.25*guard+.18*anger-.19*concern-.1*shock+.36*grief+.56*fear
    // Rear knees silhouette the shield. The nearer pair can close over it.
    pose.rear=.08*resolve+.16*guard-.13*scout-.09*concern+.26*anger-.17*relief+.19*shock-.12*grief+.27*fear
    pose.front=.15*resolve+.29*guard-.13*scout+.09*concern-.2*anger-.13*relief-.25*shock+.52*grief+.39*fear
  })
  return pose
}

function foreEye(r,s,width,pose) {
  const {a,head}=r, lens=new Surface()
  const size=.8+.36*a.eyeShape, cx=s*77*width
  // Recessed cup behind the moving eye masks the painted catchlight.
  lens.patch(sample(9,(_,t)=>{
    const h=2*t-1
    return sample(13,(_,u)=>{
      const x=(2*u-1)*Math.sqrt(1-h*h)
      return v(cx+s*36*width*x,175+34*h-14*x,102-17*x,'#12120c')
    })
  }))
  // The same columns form both shutters and the exposed amber surface.
  // At blink the inner edges meet exactly, including during a side glance.
  const place=(q,p,u,layer,edge)=>{
    const arch=1-u*u, span=Math.sqrt(arch)
    const center=pose.level-pose.bend*arch
    const gap=Math.min(1-Math.abs(center),Math.max(.05,pose.open+pose.taper*u))*(1-p.blink)
    const t=(center+layer*gap)*(1-edge)+edge*layer
    q.x=cx+s*30*size*u*pose.width
    q.y=175+size*(29*span*t*pose.height-pose.lean*u)
    q.z=108-17*u+17*arch*(1-t*t)
  }
  const row=(layer,edge,color,gain)=>sample(17,(_,t)=>
    v(cx,175,108,color,gain*(.88+.21*t),(q,p)=>place(q,p,2*t-1,layer,edge)))
  for(const side of sides) {
    lens.patch([row(side,1,'#151712',1),row(side,.84,a.skin,.5),
      row(side,.24,a.skin,.84),row(side,.12,a.skin,1.14),row(side,0,'#191913',.8)])
  }
  lens.patch([[-1,.26],[-.86,.72],[-.42,1.18],[.12,.96],[.78,.55],[1,.18]]
    .map(([t,gain])=>row(t,0,a.eyes,gain)))
  // A reflection travels with the gaze along the exposed lens.
  const spot=sample(9,(_,t)=>[Math.cos(t*Math.PI*2),Math.sin(t*Math.PI*2)])
  lens.patch([1,.74,0].map(k=>spot.map(([x,y])=>
    v(cx,175,124,'#fff9de',k===1?.54:1.6,(q,p)=>{
      const u=.25+.32*s*p.gazeX+.15*x*k*(1-p.blink)
      place(q,p,u,-.44+.31*p.gazeY+.15*y*k,0)
      q.z+=2
    }))))
  mount(r,lens,head,'Amber ocellus')
}

export function hive(r) {
  const {a,head,actor}=r, style=styles.indexOf(a.hair)
  const shell=new Surface(), eyes=new Surface(), body=new Surface(), ridges=new Surface()
  const pigment=ratio(a.skin,'#506239')
  const width=.90+a.weight*.14+a.cheeks*.06
  const temples=[[24,5,17],[45,57,65],[65,113,92],[95,135,111],[109,168,103],
    [133,183,99],[155,205,96],[178,183,101],[208,155,107],[223,107,119],[247,48,114],[268,7,89]]
  const rest=head.position.y
  r.moves.push(p=>{
    head.position.y=rest+11*(p.moodSurprise??0)-11*(p.moodConcern??0)-33*(p.moodGrief??0)-19*(p.moodFear??0)
      -12*(p.moodAnger??0)-7*(p.moodResolve??0)-6*(p.moodRelief??0)
  })
  for(const s of sides) {
    const pose=posture(r,s)
    shell.patch(temples.map(([y,w,z])=>sample(15,(_,t)=>
      uv(s*w*t*width,y,z*(1-.66*t*t-.35*t**9),s*w*t,y,pigment,
        (q,p)=>{if(y<=155)q.y+=(p.browFurrow*10-8*p.browRaise)*t*(1-t)*3}))))
    // The three peripheral pairs close in sequence from the top down.
    for(const [x,y,z,scale] of [[143,144,59,1],[135,172,68,.9],[122,198,82,.8]]) {
      bead(eyes,s*x*width,y,z,14,15,9,'#111311')
      const start=eyes.points.length
      bead(eyes,s*x*width,y,z+5,10*scale,11*scale,9,a.eyes,.74)
      const glint=eyes.points.length
      bead(eyes,s*x*width-3,y-4,z+14,2,2,2,'#fff7c9')
      for(let i=start;i<eyes.points.length;i++) eyes.points[i][6]=(q,p)=>{
        const open=pose.listen*Math.min(1,Math.max(0,2.1*(1-p.blink)-(scale-.8)*5))
        if(i>=glint) {q.x+=p.gazeX*3;q.y+=p.gazeY*3}
        q.y=y+(q.y-y)*open
        q.z=z+(q.z-z)*(.62+.38*open)
      }
    }
    foreEye(r,s,width,pose)
    // An external hinge on each fang and an independent smaller palp.
    const pivot=joint(head,'Chelicera',s*56,240,143)
    const mandible=new Surface()
    const length=.82+.35*a.jaw
    const fangY=237+99*length
    const w=22+15*a.lips
    sweep(mandible,[[s*43,209,93,8],[s*57,235,122,w],[s*57,258,133,w*.88],
      [s*33,fangY-49,149,w*.68],[s*15,fangY-15,165,9],[s*3,fangY,177,1]],'#433b36',10)
    facet(mandible,[[s*40,237,162],[s*54,224,158],[s*(55+w*.81),248,162],[s*44,256,162]],a.hairColor,4,.38)
    mount(r,mandible,pivot.body,'Hinged fang',r.detail)
    const feeler=joint(head,'Palp',s*17,253,80),palp=new Surface()
    sweep(palp,[[s*16,242,82,6],[s*16,264,109,8],[s*12,281,125,7],
      [s*11,285,130,5],[s*11,288,133,6],[s*3,300+22*a.nose,146,.5]],'#8d8263')
    mount(r,palp,feeler.body,'Sensory palp',r.detail)
    r.moves.push(p=>{
      pivot.bone.rotation.z=s*(pose.fang+(p.jaw*.52+p.wide*.14)*(1-.53*pose.fang)+p.flare*.07)
      pivot.bone.rotation.x=pose.lift-.12*p.round
      const spread=pose.palp+.57*p.jaw+.18*p.round+.06*p.breath+s*.06*p.gazeX
      feeler.bone.rotation.z=s*Math.max(0,Math.min(.95,spread))
      feeler.bone.rotation.x=pose.retract-.18*p.wide+.12*p.teeth
    })
    // Four pairs of legs. Keep the rear knees visible between the nearer pair.
    for(let j=0;j<4;j++){
      const leg=joint(actor,'Coxa '+j,s*114,392,0),plates=new Surface()
      const x=(j===0?268:j===1?304:j===2?364:225)+(a.extra-.5)*48
      const y=[107,206,296,364][j]+(a.brow-.5)*31
      const z=[-75,158,-120,105][j]
      const w=(j===1?32:24)*width
      sweep(plates,[[s*(113+j*8),478,z-59,w],[s*x,y,z,w],
        [s*(x+25),y+7,z+16,w*.86],[s*(x+129),y+143,z+35,w*.75],
        [s*(x+151),y+510,z+57,5]],a.skin,8)
      const band=a.accessory==='guard'||(j<2 && a.accessory==='sash')||(j===0 && a.accessory==='pin')||j===duty.indexOf(a.uniform)
      bead(plates,s*x,y,z+10,w*1.18,w*1.08,w*1.12,a.skin,.75)
      sweep(plates,[[s*(x-2),y+13,z+11,w*1.13],[s*(x+7),y+7,z+11,w*1.23],
        [s*(x+12),y+6,z+13,w*1.21]],band?a.hairColor:a.skin)
      sweep(plates,[[s*(x+126),y+142,z+34,w*.8],[s*(x+132),y+155,z+35,w*.82]],'#282a20')
      // Keep the overlapping pairs legible when the front knees fold.
      const shade=[.59,1,.38,.73][j]
      for(const point of plates.points) point[5].multiplyScalar(shade)
      mount(r,plates,leg.body,'Leg plates',r.detail)
      r.moves.push(p=>{
        const bend=j%2?pose.front:pose.rear
        leg.bone.rotation.z=s*((j<2?1:-.36)*bend+(j%2?1:-1)*p.breath*.033+p.flare*.03-p.energy*.018)
      })
    }
    for(let i=0;i<[0,1,2,3,2,1][style];i++){
      const y=68+i*27, gap=style===4?22:0, base=style===5?y+5:y+43
      facet(ridges,[[s*gap,base,123],[s*(90-9*i)*width,y,77],[s*(83-10*i)*width,y+(style===5?26:13),96],
        [s*gap,base+(style===5?26:13),125]],a.hairColor,7,.7)
    }
    for(let j=0;j<4;j++){
      const w=(154+27*j)*width, y=248+54*j
      facet(body,[[0,y+29,65-j*11],[s*w*.75,y,13-j*8],[s*w,y+60,20-j*10],[0,y+109,87-j*13]],
        j===duty.indexOf(a.uniform)?a.cloth:a.skin,28,.84)
    }
  }
  bead(body,0,384,-148,185,204,106,'#151a10')
  mount(r,shell,head,'Carapace',r.skin)
  mount(r,eyes,head,'Peripheral ocelli')
  mount(r,ridges,head,'Chitin markings',r.detail)
  mount(r,body,actor,'Thorax',r.detail)
}
