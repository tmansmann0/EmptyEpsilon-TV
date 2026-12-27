import { Group, Vector3 } from 'three'
import { seedOf } from '../../hangar-traffic.js'
import { crowdAnchor } from './crowd.js'
import { watch, bridgeDeck, liftAt, controls, gate } from './breakdown-watch.js'
import { serviceKit } from './breakdown-kit.js'
import { disposeAssembly } from './assembly.js'
export { faultMotion } from './breakdown-watch.js'

const fleet={frontier:'usn',sounder:'cuf',bastion:'tsn',lantern:'tide'}
const contact=action=>action==='diag'||action==='handoff'||action==='receive'

// The local team uses the station's crew list. One visitor wears the
// originating ship's uniform regardless of their species. A newly connected
// projector can reconstruct the watch without waiting for any previous cue.
export function breakdown({slot,crew,clock,staff,rig}) {
  const {model}=slot
  const root=new Group()
  root.name='Service watch · '+model
  rig.close.add(root)
  const service=serviceKit(root,model,rig.primary.mesh.userData,clock.period)
  const c=Math.cos(slot.yaw),s=Math.sin(slot.yaw)
  let disposed=false
  if(crew.species.length)for(let i=0;i<2;i++){
    const seed=seedOf(crew.seed,slot.seed,'watch',i)
    const local=crew.species[seed%crew.species.length]
    const species=!i&&model==='lantern'&&crew.species.includes('osari')?'osari':local
    const id={seed,species,faction:i?crew.faction:fleet[model],form:'full',outfit:'uniform'}
    const grip=controls(model,i)
    const right=new Vector3(),left=new Vector3(),pad=new Vector3()
    function hold(person,key,point,side,f){
      const x=grip.x+side*grip.dx,z=grip.z+side*grip.dz
      pad.set(slot.x+c*x+s*z,person.y+grip.y,slot.z+c*z-s*x)
      crowdAnchor(person,key,point)
      person[key]=point.lerp(pad,f)
    }
    let previous,path,stops
    staff.scheduled({sample(person,t){
      if(disposed)return false
      const st=clock.read(t)
      if(previous!==st.turn){
        path=watch(model,clock.period,st,i)
        stops=path.pieces.filter(p=>contact(p.action))
        previous=st.turn
      }
      const at=st.u*clock.period
      path.pose(at,person)
      const {x,z}=person
      Object.assign(person,id)
      person.x=slot.x+c*x+s*z
      person.z=slot.z+c*z-s*x
      person.y=model==='bastion'?bridgeDeck:model==='frontier'&&!i?liftAt(st):0
      person.yaw+=slot.yaw
      person.time=person.action==='idle'?t:person.seconds
      if(person.from==='idle')person.fromTime=t
      person.right=person.left=null
      person.prop=true
      if(grip&&contact(person.action)){
        const stop=stops.find(p=>at>=p.at&&at<p.end)
        const f=gate(person.seconds,.042,.526)*gate(stop.end-at,.012,.453)
        person.prop=false
        hold(person,'right',right,-1,f)
        hold(person,'left',left,1,f)
      }
      return person
    }})
  }
  return {root,update(t,state,ppm=Infinity){
    if(disposed)return
    root.visible=ppm>0
    if(root.visible)service(t,state,rig.primary.contact)
  },dispose(){
    if(disposed)return
    disposed=true
    disposeAssembly(root)
  }}
}
