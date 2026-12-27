import {seedOf} from '../../hangar-traffic.js'
import {damageLocation,fracturePoint,glassRepairTime,repairProgress} from '../../damage-zones.js'
import {windowSlot} from '../../screens.js'

const {sin,cos,min,max,PI}=Math
const smooth=t=>(t=min(1,max(0,t)),t*t*(3-2*t))
const envelope=(t,up,down,fall)=>smooth(t/up)*smooth((down+fall-t)/fall)
const centre={x:0,y:0,w:1,h:1}

// One itinerary for the whole visit. Views ask for the portion that passes
// their bank, so switching monitors or joining late doesn't summon a bot.
export function inspectionRoute(pass) {
  if(pass?.phase!=='parked'||!(pass.at>0)||!pass.crew?.robots?.length)return
  const seed=seedOf('inspection',pass.crew.seed,pass.bay,Math.round(pass.at*10))
  if(seed%100>=(pass.crew.activity==='inspection'?78:54))return
  const pattern=(seed>>>9)%4,sign=(seed>>>15)%2?1:-1
  const kind=seed&0x400000?'lens':'fork'
  return {seed,kind,pattern,sign,at:pass.at+1.12+(seed>>>24)/238}
}

function forwardScan(route,t){
  if(t<-.82||t>7.05)return
  const {kind,pattern,sign:s,seed}=route
  const rise=smooth(t/1.76),exit=smooth((t-5.38)/1.47),p=t*1.64+pattern
  const shift=pattern===0?.048*sin(p):.22*(smooth((t-1.71)/2.87)-.5)
  const bob=.037*cos(t*2.5)+.021*sin(p)
  const x=s*(-(1-rise)*(pattern===3?.13:.87)+shift+.065*exit+.82*exit*exit)
  const y=(1-rise)*(pattern===3?-.92:.36)+bob+.025-.18*exit
  const line=.22*cos((t-1.65)*2.12)
  const power=envelope(t-1.49,.31,3.62,.27)
  // Coordinates as fractions of the window, relative to its centre.
  return {kind,seed,t,x,y,span:.156+.20*rise*(1-exit)+.02*cos(p),
    tx:-.36*x+.038*sin(t),ty:line-.036,tilt:pattern===1?1.51:.07*sin(p),
    trace:.47,power,roll:.18*s*(exit+rise-1)+.061*sin(p)}
}

function bankScan(route,t,side,slot,ports,width,height) {
  if(t<-.65||t>7.78)return
  // Rightmost port glass is the one nearest the bow.
  const sense=side==='port'?-1:1
  const p=smooth(t/7.43)
  const place=.5+sense*(1.39*(p-.5)+.024*sin(6*PI*p))
  let i,local
  if(slot){
    i=0
    local=place*3-(windowSlot(side,slot-1,3)-.5)
    if(Math.abs(local)>1.14)return
  }else{
    i=Math.max(0,min(ports.length-1,Math.floor(place*ports.length)))
    local=place*ports.length-i-.5
  }
  const a=ports[i]
  // Interpolate between calibrated centres. The bot crosses the unlit
  // partitions too, without jumping on layouts with uneven port spacing.
  const other=ports[i+(local>0?1:-1)],d=Math.abs(local)
  const x=a.x+(other?d*(other.x-a.x):local*(slot?a.w*1.78:width/ports.length))
  const y=a.y+(other?d*(other.y-a.y):0)
  const sweep=sin(3.3*t+.7*route.pattern)
  const power=envelope(t-.55,.46,5.8,.47)
  const h=min(a.h,a.w)
  return {kind:route.kind,seed:route.seed,t:t+6.85,x:x/width,y:(y+h*.076*cos(t*2.77))/height,
    span:min(.46,.68*h/height)*(.94+.085*cos(t*2.6)),
    tx:(x+h*sense*.129)/width,ty:(y-.21*h*sweep)/height,tilt:.17*sweep,
    trace:.68*h/width,power,roll:-sense*.1+.053*sin(t*2.61)}
}

function weld(zone,t,ports,width,height) {
  const {x,y,p,seed}=fracturePoint(zone,ports)
  const age=t-zone.healingAt,elapsed=age+2.18
  const inView=smooth(elapsed/1.39),out=smooth((age-glassRepairTime)/1.07)
  const progress=repairProgress(zone,t)
  const work=1-progress
  const h=min(p.h,p.w)
  const dir=x>p.x?-1:1
  const dx=h*(dir*(.193+.042*sin(elapsed*2.83))+.043*cos(elapsed*4.51))
  const dy=h*(.063*cos(elapsed*2.99)+.057)
  // The initial look around a fracture tightens into a weld from the
  // outside edge to the seeded point of impact, in step with the glass.
  const sweep=work*h*min(.27,(zone.glassBase??1)*.21)
  const phase=elapsed*6.92
  const power=envelope(age,.092,glassRepairTime-.18,.18)
  return {kind:'repair',seed,t:elapsed,x:(x+dx+dir*h*(1-inView)*.32)/width,
    y:(y+dy)/height-.9*(1-inView)+.88*out,span:min(.404,.595*h/height)*(.64+.36*inView-.38*out),
    tx:(x+sweep*cos(phase))/width,ty:(y+sweep*sin(phase)*.88)/height,
    tilt:phase,trace:.013*h/width,power,roll:dir*.16*sin(elapsed*1.96)}
}

export function inspectionAt(game,time,layout,config,local) {
  const pass=game?.player?.berth
  if(pass?.phase!=='parked'||!pass.crew?.robots?.length || game.player.hull<=0 ||
    game.calibration || game.shipLoss)return
  const side=config?.side??'forward'
  const width=layout?.width??1,height=layout?.height??1
  const ports=layout?.ports?.length?layout.ports:layout?[{...centre,w:width,h:height}]:[centre]
  for(const zone of local?.zones??Object.values(game.damageZones??{})){
    if(zone.serviceAt==null||time<zone.healingAt-2.18||time>zone.healingAt+glassRepairTime+1.12)continue
    const hit=damageLocation(zone.bearing)
    if(hit.side!==side || (config && (!config.cracks || config.slot && config.slot!==hit.slot)))continue
    const x=config?.slot?hit.x*(side==='aft'?2:3)%1:hit.x
    const pane=ports[Math.min(ports.length-1,Math.floor(x*ports.length))]
    if(pane.visible!==false)return weld({...zone,x},time,ports,width,height)
  }
  if(time>pass.at+28)return
  const route=inspectionRoute(pass)
  if(!route)return
  // Once the repair team has arrived, don't resume partway through
  // an interrupted inspection between two welds.
  if(Object.values(game.damageZones??{}).some(z=>z.serviceAt!=null&&z.serviceAt<=time))return
  const age=time-route.at
  if(side==='forward')return forwardScan(route,age)
  if(side!=='port'&&side!=='starboard')return
  const first=route.sign<0?'port':'starboard'
  if(first!==side && route.pattern<2)return
  return bankScan(route,age-(side===first?6.79:16.47),side,config.slot,ports,width,height)
}
