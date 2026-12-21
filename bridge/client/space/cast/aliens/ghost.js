import { T, Surface, joint, sample, sides, tau, uv, v, mount, ratio, bead, facet, sweep } from './mesh.js'

const styles=['bare','crop','swept','long','curled','braid']
const duty=['command','flight','civilian','engineering']

// One emitter powers the optic, voice bars and gimbal tips. Mix in display
// space so that a partial warning stays warm against a cool custom lens.
const palette=Object.entries({
  resolve:'#51caff', wary:'#ffae28', concern:'#d8aaff', fear:'#ff3088',
  anger:'#ff3b17', relief:'#83ff68', surprise:'#fff8ae', grief:'#8188ff'
}).map(([name,hex])=>[name,'mood'+name[0].toUpperCase()+name.slice(1),new T.Color(hex).convertLinearToSRGB()])

function emitters(r) {
  const paint=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,color:r.a.eyes})
  const base=paint.color.clone().convertLinearToSRGB(), mood={}
  r.moves.push(p=>{
    let total=0
    for (const [,key] of palette) total+=p[key]??0
    // Ease into the silhouette early enough for ordinary spoken cues.
    // Overlapping moods share one range, even while reacting to damage.
    const gain=total>1?1/total:2-total
    const color=paint.color.copy(base).multiplyScalar(1-total*gain)
    for(const [name,key,hue] of palette) {
      const amount=mood[name]=(p[key]??0)*gain
      color.r+=amount*hue.r
      color.g+=amount*hue.g
      color.b+=amount*hue.b
    }
    color.convertSRGBToLinear().multiplyScalar(1+.16*p.energy-.3*mood.grief)
  })
  const light=(mesh,parent,name)=>r.moves.push(mesh.mount(parent,paint,name))
  return {light,mood}
}

// Keep the bezel circular. Two physical shutters meet at the same edge
// on a blink, covering both the luminous lens and the central receiver.
function shutters(r,parent,d,radius,mood) {
  const leaves=new Surface()
  for(const side of sides) {
    leaves.patch([[0,0,.2],[.06,2,1],[.16,3,.62],[.8,2,.36],[1,0,.2]].map(([t,dz,k])=>
      sample(33,(_,u)=>{
        // Leave enough overlap to close cleanly at an oblique camera angle.
        const theta=(u-.5)*Math.PI, x=88*Math.sin(theta), edge=88*Math.cos(theta)
        const q=x/radius, slope=Math.abs(q)
        return v(x,222+side*edge,d+33+dz,'#344453',k,(point,p)=>{
          const {resolve,wary,concern,anger,relief,grief,fear}=mood
          // A canted slit scans sideways. The hard V of an attack, soft
          // arc of release and low crescent of grief read without color.
          const center=radius*(-.42*q*wary+(.58-.96*slope)*anger+
            (.29*q*q-.09)*relief+(.54-.23*q*q)*grief+(.16-.26*q*q+.1*q)*concern-.09*fear)
          const gap=edge*(1-resolve-wary-anger-relief-grief-concern-fear)+radius*
            (.42*resolve+.33*wary+.37*anger+.49*relief+.28*grief+
            Math.max(0,.49-.29*q*q)*concern+Math.max(0,1.16-1.12*slope)*fear)
          const y=center+side*gap*(1-p.blink)*(1-.22*p.squint)
          point.y=222+(1-t)*Math.max(-edge,Math.min(edge,y))+t*side*edge
        })
      })))
  }
  mount(r,leaves,parent,'Optical shutters')
}

function gimbal(r,light,mood,style) {
  const {head,a}=r
  const cage=joint(head,'Gimbal',0,222,0)
  for(const side of sides)for(const top of sides) {
    const frame=new Surface(), strip=new Surface()
    const arm=joint(cage.body,'Gimbal quadrant',0,222,0)
    const length=.8+.075*style
    const arc=(t,x,y,z)=>[side*x*Math.sin(t),222+top*y*Math.cos(t),z-70*Math.cos(t)]
    const w=186+54*a.extra
    const count=6+style
    frame.patch([[0,-4,.31],[15,-4,.4],[16,10,.89],[10,19,1.2],[0,17,.58],[0,-4,.31]]
      .map(([dr,z,k])=>sample(count,(_,u)=>v(...arc(.17+length*u,w+dr,166+dr,z+11*a.brow),a.hairColor,k*.65))))
    const end=arc(.17+length,w+8,175,26)
    strip.patch([[1,18,.55],[4,20,1],[7,20,.6]].map(([dr,z,k])=>
      sample(count,(_,u)=>v(...arc(.17+length*u,w+dr,166+dr,z+11*a.brow),'#fff',k))))
    sweep(strip,[end.concat(9),[end[0]-side*26,end[1]+top*13,end[2],5]],'#fff')
    if(a.accessory!=='none' && (side===1||a.accessory!=='pin')) {
      const tip=a.accessory==='guard'?arc(.61,w+58,212,20):arc(.58,w+37,194,20)
      facet(frame,[arc(.2,w+15,171,15),tip,arc(.89,w+18,182,19)],a.trim,8)
    }
    mount(r,frame,arm.body,'Gimbal arcs')
    light(strip,arm.body,'Signal trim')
    r.moves.push(()=>{
      const {resolve,concern,anger,relief,grief,surprise,fear}=mood
      // Brace the four vanes on a target. For a distress signal the upper
      // pair shields the lens, while an unexpected signal opens all four.
      arm.bone.rotation.z=side*top*(.095*resolve+.12*surprise-.05*relief+top*(.13*anger-.04*concern+.1*grief-.14*fear))
      arm.bone.position.x=side*(39*surprise-13*resolve+9*relief-6*grief+top*6*anger-19*fear)
      arm.bone.position.y=-222-top*(10*surprise+8*relief-10*grief-7*resolve)-11*anger
    })
  }
  r.moves.push(p=>{
    cage.bone.rotation.z=p.breath*.05+.18*p.browBias+.08*p.energy+.18*mood.wary-.12*mood.concern
    cage.bone.rotation.y=-p.yaw*.61
  })
}

export function machine(r) {
  const {head,a}=r
  const {light,mood}=emitters(r)
  const shell=new Surface(), optic=new Surface(), lens=new Surface(), signal=new Surface()
  const tint=ratio(a.skin,'#496567'), radius=138+39*a.weight, h=134+35*a.cheeks
  const proxy=joint(head,'Aperture',0,222,0)
  // A compound polygonal housing, from the bezel back to the rear cap.
  shell.patch([[.44,126],[.54,118],[.65,107],[.82,75],[.965,24],[.94,-17],[.62,-96],[.02,-140]]
    .map(([size,z])=>Array.from({length:16},(_,i)=>{
      const theta=i*tau/16
      const x=Math.cos(theta)*size, y=Math.sin(theta)*size
      return uv(radius*x,222+h*y,z,159*x,221+132*y,tint)
    })),true)
  mount(r,shell,head,'Optical housing',r.skin)
  const d=132+a.jaw*20, rw=51+a.eyeShape*23
  for(const [rad,z,color,gain] of [[101,d-13,'#17171f',.76],[93,d-6,a.cloth,.85],[87,d+3,'#1b2629',1],
    [75,d+7,'#0b141b',1],[rw,d+9,null,.32],[rw*.83,d+12,null,.8],[rw*.61,d+15,null,1.35]]) {
    const layer=color?optic:lens
    layer.patch([[1,0,.72],[.94,5,1],[.01,6,.73]].map(([w,dz,k])=>sample(25,(_,u)=>
      v(Math.cos(u*tau)*w*rad,222+Math.sin(u*tau)*w*rad,z+dz,color||'#fff',k*gain))))
  }
  mount(r,optic,proxy.body,'Lens stack')
  const emitter=joint(proxy.body,'Projector',0,222,0)
  light(lens,emitter.body,'Optic light')
  shutters(r,proxy.body,d,rw,mood)
  const stop=joint(proxy.body,'Iris',0,222,0)
  const hole=new Surface(), pupil=15+18*a.nose
  bead(hole,0,222,d+24,pupil,pupil,4,'#07242a')
  bead(hole,-8,214,d+29,3,3,1,'#defcff')
  mount(r,hole,stop.body,'Receiver')
  const bars=5+duty.indexOf(a.uniform)*2
  for(let i=0;i<bars;i++){
    const x=(i-(bars-1)/2)*13
    const peak=1-Math.abs(2*i/(bars-1)-1)
    signal.patch(sides.map(s=>sides.map(k=>v(x+3*k,352+s*6,123,'#fff',.83,
      (q,p)=>{
        const bias=peak*(9*mood.surprise+6*mood.anger)-3*mood.grief
        q.y+=s*(bias+(a.lips+.5)*p.jaw*(8+14*Math.cos(1.6*i+3*p.wide)**2))
      }))))
  }
  light(signal,head,'Speech meter')
  gimbal(r,light,mood,styles.indexOf(a.hair))
  r.moves.push(p=>{
    const {resolve,wary,concern,anger,relief,grief,surprise,fear}=mood
    proxy.bone.position.set(8*p.gazeX,-222+7*p.gazeY-8*grief,5*p.energy)
    const opening=1+(76/rw-1)*surprise+(71/rw-1)*fear
    emitter.bone.scale.set(opening,opening,1)
    // Limit dilation to the visible window on the smallest custom lenses.
    const iris=Math.min((.62-.2*wary-.19*grief-.17*concern)*rw/pupil,
      .69+p.jaw*.4+p.round*.15+p.browRaise*.1+.5*fear)
    stop.bone.scale.set(iris*(1-.61*resolve-.7*anger-.12*relief-.6*surprise-.19*fear),iris*(1-.23*relief-.6*surprise+.24*fear),1)
    stop.bone.position.set(10*p.gazeX+8*wary,-222+10*p.gazeY-8*concern-13*grief-12*anger+3*relief+6*fear,0)
    head.position.y=222+4*p.breath-13*grief+7*surprise
  })
}
