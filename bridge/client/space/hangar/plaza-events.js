import { exchange,join } from './choreography.js'
const {PI}=Math
const middle=[-5.7,-3.83]
const shop=[6.39,-1.6]

function camera(s,a,b,at) {
  const flash=s.light('flash')
  const burst=s.job.choose([2,3,4])
  const who=s.job.choose(['cheer','greet','salute'])
  a.until(at).hold(2.29,'negotiate',[-6,-.37])
  b.until(at).hold(2.29,'greet',[-6,-.37])
  for(let j=0;j<burst;j++){
    const moment=a.at+1.68
    a.hold(2.88,j===burst-1?who:'pose',[-6,-.37])
    b.hold(2.88,j===1?'cheer':'pose',[-6,-.37])
    flash.pulse(moment,.13,.076)
    s.mark('portrait',moment)
  }
  s.light('photo').pulse(at,a.at-at+1.19,1)
}

function people(s,a,b) {
  const {name}=s.job
  const goodbye=name==='farewell',flower=name==='flowers'||name==='homecoming'
  const c=s.cast.officer
  const welcome=goodbye?'relief':name==='award'?'salute':'greet'
  const greeting=s.job.choose(['greet','cheer','help'])
  b.go(-10.53,-5.71).hold(1.43,'inspect',a.home).hold(1.8,greeting,a.home)
  a.hold(1.62,'scan').go(-3.67,-1.75).hold(1.21,'greet',[-10.53,-5.71])
  join(a,b)
  const greet=a.at
  a.go(-5.13,-3.91,goodbye?'walk':'run')
  b.go(-6.51,-3.88,goodbye?'walk':'run')
  join(a,b)
  const hand=a.at
  s.mark(name,hand)
  a.hold(3.61,welcome,[-6.51,-3.88])
  b.hold(3.61,name==='award'?'salute':'greet',PI/2)
  const transfer=exchange(a,b,3.14)
  if(flower||name==='award') {
    s.light('gift').pulse(greet,transfer+1.45-greet,.19)
    s.light('kept').pulse(transfer+1.45,5.27,.19)
  }
  if(name==='award'||name==='tour') {
    c.until(greet-.2,'inspect',middle).go(9.42,1.79).go(-2.01,1.82).go(-4.36,-1.39)
    join(a,b,c)
    const t=a.at
    c.hold(3.51,'salute',middle).hold(4.3,'negotiate',middle).hold(2.83,'guide',[-4,-9])
    a.hold(6.74,'inspect',[-4.36,-1.39]).hold(3.9,'salute')
    b.hold(6.74,'idle',[-4.36,-1.39]).hold(3.9,'applaud')
    s.light('confetti').pulse(t+6,3.88,.98)
    c.go(-1.82,1.86).go(9.65,1.93,'run').back()
  }
  if(name==='tour') {
    a.go(-6.06,-8).hold(2.69,'guide',[-6.9,-12]).go(-2.26,-8.17).hold(2.62,'negotiate',shop)
    b.go(-7.31,-7.68).hold(3.06,'inspect',[-6,-12]).go(-3.63,-8.12).hold(2.38,'idle',shop)
  }
  if(goodbye) {
    a.hold(5.6,'negotiate').hold(4.9,'relief').go(-1.34,-1.36)
    b.hold(5.58,'idle').hold(3.84,'negotiate').go(-10.41,-6.51)
    join(a,b)
    a.hold(2.91,'greet',[-10.41,-6.51]).hold(3.37,'idle')
    b.hold(3.38,'greet',[-1.34,-1.36])
    s.light('glider').pulse(a.at-7.72,9.22,1.32)
  } else {
    a.go(-4.72,-4.46).hold(1.17,'relief',0)
    b.go(-6.99,-4.38).hold(1.18,'negotiate',0)
    camera(s,a,b,join(a,b))
    a.hold(2.82,'cheer').hold(3.76,'inspect')
    b.hold(2.77,'applaud').hold(3.48,'greet',[-4.72,-4.46])
  }
  a.go(-1.72,-.46).back()
  b.go(-9.22,-1.82).back()
}

function animal(s,a,b) {
  const {job}=s
  const {name}=job
  const pet=s.actor('pet',[-10.13,-7.33,.42])
  const hungry=name==='feeding'||name==='stray'||name==='nursery'
  const keeper=name==='escape'||name==='chase'?'panic':'greet'
  b.go(-10.32,-4.97).hold(1.54,'pet',[-10,-7])
  pet.hold(4.69,'idle').go(-9.7,-5.58,'walk',1.24).hold(1.78,'idle',[-10.32,-4.97])
  a.go(-3,-1.84).hold(3.11,'inspect',[-10,-5])
  join(a,b,pet)
  s.mark(name,pet.at)
  if(name==='fetch'||name==='nursery') {
    b.go(-8.14,-3.11).hold(2.1,'handoff',[-3.31,-1.62])
    a.go(-3.31,-2.29).hold(3.61,'greet',[-8,-3])
    pet.go(-7.21,-3.29,'walk',1.28)
    for(let i=0;i<(name==='fetch'?3:1);i++){
      const x=job.choose([-1.41,-2.42,-1.69]),z=job.choose([-7.5,-8.55,-5.93])
      const t=join(a,b,pet)
      b.hold(1.38,'handoff',[x,z])
      s.mark('fetch',t+1)
      s.ball??=[]
      s.ball.push({at:t+1,x,z})
      pet.hold(1.5,'idle',[x,z]).go(x,z,'run',3.27).hold(.81,'pet').go(-7.23,-3.28,'run',2.77)
      b.until(pet.at,'inspect',[x,z]).hold(1.63,'pet',[-7.23,-3.28])
      a.hold(2.63,'cheer',[x,z]).until(pet.at,'applaud',[-7.23,-3.28])
    }
  } else {
    const hurry=hungry?'walk':'run'
    pet.go(-5.02,-2.84,hurry,hungry?1.44:3.57).go(1.07,1.48,hurry,2.24).go(5.49,.36,hurry,1.81)
    b.hold(1.13,keeper,middle).go(-6.66,-1.51,hurry).hold(2.53,'help',shop)
    a.hold(1.15,keeper,middle).go(-1.23,.28,hurry).hold(2.54,'help',shop)
    join(a,pet)
    pet.hold(hungry?6.62:2.25,'pet',shop)
    s.mark('visits stall',pet.at-2)
    const x=job.choose([-4.88,-5.72,-6.01])
    a.go(2.7,1.81,hurry).hold(2.34,'pet',shop).go(.64,2.09,hurry)
    pet.go(.54,.158,'run',3.42).go(x,-5.37,'run',3.21)
    b.until(pet.at-2.98,'inspect',shop).go(x-.98,-4.82,hurry).hold(2.33,'pet',[x,-5.37])
    a.go(x+1.019,-5.15,hurry)
  }
  join(a,b,pet)
  const p=[-5.38,-3.47]
  pet.go(...p,'walk',1.33)
  b.go(-6.21,-3.02)
  a.go(-4.34,-3.42)
  const rest=join(a,b,pet)
  b.hold(6.11,'pet',p).hold(3.03,'cheer',p)
  a.hold(3.39,'relief',p).hold(4.19,'pet',p)
  pet.hold(7.56,'pet',[-6.21,-3.02]).hold(2.17,'idle',[-4,-3])
  s.light('bowl').pulse(rest+.76,6.56,.69)
  pet.go(-10.13,-7.33,'walk',1.36)
  b.go(-9.09,-5.52).hold(2.27,'greet').back()
  a.back()
}

function races(s,a,b) {
  const {job}=s
  const {name}=job
  const delay=job.choose([1.1,2.05,3.3])
  a.hold(delay,'help').go(-2.23,-1.38).hold(2.87,'scan',middle)
  b.go(-9.39,-2.39).hold(3.16,'negotiate',a.home)
  const start=join(a,b)
  s.mark('racing grid',start)
  a.hold(3,'guide',middle)
  b.hold(3,'greet',middle)
  let score=0
  s.races=[]
  const rounds=name==='exhibition'?1:3
  for(let i=0;i<rounds;i++){
    const duration=job.choose([6.2,7.9,8.58])
    let winner=job.choose([-1,1])
    if(name==='comeback')winner=i===0?-1:1
    if(name==='tiebreak'&&i===1)winner=-score
    score+=winner
    const t=join(a,b)
    s.races.push({at:t,duration,winner,laps:job.choose([2,3]),curve:job.choose([.4,.84,1.1])})
    s.mark('heat '+(i+1),t)
    a.hold(duration,'inspect',middle).hold(2.29,winner>0?'cheer':'panic')
    b.hold(duration,'negotiate',middle).hold(2.29,winner<0?'cheer':'help')
  }
  s.winner=score>0?1:-1
  s.light('racers').pulse(start,a.at-start+4,1.41)
  s.light('confetti').pulse(a.at-1,5.2,.89)
  a.hold(3.55,score>0?'cheer':'applaud',middle).go(-4.57,-2.38)
  b.hold(3.55,score<0?'cheer':'applaud',middle).go(-6.23,-2.38)
  if(score>0)exchange(b,a,3.12)
  else exchange(a,b,3.12)
  if(name==='cup'||name==='exhibition')camera(s,a,b,join(a,b))
  a.back()
  b.back()
}

function show(s,a,b) {
  const {name}=s.job
  const dancing=name==='dance'||name==='busker'
  const planets=name==='orrery'||name==='eclipse'
  b.go(-8.69,-2.92).hold(1.7,'help',middle)
  a.go(-3.49,-5.43).hold(2.32,'scan',middle)
  const start=join(a,b)
  const number=s.job.choose([3,4])
  const c=s.cast.officer
  c.hold(.98,'idle',middle).go(9.2,2.21).go(-1.43,2.38).go(-3.17,.13)
  s.mark(name,start)
  for(let i=0;i<number;i++){
    const d=s.job.choose([6.4,7.9,8.85])
    a.hold(d,dancing?'dance':i%2?'negotiate':'guide',dancing?[-6,0]:middle)
    b.hold(d,i%2?(dancing?'dance':'help'):'applaud',middle)
    if(!planets) {
      a.go(-4.86+1.23*(i%2),-3.53-(i%2))
      b.go(-7.91-.4*(i%2),-2.08-(i%2))
    }
  }
  const end=join(a,b)
  s.light(planets?'planets':dancing?'stage':'lanterns').pulse(start,end-start,2.1)
  s.light('confetti').pulse(end-1,4.1,1.2)
  c.until(end,dancing?'dance':'inspect',middle).hold(3.78,'applaud',middle).go(-1,2.18).go(9.16,2.17).back()
  a.hold(4.2,'pose',0).back()
  b.hold(3.98,'cheer',middle).back()
}

export function leisure(s,a,b) {
  const name=s.job.name
  if(['regatta','cup','comeback','tiebreak','exhibition','rematch'].includes(name))races(s,a,b)
  else if(['stray','escape','feeding','fetch','nursery','chase'].includes(name))animal(s,a,b)
  else if(['lanterns','orrery','eclipse','busker','dance','parade'].includes(name))show(s,a,b)
  else people(s,a,b)
}
