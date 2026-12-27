import {clamp,ease,mix} from './choreography.js'

const {sin,cos,PI,atan2}=Math
const tau=2*PI
export const courseX=-5.77,courseZ=-4.86
export const padY=1.024,padZ=-10.32,padX=j=>courseX+1.62*j

// Depart from a real cradle, form up on two vertically separated
// tracks, and coast back to the grid between heats. Keep tangible flight
// paths through the entire race, including during scoring and celebration.
export function skiffCourse(races,j,t,out={}){
  const first=races[0],last=races.at(-1)
  const end=last.at+last.duration
  const launch=t-first.at+3.5-j*.19,stop=t-end-.79+j*.21
  const flying=ease(launch/.87)*(1-ease((stop-2.6)/.92))
  const fraction=ease((launch-.58)/2.54)*(1-ease(stop/2.53))
  const align=ease((launch-.85)/2.33)*(1-ease(stop/2.40))
  const a=races.find(heat=>t<=heat.at+heat.duration)??last
  const q=clamp((t-a.at)/a.duration)
  // Winner reaches the line early. Integrate a trapezoidal velocity
  // profile so thrust eases in and the two ships brake before the turn.
  const u=clamp(q/(a.winner===j?.886:.988))
  const ramp=.144
  const d=u<ramp?.5*u*u/ramp:u<=1-ramp?u-.5*ramp:1-ramp-.5*(1-u)**2/ramp
  const v=clamp(Math.min(u,1-u)/ramp)
  const arc=tau*a.laps*d/(1-ramp)+.38*j*a.curve*sin(u*tau)*sin(u*PI)
  const x=2.55+.587*j,z=1.926+.489*j
  const target=2.31+j*.41+.13*(cos(2*arc)-1)
  out.x=mix(padX(j),courseX+x*sin(arc),fraction)
  out.y=padY+.677*flying+(target-padY-.677)*fraction+.038*sin(t*5+j)*flying
  out.z=mix(padZ,courseZ-z*cos(arc),fraction)
  out.yaw=-PI+PI*.5*align+atan2(sin(arc)*z,cos(arc)*x)
  out.bank=-.34*v+.22*j*sin(fraction*PI)
  out.pitch=.107*sin(2*arc)*v+.137*sin(PI*fraction)
  out.thrust=flying*(.41+.59*v)
  return out
}
