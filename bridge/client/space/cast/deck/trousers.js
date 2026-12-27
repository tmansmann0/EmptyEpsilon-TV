import {applique} from './applique.js'
import {shapeLeg} from './flounce.js'
import {sides,color,shade,mix,tau} from './geometry.js'

const {abs,cos,sin,sign,max}=Math
const lerp=(a,b,t)=>a+t*(b-a)
const round=x=>sign(x)*abs(x)**.91
const binding='#17212d',steel='#5b6978',tin='#afb5bc'

// Curve the pocket flap, buckle and fasteners around the fitted belt.
export function mount(r,angle,draw){
  const {body:m,fit:{belt,front}}=r
  const start=m.xyz.length
  draw()
  for(let i=start;i<m.xyz.length;i+=3){
    const a=angle+m.xyz[i]/belt,z=m.xyz[i+2]
    m.xyz[i]=(belt+z)*round(sin(a))
    m.xyz[i+2]=(front+z)*round(cos(a))
  }
}

export function waistband(r){
  const {body:m,hip,fit:{belt,front,rear},a,second}=r
  const os=r.fit.osari
  const start=m.xyz.length/3,n=24
  const dye=color(binding)
  for(const [y,d,g] of [[.043,-.009,.52],[.046,.006,.88],[.053,.008,1.2],
      [.092,.005,1],[.101,-.013,.81]]){
    for(let j=0;j<n;j++){
      const a=j*tau/n,c=cos(a)
      m.vertex(hip,(belt+d)*round(sin(a)),y-.006*c,((c>0?front:rear)+d)*round(c),dye,g)
    }
  }
  m.strip(start,n,5)
  mount(r,0,()=>applique(r,hip,os?'shell':'seal',0,.064,.007))
  for(const s of sides){
    mount(r,s*(os?1.09:1.03),()=>{
      const shell=a.uniform==='engineering'?'#543930':second
      m.loft(hip,shell,[[.024,.028,.009,0,.013,.53],[.034,.035,.017,0,.013],
        [.079,.039,.016,0,.012],[.092,.031,.01,0,.008]],8,.55)
      m.box(hip,shade(shell,1.22),0,.074,.029,.074,.028,.012)
      m.box(hip,tin,0,.061,.036,.015,.012,.004)
    })
  }
}

// Each side joins at the centre rise. Below the fork, four extra edges
// turn underneath to complete a closed ring around that thigh. The two
// halves reuse the same centre vertices, including under the seat.
export function trousers(r,leg,tailoring){
  const {hip,body:m,fit,cloth,second,accent,joint}=r
  const {belt,front,rear,female,osari,build:{weight,hips,seat,dip,thigh}}=fit
  const {upper,lower,side:s,label}=leg
  // Both joints use pelvis-space points so the mixed weights have a
  // common bind pose. Leave the original IK lengths and pivots alone.
  const thighBone=joint(upper,'Trouser'+label,-upper.position.x)
  const shinBone=joint(lower,'Gaiter'+label,-upper.position.x,leg.A)
  const begin=m.blend.length
  const seam=r.rise??(r.rise=[])
  const fabric=tailoring?.fabric??mix(cloth,binding,.42)
  const knee=mix(second,fabric,.46)
  const cuff=color(binding)
  const {w,total}=m.atlas
  const width=max(belt+.005,(female?.165:.16)+.044*hips+.015*weight+.01*thigh)
  fit.hipWidth=width
  const hipDip=(.002+.016*dip)*(1-.42*weight)
  const depth=(osari?.091:.093)+.022*thigh+.017*weight
  const projection=max(rear+.005,.107+.041*seat+.018*weight+.008*hips)
  const fullness=.024*thigh+.017*weight
  const quad=lerp(width,(osari?.162:.166)+fullness+.009*hips,.64)
  const mid=lerp(quad,(osari?.144:.158)+fullness+.006*hips,.73)
  const calf=(osari?.052:.056)+.01*thigh+.008*weight
  // In the seated pose contact shifts from the back of the thigh to
  // the softer seat. Allow about 5 mm of compression on the mess stool.
  // A taller pair of legs reaches the deck at a shallower angle.
  if(s<0)fit.seatHeight=.046+.76*depth+.16*max(0,projection-depth-.013)-.05*max(0,r.base.scale.y-1.04)
  const socket=[]
  let old
  // Sew the two sides with opposite winding.
  function join(row,closed=true){
    // Open the front half below the riding patch. Its boundary runs
    // from the outside to inside of the knee, following each fold.
    const h=-m.xyz[3*row[2]+1]
    const knee=!tailoring&&closed&&h>.345&&h<.519
    const open=knee&&socket.length>0
    if(knee)socket.push(row)
    // Choose the nearer diagonal at a change in loop resolution. The
    // shorts need one more edge across the wrap than an open panel.
    if(old&&old.length!==row.length){
      let p=0,q=0
      const n=old.length-(closed?0:1),l=row.length-(closed?0:1)
      while(p<n||q<l){
        const a=old[p%old.length],b=row[q%row.length]
        const c=(p+.5)*l<(q+.5)*n?old[++p%old.length]:row[++q%row.length]
        if(s>0)m.faces.push(a,b,c)
        else m.faces.push(a,c,b)
      }
    }else if(old)for(let j=0;j<row.length-(closed?0:1);j++){
      if(open&&(j<6||j>=14))continue
      // Defer the outer seam until the finished bend weights are ready.
      if(!tailoring&&!open&&j===6)continue
      const k=(j+1)%row.length,a=old[j],b=old[k],c=row[j],d=row[k]
      if(s>0)m.faces.push(a,c,b,b,c,d)
      else m.faces.push(a,b,c,b,d,c)
    }
    old=row
  }
  function stitch(j,x,y,z,dye,gain,flex=0){
    const i=m.vertex(hip,s*x,y,z,dye,gain*1.49)
    if(flex>0)m.blend.push([i,thighBone.slot,flex])
    m.uv[i]=[(w+432+481*j/16)/total,.05+.96*(.08-y)]
    return i
  }
  // A folded centre seam on the front, and an inset stripe down
  // the outer seam. Sample the same section and skin weights as the
  // surrounding panel so the piping stays in place in a deep stride.
  const stripe=shade(second,1.14)
  const trim=mix(r.post==='tide'?'#75c8b6':r.a.trim,second,osari?.32:.45)
  const rows=[]
  function tape(a,b,t,dye,gain,dx=0,dz=0,driver=t>.5?b:a){
    const q=m.xyz
    const x=s*lerp(q[3*a],q[3*b],t)+dx,y=lerp(q[3*a+1],q[3*b+1],t),z=lerp(q[3*a+2],q[3*b+2],t)+dz
    const i=stitch(0,x,y,z,color(dye),gain,0)
    follow(i,driver)
    m.uv[i][0]=lerp(m.uv[a][0],m.uv[b][0],t)
    return i
  }
  function trimPanel(left,right){
    for(let j=1;j<left.length;j++){
      const a=left[j-1],b=right[j-1],c=left[j],d=right[j]
      if(s>0)m.faces.push(a,c,b,b,c,d)
      else m.faces.push(a,b,c,b,d,c)
    }
  }
  // Ease from the waistband ellipse into separate front and seat curves.
  // The hollow over the greater trochanter is shallower on padded builds.
  const study=r.look?.study
  const trimBand=study&&color(r.look.trim)
  const rise=[
    ...(study?[
      [.087,belt,front,rear,0,0,.99],
      [.082,belt+.001,front+.001,rear+.001,0,0,1.04],
      [.066,belt+.003,front+.001,rear+.002,.003,0,.92],
      [.045,belt+.006,front+.002,rear+.006,.024,.003,1]
    ]:[
      [.079,belt-.009,front-.009,rear-.009,0,0,.63],
      [.061,belt-.006,front-.006,rear-.004,0,0,.74],
      [.039,belt+.001,front-.002,rear+.004,.014,0,.83],
      [.025,belt+.003,front,rear+.005,.048,.011,.92]
    ]),
    [.011,lerp(belt,width,.51)-hipDip*.5,front+.001,lerp(rear,projection,.57),.094,.05,1.01],
    [-.02,lerp(belt,width,.74)-hipDip*.25,lerp(front,depth,.38),lerp(rear,projection,.91),.325,.19,.99],
    [-.05,width-.003,lerp(front,depth,.73),projection,.568,.37,1],
    [-.079,lerp(width-.002,quad,.69),depth,lerp(projection,depth,.084),.79,.50,.99],
    [-.107,lerp(width-.003,.098+mid*.5-.003,.64),depth*.947,lerp(depth,projection,.64),1,.91,.98]
  ]
  // The long skirt covers the entire rise. Keep the waist, pelvis and
  // leg opening of its lining, reserving contour loops for visible fabric.
  const lining=tailoring?.skirt&&!r.look.cocktail
  for(let k=0;k<rise.length;k++){
    if(lining&&k<4)continue
    const [level,span,forward,aft,t,flex,gain]=rise[k],row=[]
    const edge=k===rise.length-1
    const count=12
    for(let j=0;j<=count;j++){
      const back=j>count/2,h=(back?count-j:j)*12/count
      const a=h*tau/24,p=(h-2)*tau/16
      const radius=back?aft:forward
      const x=h?lerp(span*round(sin(a)),span*(1+sin(p))*.5,t):0
      const center=max(0,1-h/3)**2
      const ease=back?.147:edge?-.105:.167
      const pleat=!study&&!back&&h>0&&h<5
      const fold=pleat?(k===6?-.003:k===7?.001:0):0
      const z=lerp(radius*round(cos(a)),radius*(cos(p)+ease*center),t)*(back?-1:1)+fold
      const h0=level+center*t*(back?.007:.012)+(pleat&&k>4&&k<8?.002*(h-2):0)
      // Keep the gusset close to the pelvis. The outside of a close
      // fitting leg can turn farther before the front fold opens.
      const share=lerp(back?.12:.29,.85,(max(0,h-2)/4)**2)
      const follow=h===0?0:flex*(h===1?.52:h===2?.84:1)*share
      const id=2*k+(back?1:0)
      if(h===0&&s>0)row.push(seam[id])
      else{
        const value=gain*(1-(back?.19:.065)*t*center)*(fold<0?.83:fold>0?1.09:1)
        const index=stitch(j,x,h0,z,study&&k===1?trimBand:fabric,value,follow)
        // Dip the elastic in front and ease it into the high hip.
        if(study&&k<4)m.xyz[3*index+1]-=(back?.004:.012)*cos(a)**2*(k===3?.52:1)
        if(!h)seam[id]=index
        row.push(index)
      }
    }
    rows.push([row,flex])
    join(row,false)
    if(edge){
      for(let j=1;j<=3;j++){
        const h=j/4,id=2*rise.length+j
        if(s<0)seam[id]=stitch(12+j,0,level-.009*sin(h*Math.PI),lerp(-aft*.854,forward*.567,h),fabric,.58,0)
        row.push(seam[id])
      }
    }
  }
  if(s>0)delete r.rise
  const pattern={rows,join,stitch,begin,stripe:[],thighBone,shinBone,quad,mid,calf,depth,width,projection,front}
  shapeLeg(r,leg,pattern,tailoring??{uniform:true,osari,fabric,knee,cuff})
  // The pocket welts and stripes must turn with the fabric even
  // after the hip and thigh weights have been redistributed.
  if(!pattern.liningSeam&&(tailoring?.skirt||tailoring?.suit))return pattern
  const anchors=new Map()
  for(let k=begin;k<m.blend.length;k++)anchors.set(m.blend[k][0],m.blend[k])
  function follow(i,base){
    m.joints[4*i]=m.joints[4*base]
    const b=anchors.get(base)
    if(b)m.blend.push([i,b[1],b[2]])
  }
  // Copy the finished joint weights across the lining's UV seam.
  if(pattern.liningSeam){
    const [edge,lining]=pattern.liningSeam
    for(let j=0;j<edge.length;j++)follow(lining[j],edge[j])
    return pattern
  }
  if(tailoring)return {...pattern,follow}
  for(const row of pattern.stripe)rows.push([row,1])
  const lap=[],stitchLine=[],fly=[]
  for(let k=0;k<rows.length;k++){
    const [row]=rows[k]
    if(k>=2&&k<=7){
      const near=k===7?.054:k===6?.18:.24
      lap.push(tape(row[0],row[1],0,fabric,.54,0,.0014))
      stitchLine.push(tape(row[0],row[1],near*.51,fabric,1.21,0,.0031))
      fly.push(tape(row[0],row[1],near,fabric,.77,0,.0006))
    }
    if(k<4)continue
    // Crease the front panel. Shape the lower corners in a shallow
    // chevron where the riding patch meets the top of the kneeguard.
    const pinch=max(0,1-abs(.82-k/(rows.length-1))*4)
    for(let j=1;j<row.length;j++){
      const i=row[j]
      const h=abs(j-2)
      if(j<=4&&k>7)m.xyz[3*i+2]+=(j===2?.0034:-.00073)*pinch
      if(k===rows.length-2)m.xyz[3*i+1]-=.016*max(0,1-.37*h)
      const shade=h===0?1.16:j===1?.84:j===4?.81:j===6?.71:j===8?1.12:1
      const fac=lerp(1,shade,max(0,Math.min(1,(k-4)/5)))
      for(let d=0;d<3;d++)m.rgb[3*i+d]*=fac
    }
  }
  trimPanel(lap,stitchLine)
  trimPanel(stitchLine,fly)
  // Cut the braid into the rear half of the outer seam, clear of the
  // front pocket fold. Both lips and the centre share one skin driver.
  // Taper to the existing knots under the belt and at the kneeguard.
  let previous
  for(let k=0;k<=rows.length;k++){
    const row=k===rows.length?socket[0]:rows[k][0],anchor=row[7]
    let front=anchor,back=anchor,center=anchor
    if(k>=2&&k<rows.length){
      const q=(k-2)/(rows.length-3)
      const half=.12*(k===rows.length-1?.66:1)*(osari?1.12:1)
      const wave=osari?.39+.17*cos(q*7+.2):.345+.136*cos(q*6.1-.14)
      const t=wave*(k===rows.length-1?.49:k===rows.length-2?.86:1)
      front=tape(anchor,row[6],t+half,stripe,.54,0,0,anchor)
      center=tape(anchor,row[6],t,trim,1.14,0,0,anchor)
      back=tape(anchor,row[6],t-half,stripe,.74,0,0,anchor)
    }
    const next=[row[6],front,center,back,row[7]]
    if(previous)for(let j=0;j<4;j++){
      const a=previous[j],b=previous[j+1],c=next[j],d=next[j+1]
      // This diagonal keeps the inside of the turn open.
      if(a!==b)m.faces.push(a,s>0?d:b,s>0?b:d)
      if(c!==d)m.faces.push(a,s>0?c:d,s>0?d:c)
    }
    previous=next
  }

  // A slanted besom cut into the front, turned towards the outside
  // stripe. The ends taper into the folded fabric at the hip.
  const rim=[],mouth=[],edge=[]
  for(let j=2;j<=5;j++){
    const k=8-j,a=rows[k][0][j],b=rows[k+1][0][j]
    const u=osari?.31+.17*(j-3)**2:.62
    const inset=j===2||j===5?.12:.28,x=(j-2)*.0011
    rim.push(tape(a,b,u-inset,second,.88,x*.45,.001))
    mouth.push(tape(a,b,u,binding,.83,x,.003))
    edge.push(tape(a,b,u+inset,fabric,1.36,x*1.48,.004))
  }
  trimPanel(rim,mouth)
  trimPanel(mouth,edge)

  // The back welts follow the upper seat, set into a shallow V.
  const inside=[],roll=[],outside=[]
  for(let j=8;j<=11;j++){
    const top=rows[2][0][j],base=rows[4][0][j]
    const t=.35+.12*(j-8),turn=j===8||j===11
    inside.push(tape(top,base,t-.14,second,.67,0,-.001))
    roll.push(tape(top,base,t,second,1.43,0,turn?-.002:-.005))
    outside.push(tape(top,base,t+.18,binding,.91,0,-.001))
  }
  trimPanel(outside,roll)
  trimPanel(roll,inside)

  // Tool sleeve on the outside of the working uniform, below the hip.
  if(r.a.uniform==='engineering'){
    const low=lerp(mid,.103+calf,.32)
    m.loft(thighBone,second,[[-.254,.015,.037,s*low,.009,.58],
      [-.239,.022,.052,s*low,.009],[-.182,.023,.053,s*mid,.01],
      [-.16,.01,.048,s*mid,.011]],8,.57)
    m.loft(thighBone,accent,[[-.195,.004,.046,s*(mid+.022),.011],
      [-.18,.004,.046,s*(mid+.022),.011]],6,.64)
  }

  return {calf,socket}
}
