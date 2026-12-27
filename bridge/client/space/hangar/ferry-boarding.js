import * as T from 'three'

const {smoothstep}=T.MathUtils
// Local metres from the apron, across the ramp, into the passenger lobby.
// These are also the walking anchors for the separate crowd controller.
export const ferryEntrance=Object.freeze([[19,0,-5],[9,3.2,-5],[2,3.2,-5]].map(Object.freeze))
const [[toe],[sill,rise,centre]]=ferryEntrance
const length=Math.hypot(toe-sill,rise)

export function boarding(model) {
  const doors=['DoorFore','DoorAft'].map(name=>model.getObjectByName(name))
  const ramp=model.getObjectByName('Ramp'),rails=model.getObjectByName('Rails')
  const pivot=new T.Group()
  pivot.name='Ferry sill'
  pivot.position.set(sill,rise,centre)
  // Blender opens in boarding pose. Rebase both leaves of the platform
  // around the same sill, then seek directly to the live dock schedule.
  model.add(pivot)
  pivot.add(ramp)
  ramp.add(rails)
  ramp.quaternion.identity()
  rails.quaternion.identity()
  rails.position.set(0,0,0)
  return open=>{
    const slide=smoothstep(open,0,.36),extend=smoothstep(open,.25,.7)
    const lower=smoothstep(open,.72,1)
    for(let i=0;i<doors.length;i++) {
      doors[i].position.z=centre+(i?1:-1)*3.22*slide
      doors[i].position.x=-.26*smoothstep(open,0,.08)
    }
    pivot.visible=extend>0
    pivot.rotation.z=-Math.atan2(rise,toe-sill)*lower
    ramp.position.set((extend-1)*length,-.223*(1-smoothstep(open,.62,.72)),0)
    rails.scale.y=smoothstep(open,.702,.95)
    rails.visible=rails.scale.y>0
  }
}
