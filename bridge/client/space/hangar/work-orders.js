import { exchange,join } from './choreography.js'

const {PI}=Math
// All coordinates share the service pit. The engineer's tool reaches the
// intake at the origin of the fuselage. Never run the hoist through a worker.
export const bayX=-5.98,bayZ=-1.69
const port=[bayX,bayZ], control=[bayX+1.96,bayZ]
const consoleX=bayX+1.68

function collect(sheet,a,run) {
  // Fetch a replacement from the lit parts locker just off the plate.
  a.go(.24,.42,run?'run':'walk').go(1.63,-3.95,run?'run':'walk')
    .hold(1.35,'handoff',[1.62,-4.96])
  sheet.light('locker').pulse(a.at-1.7,1.91)
  sheet.mark('part collected',a.at)
  a.go(.34,.42,'haul').go(bayX+.35,.32,'haul').hold(.92,'carry',port)
}

// The cart comes from the parts siding, drops a load and continues to the
// causeway. Only machines listed in the station manifest may be dispatched.
function delivery(sheet,a,at,foodOrder=false) {
  const flier=sheet.crew.robots.length>0
  const who=flier?'courier':'runner'
  const b=sheet.actor(who,[13.42,-5.82,-1.57])
  const speed=flier?3.26:2.57
  b.until(at,'idle',-PI/2).go(11.13,1.99,'run',speed).go(consoleX+1.09,1.99,'run',speed)
    .go(consoleX+1.06,.433,'walk',1.75)
  a.until(b.at-.76,'inspect',control).until(b.at,'greet',[b.end.x,b.end.z])
  const hand=exchange(b,a,2.65)
  b.go(consoleX+2.75,2,'walk',speed)
    .go(11.13,2,'run',speed).go(13.42,-5.82,'run',speed).hold(.54,'idle',-PI/2)
  sheet.light('dispatch').pulse(at-.38,b.at-at-.08,.34)
  sheet.light('package').set(at-.4,1).set(hand+1.46,0,.3)
  sheet.light('received').pulse(hand+1.45,foodOrder?4.7:1.93,.28)
  sheet.mark(foodOrder?'meal delivered':'courier handoff',hand+1.46)
}

function onFire(sheet,a,b,at) {
  const {job}=sheet
  const assist=job.helper
  const spread=assist==='engineer' && job.fault==='flame'
  sheet.mark('ignition',at)
  // Flares start at the open manifold. The responders take different
  // amounts of time to get here and direct their foam at that same point.
  a.hold(.84,'panic',port).go(-1.48,.64,'run').hold(2.25,'help',port)
  let spray,source
  if(assist==='robot') {
    const d=sheet.actor('rescue',[-14.22,-4.68,1.19])
    d.until(at+1.6).go(-12.94,.09,'run',3.22).go(bayX-1.86,.04,'run',3.51)
      .hold(.62,'idle',port)
    spray=d.at
    source='rescue'
    d.hold(4.7,'spray',port).hold(2.25,'inspect',port)
      .go(-12.94,.09,'walk',2.5).go(-14.22,-4.68,'walk',3.22)
    sheet.light('response').pulse(at+1.35,d.at-at-1.6,.35)
    b.until(at+.28,'scan').hold(1.4,'panic',port).go(-10.1,1.42,'run').until(spray+2,'help',port)
  } else if(assist==='partner') {
    b.until(at+.41,'inspect').hold(.94,'panic',port)
      .go(-12.92,.59,'run').hold(1.27,'handoff',[-13.41,-.34])
    sheet.light('bottle').pulse(b.at-1.21,9,.19)
    b.go(bayX-1.75,.6,'run').hold(.53,'idle',port)
    spray=b.at
    source='mate'
    b.hold(4.73,'spray',port).hold(1.27,'relief',port)
  } else if(spread) {
    a.go(1.14,1.71,'run').hold(3.7,'help',port)
    b.until(at+.5).hold(3.454,'panic',port).go(-12.7,1.51,'run').hold(3.7,'help',port)
    sheet.light('spread').pulse(at+1.86,7.1,2.72)
    sheet.mark('flashover',at+3)
  } else {
    a.go(.84,-1.24,'run').hold(1.21,'handoff',[.94,-2.03])
    a.go(bayX+1.71,.55,'run').hold(.49,'idle',port)
    spray=a.at
    source='chief'
    a.hold(4.73,'spray',port)
  }
  if(source) {
    sheet.nozzle=source
    sheet.light('foam').pulse(spray+.33,3.86,.31)
    sheet.mark('foam',spray+.33,source)
  }
  const safe=source?spray+4.5:at+12.4
  sheet.light('fire').pulse(at,safe-at-2.1,1.9)
  sheet.light('smoke').pulse(at+.18,safe-at+1,2.25)
  sheet.light('alarm').pulse(at-.14,safe-at+1,.41)
  sheet.mark('contained',safe)
  a.until(safe,'panic',port).hold(1.12,'relief',port)
  b.until(safe+.52,'inspect',port)
}

function testRun(sheet,a,at) {
  sheet.mark('ignition test',at)
  sheet.light('power').pulse(at,5.28,1.42)
  a.hold(1.36,'inspect',port).hold(2.6,'relief',port)
}

function lunchBreak(sheet,a) {
  // Pass behind the bargaining table, sit facing the counter and walk
  // back through the same aisle. No cuts to an identical second diner.
  a.go(.06,.42).go(.22,-6.27).go(5.16,-6.36).go(5.16,-7.94).hold(.59,'handoff',PI)
  sheet.mark('lunch',a.at)
  a.hold(10.4,'eat',PI).hold(.66,'relief',PI)
    .go(5.16,-6.36).go(.22,-6.27).go(.06,.42)
}

function hoist(sheet,a,b) {
  const {job}=sheet
  a.go(-2.12,.34).hold(1.6,'scan',control)
  b.until(a.at).go(-9.45,.42).hold(.88,'guide',port)
  const at=join(a,b)
  const hold=job.choose([4.3,5.6,7.9])
  sheet.mark('hoist',at)
  sheet.light('lift').set(at,1,7).set(at+7+hold,0,6.8)
  sheet.light('alarm').pulse(at,14+hold,.55,.48)
  a.hold(4.9,'guide',port).hold(3.48,'inspect',port).hold(hold,'scan',port).hold(5.48,'guide',port)
  b.hold(6.18,'guide',port).hold(hold+1.1,'inspect',port).hold(6.8,'guide',port)
}

export function service(sheet,a,b) {
  const {job}=sheet
  const {name}=job
  const service=job.choose([3.35,4.76,5.41,6.25])
  const leadin=job.up?3.57:job.choose([.56,.86,1.71])
  a.hold(leadin,'inspect',port).go(consoleX,-.469).hold(service,'scan',control)
  sheet.mark('diagnostic',a.at-service)
  const open=sheet.light('open'),power=sheet.light('power')
  const success=['diagnostic','lunch','delivery'].includes(name)
  const failed=['panel','fire','short','sparks','tow','starter'].includes(name)
  const at=a.at
  if(failed) {
    power.pulse(at-.58,.93,.55,.72)
    sheet.light('sparks').pulse(at,2.41,.132)
    sheet.mark('fault',at)
  }
  if(name==='delivery') {
    delivery(sheet,a,at,true)
    a.hold(3.42,'relief',[3,1])
  } else if(name==='engine'||name==='overhaul') {
    open.set(at,1,1.59)
    a.hold(1.78,'inspect',port)
    hoist(sheet,a,b)
  } else if(!success) {
    if(name!=='panel')open.set(at-.41,1,1.16)
    if(name==='fire')onFire(sheet,a,b,at)
    else if(name==='panel') {
      sheet.light('blown').set(at,1,.97)
      sheet.light('alarm').pulse(at,10.14,.52)
      sheet.light('smoke').pulse(at,5.61,1.36)
      a.go(-2.13,1.41,'run').hold(2.11,'panic',port).hold(1.9,'help',port)
      b.until(at+.67,'inspect').hold(1.82,'panic',port)
      sheet.mark('blowout',at)
    } else if(name==='tow') {
      a.hold(1.43,'panic',port).hold(3.01,'help',[8,0])
      sheet.light('smoke').pulse(at,9.44,1.77)
      sheet.light('alarm').pulse(at,21,.41)
    } else if(failed) {
      const leak=name==='starter'||job.fault==='leak'
      sheet.light(leak?'steam':'smoke').pulse(at,7.34,1.77)
      sheet.light('alarm').pulse(at,7.43,.45)
      a.hold(1.78,'panic',port).hold(1.9,'inspect',control)
      if(name==='short')sheet.light('sparks').pulse(at+4.4,2.19,.13)
    }
    if(name==='parts'||name==='starter')delivery(sheet,a,a.at)
    else if(name==='tow' && sheet.crew.robots.length) {
      a.go(-1.47,.18)
      const d=sheet.actor('tractor',[14.48,3.86,-1.57])
      const hitch=a.at
      d.until(hitch).go(bayX,3.86,'walk',3.47).hold(.91,'idle',PI)
      sheet.mark('coupled',d.at)
      sheet.light('cable').pulse(d.at,7.29,1.22)
      sheet.light('tow').set(d.at+1.36,1,3.28)
      d.hold(2.39,'idle',PI).go(bayX,5.16,'walk',.45).hold(3.72,'idle',PI)
        .go(-16.5,5.16,'walk',3.53)
      a.until(d.at,'guide',port)
      b.until(d.at,'inspect',port)
    } else if(name!=='fire' || job.helper==='engineer')collect(sheet,a,failed)
  }
  if(!success) {
    const shift=sheet.cast.tractor?1.31:0
    if(shift) a.go(-2.02,1.94)
    a.go(bayX,bayZ+.92+shift).hold(.66,'inspect',port)
    const start=a.at,work=service+job.choose([1.24,2.18,3.49])
    sheet.mark('repair',start)
    a.hold(work,'repair',port).hold(1.48,'scan',port)
    sheet.light('weld').pulse(start,work-.2,.22)
    if(job.helper==='partner'||name==='overhaul') {
      b.until(start-3,'inspect',port).go(bayX-1.59,.68+shift).hold(work-1,'inspect',port)
      sheet.mark('assisting',b.at-work+1,'mate')
    }
    a.go(-2.02,.5+shift)
    if(name==='panel') {
      sheet.light('blown').set(a.at,0,2.3)
      a.hold(2.3,'guide',port)
    }
    if(shift)sheet.light('tow').set(a.at,0,3)
    open.set(a.at,0,1.55)
    a.hold(1.94,'scan',control)
  }
  testRun(sheet,a,a.at)
  if(name==='lunch'||(job.finish==='eat'&&a.at<job.duration-47))lunchBreak(sheet,a)
  else if(a.at<job.duration-27) {
    a.go(-1.73,.707).hold(3,'negotiate',[2.92,1.38]).hold(3.17,'scan')
      .go(-3.27,-.42).hold(4.16,'inspect',port)
  }
  a.back()
}
