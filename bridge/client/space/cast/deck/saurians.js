import {saurianFace} from './saurian-face.js'
import {color,mix,shade,sides} from './geometry.js'

const {sin,cos,abs,exp,pow,PI}=Math
const bell=x=>exp(-x*x)

// The source head has a painted front half and an unwrapped return
// from temple to temple. Its upper lip has a second row of vertices.
// These landmarks refer to the two Blender exports in ../aliens.
const scales={
  count:3208,jaw:22,chin:'1f110e 1f110e 1b140e 160d06 371b10 542916 542918 522b1c 4d2c1d 66311f 632e1c 642f1d 66321d 6a3620 64311e 6f3823 6e3723 69321e 69321e 632e1c 5b2b17 55271a 5a291a 361915 20120f 271813 271813'.split(' '),
  // Neutral pigment sampled two loops inside the seam of the portrait.
  border:[
    '692b2e 612a2d 592a22 82352b 453331 85392b 351b1a 361d18 612b21 743121 3d1f17 5b291e 5c2b1d 672d22 6c3025 3a1e1a 331c14 3a1b18 381b17 351c17 2d1912 2b1812 241510 1d140f 1a120f 18100d 15100c',
    '502820 542420 57251c 602e23 42302e 843723 371c13 231512 4a251c 7f391f 3b1d15 592a1a 703320 612c1c 563128 311a14 311813 321c11 311a12 2f1a15 2b1812 261410 221310 1b110f 1a120f 140e10 15100d'
  ].map(s=>s.split(' ')),
  rows:27,step:44,ear:30,lip:19,edge:17,
  eye:[2301,2744],columns:19,iris:7,upper:5,lower:5,highlights:22,
  // Dorsal silhouette, from the crest down to the nape, in mm.
  depth:[7,29,63,98,121,136,142,145,146,147,147,146,143,139,133,127,119,113,108,104,100,95,86,70,51,40,24],
  radius:[14,32,58,93,108,115,119,123,125,127,129,128,126,122,119,115,110,108,105,102,99,95,91,77,57,39,18]
}
const amphibian={
  count:4434,jaw:28,chin:'3c243a 5a3c62 624468 624468 63446e 694a74 6b4c76 684774 5d3d66 6c4c75 664770 624267 604065 67476c 593f62 52385b 57395f 54365c 5b3b64 593962 5b3b64 62426b 5a3c62 5c3e64 65476d 71527c 674872 62426b 5f3e6b 5d3c69 603f6c 5f4167 604268 55375d 5c3f5e'.split(' '),
  border:[
    '261832 522f59 56315c 583462 55315f 5c3669 45254e 41214a 41214a 4a284b 4c2949 4b2852 3e2346 332437 452638 41283e 42293e 482d40 472c3f 49293e 46293d 46293d 42263f 43283b 452a3d 472c3f 452c41 492e4d 583b5a 3e2545 3e2e48 41324f 685573 46374e 765c81',
    '24152a 5f2d52 642e50 542d62 4b2757 532f5b 4c284c 41214a 412244 492446 6a353d 3f2145 3d203c 382332 311c2f 321f33 362035 3c263b 3b2639 3d263a 3d2638 3d2638 3e2739 3d263a 40273d 43283b 482b3d 442b41 3c243c 361f3b 3c293f 433650 4c3c59 42364e 5a4262'
  ].map(s=>s.split(' ')),
  rows:35,step:53,ear:38,lip:24,edge:25,
  eye:[3018,3726],columns:25,iris:9,upper:9,lower:6,highlights:108,
  depth:[17,35,57,72,85,101,112,118,124,129,132,133,133,132,129,125,121,118,116,114,112,110,108,106,104,101,97,93,86,76,64,46,27,19,12],
  radius:[22,39,60,77,96,110,119,124,127,127,127,126,125,123,121,117,113,110,108,106,105,104,103,102,101,100,98,94,88,79,65,46,29,20,13]
}

// Keep new skin in the grain swatch. Sampling the frontal projection
// here would put a second set of eyes and cheek lights on the nape.
function pigment(m,i,c,x,y){
  const {w,total}=m.atlas
  m.uv[i]=[(w+205+190*sin(x*6.1))/total,.5+.47*sin(y*7.1)]
  c.toArray(m.rgb,3*i)
}

function skull(r,start,data){
  const {body:m,a,kr,head}=r,{xyz:v}=m
  const {rows,step,ear,lip,edge,depth,radius}=data,arcs=step-ear
  const skin=color(a.skin),stripe=mix(a.skin,a.hairColor,kr?.25:.13)
  const ring=[],seam=new Map(),back=new Set()
  for(let h=0;h<rows;h++){
    const lo=start+h*step+(h>lip?edge:0),hi=lo+ear
    const w=v[hi*3],y0=v[hi*3+1],z0=v[hi*3+2],row=[]
    ring.push(row)
    const border=data.border.map((b,i)=>color('#'+b[h]).multiply(color(0).fromArray(m.rgb,3*(i?lo+2:hi-2))))
    const bodyWidth=radius[h]*.001*(.949+.102*a.weight)
    for(let j=0;j<=arcs;j++){
      const u=j/arcs,angle=PI*u
      const k=sin(angle),l=cos(angle),absL=abs(l)
      const i=j===arcs?lo:hi+j
      const t=1-pow(1-k,3)
      // The occiput is independent of cheek width and the eye socket.
      // Carry the jawline into it over the first three ribs.
      const w1=w+(bodyWidth-w)*(.95*pow(t,1.5))
      const nape=smooth(kr?12:21,data.jaw,h)
      const d=depth[h]+nape*(kr?36:13)
      let x=l*w1,y=y0,z=z0-(z0+.001*d)*k
      y+=nape*k*(kr?.011:.006)
      y+=k*(kr?-.013*bell((h-2)/2)+.016*bell((h-21)/4):.008*bell((h-24)/6))
      if(kr&&h>2&&h<17)z-=.006*bell((absL-.45)/.19)
      const ridge=kr?bell(l/.15):bell((absL-.46)/.27)
      back.add(i)
      if(j&&j<arcs){v[3*i]=x;v[3*i+1]=y;v[3*i+2]=z}
      row.push(i)
      const gain=(kr?.248:.245)+.14*ridge+.088*bell((h-5)/7)-.078*bell((h-rows*.84)/7)
      const value=shade(ridge>.76?stripe:skin,gain*(1+.072*sin(2.65*h+17*absL)))
      const c=border[l<0?1:0]
      value.lerp(c,.82*bell(k/.32))
      if(j===0||j===arcs){
        const n=j===0?-1:1,k=i+2*n
        const copy=m.vertex(head,v[3*k],v[3*k+1],v[3*k+2],skin)
        seam.set(k,copy)
        pigment(m,copy,c,u*.43-.215,y)
        pigment(m,i+n,mix(c,value,.51),u*.43-.216,y)
        back.add(i+n)
      }
      pigment(m,row[j],value,u*.43-.215,y)
    }
  }
  // Open the underside of the mandible before splitting the UV seam.
  // The original return rows are reassigned to the moving throat.
  const cut=start+(data.jaw+1)*step+edge,end=start+rows*step+edge
  const keep=i=>i<cut||i>=end
  let write=0
  for(let i=0;i<m.faces.length;i+=3){
    const a=m.faces[i],b=m.faces[i+1],c=m.faces[i+2]
    if(keep(a)&&keep(b)&&keep(c)){
      m.faces[write++]=a;m.faces[write++]=b;m.faces[write++]=c
    }
  }
  m.faces.length=write
  // Split the UV seam, including the crown.
  for(let k=0;k<m.faces.length;k+=3){
    if(!back.has(m.faces[k])&&!back.has(m.faces[k+1])&&!back.has(m.faces[k+2]))continue
    for(let j=k;j<k+3;j++)if(seam.has(m.faces[j]))m.faces[j]=seam.get(m.faces[j])
  }
  return ring
}

function sockets(r,start,d){
  const {body:m,kr}=r,v=m.xyz
  const {columns:n,iris,upper,lower,highlights}=d
  for(let j=0;j<2;j++){
    const i0=start+d.eye[j],side=sides[j],limit=n*(iris+upper+lower)
    const width=v[3*(i0+n-1)]-v[3*i0]
    // The authored closed margins touch exactly. Add a small overlap
    // to prevent a bright subpixel seam under temporal upscaling.
    for(const delta of m.blink){
      const k=delta[0]-i0
      if(k>=0&&k<iris*n)delta[3]-=.0031
      if(k<iris*n||k>=limit)continue
      const row=Math.floor(k/n)-iris
      if(row===0||row===upper)delta[2]+=(row===0?-.00059:.00059)*sin(PI*(k%n)/(n-1))
    }
    for(let k=0;k<limit+highlights;k++){
      const i=i0+k,x=v[3*i]
      const t=(x-v[i0*3])/width
      const f=sin(PI*t)
      // Sink the entire lens, pupil, glint and both lid margins together.
      // This keeps the authored blink sealed even at a grazing angle.
      const inset=kr?.008+.006*f:.016-.008*t+.007*f
      v[3*i+2]-=inset
      if(k<n*iris){
        // A dark limbal rim and radial streaks break the flat yellow
        // reflection while leaving the actual pupil and lids separate.
        const U=2*t-1,V=2*Math.floor(k/n)/(iris-1)-1
        const r2=U*U+V*V
        const grit=sin(17*Math.atan2(V,U))*.095
        const tint=(kr?1.1:.89)+.26*V-.59*smooth(.27,1.13,r2)+grit
        for(let h=0;h<3;h++)m.rgb[3*i+h]*=tint
      }else if(!kr&&k>=limit&&k<limit+54){
        const axis=.054+(t-.5)*.037
        v[3*i+1]=axis+(v[3*i+1]-axis)*(1.02+.41*r.a.eyeShape)
        v[3*i+2]+=.00038
      }
      if(k<n*iris||k>=limit)continue
      const high=k<n*(iris+upper),sign=high?1:-1
      const band=Math.floor(k/n)-iris-(high?0:upper)
      const u=band/((high?upper:lower)-1)
      const fold=u*u*u
      v[3*i]+=fold*side*(2*t-1)*(kr?.011:.009)
      v[3*i+1]+=fold*sign*(kr?.008:.011)*(.28+.72*f)
      v[3*i+2]+=f*.0016*(1-u)-fold*(kr?.014:.04)*(1-f)
    }
  }
}

// Follow the actual triangles under a marking, including the border
// between painted cheeks and new skin. Both sides share the same pattern.
function surface(r,ring,side){
  const {body:m,head}=r,v=m.xyz,n=ring[0].length-1
  function at(i,j){
    if(j<0)return side>0?ring[i][0]+j:ring[i][n]-j
    return ring[i][side>0?j:n-j]
  }
  return (u,w,h,c,g=1,b=m)=>{
    const i=Math.floor(w),j=Math.floor(u)
    let du=u-j,dw=w-i
    const flip=side>0?du>dw:du+dw>1
    let a=at(i,j),d=at(i+1,j+1)
    if(side>0){
      const k=flip?at(i,j+1):at(i+1,j)
      const along=flip?du:dw,down=flip?dw:du
      du=along-down;dw=down
      return point(a,k,d)
    }
    if(flip){a=d;const right=1-du;du=1-dw;dw=right}
    return point(a,at(i,j+1),at(i+1,j))
    function point(a,bx,by){
      const sample=k=>v[3*a+k]*(1-du-dw)+v[3*bx+k]*du+v[3*by+k]*dw
      const x=sample(0),y=sample(1),z=sample(2)
      const s=h/Math.hypot(x,y,z)
      const id=b.vertex(head,x*(1+s),y*(1+s),z*(1+s),c,g)
      if(b===m)pigment(m,id,shade(c,g),x+z*.4,y+z*.21)
    }
  }
}

function kraylor(r,ring,start){
  const {body:m,a}=r
  const skin=color(a.skin),trim=color(a.trim)
  // The painted horn roots only belong to the standing horns.
  for(const [s,i] of [[-1,2646],[1,3089]]){
    for(let k=0;k<7;k++){
      const tip=start+i+8*k+7
      m.xyz[tip*3]*=.88
      m.xyz[tip*3+2]+=.012
      for(let j=0;j<3;j++)m.uv[tip-j][1]=Math.min(1-109/466,m.uv[tip-j][1])
    }
    for(let h=3;h<5;h++){
      const i=start+44*h+(s>0?30:0)
      for(let j=2;j<9;j++){
        const uv=m.uv[i-s*j]
        uv[0]=(416+s*(h===3?49-2.7*j:56-1.5*j))/m.atlas.total
      }
    }
  }
  for(const s of sides){
    const sample=surface(r,ring,s)
    const shell=mix(a.skin,a.hairColor,.2)
    // Three ridges continue from the heavy brow and cheek scutes.
    for(const [row,lift,span,rise] of [[5.42,.007,5.26,-2.41],[9.55,.009,5.1,-2.6],[12.6,.007,4.26,-1.9]]){
      const start=m.xyz.length/3
      for(let j=0;j<=15;j++){
        const t=j/15,k=pow(sin(PI*t),.47+.46*a.weight),u=-2.8+(span+2.8)*t
        const w=row+rise*(.6+.92*a.age)*t*t+.32*sin(t*PI)
        for(const [dv,z,g] of [[-1.19,-.004,.25],[-.66,.69,.42],[-.08,1,.52],[.19,.9,.32],[1.16,-.005,.13]])
          sample(u,w+dv*k,z<0?z:k*z*lift*(.67+.69*a.cheeks)-.001,shell,g*(.91+.08*sin(j*.8)))
      }
      m.strip(start,5,16,false)
    }
    // A row of small labial scales. The edges darken with the age
    // parameter rather than becoming a continuous decorative stripe.
    for(let i=0;i<4;i++){
      const start=m.xyz.length/3
      const u=-12.12+1.32*i,w=16.33-.39*i+.26*sin(7*a.age+2.72*i)
      const size=.64+.22*sin(4.2*i+a.cheeks)
      for(const [k,z,g] of [[1,-.0004,.34],[.84,.001,.45],[.6,.0012,.59],[0,.0012,.52-.15*a.age]]){
        for(let j=0;j<7;j++){
          const t=j*PI*2/7
          sample(u+.51*k*cos(t)*size,w+.42*k*sin(t)*size,z,shell,g)
        }
      }
      m.strip(start,7,4)
    }
    // Small overlapping scales guard the nuchal ridge.
    for(let i=0;i<5;i++){
      const start=m.xyz.length/3,w=5.35+i*2.22
      for(let j=0;j<=6;j++){
        const t=j/6,height=.006*(1-t*.48)
        for(const [k,g,z] of [[-.94,.2,-.004],[-.68,.42,.4],[0,.58,1],[.82,.26,.2],[.95,.17,-.004]])
          sample(6.97-2.3*t,w+.29*t*t+k*sin(PI*t),z<0?z:height*z-.001,skin,g)
      }
      m.strip(start,5,7,false)
    }
  }
  // Carry the single oath stripe up over the crown to a tapered point.
  const startIdx=m.xyz.length/3,sample=surface(r,ring,1)
  for(let i=0;i<=12;i++){
    const w=.15+.83*i
    const half=Math.min(.69,1.46/(1+i))*(1-i/13)
    for(const k of [-1,0,1])sample(7+k*half,w,.0019-.00072*abs(k),trim,.68+.21*(1-abs(k)))
  }
  m.strip(startIdx,3,13,false)
}

function exuari(r,ring){
  const {a,body:m,glow}=r
  const skin=color(a.skin),edge=mix(a.skin,a.hairColor,.15),lamp=color(a.hairColor)
  const count=['bare','crop','swept','long','curled','braid'].indexOf(a.hair)
  for(const s of sides){
    const sample=surface(r,ring,s)
    function spot(u,w,x,y,c,gain,h,b=m){
      const i=b.xyz.length/3
      for(const k of [1,.7,0])for(let j=0;j<6;j++){
        const t=j*PI/3
        sample(u+x*cos(t)*k,w+y*sin(t)*k,h*(1-.68*k*k),c,gain*(1-.32*k),b)
      }
      b.strip(i,6,3)
    }
    // The tympanic membrane sits behind the eye, with a pigmented lip.
    const rim=m.xyz.length/3
    for(const [k,z,g] of [[1.08,-.002,.22],[.94,.003,.29],[.86,.004,.44],[.74,.003,.21],[.55,.0026,.19],[0,.0027,.3]]){
      for(let j=0;j<18;j++){
        const t=j*PI/9
        sample(1.36+k*.72*cos(t),7.48+k*1.71*sin(t),z,skin,g)
      }
    }
    m.strip(rim,18,6)
    for(let j=0;j<5;j++){
      const d=.95-.1*j
      spot(5.77-.38*j,3.33+2.07*j,.47*d,.72*d,skin,.223,.0028)
      spot(4.5-.44*j,3.52+1.82*j,.32*d,.42*d,edge,.18,.0027)
    }
    // Narrow nares sit just above the end of the nasal bridge.
    const vent=m.xyz.length/3
    for(const [k,z,g] of [[1,-.0006,.23],[.86,.0014,.37],[.65,.0016,.49],[.5,.00145,.055],[0,.00125,.024]]){
      for(let j=0;j<9;j++){
        const t=j*2*PI/9,dx=k*cos(t),dy=k*sin(t)
        sample(-18.08+.39*dx,15.93-.38*dx+.38*dy,z,skin,g)
      }
    }
    m.strip(vent,9,5)
    // Artwork has two permanent cheek lights. Add the selected number
    // of satellites and a reflected rim in the same dialled hue.
    const spots=[[-3.18,10.84],[-5.16,11.38],[-6.96,11.82],[-4.2,12.47],[-4.92,13],[-7.82,13],[-6.22,13.97]]
    for(let j=0;j<2+count;j++){
      const [u,w]=spots[j],k=(1-.075*j)*(.81+.29*a.extra)
      spot(u,w,.61*k,.51*k,lamp,.31,.0017)
      spot(u,w,.425*k,.38*k,lamp,.92,.0027,glow)
    }
  }
}

// The deck version has a closed resting jaw. Shape the contact line in
// section, rolling the upper skin into the seam and the lower cushion
// back into the original mandible. The corner width follows each skull.
function lip(r,start){
  const {kr,a,body:m,head}=r,v=m.xyz
  const jaw=start+(kr?851:1291)
  const skin=color(a.skin),vermillion=mix(a.skin,kr?'#be805c':'#c585a5',.29)
  const shadow=mix(a.skin,'#170d15',.91)
  const profile=kr?[
    [11,-4,skin,.34],[7,2,skin,.56],[4.6,3.3,vermillion,.54],
    [2.6,2.6,skin,.36],[1.75,1.5,shadow,.58],[-1.9,1.3,shadow,.63],
    [-3.2,2.4,skin,.33],[-6.4,2.5,vermillion,.48],[-10,2.2,skin,.42],
    [-14,0,skin,.34],[-19,-8,skin,.28]
  ]:[
    [7,-4,skin,.32],[4,1,skin,.49],[2.7,1.5,vermillion,.53],
    [1.8,1,skin,.28],[1.25,.5,shadow,.59],[-.94,.4,shadow,.83],
    [-2.1,1.4,skin,.26],[-3.8,1.6,vermillion,.51],[-6.4,.8,skin,.44],
    [-10,-.5,skin,.41],[-15,-7,skin,.36]
  ]
  const base=v.length/3,span=kr?12:14
  for(let j=-span;j<=span;j++){
    const i=3*(jaw+j),u=j/span,k=1-u**4
    const x=v[i],y=v[i+1],z=v[i+2]
    const bulge=(kr?.58:.47)+.19*a.lips
    // The corners settle into the side of a curved muzzle.
    for(const [h,d,c,g] of profile){
      const X=x+.001*(d+4)*u*k
      const Y=y+.001*(h*bulge*k+(kr?-.58:.33)*cos(1.93*PI*u)*k-(kr?0:1.55)*smooth(.54,1,abs(u)))
      const Z=z+.001*((kr?6.8:4.1)+d*.81)*k-.002*abs(u)**4
      const id=m.vertex(head,X,Y,Z,c)
      pigment(m,id,shade(c,g*(1-.37*abs(u))),x,y)
    }
  }
  m.strip(base,profile.length,2*span+1,false)
}
// Shape the cartilaginous bridge independently of the long nose key.
// Move the middle two rails of each side toward a rounder cross section.
function bridge(m,start){
  const v=m.xyz
  for(let h=7;h<=18;h++){
    const center=3*(start+h*amphibian.step+19)
    const t=smooth(7,13,h)*smooth(19,16,h)
    for(const s of sides){
      const edge=center+3*s*3
      for(let j=1;j<3;j++){
        const p=center+3*j*s
        const u=j===1?.39:.72
        const z=v[edge+2]+Math.sqrt(1-u*u)*(v[center+2]-v[edge+2])
        v[p]+=t*(v[edge]*u-v[p])
        v[p+2]+=t*(z-v[p+2])
      }
    }
  }
}

// Use continuous fields so the skin, markings, lip lining and orbital
// margins remain registered. Distances below are in authored millimetres.
function smooth(a,b,x){
  const k=Math.min(1,Math.max(0,(x-a)/(b-a)))
  return k*k*(3-2*k)
}
function proportion(r,parts){
  const {body:m,a,kr}=r
  const jaw=a.jaw-.5,eye=a.eyeShape-.5,cheek=a.cheeks-.5
  const nose=a.nose-.5,brow=a.brow-.5,crest=a.extra-.5
  const width=(a.sex==='female'?kr?.95:.955:1)+(a.weight-.5)*(kr?.16:.17)
  const hornStart=parts[2]?.start??Infinity,hornEnd=parts.at(-1).start+parts.at(-1).count
  const point=[0,0,0]
  function remap(index,x,y,z){
    const X=abs(x)/width,s=Math.sign(x)
    const front=smooth(15,99,z)
    if(kr){
      // A low hinged jaw and a projecting, tapering upper rostrum.
      const chin=smooth(-83,-151,y),face=smooth(25,-73,y)
      const muzzle=smooth(86,169,z)*smooth(22,-25,y)
      const bridge=smooth(117,175,z)*bell((y+35)/39)
      const noseWidth=bell(X/66)
      const lips=bell((y+90)/34)*front
      const cheekBone=bell((y+14)/41)*smooth(65,144,X)
      const orbit=bell((X-57)/46)*bell((y-23)/39)*smooth(67,111,z)
      const crown=smooth(66,159,y)
      const mandible=Math.max(0,-y-89)
      const chinPad=bell((y+111)/21)*smooth(103,172,z)
      const horn=index>=hornStart&&index<hornEnd
      const socket=parts[1].start
      const nare=(index>=socket+2702&&index<socket+2744)||(index>=socket+3145&&index<socket+3187)
      const tip=horn?smooth(92,160,X+.18*(y-73)):0
      point[0]=x*(1-(.182-.164*jaw)*face-(.055-.047*jaw)*chin+.085*chinPad
        -(.108+.102*nose)*muzzle+(.192*cheek-.082)*cheekBone)
        +s*orbit*(7+9*eye)+s*tip*(10+21*cheek)
      point[1]=y+mandible*(.385-.18*jaw)+muzzle*4+bridge*(5-4*nose)+lips*(10+5*smooth(21,87,X))
        +orbit*((y-22)*(.27+.19*eye)+4+7*brow)
        +crown*(20*crest-19)+tip*(18+47*crest)
      point[2]=z+muzzle*(16+20*nose)+noseWidth*bridge*(14+13*nose)
        -chin*front*(10+5*jaw)+chinPad*(12+4*jaw)-17*crown-tip*(32+46*brow)
      point[2]-=orbit*(3+11*eye)
      if(nare){
        const k=smooth(166,188,z)
        point[1]-=k*(.18*(y+39)-.099*(X-21))
        point[2]+=k*1.2
      }
    }else{
      // Broaden the throat into the jaw hinge. The mouth's outer third
      // falls to the level of the centre instead of curling into a grin.
      const jawBase=Math.max(0,-y-75)
      const chin=smooth(-72,-147,y)
      const mouth=bell((y+73)/37)*smooth(57,108,z)
      const snout=bell(X/27)*bell((y+30)/54)*smooth(112,163,z)
      const bridge=bell(X/37)*smooth(103,147,z)
      const jowl=bell((y+31)/54)
      const cheekBone=bell((y-21)/52)*smooth(86,155,X)
      const orbit=smooth(24,51,X)*smooth(146,111,X)*smooth(-10,25,y)*smooth(138,96,y)*smooth(42,85,z)
      const axis=54+.45*(X-82)
      const eyeSpace=bell((X-82)/54)*bell((y-62)/59)*smooth(24,86,z)
      const top=smooth(86,146,y)
      const boss=bell((X-94)/48)*smooth(58,109,y)
      point[0]=x*(1+(.046+.17*jaw)*jowl+(.067+.041*jaw)*mouth
        -(.094-.085*cheek)*cheekBone+(.25-.42*nose)*bridge)
        +s*orbit*(.045*X+13*brow-4)
      point[1]=y+jawBase*(.444-.15*jaw)
        +mouth*(1.5-(8.32+.6*a.lips)*smooth(2,92,X))
        +snout*(8-8*nose)
        +orbit*((y-axis)*(.11+.072*eye)-(.171+.025*eye-.047*brow)*(X-82))
        +eyeSpace*(4+8*eye)-top*(16-26*crest)+boss*(11+21*brow)
      point[2]=z+mouth*(7+5*jaw)-front*chin*(18-13*jaw)
        -snout*(13-28*nose)+eyeSpace*(5+7*brow)-9*top
    }
    return point
  }
  const start=parts[0].start
  for(const delta of m.blink){
    const i=delta[0]
    if(i<start)continue
    remap(i,1000*(m.xyz[3*i]+delta[1]),1000*(m.xyz[3*i+1]+delta[2]),1000*(m.xyz[3*i+2]+delta[3]))
    for(let j=0;j<3;j++)delta[j+1]=point[j]*.001
  }
  const v=m.xyz
  for(let i=start;i<v.length/3;i++){
    remap(i,1000*v[3*i],1000*v[3*i+1],1000*v[3*i+2])
    for(let j=0;j<3;j++)v[3*i+j]=point[j]*.001
  }
  for(const delta of m.blink){
    const i=delta[0]
    if(i>=start)for(let j=0;j<3;j++)delta[j+1]-=m.xyz[3*i+j]
  }
}

// Duplicate only the painted half of the cut. The throat samples the
// grain swatch, using the actual pigment at the bottom of the face atlas.
// Both halves share positions and normals across the texture boundary.
function jawline(r,start,d){
  const {body:m}=r,{xyz:v}=m
  const {step,ear,edge,jaw,rows,chin}=d
  const first=start+jaw*step+edge
  const free=[],rim=[]
  for(let j=0;j<step;j++){
    const k=(j+ear/2)%step,id=first+k
    const lower=id+step
    if(k<2||k>ear-2){
      // The plate over the Kraylor jaw narrows abruptly in its final
      // horizontal cut. Roll it into the side of the neck before bending.
      if(r.kr){
        const t=bell((v[3*id+2]+.026)/.074)
        v[3*id]*=1+.059*t
        for(let c=0;c<3;c++)m.rgb[3*id+c]*=1+.16*t
      }
      rim.push(id)
      free.push(lower)
    }else{
      for(let a=0;a<3;a++)v[3*lower+a]=v[3*id+a]
      const ink=color('#'+chin[k-2]).multiply(color(0).fromArray(m.rgb,3*id))
      pigment(m,lower,ink,v[3*id],v[3*id+1])
      rim.push(lower)
    }
  }
  for(let i=first+step*2;i<start+rows*step+edge;i++)free.push(i)
  m.smoothSeams=[first,first+step*2]
  r.jaw={rim,free,ear:ear/2}
}

export function saurians(r,parts){
  const d=r.kr?scales:amphibian
  // Keep the closed portrait intact if a new sculpt changes its layout.
  if(parts[0].count!==d.count||parts[1]?.count!==d.count)return
  if(!r.kr)bridge(r.body,parts[0].start)
  const ring=skull(r,parts[0].start,d)
  sockets(r,parts[1].start,d)
  proportion(r,parts)
  if(r.kr)kraylor(r,ring,parts[0].start)
  else exuari(r,ring)
  const roll=r.body.xyz.length/3
  lip(r,parts[0].start)
  jawline(r,parts[0].start,d)
  saurianFace(r,parts,d,roll)
}
