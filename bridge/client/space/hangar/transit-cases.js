import * as T from 'three'
import {pixels,sides} from './assembly.js'
import {caseArt,enamel,marking,docket,fan,tape,catchPlate,plug,linen,optics,lens,caution} from './transit-marks.js'

// seal is the hash of a waybill followed by the box index. Its low bits
// cycle through all four designs in a consignment, even after a seek.
const types=['tools','cold','plants','mail']
export const caseType=lot=>types[lot&3]
const ink=0x1e2934,rubber=0x101821,alloy=0xb0bdbe,steel=0x546271,cream=0xfff1d6
const gold=0xffb832,orange=0xfb7023,red=0xbd3e32,blue=0x1377b0,green=0x408456

// Dimensions in millimetres. Flat normals on the pressed edges are important
// under the moving lights. Printed surfaces share the same draw as the shell.
class Shell {
  positions=[]
  colors=[]
  uv=[]
  indices=[]
  color=new T.Color()
  face(c,points,[u,v,w,h]=enamel,cap=false){
    const i=this.positions.length/3
    this.color.setHex(c)
    for(const [x,y,z] of points){
      this.positions.push(x*.001,y*.001,z*.001)
      this.colors.push(this.color.r,this.color.g,this.color.b)
    }
    u/=1024;v=1-v/1024;w/=1024;h/=1024
    if(cap){
      const xs=points.map(p=>p[0]),zs=points.map(p=>p[2])
      const left=Math.min(...xs),right=Math.max(...xs),back=Math.min(...zs),front=Math.max(...zs)
      for(const [x,,z] of points)this.uv.push(u+w*(x-left)/(right-left),v-h*(z-back)/(front-back))
    }else this.uv.push(u,v-h,u+w,v-h,u+w,v,u,v)
    for(let j=2;j<points.length;j++)this.indices.push(i,i+j-1,i+j)
  }
  box(c,x,y,z,w,h,d,corner=0,bevel=0){
    function ring(dy,inset=0){
      const a=w/2-inset,b=d/2-inset,k=Math.min(corner,a-.5,b-.5)
      const edge=k?[[-a+k,b],[a-k,b],[a,b-k],[a,k-b],[a-k,-b],[k-a,-b],[-a,k-b],[-a,b-k]]:
        [[-a,b],[a,b],[a,-b],[-a,-b]]
      return edge.map(([u,v])=>[x+u,y+dy,z+v])
    }
    const r=h/2,b=bevel
    const rows=b?[ring(-r,b),ring(b-r),ring(r-b),ring(r,b)]:[ring(-r),ring(r)]
    for(let j=1;j<rows.length;j++){
      const lo=rows[j-1],hi=rows[j]
      for(let i=0;i<lo.length;i++){
        const k=(i+1)%lo.length
        this.face(c,[lo[i],lo[k],hi[k],hi[i]])
      }
    }
    this.face(c,rows[0].reverse(),enamel,!!corner)
    this.face(c,rows.at(-1),enamel,!!corner)
  }
  front(art,x,y,z,w,h){
    for(const s of sides)this.face(0xffffff,[
      [(x-w/2)*s,y-h/2,z*s],[(x+w/2)*s,y-h/2,z*s],
      [(x+w/2)*s,y+h/2,z*s],[(x-w/2)*s,y+h/2,z*s]],art)
  }
  top(art,x,y,z,w,d){
    this.face(0xffffff,[[x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2]],art)
  }
  side(art,x,y,z,w,h){
    for(const s of sides)this.face(0xffffff,[
      [x*s,y-h/2,(z+w/2)*s],[x*s,y-h/2,(z-w/2)*s],
      [x*s,y+h/2,(z-w/2)*s],[x*s,y+h/2,(z+w/2)*s]],art)
  }
  geometry(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.positions,3))
    g.setAttribute('color',new T.Float32BufferAttribute(this.colors,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
    g.setIndex(this.indices)
    g.computeVertexNormals()
    return g
  }
}

function grips(y,trim){
  for(const s of sides){
    // A clear finger well behind the vertical grip, centred on handleCase's
    // two hand targets. Nothing projects past the outer face of the grip.
    y.box(ink,224*s,0,0,16,184,74,4)
    y.box(rubber,273*s,0,0,20,104,27,5)
    for(const k of sides){
      y.box(alloy,251*s,73*k,0,64,20,43,6,3)
      y.box(trim,273*s,57.5*k,0,20,11,29,4)
    }
  }
}

function clasps(y,x,h,trim,z=154,tab=34){
  for(const s of sides)for(const k of sides){
    y.box(ink,s*x,h,k*z,41,85,16)
    y.box(alloy,s*x,h,k*(z+8),34,72,8)
    y.box(trim,s*x,h-16,k*(z+13),tab,11,6)
  }
  for(const s of sides)y.front(catchPlate,s*x,h,z+13,33,68)
}

function tools(y){
  // Shock boots and a fold-flat carrying handle on the orange service chest.
  y.box(orange,0,-31,0,448,230,294,20,7)
  y.box(ink,0,-142,0,466,44,319,23,6)
  y.box(ink,0,81,0,452,16,302,18)
  y.box(orange,0,115,0,456,58,309,22,10)
  for(const s of sides){
    y.box(steel,193*s,-5,0,50,290,316,13,7)
    y.box(ink,0,-20,s*149,233,112,12,4)
    for(const k of sides){
      y.box(ink,192*s,133*k,0,66,62,340,16,7)
      y.box(orange,159*s,-53,154*k,13,114,18)
    }
    y.box(steel,75*s,149,48,31,19,24,4)
    y.box(alloy,s*75,153,19,16,16,69,4)
    y.box(orange,130*s,148,0,12,14,204,3)
  }
  y.front(marking(0),0,-20,157,224,101)
  y.box(ink,0,145,0,204,6,90,14)
  y.box(rubber,0,154,0,142,20,39,8,4)
  y.top(docket(0),-67,146,-92,104,72)
  y.side(docket(0),225,6,84,71,49)
  clasps(y,133,76,gold)
  grips(y,gold)
}

function cold(y){
  // Insulated shell, double gasket, condenser fins and a guarded roof fan.
  y.box(blue,0,-131,0,454,66,340,41,10)
  y.box(0xeff8f5,0,-9,0,447,208,305,35,10)
  y.box(ink,0,86,0,452,22,312,31,4)
  y.box(0x49ebf9,0,87,0,455,7,317,32)
  y.box(blue,0,124,0,463,56,307,44,13)
  y.box(0xf2faf9,0,146,0,425,27,283,34,9)
  for(const k of sides){
    y.box(ink,0,-12,k*153,241,121,15,5,3)
    for(const s of sides){
      y.box(steel,s*159,-20,k*153,51,122,12)
      for(let j=-2;j<=2;j++)y.box(alloy,s*159,j*22-20,k*161,49,10,11)
      y.box(blue,223*s,-13,k*81,16,165,30,6,4)
    }
  }
  y.front(marking(1),0,-12,162,226,103)
  y.top(fan,-88,161,0,166,166)
  y.top(docket(1),92,161,0,150,104)
  for(const k of sides)y.box(alloy,-88,160,k*39,175,8,8)
  clasps(y,152,90,0x6af3ff)
  grips(y,0x5fe8ff)
}

function plants(y){
  // A ventilated nursery tote. Leaves sit below the stacking hoops and
  // stay within the same clearance as a closed box on the lift.
  y.box(0x24513d,0,-140,0,463,48,324,15,7)
  y.box(0x18362d,0,-44,0,436,186,287,12)
  for(let i=-1;i<=1;i++)y.box(green,0,i*61-35,0,451,40,305,11,4)
  y.box(green,0,75,0,468,53,330,18,7)
  y.box(ink,0,100,0,417,10,269,17)
  for(const s of sides){
    y.box(gold,0,-24,s*154,233,111,10,4)
    y.box(0x296949,0,118,s*152,448,43,26,8,4)
    for(const k of sides)y.box(0x73a747,s*200,-4,k*147,47,270,46,10,5)
    y.box(cream,s*132,153,0,31,22,330,6,4)
    for(const k of sides)y.box(cream,s*132,126,k*161,29,52,14,5)
  }
  for(const x of [-162,-54,54,162])for(const z of [-82,0,82]){
    y.top(plug,x,106,z,81,81)
    for(let i=0;i<5;i++){
      const a=x+z+i*2.4,c=Math.cos(a),s=Math.sin(a)
      const h=133+8*Math.sin(7*a),r=40-i*4
      const tip=[x+r*c,h,z+r*s]
      for(const k of sides){
        const rib=t=>[x+r*c*t-k*s*13,106+(h-106)*t+7,z+r*s*t+k*c*13]
        y.face(k===1?0x92cb39:0x55912b,[[x,105,z],rib(.36),rib(.75),tip])
      }
    }
  }
  y.front(marking(2),0,-24,161,220,99)
  y.side(docket(2),235,76,83,64,44)
  clasps(y,132,66,gold)
  grips(y,cream)
}

function mail(y){
  // Canvas pannier with red leather gussets, bound edges and postal tape.
  y.box(0x644333,0,-144,0,459,40,318,25,7)
  y.box(0xecc28b,0,-28,0,452,237,304,22,12)
  y.box(0x79292b,0,79,0,459,20,315,30)
  y.box(red,0,112,0,463,63,320,26,14)
  y.box(red,0,142,0,400,29,265,32,10)
  for(const s of sides){
    y.box(ink,s*153,0,0,43,328,326,6,6)
    y.box(red,0,61,s*156,233,38,15,7,4)
    y.box(0x6f3731,s*221,-27,0,19,207,208,7)
    y.box(cream,0,-38,s*154,243,114,10,4)
  }
  y.front(marking(3),0,-38,161,235,106)
  y.front(tape,0,61,165,208,20)
  y.side(docket(3),232,5,71,60,42)
  y.top(tape,0,158,-70,262,36)
  y.top(docket(3),0,158,35,174,120)
  clasps(y,153,51,gold)
  grips(y,red)
}

export function transitCases(){
  const map=typeof document==='undefined'?null:pixels(1024,1024,caseArt)
  const material=new T.MeshPhongMaterial({map,vertexColors:true,shininess:33,
    specular:0x292e32,side:T.DoubleSide})
  return [tools,cold,plants,mail].map((build,i)=>{
    const y=new Shell()
    build(y)
    return {type:types[i],geometry:y.geometry(),material}
  })
}

// Folded linen under tensioned webbing. The corner stiles take the weight
// on the rollers, leaving the centre clear for the usual pair of grips.
function trunk(y){
  const canvas=0xedd2a6,teal=0x117a78,web=0xf4a426
  y.box(canvas,0,-24,0,436,418,506,39,13)
  y.box(ink,0,-254,0,466,58,584,26,9)
  y.box(teal,0,-216,0,474,52,566,25,8)
  y.box(teal,0,187,0,476,69,560,26,7)
  y.box(ink,0,209,0,470,17,564,22)
  for(const s of sides){
    for(const k of sides){
      y.box(teal,s*198,-18,k*259,68,425,66,12)
      y.box(alloy,s*204,233,k*248,64,67,80,10,6)
      y.box(web,s*129,13,k*264,37,529,26)
    }
    y.box(0x386056,0,119*s,0,448,23,516,18)
    y.box(cream,0,-4,s*255,207,92,19)
    y.box(teal,s*212,235,0,44,56,481,9)
    y.box(web,s*129,277,0,39,12,556,4)
  }
  for(let i=-1;i<=1;i++){
    y.box(i?cream:0xc4ded6,0,236,i*160,403,69,161,27,18)
    y.box(i?0xdbc299:0x8fbfbc,0,239,i*160,411,12,162,20)
  }
  y.front(linen,0,-4,266,196,60)
  y.top(linen,0,272,0,204,63)
  y.side(docket(2),220,8,114,102,71)
  clasps(y,129,178,ink,276,31)
  grips(y,web)
}

// The long optical bench rides in an octagonal pressure canister. Turn a
// pressed shell onto its side before computing the common set of normals.
function spar(y){
  const ochre=0xffba24,slate=0x384a5f,signal=0x93eff3
  function sleeve(c,x,w,h,d,corner,bevel){
    const v=y.positions,start=v.length
    y.box(c,0,x,0,h,w,d,corner,bevel)
    for(let i=start;i<v.length;i+=3){
      const u=v[i]
      v[i]=v[i+1]
      v[i+1]=-u
    }
  }
  sleeve(ochre,0,949,336,203,38,8)
  sleeve(ochre,0,403,384,283,54,10)
  for(const s of sides){
    sleeve(slate,s*466,112,399,308,63,15)
    sleeve(ink,s*432,55,432,336,63,8)
    sleeve(ochre,s*471,19,409,317,59,4)
    sleeve(ink,s*521,16,257,201,43,5)
    sleeve(alloy,s*196,40,398,301,52,7)
    y.box(slate,0,170*s,0,842,36,121,14,6)
    y.box(ink,0,-10,s*143,322,116,16,5)
    y.box(steel,0,-118,s*134,259,19,21)
    y.box(steel,s*306,0,0,155,199,219,14)
    for(const k of sides){
      y.box(alloy,s*524,k*102,0,14,14,114)
      // Four grip pockets. Each bar has 42.5 mm of clear space behind it
      // so a porter can pick up the canister from either long side.
      y.box(rubber,s*306,0,k*160,29,114,16,4)
      for(const t of sides){
        y.box(alloy,s*306,t*72,k*134,40,20,68,6)
        y.box(ochre,s*306,t*59.5,k*160,32,5,16)
      }
      y.box(slate,s*306,k*105,0,184,24,261,8)
    }
  }
  y.front(optics,0,-10,153,311,95)
  y.front(caution,0,-118,146,245,17)
  y.front(docket(1),-76,96,143,108,75)
  y.front(lens,74,96,143,77,77)
  y.side(lens,531,0,0,159,159)
  y.top(optics,0,194,0,280,86)
  clasps(y,193,89,signal,149,31)
}

export function largeCases(material){
  return [trunk,spar].map((build,i)=>{
    const y=new Shell()
    build(y)
    return {type:i?'spar':'trunk',geometry:y.geometry(),material}
  })
}
