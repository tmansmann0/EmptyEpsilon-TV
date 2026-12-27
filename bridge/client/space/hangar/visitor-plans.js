import {seedOf} from '../../hangar-traffic.js'

// The map regular and the spectator keep appointments across breaks.
// The wing occasionally follows a camera flash away from the kiosk. A
// successful rescue always gives the two a fresh reason to meet, even
// after a falling-out. That gives us a bounded place to start reconstructing
// the relationship on a late join, without simulating any old body tracks.
function lastRescue(key,round){
  const shift=Math.floor(round/16)
  const flight=i=>16*i+seedOf(key,i,'stray')%10
  return flight(shift)>round?flight(shift-1):flight(shift)
}

function invitation(seed,lesson,last,bond){
  // Show a move now and use it as the recognition signal next time.
  // A struggling pair of dancers gets a spectator keen to rehearse the
  // missed step. Otherwise the regular prefers watching the flight line.
  const {routine,score}=lesson
  const missed=routine.find(r=>r.cue!==r.reply)
  const signal=missed?.cue??routine[(seed>>>3)%routine.length].cue
  const host=score<2?1:seed%2
  const first=host?'rehearsal':'spotting'
  const choices=[first,'portrait',host?'spotting':'rehearsal']
  if(bond===3)choices.push('encore')
  const available=choices.filter(c=>c!==last)
  const activity=available[(seed>>>11)%available.length]
  const x=((seed>>>19)%3-1)*2.23
  return {activity,host,signal,x}
}

function decide(seed,helped,lesson,previous){
  const {kind:last,bond=1,by:offender,promise}=previous??{}
  const needMap=!helped,needCoach=lesson.score===0
  let by=needMap?0:needCoach?1:seed%2
  let kind,expected=promise
  const risk=(seed>>>8)%100
  if(!previous)kind='rescue'
  else if(last==='missed'||last==='avoid'){
    by=offender
    expected=previous.expected
    kind=last==='missed'&&(bond===0||risk<28)?'avoid':'apology'
  }else if(!promise){
    // After a whole break apart the two deliberately seek each other out.
    kind=last==='separate'?'chance':last==='chance'||needMap||needCoach||risk<34?'separate':'chance'
  }else{
    // A recalled guide or a completely missed lesson can keep one of
    // them at work. A reliable friend is more likely to hurry over.
    const miss=(needMap||needCoach?43:15)-3*bond
    kind=risk<miss?'missed':last!=='late'&&risk<miss+23?'late':'kept'
  }
  const change=kind==='missed'?-2:kind==='late'?-1:
    kind==='avoid'||kind==='separate'?0:1
  const trust=Math.min(3,Math.max(0,bond+change))
  const together=kind!=='missed'&&kind!=='separate'&&kind!=='avoid'
  const activity=kind==='kept'?promise.activity:kind==='late'?'selfie':kind
  const next=together&&(kind==='rescue'||kind==='apology'||(seed>>>14)%5!==0)?
    invitation(seed,lesson,activity,trust):null
  return {seed,kind,by,activity,bond:trust,priorBond:bond,expected,promise:next}
}

export function plans(key,round,map,stage){
  let day
  for(let i=lastRescue(key,round);i<=round;i++){
    day=decide(seedOf(key,i,'break'),map.helped(i),stage.lesson(i),day)
  }
  // The camera session which attracts the guide is on the roster.
  // Leave that break free instead of making a promise we cannot keep.
  if(lastRescue(key,round+1)>round)day.promise=null
  return day
}
