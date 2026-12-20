import * as T from 'three'

// A laminated pane stays in place. Each radial split separates two raised
// bevels, and each run of connected fragments bends the view a different way.
// Equal seeds give a damaged compartment the same glass on every receiver.
export function shatter(seed) {
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const positions=[],barycentric=[],widths=[],slopes=[]
  function face(a,b,c,edges,tilt) {
    positions.push(...a,...b,...c)
    barycentric.push(1,0,0, 0,1,0, 0,0,1)
    for(let i=0;i<3;i++){
      widths.push(...edges)
      slopes.push(...tilt)
    }
  }
  // Break long segments into irregular steps. Use the shared midpoint for
  // the offset so the bright and dark sides meet even in reverse order.
  function edge(a,b,apex,width,tilt) {
    const span=Math.hypot(a[0]-b[0],a[1]-b[1])
    if(!width||span<.063)return face(a,b,apex,[0,0,width],tilt)
    const x=(a[0]+b[0])*.5,y=(a[1]+b[1])*.5
    const d=Math.min(.011,span*.034)
    const m=[x+Math.sin(416*x+354*y)*d,y+Math.cos(171*x-388*y)*d,(a[2]+b[2])*.5]
    edge(a,m,apex,width,tilt)
    edge(m,b,apex,width,tilt)
  }
  function triangle(a,b,c,edges,tilt) {
    const mid=a.map((v,i)=>(v+b[i]+c[i])/3)
    edge(b,c,mid,edges[0],tilt)
    edge(c,a,mid,edges[1],tilt)
    edge(a,b,mid,edges[2],tilt)
  }
  const radii=[0,.029,.063,.104,.151,.213,.286,.382,.481,.61,.742,.91,1.1,1.37]
  const count=9+Math.floor(rand()*5)
  const step=2*Math.PI/count
  const start=rand()*2*Math.PI
  const rays=Array.from({length:count},(_,i)=>{
    const heading=start+(i+.54*rand())*step
    const extent=.56+rand()*.72
    const spine=.96+rand()*.76
    const swing=rand()-.5
    const point=radii.map((r,j)=>{
      const angle=heading+(rand()-.5)*step*.26+swing*r*.13
      const length=r*extent*(1+(.5-rand())*.148)
      const depth=j===0?.031:(.004+rand()*.023)*Math.exp(-3*length)
      return [Math.cos(angle)*length,Math.sin(angle)*length,depth]
    })
    return {point,heading,spine}
  })

  for(let i=0;i<count;i++) {
    const left=rays[i],right=rays[(i+1)%count]
    let ring=0, tilt
    for(let j=1;j<radii.length;j++){
      const r=radii[j]
      const a=left.point[j-1], A=left.point[j]
      const b=right.point[j-1], B=right.point[j]
      const outer=rand()<.93-.84*Math.sqrt(r) ? (.48+.78*rand())*(rand()<.5?1:-1) : 0
      const spur=j>1 && rand()<.26 ? (.39+rand()*.48)*(rand()<.5?1:-1) : 0
      if(j===1 || ring) {
        // Adjacent wedges cant to opposite sides of the main fault.
        const angle=left.heading+(i%2?1.1:-1.1)+(rand()-.5)*2.07
        const strength=(.48+rand()*.73)/(1+.88*r)
        tilt=[Math.cos(angle)*strength,Math.sin(angle)*strength,rand()]
      }
      const taper=1.19-.58*r
      triangle(a,A,B,[outer,spur,left.spine*taper],tilt)
      if(j>1)triangle(a,B,b,[-right.spine*taper,-ring,-spur],tilt)
      ring=outer
    }
  }
  const geometry=new T.BufferGeometry()
  for(const [name,data] of Object.entries({position:positions,barycentric,widths,slopes})){
    geometry.setAttribute(name,new T.Float32BufferAttribute(data,3))
  }
  // A second impact can carry a split across a long pane. Start these
  // runs on an actual spoke of the existing break, well inside its tip.
  const radius=p=>Math.abs(Math.hypot(p[0],p[1])-.72)
  geometry.userData.spokes=rays.map(ray=>ray.point.reduce((a,b)=>radius(a)<radius(b)?a:b))
  return geometry
}

// Join the two spokes that face each other. Positions use the same units
// as shatter(), with the first impact as the origin. Keep the endpoints
// fixed as the crack advances, even when more hits arrive at either end.
export function stressCrack(left,right) {
  const offset=right.position.clone().sub(left.position).divideScalar(left.scale.x)
  let seed=(left.userData.seed^Math.imul(right.userData.seed,1664525))>>>0
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const facing=(mesh,sign)=>{
    const angle=Math.atan2(offset.y,offset.x)+(rand()-.5)*1.26
    const score=p=>sign*(p[0]*Math.cos(angle)+p[1]*Math.sin(angle))/Math.hypot(p[0],p[1])
    return mesh.geometry.userData.spokes.reduce((a,b)=>score(a)>score(b)?a:b)
  }
  const a=new T.Vector2(...facing(left,1))
  const b=new T.Vector2(...facing(right,-1)).add(offset)
  const length=a.distanceTo(b)
  if(length<.24 || b.x<=a.x)return null
  const positions=[],widths=[],barycentric=[],slopes=[],uv=[],indices=[]
  // Split a strip along the ridge. Each half samples the moving exterior
  // at a different angle. The two offsets vanish at the outer edges.
  function ribbon(points,weight) {
    const last=points.length-1
    const polarity=rand()>.5?1:-1
    for(const side of [-1,1]) {
      const start=positions.length/3
      for(let i=0;i<=last;i++){
        const {p,t}=points[i]
        const normal=points[Math.min(last,i+1)].p.clone()
          .sub(points[Math.max(0,i-1)].p).normalize()
        normal.set(-normal.y*side,normal.x*side)
        const width=weight*(.88+.12*Math.cos(3*i))*(weight<1?1-i/last:1)
        const spread=weight<1?.18+.21*i/last:.09+.91*T.MathUtils.smoothstep(Math.min(t,1-t),0,.25)
        for(const v of [0,1]){
          const span=v*.109*weight*spread
          positions.push(p.x+normal.x*span,p.y+normal.y*span,.006*(1-v))
          barycentric.push(0,0,v)
          widths.push(0,0,side*polarity*width)
          slopes.push(normal.x*.18*width*spread,normal.y*.18*width*spread,.55)
          uv.push(t,v)
        }
        if(i){
          const j=start+2*i
          indices.push(j-2,j-1,j,j,j-1,j+1)
        }
      }
    }
  }
  const axis=b.clone().sub(a).normalize()
  const normal=new T.Vector2(-axis.y,axis.x)
  const count=Math.max(4,Math.round(length*6.8))
  const points=[{p:a,t:0}]
  const bow=(rand()<.5?-1:1)*(.67+.55*rand())*Math.min(.39,length*.17)
  const kink=.26+.48*rand()
  for(let i=1;i<count;i++){
    const t=(i+rand()*.56-.28)/count
    const drift=bow*Math.min(t/kink,(1-t)/(1-kink))+(.5-rand())*.147
    points.push({p:a.clone().lerp(b,t).addScaledVector(normal,drift),t})
  }
  points.push({p:b,t:1})
  ribbon(points,1.17)
  for(let i=2;i<count-1;i+=3+Math.floor(3*rand())){
    const {p,t}=points[i]
    const dir=(rand()<.5?1:-1)*(.17+.22*rand())
    const dx=(.5-rand())*.56
    const spur=[points[i]]
    for(let j=1;j<=4;j++)spur.push({
      p:p.clone().addScaledVector(axis,dx*j/4+(.5-rand())*.05).addScaledVector(normal,dir*j/4),t
    })
    ribbon(spur,.79)
  }
  const g=new T.BufferGeometry()
  for(const [name,data] of Object.entries({position:positions,widths,barycentric,slopes,uv}))
    g.setAttribute(name,new T.Float32BufferAttribute(data,name==='uv'?2:3))
  g.setIndex(indices)
  return g
}
