import {Vector3,Quaternion,Euler} from 'three'
import {solve} from '../cast/deck/ik.js'
import {rotateShoulder} from '../cast/deck/shoulders.js'

const {sin,cos,min,max,sqrt}=Math
const rotation=new Euler(0,0,0,'YXZ'),target=new Vector3(),inv=new Quaternion()
const wrist=new Quaternion(),hand=new Vector3(),ankles=[new Vector3(),new Vector3()]

// Each target was surveyed on the moving airframe. Solve in actor
// space so a short Exuari and a Kraylor put their soles on the same step.
export function taxiContact(r,f){
  const k=r.base.scale.y,hip=r.hip.position
  const level=f.sit*(r.fit?.seatHeight??.117)+(1-f.sit)*(r.y-f.bend/k)
  r.hip.quaternion.identity()
  hip.set(0,level,0)
  for(const leg of r.legs){
    const s=leg.side,i=s<0?0:2,a=f[i+5]
    const v=ankles[i/2].set(f[i+4]/k-.052*sin(a),.087+(f[i+1]-f.y)/k,(f.x-f[i])/k-.052*cos(a))
    const x=v.x-leg.upper.position.x
    hip.y=min(hip.y,v.y+sqrt(max(.001,(leg.A+leg.B-.005)**2-x*x-v.z*v.z)))
  }
  for(const leg of r.legs){
    const s=leg.side,i=s<0?0:2,a=f[i+5],v=ankles[i/2]
    wrist.setFromEuler(rotation.set(0,a+s*.042,0))
    solve(leg,v.x,v.y-hip.y,v.z,s*.16+.56*sin(a),0,.65+.35*cos(a),wrist)
  }
  // Push off the cushion, look down for the first step, then use
  // opposing shoulders for balance. No idle arm swing on the steps.
  const lean=.06+.38*f.press+.078*f.balance
  r.spine.rotation.set(lean,.146*f.look,.037*f.swing)
  r.chest.rotation.set(0,-.081*f.swing,0)
  r.head.rotation.set(-lean*.43+.243*f.balance,.547*f.look,-.025*f.swing)
  inv.copy(r.spine.quaternion).multiply(r.chest.quaternion).invert()
  for(const a of r.arms){
    const s=a.side
    const flare=(r.kr?.072:0)+.132*f.balance
    target.set(s*(.277+flare),-.122+.101*f.swing*s,.162+.107*f.swing*s)
    target.lerp(hand.set(s*.232,.181,.292),f.sit)
    const dx=(.661-s*.276-f.x)/k,dz=(-.181-f.z)/k
    const c=cos(f.yaw),u=sin(f.yaw)
    // Release before the shoulder moves beyond the reach of the arm.
    const brace=f.press*(1-f.pivot)*(s<0?.73:1)
    hand.set(dx*c-dz*u,(1.315-f.y)/k-hip.y,dz*c+dx*u)
    target.lerp(hand,brace).sub(r.spine.position).applyQuaternion(inv).sub(r.chest.position)
    wrist.setFromEuler(rotation.set(-.44-.973*f.sit-.12*brace,-s*(1.19-.87*f.sit),s*.1))
    target.sub(hand.set(0,-.09,.037).applyQuaternion(wrist))
    solve(a,target.x,target.y,target.z,s*.81,-.73,-.86,wrist)
    a.fingers?.rotation.set(-.62+.4*brace,0,0)
    if(a.biceps)rotateShoulder(a)
  }
}
