import { hullExtents } from './hull-extents.js'

// Shared by the simulator, main window, chase camera and projector receivers.
// Local units are 100 m at carrier scale. The field is at depth zero and
// positive depth runs aft into the hangar. Positive X is ship's starboard.
export const hangars = Object.freeze({
  orbital: { scale: 1.3, width: 37, limit: 360 },
  carrier: { scale: 1, width: 32, limit: 280 },
})
// Native space flight is planar. Continue the height and its first
// derivative beyond the sill and meet the flight plane at zero climb.
// Keep the departure independent of display rate or a camera change.
export function levelOff(arc,time,host,player){
  if(!arc||!Object.hasOwn(hangars,arc.style)||!(arc.duration>0))return
  const {at,duration,y,vY,pitch,roll,style}=arc
  const t=Math.max(0,(time-at)/duration)
  if(!(t<1))return
  const fade=(1+2*t)*(1-t)**2,travel=t*(1-t)**2
  const approach={}
  if(host?.hangar===style && player) {
    Object.assign(approach,deckCoordinates(host,player))
    approach.yaw=player.heading-host.heading
    const release=Math.max(0,(t-.62)/.38)
    approach.boom=1-release*release*(3-2*release)
  }
  return {phase:'clear',style,...approach,y:fade*y+duration*travel*vY,pitch:pitch*fade,roll:roll*fade,
    vY:6*t*(t-1)*y/duration+(1-t)*(1-3*t)*vY}
}

export const mouth = 12
export const pads = [0, -4.6, 4.6]
// Leave the centre rail long for the approach. The two flanking berths
// stop at different frames so neighbours pass the side windows on arrival.
export const berthDepths = [12.4, 7.45, 10.25]
// The three marked lanes are flight paths, not a limit on parked ships.
// A district is surveyed in metres around its own terminal. Moving the
// districts apart for Orbital never scales up a step, ship or passenger.
export const terminals = [
  {x:pads[0],depth:4.47},
  {x:pads[1],depth:2.87},
  {x:pads[2],depth:4.09},
]
// [lane, east, aft, docked heading]. Opposite sides of a terminal
// share facilities and look out across different parts of the flight line.
const mid=[[0,13,108,25],[1,-57,78,37],[2,47,72,-32]]
const light=[[0,-75,-122,0],[1,95,-116,0],[2,-120,-54,53],
  [0,114,-79,-48],[1,-88,-136,67],[2,77,-158,-68]]
// Half-width, half-depth and stencil length in deck metres. The same
// survey keeps a long nose out of the service lane on the server and
// locates the painted numbers, loading gear and taxi ranks on every TV.
const aprons={light:[44,56,9],medium:[99,109,10],heavy:[195,205,14]}
export function paintLayout(site) {
  const length=aprons[site.kind][2],outer=4.02
  return {length,width:length*.985,center:outer+length/2,loopInset:outer+length+2}
}
export const cabinetInset=6.47
export function fitsApron(size,site) {
  const {loopInset}=paintLayout(site)
  // Allow the cabinet behind the loading bed and the half-width of
  // the cart road at both ends. The ship pivot need not be central.
  return size.wing*100+cabinetInset+.74<=site.w-loopInset &&
    Math.max(size.nose,size.tail)*100+2.53<=site.d-loopInset
}
export const bayCount=pads.length+mid.length+light.length
function survey(style){
  const {scale,limit}=hangars[style],units=100*scale
  const sites=pads.map((x,lane)=>({lane,x,depth:berthDepths[lane],yaw:0,limit,kind:'heavy'}))
  for(const [lane,u,v,yaw] of [...mid,...light]){
    const {x,depth}=terminals[lane],small=sites.length>=pads.length+mid.length
    sites.push({lane,x:x+u/units,depth:depth+v/units,yaw,kind:small?'light':'medium',limit:small?84:180})
  }
  return Object.freeze(sites.map((site,i)=>{
    const [w,d]=aprons[site.kind]
    return Object.freeze({...site,w,d,bay:i+1,style})
  }))
}
export const moorings={orbital:survey('orbital'),carrier:survey('carrier')}
// Old saves only stored a lane. These are the three original heavy berths.
export function berthFor(pass) {
  return moorings[pass.style??'orbital'][pass.bay?pass.bay-1:pass.lane]
}
export function bayName(pass) {
  return 'Bay '+String(pass.bay??pass.lane+1).padStart(2,'0')
}
export const launchTime = 6.2
export const turnTime = 3.8
export const fieldStyles = ['phase','split','cascade','cells','ripple','curtain','glint']
const clamp = n => Math.max(0, Math.min(1, n))
const ease = n => (n = clamp(n), n*n*(3-2*n))

// Some classic ships have long noses or wing tips outside their nominal
// collider. Follow the same model scale as classicModel() in the renderer.
export function hullSize(ship) {
  const r=ship.radius||0
  const size=Object.hasOwn(hullExtents,ship.classicModel) && hullExtents[ship.classicModel]
  if(!size)return {wing:r,nose:r,tail:r,keel:r,roof:r,span:2*r}
  const [wing,keel,roof,nose,tail,standard]=size
  const k=r>0 && standard>0?r/standard:.01
  return {wing:wing*k,nose:nose*k,tail:tail*k,keel:keel*k,roof:roof*k,span:Math.max(wing*2,keel+roof,nose+tail)*k}
}
export function deckPoint(host, x, depth) {
  const a = host.heading*Math.PI/180, {scale} = hangars[host.hangar]
  return {
    x: host.x + scale*(x*Math.cos(a) + (mouth-depth)*Math.sin(a)),
    y: host.y + scale*((mouth-depth)*Math.cos(a) - x*Math.sin(a)),
  }
}

export function deckCoordinates(host, ship) {
  const a = host.heading*Math.PI/180, {scale} = hangars[host.hangar]
  const dx = (ship.x-host.x)/scale, dy = (ship.y-host.y)/scale
  return {
    x: dx*Math.cos(a) - dy*Math.sin(a),
    depth: mouth - dx*Math.sin(a) - dy*Math.cos(a),
  }
}

// Keep each pass in the host's coordinate frame. No integration on the client,
// no restarting the shutter if a crew switches screens or joins mid-launch.
export function deckPose(pass, time) {
  const {lane,phase,at} = pass
  if(phase==='manual'){
    const {x,depth,y,yaw,pitch,roll,thrust}=pass
    return {x,depth,y,yaw,pitch,roll,thrust}
  }
  const site=berthFor(pass)
  const {x,depth:stop,yaw}=site
  const rail=pads[lane]
  if (phase === 'parked') return {x, depth:stop, yaw}
  if (phase === 'launch') {
    const age=time-at
    // Clear the adjacent stands before slewing onto the launch rail.
    const start=site.kind==='heavy'?1.1:2.35
    const u=clamp((age-start)/(launchTime-start))
    const depth=stop-(stop+6.8)*ease(u)+3*u*u*(1-u)
    return {x:rail+(x-rail)*ease(depth/stop),depth,yaw:yaw*(1-ease((age-1.31)/1.51))}
  }
  const t=phase==='abort'?pass.reverse-(time-at):time-at
  const line=ease(t/pass.align)
  const glide=ease((t-pass.align)/pass.flight)
  const depth=pass.depth+(stop-pass.depth)*glide
  const turn=ease((t-pass.align-pass.flight)/turnTime)
  const swing=yaw===0?(lane===1?-180:180):yaw>0?yaw-180:yaw+180
  return {
    x:pass.x+(rail-pass.x)*line+(x-rail)*ease(depth/stop),depth,
    yaw:180+pass.turn*(1-line)+swing*turn,
  }
}

// Only the occupied strip of membrane retracts. Hold it fully open until
// the stern has passed in either direction, including a cancelled approach.
export function gateOpening(depth,outbound=false) {
  const past=outbound?depth<0:depth>0
  // Give the last engine (and the aft camera boom) time to clear the lip.
  return 1-ease((Math.abs(depth)-(past?4.13:2.2))/(past?2.55:4.5))
}
