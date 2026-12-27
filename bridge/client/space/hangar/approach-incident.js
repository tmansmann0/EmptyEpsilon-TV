import { Group } from 'three'
import { disposeAssembly } from './assembly.js'
import { incidentPlan, incidentState } from './approach-incident-plan.js'
import { recoveryKit } from './approach-incident-kit.js'
export { incidentPlan, incidentState } from './approach-incident-plan.js'

// Called after the two service tracks and before any of the deck records.
// A radar contact, an owned craft and the inner three gate columns cannot
// be substituted by this director.
export function approachIncidents({style,traffic,parent,wake}){
  const plan=incidentPlan(style,traffic)
  if(!plan)return null
  const root=new Group()
  root.name='Approach recovery'
  parent.add(root)
  const kit=recoveryKit(root,wake)
  let disposed=false
  return {root,plan,update(time,poses,flights){
    if(disposed)return
    root.visible=true
    const e=plan.at(time)
    if(!e)return kit.reset()
    const i=e.sign>0?1:0,base=poses[i]
    if(base?.own||base?.phase!=null||base!==flights[i*4])return kit.reset()
    // The gallery can open before this ship appears. Once its approach
    // starts, never aim rescue equipment at an empty or reassigned slot.
    if(time>=e.crossing-e.lead&&(!base||base.classicModel!==e.model||base.outbound))return kit.reset()
    const state=incidentState(e,time,base)
    if(state.ship!==base)poses[i]=flights[i*4]=state.ship
    kit.show(time,state)
  },dispose(){
    if(disposed)return
    disposed=true
    kit.reset()
    disposeAssembly(root)
  }}
}
