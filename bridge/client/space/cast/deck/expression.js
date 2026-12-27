// Signed controls use the deck actor's local axes. The head and eyelid
// clocks are evaluated separately, so a glance can precede a head turn.
// Smile, Brow, horizontal and vertical gaze, focus and speech intensity.
const looks={
  idle:       [ .06, .02,   0,.04, .04, 0],
  inspect:    [-.05,-.17, .22,-.54,.59, 0],
  scan:       [-.10,-.24, .26,-.51,.72, 0],
  repair:     [-.14,-.21,-.24,-.38,.64, 0],
  guide:      [   0, .19,   0, .29,.36,.2],
  handoff:    [ .16, .12,   0,-.34,.25,.18],
  receive:    [ .17, .16,   0,-.31,.21,.12],
  salute:     [ .07, .05,   0, .17,.21, 0],
  greet:      [ .68, .35,   0, .02,.08,.65],
  negotiate:  [ .21, .45,   0, .03,.32, .9],
  panic:      [-.59, .84, .27, .26,-.8,.69],
  relief:     [ .33, .14,   0,-.24,-.2,.24],
  surrender:  [-.42, .57,   0, .14,-.3,.12],
  eat:        [ .11, .07,-.07,-.24,.08,.09],
  carry:      [ .04,-.07,   0,-.23,.22, 0],
  haul:       [-.04,-.08,   0,-.14,.36, 0],
  run:        [-.17,-.26,   0, .14,.36,.12],
  spray:      [-.23,-.32,   0,-.07,.64,.11],
  help:       [-.17, .59,   0, .15,-.1,.89],
  applaud:    [ .64, .31,   0, .17,.08,.24],
  cheer:      [ .81, .43,   0, .22,-.2,.95],
  pose:       [ .71, .16,   0,   0,  0, 0],
  dance:      [ .52, .23,   0, .04,-.1,.25],
  pet:        [ .55, .29,   0,-.58,  0,.34]
}
const {sin,cos,min,max}=Math
const clamp=x=>max(-1,min(1,x))
function write(weights,slot,name,value,override,scale=1){
  if(slot===undefined)return
  weights[slot]=clamp(Number.isFinite(override?.[name])?override[name]:value)*scale
}
export function expression(r,lit,action,t,watch,override){
  const v=lit.morphTargetInfluences,d=lit.morphTargetDictionary
  const choice=looks[action]??looks.idle
  const clock=t+r.offset
  // Linger on a small number of points. Avoid a steady pendulum stare.
  const hold=action==='pose'?0:1
  const read=action==='scan'||action==='inspect'
  const saccade=Math.tanh(6*sin(1.83*clock+.51*sin(3.8*clock)))
  const x=choice[2]+hold*((read?.21:.11)*saccade+.16*watch)
  const y=choice[3]+hold*(.06*cos(1.53*clock)+.038*sin(2.02*clock))
  const beat=.055*sin(2.5*clock)+.027*sin(4.34*clock)
  const talk=choice[5]*Math.max(0, .47+.28*sin(16*t)+.24*sin(27*t))*(.63+.37*sin(3.2*t))
  if(Number.isFinite(override?.Blink))v[0]=max(0,min(1,override.Blink))
  const awake=1-v[0]
  write(v,d.Smile,'Smile',choice[0]+beat*hold,override)
  write(v,d.Brow,'Brow',choice[1]+hold*(beat+.055*watch),override)
  write(v,d.GazeX,'GazeX',x,override,awake)
  write(v,d.GazeY,'GazeY',y,override,awake)
  write(v,d.Focus,'Focus',choice[4]+beat*hold,override,awake)
  write(v,d.Signal,'Signal',action==='panic'?.59+.38*talk:action==='cheer'?.43+.62*talk:talk,override)
}
