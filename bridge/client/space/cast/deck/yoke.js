import {color,shade,mix,sides,tau} from './geometry.js'

const {sin,cos,abs,max,min}=Math
const lerp=(a,b,t)=>a+t*(b-a)

// The shoulder, collar stand, piping and lining use one continuous cut.
// Sewing it directly onto the open tunic keeps even the low front of
// the Osari collar clear of an intersecting shirt or a loose strip of trim.
export const yokeCount=32

export function yoke(r,neck){
  const {chest:b,body:m,a,second,cloth}=r
  const os=a.species==='osari',officer=a.uniform==='command'
  const utility=a.uniform==='engineering'||a.uniform==='flight'
  const n=yokeCount
  const {w,total}=m.atlas
  const fabric=color(cloth),stand=mix(fabric,second,os?.17:.06).multiplyScalar(os?.69:.75)
  const shadow=shade(stand,.56),lining=shade(stand,.31)
  const trim=color(a.trim),gleam=mix(trim,'#fff6e6',.16)
  const edge=os?.0044:utility?.0028:.0053
  const band=(os?.086:officer?.076:.072)-(utility?.005:0)
  // Leave the front of the collar lower under a beard. The rank
  // marks and inside facing share the new curve as the officer nods.
  const beard=a.beard==='full'?.015:a.beard==='goatee'?.010:0
  const drop=os?0:beard*(1-.36*a.extra)
  const rx=neck+(os?.013:.011),rz=neck+(os?.015:.013)
  const station=[]
  for(let j=0;j<=n;j++){
    const angle=tau*((j%n)/n-.5)
    const x=sin(angle),z=cos(angle),f=max(z,0),back=max(-z,0)
    const top=band+(os?.006:.008)*back-(os?.038*f**3.8:(.019+drop)*f*f)
    const base=(os?.043:.045)+.006*back-(os?.031:.029)*f**2
    const u=(w+428+488*(j+.5)/(n+1))/total
    station.push({angle,x,z,f,back,base,top,u})
  }
  const first=m.xyz.length/3
  // The panel ends on a horizontal ring. The next three seams tilt
  // down to the sternum, taper in and roll up into the standing band.
  const courses=[
    [fabric,1.08,.13], [fabric,1.02,.26],
    [shadow,.78,.275],[stand,.91,.286],[stand,1.11,.31],
    [stand,1,.392],[shadow,.93,.398],
    [trim,.87,.406],[trim,1.05,.418],[gleam,1.09,.426],
    [stand,.79,.435],[lining,.92,.449],[lining,.69,.51],[lining,.53,.55]
  ]
  const seam=(station,k)=>{
    const {x,z,f,back,base,top}=station
    const wrap=f*f
    const hem=top-edge
    const fold=base+.006
    const shape=(d,y,zShift=0)=>[(rx+d)*x,y,(rz+d+(os?.005:.003)*wrap)*z-.002+zShift]
    switch(k){
      case 0:return [.169*r.width*x,.025+.006*back-.016*wrap,.088*z-.002]
      case 1:return shape(.013,base-.003)
      case 2:return shape(.008,base)
      case 3:return shape(.005,base+.002)
      case 4:return shape(.003,fold)
      case 5:return shape(.001,hem-.002)
      case 6:return shape(.001,hem-.0006)
      case 7:return shape(.00165,hem)
      case 8:return shape(.00165,top-.0008)
      case 9:return shape(.0007,top)
      case 10:return shape(-.0029,top-.00015)
      case 11:return shape(-.004,top-.0015)
      case 12:return shape(-.007,top-.013)
      case 13:return shape(-.021,base-.003)
    }
  }
  for(let k=0;k<courses.length;k++){
    const [dye,tone,v]=courses[k]
    const row=m.xyz.length/3
    for(const point of station){
      const {u,z,f}=point,values=seam(point,k)
      const ink=tone*1.47*(.966+.034*z)
      const i=m.vertex(b,...values,dye,ink)
      m.uv[i]=[u,.61+.615*v-(k<2?.031:.023)*f*f]
    }
    m.panelSeams.push([row,row+n])
  }
  // Reuse the tunic's last ring to avoid even sub-pixel gaps on a turn.
  const last=first-(n+1)
  const cut=m.faces.length+6*n*3
  for(let j=0;j<n;j++)m.faces.push(last+j,last+j+1,first+j,last+j+1,first+j+1,first+j)
  m.strip(first,n+1,courses.length,false)

  // Project rank tabs into the two edges of the band itself. The same
  // bilinear coordinates are used at every neck circumference.
  function at(column,v,rise){
    const j=Math.floor(column),t=column-j,pts=[]
    for(const k of [4,5]){
      const left=seam(station[j],k),right=seam(station[j+1],k)
      pts.push(left.map((p,i)=>lerp(p,right[i],t)))
    }
    const angle=(column/n-.5)*tau
    return [lerp(pts[0][0],pts[1][0],v)+sin(angle)*rise,
      lerp(pts[0][1],pts[1][1],v),lerp(pts[0][2],pts[1][2],v)+cos(angle)*rise]
  }
  function patch(from,to,low,high,dye,depth,steps=2){
    const index=m.xyz.length/3,tint=color(dye)
    const rows=[[low,-.0006,.59],[low+.034,depth,.96],[high-.026,depth,1.11],[high,.0002,.63]]
    for(const [v,d,g] of rows){
      for(let j=0;j<=steps;j++){
        const u=j/steps,column=lerp(from,to,u)
        const i=m.vertex(b,...at(column,v,d),tint,g*(j===0||j===steps?.84:1))
        m.uv[i]=[1-20/total,.5]
      }
    }
    m.strip(index,steps+1,rows.length,false)
  }
  if(os){
    // Vertical gill marks conform to the two rising sides of the collar.
    for(const s of sides)for(let k=0;k<(officer?3:2);k++){
      const u=n/2+s*(3.44+.535*k)
      patch(u-.114,u+.114,.21+.1*k,.80,trim,.00094,1)
    }
  }else{
    patch(n/2-.385,n/2+.385,-.18,1.13,lining,.0017)
    if(utility){
      patch(n/2-.323,n/2+.323,.26,.81,'#b9b7b1',.0032)
      patch(n/2-.12,n/2+.12,-.04,.55,trim,.0043)
    }else{
      for(const s of sides){
        const u=n/2+s*1.58
        for(let k=0;k<(officer?3:2);k++){
          const h=.158+k*.238
          patch(u-.622,u+.622,h,h+.119,trim,.0012)
        }
      }
    }
  }
  return cut
}
