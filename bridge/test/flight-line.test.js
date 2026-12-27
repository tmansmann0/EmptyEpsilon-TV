import test from 'node:test'
import assert from 'node:assert/strict'
import { harbourPlan,offset,paintLayout,separation } from '../client/space/hangar/plan.js'
import { apronTraffic,carriage } from '../client/space/hangar/departures.js'
import { rider } from '../client/space/hangar/shuttle-stop.js'
import { berths,lanePlan,dispatch,transferPoints } from '../client/space/hangar/causeway.js'
import { sockets } from '../client/space/hangar/couplings.js'
import { timetable } from '../client/space/hangar/tram.js'

const {abs,hypot,PI,sin,cos,min}=Math
const crew={seed:3279208689,species:['osari','human','ghost','ktlitan'],robots:['tug']}
const example=2552150947
const plans=['orbital','carrier'].map(style=>harbourPlan(style,example))
const near=(x,y,tol=1e-6)=>assert.ok(abs(x-y)<tol,x+' vs '+y)
const wrap=(x,n)=>(x%n+n)%n

test('both flight lines have one continuous route with a matched pair of access lanes to every bay',()=>{
  for(const {roads,berths,stops} of plans){
    const {length,pieces,edges}=roads
    const visited=new Set()
    for(const {start,end,road,ring} of pieces){
      assert.ok(end>start)
      if(ring)visited.add(ring.site.bay)
      else assert.ok(edges.some(q=>q.a===road.b&&q.b===road.a))
      const breakpoints=ring?[start]:[start,start+road.first.length,end-road.last.length]
      for(const at of breakpoints){
        const a=roads.sample(at-1e-5),b=roads.sample(at+1e-5)
        near(hypot(b.x-a.x,b.z-a.z),2e-5,1e-7)
        near(cos(b.angle-a.angle),1)
        near(a.y,b.y,1e-5)
      }
    }
    near(pieces.at(-1).end,length)
    assert.equal(visited.size,berths.length)
    assert.equal(visited.size,12)
    assert.equal(edges.length,22)
    for(const stop of stops){
      const at=roads.sample(stop.at)
      const dx=stop.x-at.x,dz=stop.z-at.z
      near(dx*cos(at.angle)+dz*sin(at.angle),0)
      assert.ok(dz*cos(at.angle)-dx*sin(at.angle)>10,'boarding side')
      near(at.y,0)
    }
  }
})

test('the bus lane is clear through turns, parked stands and crew areas, with no grade crossings',()=>{
  for(const {roads,ships,blocks} of plans){
    const obstacles=blocks.filter(q=>!['road','access','bay'].includes(q.type)).concat(ships.filter(q=>q.rank))
    const cells=new Map()
    for(let d=0;d<roads.length;d+=1.9){
      const {x,z,angle}=roads.sample(d)
      const strip={x,z,yaw:-angle,w:.976,d:2.76}
      for(const q of obstacles) {
        if(abs(x-q.x)+abs(z-q.z)>(q.w+q.d+9)*1.45)continue
        assert.ok(separation(strip,q)>-.01,q.type+' at '+d)
      }
      // A separate piece of road passing this point must have a full
      // lane to itself. Check the route seam as well as the crossovers.
      const a=Math.floor(x/7),b=Math.floor(z/7)
      for(let i=a-1;i<=a+1;i++)for(let j=b-1;j<=b+1;j++){
        for(const pt of cells.get(i*1000+j)??[]){
          if(min(d-pt.d,roads.length-d+pt.d)<14)continue
          assert.ok(hypot(x-pt.x,z-pt.z)>6)
        }
      }
      const k=a*1000+b
      if(!cells.has(k))cells.set(k,[])
      cells.get(k).push({x,z,d})
    }
  }
})

test('all four bus ramps pass under the elevated rail and over the trunk, clear of tram supports',()=>{
  for(const {roads,streets} of plans){
    const viaducts=roads.edges.filter(r=>r.span)
    assert.equal(viaducts.length,4)
    for(const road of viaducts){
      const {at,street,top}=road.span
      const p=road.sample(at),index=streets.indexOf(street)
      near(p.x,street.x)
      near(road.height(at),top)
      near(road.height(0),0)
      near(road.height(road.length),0)
      assert.ok(top-.64>6&&top+4<18.77-3.14)
      for(let d=1;d<road.length;d++)assert.ok(abs(road.height(d)-road.height(d-1))<.22)
      const {stations}=timetable(street.length,index)
      const piers=stations.flatMap(x=>[x-33.5,x+33.5])
      for(let i=1;i<stations.length;i++){
        const a=stations[i-1]+33.5,b=stations[i]-33.5-a,n=Math.ceil(b/74)
        for(let k=1;k<n;k++)piers.push(a+k*b/n)
      }
      for(const x of piers)for(const side of [-1,1]){
        const q=offset(street,x-street.length/2,side*5.704)
        const gap=abs((q.x-p.x)*sin(p.angle)-(q.z-p.z)*cos(p.angle))
        assert.ok(gap>8)
      }
    }
  }
})

test('every seed keeps public stops, four working faces and short-stay parking clear of the landing marks',()=>{
  for(const style of ['orbital','carrier'])for(const seed of [0,1,3,73,example,0xffffffff]){
    const {stops,berths,terminalsByRail,ships}=harbourPlan(style,seed)
    assert.equal(terminalsByRail.filter(Boolean).length,3)
    assert.equal(new Set(stops.map(q=>q.bay)).size,12)
    for(const b of berths){
      assert.equal(b.platforms.length,4)
      const {center,width,length,loopInset}=paintLayout(b)
      const inner={...b,w:b.w-loopInset+1.75,d:b.d-loopInset+1.75}
      const ranks=ships.filter(q=>q.rank===b.bay)
      assert.ok(ranks.length)
      for(const [i,q] of ranks.entries()){
        assert.ok(separation(inner,q)>.15)
        for(const other of ranks.slice(i+1))assert.ok(separation(q,other)>1)
        for(let j=0;j<4;j++) {
          const face=offset(b,0,0,j*PI/2),r=j%2?b.w:b.d
          const mark={...offset(face,0,r-center),w:width/2,d:length/2}
          assert.ok(separation(mark,q)>1)
        }
      }
    }
  }
})

test('half an hour of connected traffic keeps its spacing, stop addresses and timetable on reconnect',()=>{
  for(const p of plans) {
    const {roads,stops}=p
    const traffic=apronTraffic(p,crew)
    const bookings=new Set(),seen=new Set(),last=[]
    const L=roads.length
    const expected=stops.filter(s=>s.kind==='lounge'||s.kind==='gate')
    for(let t=0;t<1800;t+=.73){
      const trains=traffic.update(t)
      for(let i=0;i<trains.length;i++){
        const tr=trains[i],front=trains[i+1]??trains[0]
        const d=tr.run-tr.cars[0].offset
        assert.ok(front.run+(front===trains[0]?L:0)-front.length-tr.run>=4.22-1e-7)
        if(t)assert.ok(d>=last[i]-1e-7)
        if(tr.cars[0].kind==='bus'&&tr.open>0){
          const stop=expected.find(q=>abs(wrap(d,L)-q.at)<1e-5)
          assert.ok(stop,'doors may only open at the boarding edge')
          assert.ok(traffic.arrivals(t,stop.at).elapsed<7)
          bookings.add(stop)
        }
        if(t&&abs(d-last[i])<1e-9&&!tr.local&&tr.stops.length){
          const stop=stops.find(s=>abs(wrap(d,L)-s.at)<1e-5)
          if(stop)seen.add(stop.kind)
        }
        last[i]=d
      }
    }
    assert.equal(bookings.size,expected.length)
    assert.deepEqual(seen,new Set(['pump','tower']))
    const stamp=run=>run.map(({run,open,cars})=>[run,open,carriage(roads,run-cars[0].offset,9.41)])
    assert.deepEqual(stamp(traffic.update(904.77)),stamp(apronTraffic(p,crew).update(904.77)))
    for(const [d,l] of [[-.36,12],[L+.77,12],[1384.182,7.1]]) {
      const pose=carriage(roads,d,l)
      near(pose.c**2+pose.s**2,1)
      near(pose.sine**2+pose.cosine**2,1)
    }
  }
})

test('a passenger leaves one coach and boards a later one, never crossing closed doors',()=>{
  for(const p of plans){
    const traffic=apronTraffic(p,crew)
    const stop=p.stops.find(s=>s.kind==='lounge')
    const a=rider(stop,p.roads,traffic,crew),b=rider(stop,p.roads,traffic,crew,true)
    const point=p.roads.sample(stop.at)
    const depth=q=>(q.z-point.z)*cos(point.angle)-(q.x-point.x)*sin(point.angle)
    const first=traffic.arrivals(0,stop.at).until
    const next=first+traffic.arrivals(first+.05,stop.at).until+.05
    let initial,previous
    const crossings=new Set()
    for(let t=first+.03;t<next+6.9;t+=.051){
      const x={},y={}
      a.sample(x,t)
      const aboard=b.sample(y,t)
      initial??=x.seed
      const passenger=t<next?x:y
      assert.equal(passenger.seed,initial)
      if(previous)assert.ok(hypot(previous.x-passenger.x,previous.y-passenger.y,previous.z-passenger.z)<.096)
      if(depth(passenger)>1.218&&depth(passenger)<1.797) {
        const coach=traffic.update(t).find(q=>q.local&&q.open>.999&&
          abs(wrap(q.run-q.cars[0].offset,p.roads.length)-stop.at)<.01)
        assert.ok(coach)
        crossings.add(t<next?'off':'on')
      }
      if(aboard)assert.ok(hypot(x.x-y.x,x.z-y.z)>1.21)
      previous=passenger
    }
    assert.deepEqual(crossings,new Set(['off','on']))
  }
})

test('a freight tug picks up and drops one case on the actual port and starboard sockets',()=>{
  for(const p of plans)for(const [bay,model,radius] of [
    [4,'small_fighter_1',.4],[7,'WespeScoutRed',.3],[1,'AtlasHeavyFighterRed',.8]
  ]){
    const site=p.berths[bay-1]
    const ship={classicModel:model,radius}
    const path=berths(ship)
    path.forEach((q,i)=>q.r=min(q.r,(i%2?site.w:site.d)-paintLayout(site).loopInset))
    const loop=lanePlan(path), stops=transferPoints(loop,sockets(ship,p.scale).ports)
    assert.equal(stops.length,2)
    const move=dispatch(crew,loop,stops)
    const moved=new Map()
    let prev
    for(let t=0;t<loop.length*1.2;t+=.1) {
      const job=move(t).find(m=>m.id===0)
      if(prev)assert.ok(job.distance>=prev.distance-1e-7&&job.distance-prev.distance<.35)
      if(job.slide>0&&job.slide<5.46) {
        const stop=stops.find(q=>q.side===job.transfer)
        near(job.speed,0)
        near(job.active,1)
        near(job.z-1.228*cos(job.yaw)-job.slide*sin(job.yaw),stop.z)
        near(job.x-1.228*sin(job.yaw)+job.slide*cos(job.yaw),stop.x-job.slide*stop.side)
        assert.ok(job.load>0)
        if(prev)moved.set(stop.side,Math.sign(job.slide-prev.slide))
      }
      prev=job
    }
    assert.deepEqual(moved,new Map([[-1,-1],[1,1]]))
  }
})

test('the lightweight camera chart finds the exact same platforms in every populated layout',()=>{
  for(const style of ['orbital','carrier']){
    const chart=harbourPlan(style,0,true)
    for(const seed of [0,1,example,481,0xffffffff]){
      const plan=harbourPlan(style,seed)
      assert.deepEqual(chart.terminalsByRail,plan.terminalsByRail)
      assert.deepEqual(chart.berths.map(b=>b.platforms),plan.berths.map(b=>b.platforms))
    }
  }
})
