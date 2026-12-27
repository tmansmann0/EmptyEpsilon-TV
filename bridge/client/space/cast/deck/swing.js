import {Euler,Quaternion,Vector3} from 'three'

const {cos,sin,sqrt,max,PI}=Math
const chest=new Quaternion(),inverse=new Quaternion(),forearm=new Quaternion()
const shoulder=new Vector3(),down=new Vector3(0,-1,0),direction=new Vector3()
const frame=new Euler(0,0,0,'ZXY')

// Pose a hanging arm in gravity space. Its pitch is the sagittal angle
// from vertical. The lateral component follows the measured garment.
function arc(q,x,pitch){
  const v=sqrt(1-x*x)
  direction.set(x,-v*cos(pitch),v*sin(pitch)).applyQuaternion(inverse)
  q.setFromUnitVectors(down,direction)
}

export function walkArm(a,r,cycle,pace=0){
  const {upper,lower,end,side:s,A,B}=a
  const {build,hipWidth,shoulder:span,waist,osari}=r.fit
  const skirt=r.look?.skirt&&!r.look.study
  const t=2*PI*cycle+(osari?-.10:0)
  // The humerus starts to turn before heel contact. The flexors pick
  // up the forearm as the opposing heel takes weight, then let go.
  const lead=-cos(t-.21)
  const speed=sin(t-.21)
  const push=max(0,pace)**2
  const handedness=(r.a.seed&1?1:-1)*s
  const stride=1+.232*pace-.054*build.weight+.024*handedness-(osari?.08:0)
  const lift=-.142-.038*pace-.304*stride*cos(t+.11)-.016*sin(2*t-.57)
  const fold=(osari?.391:.311)+.049*pace+.175*push-.154*stride*cos(t-.70)+.026*sin(2*t-.27)
  const pitch=lift+fold

  // Shoulder origin in the walking frame, measured from the pelvis.
  chest.multiplyQuaternions(r.hip.quaternion,r.spine.quaternion)
  shoulder.copy(r.spine.position).applyQuaternion(r.hip.quaternion)
  shoulder.add(direction.copy(r.chest.position).applyQuaternion(chest))
  chest.multiply(r.chest.quaternion)
  shoulder.add(direction.copy(upper.position).applyQuaternion(chest))
  inverse.copy(chest).invert()

  // A formal Osari coat has a longer train than a suit. Clear the
  // pleats with the wrist on each pass. Leave room for the lower
  // sleeve at the waist of a heavy jacket.
  const coat=osari&&r.look?.id==='formal'?.041:osari&&r.look?.id==='suit'?.015:0
  const jacket=r.look?.id==='jacket'?.009*build.weight:0
  const side=s*shoulder.x
  const room=max(.006*build.weight,waist-span+.050+.01*build.weight)
  const hem=max(.185,hipWidth)
  const garment=skirt?(osari?.142:r.look.cocktail?.098+.010*push:.094)
    :r.look?.study?.063:r.look?.074:.088
  // The hand traces an oval around the side seam. Softly limit
  // the taper so the wrist still rounds the turn on a long stride.
  const z=shoulder.z+A*sin(lift)+B*sin(pitch)
  const travel=(z-.018)/(osari?.263:.229)
  const sweep=travel/(1+.5*travel**8)**.125
  const back=max(0,-speed)
  const returnSwing=back*back
  const pockets=r.look?0:1
  const drape=r.look?.id==='dress'?(osari?.046:.035):.021
  const swing=(skirt?drape:.012)*returnSwing
  const width=hem+garment+coat+jacket+.006*build.weight+swing
    -(.071+.031*sweep-.037*pockets)*sweep*sweep
  const waistEase=jacket+.51*coat+pockets*(.015+.010*build.weight+.011*lead)+push*.014*build.weight
  const elbow=side+(r.look?.study?.053:.045)+.59*room+.18*(width-side-.078)+.006*lead+waistEase
    +max(0,hipWidth-span-.033)*.61
  arc(upper.quaternion,s*(elbow-side)/A,lift)
  const spread=(width-elbow)/B
  arc(forearm,s*spread,pitch)
  lower.quaternion.copy(upper.quaternion).invert().multiply(forearm)

  // Let the knuckles follow the wrist. Rotate the palm inward
  // as it rises and let the fingers close more on a hurried step.
  const hang=pitch-.093*speed-.056-.055*lead
  const turn=(osari?1.33:1.43)+.119*lead+.047*speed
  end.quaternion.setFromEuler(frame.set(-hang,-s*turn,s*(.068+.56*spread+.042*returnSwing)))
    .premultiply(inverse).premultiply(forearm.invert())
  a.fingers.rotation.set(-.192-.055*lead+.032*speed-.285*push,0,s*.027)
  if(a.index)a.index.rotation.set(.071+.018*lead,0,-.024)
}
