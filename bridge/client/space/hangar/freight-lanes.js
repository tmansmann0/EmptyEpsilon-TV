import {offset} from './plan.js'
import {separationXZ} from './footways.js'

const {abs,ceil,cos,floor,max,min,round,sin}=Math
const cell=4
export const trolleyLane=3.95,loadingMark=6.15

// A laden lift is wide and its operator has to follow it around the bend.
// Survey once, with room for the whole train. Roads, access ramps and
// every *possible* landing are closed to hand freight, even if empty.
function survey(plan,traffic){
  const limit=plan.scale*1000
  const w=floor(limit*2/cell)+2,h=floor(limit*1.632/cell)+2
  const board=new Uint8Array(w*h),from=new Int32Array(w*h)
  const next=new Int32Array(w*h),origin=new Int32Array(w*h)
  from.fill(-1)
  const index=p=>round(p.z/cell)*w+round((p.x+limit)/cell)
  const point=i=>({x:i%w*cell-limit,z:floor(i/w)*cell})
  board.fill(1,0,w*2)
  board.fill(1,w*(h-2))
  for(let j=0;j<h;j++){
    board.fill(1,j*w,j*w+2)
    board.fill(1,(j+1)*w-2,(j+1)*w)
  }
  function reserve(p){
    const c=cos(p.yaw),s=sin(p.yaw)
    const r=p.type==='bay'?p.limit*.5+3.85:0
    const margin=p.rank?3.81:5.25,a=p.w+margin,b=p.d+margin
    const width=abs(c)*a+abs(s)*b,height=abs(s)*a+abs(c)*b
    const hi=min(w-1,floor((p.x+width+limit)/cell)),top=min(h-1,floor((p.z+height)/cell))
    const lo=max(0,ceil((p.x-width+limit)/cell))
    for(let j=max(0,ceil((p.z-height)/cell));j<=top;j++)for(let i=lo;i<=hi;i++){
      const x=i*cell-limit-p.x,z=j*cell-p.z
      const u=abs(x*c-z*s),v=abs(x*s+z*c)
      // The rectangular perimeter road is outside the circular landing
      // zone. Keep its entire swept strip solid, including inside bends.
      if(r&&traffic&&x*x+z*z>r*r&&u<p.w-7.1&&v<p.d-7.1&&
        (u<p.w-20||v<p.d-20))continue
      if(u<=a&&v<=b)board[j*w+i]=1
    }
  }
  for(const p of plan.blocks)reserve(p)
  for(const p of plan.ships)if(p.rank)reserve(p)
  const steps=Int32Array.of(w,-w,-1,1,w+1,w-1,-w+1,-w-1)
  // A crossing is a link between two safe kerbs, never a walkable
  // strip of road. Sightline shortcuts cannot erase a traffic check.
  const jumps=new Map()
  if(traffic)for(const site of plan.berths)for(let side=0;side<4;side++){
    const span=(side%2?site.d:site.w)-23
    for(let u=-floor(span/12)*12;u<=span;u+=12){
      const at=plan.roads.address(site,side,u,8)
      if(at==null||plan.stops.some(q=>abs(q.at-at)<16)||
          traffic.incidents?.some(q=>abs(q.at-at)<12))continue
      const {x,z,angle}=plan.roads.sample(at)
      const centre={x,z,yaw:-angle}
      const a=offset(centre,0,-10.54),b=offset(centre,0,10.54)
      const i=index(a),j=index(b)
      if(board[i]!==0||board[j]!==0||jumps.has(i)||jumps.has(j))continue
      jumps.set(i,{to:j,a,b,at})
      jumps.set(j,{to:i,a:b,b:a,at})
    }
  }
  function flood(start){
    if(board[start]||from[start]!==-1)return
    let head=0,tail=1
    from[start]=origin[start]=start
    next[0]=start
    while(head<tail){
      const i=next[head++]
      const link=jumps.get(i)
      if(link&&from[link.to]===-1){
        next[tail++]=link.to
        origin[link.to]=start
        from[link.to]=i
      }
      for(let k=0;k<8;k++){
        const j=i+steps[k]
        if(from[j]!==-1||board[j])continue
        if(k>3&&(board[i+(k%2?-1:1)]||board[i+(k>=6?-w:w)]))continue
        next[tail++]=j
        origin[j]=start
        from[j]=i
      }
    }
  }
  // Smooth sightlines on the free side of obstacles only.
  function clear(a,b){
    const dx=(b.x-a.x)/cell,dz=(b.z-a.z)/cell
    const n=max(1,ceil(max(abs(dx),abs(dz))*3))
    const x=(a.x+limit)/cell,z=a.z/cell
    for(let k=0;k<=n;k++)if(board[round(z+dz*k/n)*w+round(x+dx*k/n)]!==0)return false
    return true
  }
  function trace(i) {
    const a=[]
    for(;;i=from[i]){
      a.push(i)
      if(i===from[i])return a
    }
  }
  // One tree per walkable sector, rather than a new search per pair.
  function path(a,b){
    if(!(from[a.i]>=0&&from[b.i]>=0)||origin[a.i]!==origin[b.i])return
    const left=trace(a.i),right=trace(b.i)
    while(left.length>1&&right.length>1&&left.at(-2)===right.at(-2)){
      left.pop()
      right.pop()
    }
    right.pop()
    const cells=left.concat(right.reverse())
    if(cells.length>900)return
    let piece=[a.port]
    const route=[]
    for(let k=0;k<cells.length;k++){
      const link=jumps.get(cells[k])
      if(link&&link.to===cells[k+1]){
        const {at,a,b}=link
        piece.push({...a,crossing:at})
        route.push(...smooth(piece))
        piece=[{...b,crossing:at}]
        k++
      }else piece.push(point(cells[k]))
    }
    piece.push(b.port)
    // Skip a redundant pair of road crossings if a straight service
    // aisle connects the two approaches on the same side of the road.
    route.push(...smooth(piece))
    for(let i=0;i<route.length-2;i++){
      if(route[i].crossing===route[i+1].crossing&&route[i].crossing!=null)continue
      for(let j=route.length-1;j>i+1;j--){
        if(route[j].crossing===route[j-1].crossing&&route[j].crossing!=null)continue
        if(clear(route[i],route[j])){
          route.splice(i+1,j-i-1)
          break
        }
      }
    }
    // A deleted pair can leave a single unused marker at an end.
    for(let i=0;i<route.length;i++){
      const here=route[i].crossing
      if(here!=null&&here!==route[i-1]?.crossing&&here!==route[i+1]?.crossing)
        route[i]={...route[i],crossing:undefined}
    }
    return route
  }
  function smooth(chain){
    const finish=chain.at(-1)
    const out=[chain[0]]
    for(let k=0;k<chain.length-1;){
      if(clear(chain[k],finish)){out.push(finish);break}
      let n=k+1,hi=chain.length
      // Doubling then bisection avoids quadratic ray work on long runs.
      while(n+1<hi){
        const step=min(hi-1,k+2*(n-k))
        if(!clear(chain[k],chain[step])){hi=step;break}
        n=step
      }
      while(hi-n>1){
        const mid=(n+hi)>>>1
        if(clear(chain[k],chain[mid]))n=mid
        else hi=mid
      }
      out.push(chain[n])
      k=n
    }
    // Short-cut tree branches that pass both sides of a clear patch.
    const via=[out[0]]
    for(let k=0;k<out.length-1;){
      let n=out.length-1
      while(n>k+1&&!clear(out[k],out[n]))n--
      via.push(out[n])
      k=n
    }
    return via
  }
  return {index,point,path,clear,flood}
}

function access(grid,pad){
  const starts=[]
  for(const sign of [-1,1]){
    const port=offset(pad.base,pad.s*trolleyLane,sign*24.48)
    const i=grid.index(port)
    const snap=grid.point(i)
    if(grid.clear(port,snap))starts.push({port,i,sign})
  }
  return starts
}

export function freightLanes(plan,pads,traffic){
  const lines=[]
  const places=pads.filter(p=>!p.roof&&p.hulls.includes('launch'))
  if(!places.length)return lines
  const grid=survey(plan,traffic)
  const ends=places.map(p=>access(grid,p))
  for(const row of ends)for(const q of row)grid.flood(q.i)
  for(let i=0;i<places.length;i++){
    const a=places[i]
    for(let j=i+1;j<places.length;j++){
      const b=places[j]
      if(a.slot===b.slot){
        // A short run in front of the coffee presses.
        lines.push({a,b,sa:1,sb:1,via:[offset(a.base,trolleyLane*a.s,11),offset(b.base,trolleyLane*b.s,11)],length:18})
        continue
      }
      if(separationXZ(a,b)>1290)continue
      let best
      for(const start of ends[i])for(const end of ends[j]){
        const via=grid.path(start,end)
        if(!via)continue
        let length=2*(24.48-loadingMark)
        for(let k=1;k<via.length;k++)length+=separationXZ(via[k-1],via[k])
        if(length>1360||length>=best?.length)continue
        best={a,b,via,length,sa:start.sign,sb:end.sign}
      }
      if(best)lines.push(best)
    }
  }
  return lines
}
