import { join } from './choreography.js'

// The flight deck, ramp and hold share these stations. Keep the loader's
// feet on the slope even when the window samples halfway up the ramp.
const {sin,cos,PI}=Math
export const gateX=-4.54,gateZ=-2.34,angle=.433
const ramp=(v)=>[gateX+sin(angle)*v,gateZ+cos(angle)*v]
const toe=ramp(2.4),hold=ramp(-2.51),porch=ramp(3.44)
export const bench=[2.86,.44]
const scanner=[1.99,.63]
function cross(a,enter,full) {
  const speed=full?.96:1.11,mode=full?'haul':'walk'
  const to=(p,h=0)=>a.go(...p,mode,speed,h)
  const rim=[gateX,gateZ]
  if(enter) {
    to(porch);to(toe,.02);to(rim,.62);to(hold,.62)
  } else {
    to(rim,.62);to(toe,.02);to(porch)
  }
}

// A load goes from the belt to a pair of hands to the hold, or vice
// versa. No door motion while the loader is on either part of the incline.
function trip(sheet,a,load,delay) {
  if(load) {
    a.go(...scanner).hold(1.66,'handoff',bench)
    sheet.light('consignment').set(a.at-1.27,0,.42)
    sheet.mark('picked up',a.at)
    cross(a,true,true)
    a.hold(1.38,'carry',angle+PI)
    sheet.mark('stowed',a.at)
    sheet.light('stowed').set(a.at-.31,1,.61)
    cross(a,false,false)
  } else {
    cross(a,true,false) // enter empty handed
    a.hold(1.21,'handoff',angle+PI)
    sheet.light('stowed').set(a.at-.61,0,.61)
    sheet.mark('in hold',a.at)
    cross(a,false,true)
    a.go(...scanner,'haul',1.04).hold(.67,'carry',bench)
    sheet.mark('unloaded',a.at)
    sheet.light('consignment').set(a.at-.08,1,.31)
    a.hold(1.91,'scan',bench)
  }
  if(delay>0)a.hold(delay,load?'inspect':'negotiate',load?hold:[4.57,1])
}

function customs(sheet,a,b) {
  const {name}=sheet.job
  const arrest=name==='arrest'||name==='stowaway'
  const held=arrest||name==='impound'||name==='quarantine'
  const officer=sheet.cast.officer
  officer.until(a.at-5.57,'inspect').go(5.68,-2.56,'walk').go(3.67,-.52)
  const inspect=join(a,officer)
  sheet.mark('manifest check',inspect)
  officer.hold(4.42,'scan',bench)
  a.hold(3.62,'negotiate',[3.67,-.52])
  sheet.light('scanner').pulse(inspect+.33,3.3,.49)
  const decision=officer.at
  if(held) {
    sheet.light('quarantine').pulse(decision,8.99,.27)
    sheet.mark('detained',decision)
    a.hold(2.47,'panic',[3.67,-.52]).hold(2.28,'negotiate',bench)
    officer.hold(3.15,'help',[11.98,-7]).hold(4.19,'guide',bench)
    b.until(decision+.76,'inspect').go(-3.97,1.96,'run').hold(2.85,'help',bench)
    const divert=decision+6.26
    sheet.light('consignment').set(divert+3,0)
    sheet.light('transfer').set(divert,1,3.28)
    sheet.light('barrier').pulse(decision,12,.62)
    sheet.mark('impounded',divert+3)
    if(arrest) {
      a.go(1.1,-.943).hold(2.28,'surrender',[3.67,-.52])
      const start=join(a,officer)
      a.go(3.49,-2.39).go(11.91,-3.87,'walk',1.38).go(11.91,-12.12,'walk',1.38)
      officer.until(start+1.01,'guide',[1.1,-.943]).go(3.49,-2.39).go(11.91,-3.87,'walk',1.38).go(11.91,-11.075,'walk',1.38)
      sheet.mark('escort',start)
      sheet.light('escort').pulse(a.at-5.33,6.91,.99)
      // The lift masks the handover to a relief loader. The officer
      // comes back out ahead of them, after the holding gate has closed.
      sheet.relief=[a.at+.881,a.at+3.2]
      a.hold(4.23,'idle',0).go(11.91,-3.87,'run').go(1.2,-2.46,'run')
      officer.hold(1.25,'inspect',PI).go(11.91,-3.87,'walk',1.4).back()
      sheet.light('return').pulse(officer.at-8.01,9.09,.62)
    } else a.hold(6.39,'negotiate',[3.67,-.52]).hold(3.52,'scan',bench)
  } else {
    officer.hold(2.52,'salute',scanner)
    a.hold(2.18,'relief',bench).hold(2.41,'handoff',[3.67,-.52])
    sheet.light('approved').pulse(decision,7.26,.28)
    sheet.mark('cleared',decision)
  }
  officer.back()
}

export function freight(sheet,a,b) {
  const {job}=sheet
  const {name}=job
  const load=['loading','rush','shipment','fragile'].includes(name)
  const custom=['impound','clearance','arrest','stowaway','quarantine','manifest'].includes(name)
  const ready=job.up?4.22:job.choose([.28,1.54,2.3])
  sheet.light('open').set(ready,1,1.97)
  sheet.light(load?'consignment':'stowed').set(0,1)
  sheet.light('alarm').pulse(ready,2.53,.38,.57)
  a.hold(ready+.62,'scan',toe).hold(1.71,'guide',toe)
  b.hold(ready+.49,'inspect',toe).go(-7.94,.175).hold(3.43,'guide',toe)
  trip(sheet,a,load,job.choose([.87,2.04,3.5]))
  if(name==='stowaway') {
    // A hidden passenger slips out once the load is clear.
    const passenger=sheet.actor('passenger',[...hold,angle,.62])
    sheet.reveal=passenger.until(a.at-8.91).at
    cross(passenger,false,false)
    passenger.hold(3,'panic',scanner).go(-8.3,1.99,'run').go(-14.84,1.35,'run')
    sheet.mark('stowaway',sheet.reveal)
    sheet.escape=passenger.at
  }
  if(custom)customs(sheet,a,b)
  else if(name==='misroute') {
    a.hold(3.18,'panic',bench)
    b.until(a.at,'inspect',bench).go(-3.66,1.9,'run').hold(2.91,'help',scanner)
    sheet.light('quarantine').pulse(a.at-1,4,.5)
    sheet.mark('mislabelled',a.at)
    trip(sheet,a,true,0)
  } else if(name==='shipment'||name==='unloading'||name==='loading'||name==='rush') {
    if(load)sheet.light('consignment').set(a.at-.24,1,.5)
    else sheet.light('consignment').set(a.at,0,.9)
    sheet.light('stowed').set(a.at,load?0:1,.39)
    if(name==='rush')b.until(a.at,'inspect').hold(1.86,'help',porch)
    trip(sheet,a,load,.31)
  } else {
    b.until(a.at,'inspect',toe).go(-5.38,1.63).hold(3.19,'help',toe)
    a.hold(3.79,'scan',toe).hold(2.18,'relief',toe)
    sheet.light('approved').pulse(a.at,5,.35)
  }
  const closed=a.at
  sheet.light('open').set(closed,0,2)
  sheet.light('alarm').pulse(closed-.5,2.5,.32,.56)
  sheet.light('power').pulse(closed+2,3.55,.87)
  sheet.mark('sealed',closed)
  a.hold(2.1,'guide',toe).back()
}
