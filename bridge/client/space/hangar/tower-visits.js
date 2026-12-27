import {seedOf,randomUnit} from '../../hangar-traffic.js'
import {delta,ease,transition} from './choreography.js'

const {PI,sin,cos,min,max,abs,atan2,hypot,floor}=Math
const kinds=['stopover','inspection','rehearsal','tour','deal','spotters','relief','reunion']
const sit=p=>!['ktlitan','arlenian','ghost'].includes(p.species)
const lobby=-.261,deck=.115

// One shift is compiled on demand for the entire party. Members can
// arrive separately or leave early. Keep their waiting places clear of
// the tower cafe, bollards, cabinet and the incoming lift passengers.
function party(crew,key,kind,count,duration) {
  const rng={seed:key},pick=n=>floor(randomUnit(rng)*n)
  const scale=.12*(pick(5)-2)
  const places=[[8.95+scale,3.24],[7.013+scale,1.787],[6.348+scale,4.531],[4.28+scale,3.182]]
  const work=kind==='inspection'||kind==='relief',group=[],locks=[]
  const middle=places.slice(0,count).reduce(([a,b],[x,z])=>[a+x/count,b+z/count],[0,0])
  const centre=([x,z])=>atan2(middle[0]-x,middle[1]-z)
  const idle=['idle','inspect','scan','idle','stretch']
  const start=1.81
  for(let i=0;i<count;i++){
    const seed=seedOf(key,i,'watch'),species=crew.species[seed%crew.species.length]
    const worker=work||kind==='deal'&&i===0
    const who={seed,species,faction:crew.faction,form:'full',role:worker?'technician':'guest'}
    const wide=species==='ktlitan',home=places[i]
    let at=start+i*11.34+(i===count-1&&count>2?pick(12):0),x=lobby,z=-1.45,yaw=0
    const steps=[]
    const begin=at
    function add(task,d,dx=0,dz=0,turn=0){
      if(d<.001)return
      steps.push({at,d,task,x,z,yaw,dx,dz,turn,dist:hypot(dx,dz)})
      at+=d;x+=dx;z+=dz;yaw+=turn
    }
    function face(angle){
      const turn=delta(yaw,angle)
      if(abs(turn)>.001)add('idle',.16+abs(turn)*(wide?.86:.43),0,0,turn)
    }
    function walk(a,b){
      const dx=a-x,dz=b-z,dist=hypot(dx,dz)
      if(dist<.01)return
      face(atan2(dx,dz))
      add('walk',dist*(wide?1.201:1.054)+.31,dx,dz)
    }
    function wait(t,choices=idle){
      while(t-at>.001)add(choices[pick(choices.length)],min(t-at,3.17+pick(45)*.087))
    }
    function leave(){
      walk(1.914,3.223)
      walk(lobby,3.223)
      face(PI)
      const go=at
      walk(lobby,-1.45)
      add('idle',.967)
      locks.push([go-.16,at])
    }
    locks.push([at,at+(wide?7.01:6.28)])
    add('idle',1.088)
    walk(lobby,3.223)
    walk(1.914,3.223)
    walk(...home)
    face(centre(home))
    add(i?'greet':'inspect',2.73)
    group.push({who,home,steps,wide,begin,face,walk,wait,leave,add,get at(){return at}})
  }
  function gather(){
    const to=max(...group.map(g=>g.at))
    for(const p of group)p.wait(to)
    return to
  }
  function line(seconds,choices){
    for(let j=0;j<count;j++)group[j].add(choices[j]??'inspect',seconds)
  }
  function talk(until){
    let role=pick(count),last=-1
    for(let t=gather();t<until-.001;){
      const row=[]
      const laugh=pick(11)===0
      for(let i=0;i<count;i++){
        const action=work?['scan','point','chat']:['chat','negotiate','chat','show','point','shrug']
        row.push(i===role?action[pick(action.length)]:laugh?'laugh':
          i===last?'inspect':pick(5)===0?'scan':'idle')
      }
      const seconds=min(until-t,3.124+pick(54)*.098)
      line(seconds,row)
      t+=seconds
      last=role
      if(pick(3))role=(role+1+pick(count-1))%count
    }
  }

  const [a,b,c,d]=group
  const session=gather()
  if(kind==='reunion'){
    line(3.31,['cheer','greet','greet','laugh'])
    line(4.27,['pose','pose','camera','pose'].slice(0,count-1).concat('camera'))
    line(2.84,['laugh','cheer','applaud','laugh'])
  }else if(kind==='rehearsal'){
    line(2.97,['stretch','stretch','inspect','inspect'])
    line(8.33,[a.who.species==='skandar'?'juggle':'dance','applaud','dance','cheer'])
    line(4.16,['applaud','dance','cheer','dance'])
  }else if(kind==='deal'){
    line(3.72,['show','scan','inspect','idle'])
    line(3.26,['negotiate','shrug','point','scan'])
    line(3.04,['point','negotiate','inspect','idle'])
  }else if(kind==='relief'){
    line(2.343,['salute','salute','inspect','salute'])
    line(4.731,['point','scan','scan','point'])
  }else line(3.48,['greet','chat','greet','inspect'])
  talk(session+18+pick(52))

  // One pair goes to the intake or the rail. An independent visitor
  // watches passing traffic, checks a message or leaves ahead of them.
  const apart=gather()
  a.walk(11.97,3.203+pick(11)*.079)
  // Let the outside visitor clear the camera and service lane before
  // the second person steps into it, especially with two long carapaces.
  if(work||kind==='tour'||kind==='spotters'||kind==='reunion')
    b.wait(a.at-.42,['inspect','scan'])
  if(work){
    b.walk(8.427,b.wide?1.67:1.232)
    b.face(PI)
    b.add('scan',5.23)
    b.add(kind==='inspection'?'repair':'inspect',7.461)
    b.add('scan',3.471)
    a.face(-1.94)
    a.add('point',3.41)
    a.add('scan',5.42)
    a.add('inspect',5.97)
  }else if(kind==='tour'||kind==='spotters'||kind==='reunion'){
    b.walk(8.693,2.301)
    b.face(1.223)
    a.face(-1.896)
    const ready=max(a.at,b.at)
    a.wait(ready)
    b.wait(ready)
    a.add('pose',4.18)
    b.add('camera',4.18)
    if(pick(2)){
      a.add('camera',4.36)
      b.add('pose',4.36)
    }
    a.add('cheer',2.27)
    b.add('show',2.27)
  }else{
    a.face(0)
    a.add(kind==='deal'?'scan':'camera',4.21)
    a.add('inspect',6.98)
    b.face(PI)
    b.add('scan',6.88)
    b.add('inspect',5.411)
  }
  if(c){
    c.face(.12)
    c.add('inspect',4.1)
    c.add(kind==='tour'?'camera':'point',3.41)
    c.add(sit(c.who)&&!work?'crossleg':'scan',17+pick(16))
    c.add('stretch',3.14)
    c.face(centre(c.home))
  }
  if(d){
    d.walk(1.83,3.491)
    d.face(.18)
    d.add('inspect',4.07)
    d.add('greet',3.01)
    d.face(1.57)
    d.add('scan',6.38)
    d.walk(...d.home)
    d.face(centre(d.home))
  }
  b.wait(apart+21)
  b.walk(...b.home)
  b.face(centre(b.home))
  a.wait(b.at-1.23)
  a.walk(...a.home)
  a.face(centre(a.home))
  gather()
  const deadline=duration-23-11.2*(count-1)
  if(deadline-a.at>99){
    const rest=deadline-a.at
    talk(a.at+rest*.31)
    const until=a.at+rest*.37
    for(const [i,p] of group.entries()){
      p.wait(p.at+pick(8))
      if(sit(p.who)&&i!==1&&!work){
        p.add(pick(2)?'crossleg':'lounge',until-p.at)
        p.add('stretch',2.72)
      }else p.wait(until,work?['scan','inspect','chat']:['chat','inspect','laugh','idle'])
    }
  }
  talk(deadline-4.32)
  line(3.04,kind==='deal'&&pick(4)===0?['protest','shrug','idle','inspect']:['greet','salute','greet','point'])
  const last=gather()
  for(let i=count-1;i>=0;i--){
    const p=group[i]
    p.wait(last+(count-1-i)*11.2,['inspect','idle','greet'])
    p.leave()
  }
  return {group,locks,end:a.at}
}

// A changing group takes the tower lift. Motion, the sliding doors and
// the party roster are all seekable from the same station clock.
export function towerVisits(anchor,crew,key){
  const cx=cos(anchor.yaw),sx=sin(anchor.yaw)
  const calls=[]
  let period=0,last
  for(let i=0;i<84;i++){
    const seed=seedOf(key,'lift',i)
    const count=2+seed%3
    let kind=kinds[(seed>>>13)%kinds.length]
    if(last===kind)kind=kinds[(kinds.indexOf(kind)+1)%kinds.length]
    last=kind
    const duration=179+count*18+(seed>>>6)%163+((seed>>>18)%6?0:182)
    calls.push({key:seed,count,kind,duration,at:period})
    period+=duration+6+(seed>>>14)%23
  }
  const offset=key%period
  let prev,active,show,age
  function read(t){
    if(t===prev)return
    prev=t
    const now=((t+offset)%period+period)%period
    let lo=0,hi=calls.length
    while(hi>lo+1){
      const k=(lo+hi)>>1
      if(now<calls[k].at)hi=k
      else lo=k
    }
    const v=calls[lo]
    if(active!==v){
      active=v
      show=party(crew,v.key,v.kind,v.count,v.duration)
    }
    age=now-v.at
  }
  function route(i){
    const stride={}
    return {sample(p,t){
      read(t)
      const member=show.group[i]
      if(!member||age<member.begin||age>=member.at)return false
      Object.assign(p,member.who)
      const {steps}=member
      let lo=0,hi=steps.length
      while(hi>lo+1){
        const k=(lo+hi)>>1
        if(age<steps[k].at)hi=k
        else lo=k
      }
      const s=steps[lo],time=age-s.at,u=min(1,time/s.d),f=ease(u)
      const x=s.x+f*s.dx,z=s.z+f*s.dz
      p.x=anchor.x+x*cx+z*sx
      p.z=anchor.z+z*cx-x*sx
      p.y=deck
      p.yaw=anchor.yaw+s.yaw+s.turn*f
      p.action=s.task
      p.time=s.dist?s.dist*f/1.15:s.task==='idle'?t:time
      p.turnStep=p.from=null
      p.blend=1
      p.fromTime=0
      if(s.turn||member.wide&&(s.dist||steps[lo-1]?.dist)){
        stride.progress=u
        stride.angle=s.turn
        stride.travel=s.dist
        p.turnStep=stride
      }
      if(lo){
        const prior=steps[lo-1]
        const before=prior.dist?prior.dist/1.15:prior.task==='idle'?t:prior.d+time
        transition(p,prior.task,before,time,s.d,s.turn,s.dist/s.d)
        if(prior.task==='lounge'||prior.task==='crossleg'||s.task==='crossleg'||s.task==='lounge')
          p.blend=ease(time/min(s.d,1.45))
      }
      return p
    }}
  }
  function door(t){
    read(t)
    let open=0
    for(const [a,b] of show.locks)if(age>=a&&age<=b)
      open=max(open,min(ease((age-a)/.85),ease((b-age)/.86)))
    return open
  }
  return {route,door,calls,period,offset}
}
