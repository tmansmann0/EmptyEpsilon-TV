import {offset} from './plan.js'

const {sin,cos,abs,min,max,floor,ceil,round,hypot}=Math
const tile=2
export function separationXZ(p,q){return hypot(p.x-q.x,p.z-q.z)}
export function localPoint(p,world){
  const c=cos(p.yaw),s=sin(p.yaw),x=world.x-p.x,z=world.z-p.z
  return {x:c*x-s*z,z:s*x+c*z,yaw:(world.yaw??0)-p.yaw,y:world.y??0}
}

// A station survey, independent of camera or player ship. Walking starts
// at a door or the foot of a ramp. Parked hulls, the full rated landing
// circles, workshops and booths are solid. Cross a road rather than walk
// down its centre. People can pass under the raised spans.
export function footways(plan) {
  const extent=plan.scale*100
  const west=-10*extent,south=-10
  const w=ceil(-west*2/tile)+1,h=ceil((extent*16.32-south)/tile)+1
  const board=new Uint8Array(w*h)
  const index=p=>round((p.z-south)/tile)*w+round((p.x-west)/tile)
  const point=i=>({x:west+i%w*tile,z:south+floor(i/w)*tile})
  function mark(p,a,b,level,circle=false){
    const c=cos(p.yaw),s=sin(p.yaw)
    const dimX=abs(c)*a+abs(s)*b,dimZ=abs(s)*a+abs(c)*b
    const r=min(w-1,floor((p.x+dimX-west)/tile)),n=min(h-1,floor((p.z+dimZ-south)/tile))
    const left=max(0,ceil((p.x-dimX-west)/tile))
    for(let j=max(0,ceil((p.z-dimZ-south)/tile));j<=n;j++)for(let i=left;i<=r;i++){
      const x=west+i*tile-p.x,z=south+j*tile-p.z
      if(circle?x*x+z*z<a*a:abs(x*c-z*s)<=a&&abs(x*s+z*c)<=b) {
        const k=j*w+i
        board[k]=max(board[k],level)
      }
    }
  }
  for(const b of plan.blocks){
    if(b.type==='bay') {
      mark(b,b.limit*.5+.82,b.limit*.5+.82,255,true)
      for(const dx of [-1,1]) {
        mark(offset(b,dx*(b.w-.85),0),2.16,b.d-9,3)
        mark(offset(b,0,dx*(b.d-.85)),b.w-9,2.16,3)
      }
    }else if(b.type==='access'||b.type==='road')mark(b,b.w,b.d,4)
    else mark(b,b.w+.81,b.d+.81,255)
  }
  for(const rank of plan.ships)if(rank.rank)mark(rank,rank.w+.66,rank.d+.64,255)
  const entries=[]
  for(const b of plan.berths)for(let side=0;side<4;side++){
    const half=side%2?b.d:b.w
    for(let u=0;u<half;u+=4)for(const d of (u?[u,-u]:[0])){
      const at=plan.roads.address(b,side,d,6.5)
      if(at==null||plan.stops.some(p=>abs(p.at-at)<8.2))continue
      const {x,z,angle}=plan.roads.sample(at)
      const edge={x,z,at,yaw:-angle}
      const left=offset(edge,0,-3.87),right=offset(edge,0,3.87)
      if(board[index(left)]===255||board[index(right)]===255)continue
      entries.push({edge,left,right})
    }
  }
  function crossing(door,range=34){
    let best,d=range
    for(const {edge,left,right} of entries) {
      const r=separationXZ(door,edge)
      if(r>=d)continue
      const side=separationXZ(door,left)<separationXZ(door,right)?-1:1
      const near=side<0?left:right
      if(!clear(door,near,255,3.75))continue
      d=r
      best={...edge,near,side,far:side<0?right:left}
    }
    return best
  }
  // A door itself can lie just inside its keep-out patch. Cast a short
  // ray away from the doorway, but never take a shortcut through a hull.
  function entry(p){
    const i=index(p)
    if(board[i]<255)return i
    for(let r=1;r<=5;r++){
      let best,d=Infinity
      for(let x=-r;x<=r;x++)for(let z=-r;z<=r;z++){
        const key=i+x+w*z
        if(board[key]>=255||board[key]==null)continue
        const u=separationXZ(p,point(key))
        if(u<d){best=key;d=u}
      }
      if(best!=null)return best
    }
  }
  function clear(a,b,limit=255,leave=0){
    const steps=ceil(separationXZ(a,b)*1.05)
    for(let j=1;j<steps;j++){
      const q=j/steps
      const k=round((a.x+(b.x-a.x)*q-west)/tile)+w*round((a.z+(b.z-a.z)*q-south)/tile)
      if(board[k]>=limit && j>leave*1.05)return false
    }
    return true
  }
  // A* for long walks to the hotel and neighbouring crews. No full-map
  // search or graph allocation on animation frames. Results are cached
  // by door, and reversing a trip retraces the same physical corridor.
  const legs=new Map()
  const steps=[1,-1,w,-w,w+1,w-1,-w+1,-w-1]
  function route(a,b){
    if(clear(a,b,3))return [b]
    const start=entry(a),target=entry(b)
    if(start===undefined||target===undefined)return
    const key=start*w*h+target
    if(legs.has(key))return legs.get(key)?.concat(b)
    const costs=new Map([[start,0]]),prev=new Map(),heap=[]
    const tx=target%w,tz=floor(target/w)
    function push(i,g){
      const dx=abs(i%w-tx),dz=abs(floor(i/w)-tz)
      // A slight bias to forward progress avoids broad equal-cost fronts.
      const f=g+1.08*(max(dx,dz)+.414214*min(dx,dz))
      let k=heap.length
      while(k&&heap[(k-1)>>1].f>f){heap[k]=heap[(k-1)>>1];k=(k-1)>>1}
      heap[k]={i,g,f}
    }
    function pop(){
      const top=heap[0],last=heap.pop()
      if(heap.length){
        let i=0
        while(2*i+1<heap.length){
          let j=2*i+1
          if(heap[j+1]?.f<heap[j].f)j++
          if(heap[j].f>=last.f)break
          heap[i]=heap[j]
          i=j
        }
        heap[i]=last
      }
      return top
    }
    push(start,0)
    while(heap.length&&prev.size<18500){
      const {i,g}=pop()
      if(g!==costs.get(i))continue
      if(i===target) {
        const points=[]
        for(let k=i;k!=null;k=prev.get(k))points.push(point(k))
        points.reverse()
        const path=[]
        let last=a
        for(let k=0;k<points.length;){
          let n=min(points.length-1,k+43)
          while(n>k&&!clear(last,points[n]))n--
          if(separationXZ(points[n],b)>1.3)path.push(points[n])
          last=points[n]
          k=n+1
        }
        legs.set(key,path)
        legs.set(target*w*h+start,[...path].reverse())
        return path.concat(b)
      }
      for(let j=0;j<steps.length;j++){
        const k=i+steps[j],weight=board[k]
        if(weight===255||weight==null||abs(k%w-i%w)>1)continue
        if(j>3&&(board[i+(k%w-i%w)]===255||board[k-(k%w-i%w)]===255))continue
        const next=g+(j>3?1.414214:1)+weight*.52
        if((costs.get(k)??Infinity)<=next)continue
        costs.set(k,next);prev.set(k,i);push(k,next)
      }
    }
    legs.set(key,null)
  }
  return {route,crossing,clear}
}
