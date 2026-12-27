import * as T from 'three'
import { pixels } from './assembly.js'
import { drawBackbar } from './terminal-backbar.js'

// All the shopfronts, room interiors, lift signs and flight strips occupy
// one atlas across the whole port. The faces are baked into a single draw.
const shops=[
  ['Orbit Roast','C O F F E E   /   2 4 H','#532518','#ffd399','DRIP   /   MOKA   /   COLD BREW'],
  ['MOON BOWL','H O T   N O O D L E S','#dd4d30','#fff2ca','GINGER   /   SHOYU   /   MISO'],
  ['PARCEL 9','F R E I G H T   A G E N T','#16334b','#ffbe41','LOCAL   /   BONDED   /   SECURE'],
  ['JET RADIO','S A L E S   +   R E P A I R','#0b383a','#73efc8','PARTS   /   RENTALS   /   COMMS'],
  ['Daybreak','T E A   &   P A T I S S E R I E','#f8d5ac','#8b3138','BUTTER   /   PLUM   /   PECAN'],
  ['RED GIANT','G R I L L   /   2 4 H','#601c27','#ffbd81','PEPPER   /   MAPLE   /   SMOKE'],
  ['TRANSIT','T I C K E T   O F F I C E','#085574','#cfedff','STANDBY   /   GROUP   /   FIRST'],
  ['STAR TOOLS','H A R D W A R E','#f6b545','#292535','EVA   /   RIGGING   /   SEALS'],
]

function drawAtlas(c) {
  let n=87
  const rand=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
  const rect=(color,...bounds)=>{ c.fillStyle=color; c.fillRect(...bounds) }
  const dot=(color,x,y,r,from=0,to=2*Math.PI)=>{
    c.fillStyle=color
    c.beginPath()
    c.arc(x,y,r,from,to)
    c.fill()
  }
  const line=(color,width,...p)=>{
    c.strokeStyle=color
    c.lineWidth=width
    c.beginPath()
    c.moveTo(p[0],p[1])
    for(let j=2;j<p.length;j+=2)c.lineTo(p[j],p[j+1])
    c.stroke()
  }
  const type=(color,text,x,y,size,width,font='Arial, sans-serif')=>{
    c.fillStyle=color
    c.font='bold '+size+'px '+font
    c.textAlign='center'
    c.fillText(text,x,y,width)
  }
  const gradient=(from,to)=>{
    const fill=c.createLinearGradient(0,0,0,128)
    fill.addColorStop(0,from)
    fill.addColorStop(1,to)
    return fill
  }
  function storefront(i) {
    const [name,sub,bg,accent]=shops[i]
    rect(bg,0,0,512,128)
    rect(accent,12,12,488,2)
    rect(accent,12,114,488,2)
    type(accent,name,290,75,62,368,i%4?'Arial':'Georgia, serif')
    type(accent,sub,290,101,17,358)
    c.save()
    c.translate(24,0)
    c.scale(.619,1)
    dot(accent,66,64,41)
    if(i%4===0) {
      dot(bg,66,64,24)
      line(accent,6,37,78,96,50)
      line(bg,5,27,83,45,75)
      line(bg,5,91,53,101,48)
      dot(bg,84,38,5)
    } else if(i%4===1) {
      dot(bg,66,65,28,0,Math.PI)
      for(const x of [49,62,75])line(bg,4,x,59,x+4,52,x,45,x+5,37)
    } else if(i%4===2) {
      line(bg,6,39,64,93,64,76,45)
      line(bg,6,93,64,76,84)
      line(bg,5,46,52,62,52)
      line(bg,5,46,76,62,76)
    } else {
      for(let j=0;j<8;j++)line(bg,7,66,64,66+29*Math.cos(j*.785),64+29*Math.sin(j*.785))
      dot(bg,66,64,20)
      dot(accent,66,64,9)
    }
    c.restore()
    for(let j=0;j<500;j++)rect(j%2?'#ffebcd18':'#080e1627',rand()*512,rand()*128,rand()*6,rand()*1.3)
  }
  function stock(i) {
    const [,,bg,accent,menu]=shops[i],food=i%4<2
    if(i%4===0)return drawBackbar(c,i,menu.split('   /   '))
    rect(gradient(food?'#e8ab69':'#84abb6',food?'#703630':'#243745'),0,0,512,128)
    for(const x of [0,366]) {
      for(let j=0;j<3;j++) {
        const y=37+j*38
        rect('#443441',x,y,146,7)
        rect('#f2d49a',x,y,146,1.5)
        for(let k=0;k<(food?9:5);k++) {
          const h=13+rand()*17,u=x+4+k*(food?16:28)
          const shade=['#302835','#ce7540','#595c5c','#a83b2b'][Math.floor(rand()*4)]
          if(!food) {
            rect(shade,u,y-h,25,h)
            rect('#253541',u+3,y-h+2,19,h-5)
            rect('#a2cadb',u+6,y-h+5,13,3)
            rect(rand()<.58?'#7ddca6':'#ffab52',u+18,y-6,3,2)
          } else {
            dot(shade,u+7,y-7,7,0,Math.PI)
            for(let a=9;a<h;a+=5)rect('#ffdb9e',u,y-a,15,2)
          }
        }
      }
    }
    rect(bg,149,12,214,72)
    const categories=menu.split('   /   ')
    for(let k=0;k<3;k++) {
      type(accent,categories[k],209,40+k*18,15,99,'monospace')
      type(accent,'·····  '+((i+k)%7+3)+' CR',305,40+k*18,14,81,'monospace')
    }
    for(const x of [166,315]) {
      rect('#2d2f39',x,89,32,25)
      rect('#6bdaca',x+3,92,26,10)
    }
    rect('#222634',148,114,218,14)
  }
  function cabin(i) {
    const warm=i%3!==0,lit=i!==18
    rect(gradient(warm?'#ffce83':lit?'#adccd4':'#314352',warm?'#9d4d39':'#27364d'),0,0,512,128)
    for(const x of [71,381]) {
      rect('#3b2933',x,26,54,47)
      rect(warm?'#d1684e':'#22384a',x+3,29,48,41)
      dot(warm?'#ffbe68':'#5eaeac',x+22,45,10)
      rect('#412f38',x+3,56,48,14)
    }
    for(const x of [137,316]) {
      rect('#372c36',x,0,2,49)
      dot(warm?'#fff0b7':'#a3c9d6',x,48,14,Math.PI,Math.PI*2)
    }
    rect('#442d38',162,72,135,48)
    for(const x of [168,231])rect('#b48e7d',x,83,60,31)
    rect('#37252d',134,110,186,18)
    rect('#272532',352,89,107,39)
    rect('#e8b77f',351,88,108,3)
    if(i%2) {
      for(let j=0;j<17;j++) {
        const p=Math.sin(j*2.3)*37
        line('#2d4942',6,334,111,334+p,45+rand()*45)
        dot('#34544a',334+p,63+rand()*22,9)
      }
      rect('#53363b',314,91,37,33)
    }
    for(const x of [0,512]) {
      const w=38+rand()*(lit?76:199)
      for(let j=0;j<w;j+=7)rect(j%2?'#182934':'#263947',x===0?j:505-j,0,7,128)
    }
    line('#fff7d91f',23,193,-5,133,133)
    line('#fff7d912',47,235,-5,175,133)
    // Window reveals and centre mullion also serve the rear elevation.
    rect('#111e2b',0,0,512,7)
    rect('#121d28',250,0,12,128)
    rect('#617785',251,0,2,128)
    rect('#36261a77',0,119,512,5)
    rect('#e3c98e',0,124,512,2)
  }
  function instruments(i) {
    const blue=i%2?'#81c6f8':'#8de5c8'
    rect(gradient('#184152','#122533'),0,0,512,128)
    for(let x=0;x<512;x+=16)rect('#b8e9f818',x,0,1,128)
    for(let y=0;y<128;y+=16)rect('#b8e9f818',0,y,512,1)
    if(i===21) {
      // A navigation chart. A large two-colour globe, labelled orbits,
      // constellation lines and tracked objects at three different ranges.
      for(let j=0;j<191;j++)dot('#afcce3',rand()*512,rand()*128,.3+rand()*.57)
      dot('#487ca1',241,108,88)
      dot('#203953',274,116,89)
      for(let j=0;j<3;j++) {
        c.strokeStyle=j===2?'#ffb061':'#78b9d3'
        c.lineWidth=1.4
        c.beginPath()
        c.ellipse(248,91,135+49*j,26+9*j,-.23,0,2*Math.PI)
        c.stroke()
      }
      for(const [x,y] of [[83,80],[158,76],[363,26],[437,74]]) {
        dot('#fff4c0',x,y,4)
        line(blue,1,x,y,x+8,y-8,x+43,y-8)
      }
      type(blue,'NEAR  ORBIT',91,29,17,139,'monospace')
      return
    }
    if(i===23) {
      for(let j=0;j<55;j++) {
        const h=5+rand()*58
        rect('#52718c',12+j*9,112-h,6,h)
      }
      for(let j=0;j<2;j++)for(let x=7;x<508;x+=6) {
        const sample=u=>55+Math.cos((u+62*j)/52)*18+Math.sin(u*.067)*8+rand()*5
        line(j?'#e89750':blue,2,x,sample(x),x+7,sample(x+6))
      }
      type(blue,'LOCAL   /   APPROACH',110,23,16,193,'monospace')
      return
    }
    for(const x of [72,434]) {
      for(const r of [14,28,46]) {
        c.strokeStyle=blue
        c.lineWidth=1
        c.beginPath()
        c.arc(x,64,r,0,2*Math.PI)
        c.stroke()
      }
      for(let j=0;j<10;j++)dot(j%3?blue:'#ffbd61',x-33+rand()*66,29+rand()*69,2.3)
      line(blue,2,x,64,x+31,30)
    }
    rect('#0d202e',140,0,230,128)
    for(let j=0;j<6;j++) {
      const y=19+j*18
      type(j===i%6?'#ffb563':blue,'FT '+(i*13+j*3)+'   '+['AURORA','HORIZON','WINDWARD','ZENITH','CORAL','PORTSIDE'][(i+j)%6],219,y,14,142,'monospace')
      rect(j===i%6?'#ee9656':blue,313,y-8,10+34*rand(),5)
    }
  }
  function wayfinding(i) {
    const hotel=i===8
    const caption=['TIDELINE','FLIGHT CONTROL','ARRIVALS   ↗','TICKETS   ↙','↑  LIFT  ↓','SKY LOUNGE'][i-8]
    const ink=hotel?'#fff0bf':'#d6faff'
    rect(hotel?'#173a40':'#122639',0,0,512,128)
    type(ink,caption,256,i<10?82:85,i===8?82:66,472,hotel?'Georgia':'Arial')
    if(i<10)type(hotel?'#eec178':'#73d6e3',hotel?'H   O   T   E   L':'O R B I T A L    /    O P S',256,111,23,225)
    for(const x of [74,438])rect(hotel?'#eec178':'#69e2f4',x-43,101,86,3)
  }
  for(let i=0;i<32;i++) {
    c.save()
    c.translate(i%4*512,Math.floor(i/4)*128)
    c.beginPath()
    c.rect(0,0,512,128)
    c.clip()
    if(i<8)storefront(i)
    else if(i<14)wayfinding(i)
    else if(i<20)cabin(i)
    else if(i<24)instruments(i)
    else stock(i-24)
    if(i===24||i===28){c.restore();continue}
    // A narrow inset frame catches the edge of the lettering panels.
    rect('#070e19a8',0,0,512,4)
    rect('#f9ebc259',0,4,512,1)
    rect('#101c2959',0,121,512,3)
    rect('#eefbff4b',0,124,512,1)
    if(i>=14) {
      const shade=c.createLinearGradient(0,0,512,0)
      shade.addColorStop(0,'#08142199')
      shade.addColorStop(.11,'#17243300')
      shade.addColorStop(.89,'#17243300')
      shade.addColorStop(1,'#08142199')
      rect(shade,0,0,512,128)
    }
    c.restore()
  }
}

// A fixed reflection with two slanting highlights and a rubber perimeter
// seal takes a single transparent quad per pane, including the raked bridge.
function reflectionMap(){
  const n=96,data=new Uint8Array(n*n*4)
  const smooth=T.MathUtils.smoothstep
  for(let y=0;y<n;y++)for(let x=0;x<n;x++) {
    const u=(x+.5)/n,v=(y+.5)/n,i=4*(x+y*n)
    const a=u-.19*v
    const streak=(1-smooth(Math.abs(a-.194),.042,.069))+.7*(1-smooth(Math.abs(a-.304),.012,.021))
    const rim=1-smooth(Math.min(u,v,1-u,1-v),.008,.023)
    const shine=v*.72*streak
    data[i]=32+shine*130
    data[i+1]=80+shine*116
    data[i+2]=102+shine*108
    data[i+3]=Math.round(15+79*v+38*shine+81*rim)
  }
  const map=new T.DataTexture(data,n,n)
  map.name='Concourse • glass'
  map.generateMipmaps=true
  map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter
  map.needsUpdate=true
  return map
}

let atlas,reflection,users=0
export function terminalArt() {
  const pos=[],uv=[],indices=[]
  const panes=[],glassUV=[],triangles=[]
  function glaze(x,y,z,w,h,slope=0,flare=0) {
    const first=panes.length/3
    for(const v of [-1,1])for(const u of [-1,1]) {
      panes.push((x+u*w/2)*(1+v*flare),y+v*h/2,z+v*slope/2)
      glassUV.push((u+1)/2,(v+1)/2)
    }
    triangles.push(first,first+1,first+2,first+1,first+3,first+2)
  }
  function glass() {
    reflection??=reflectionMap()
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(panes,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(glassUV,2))
    g.setIndex(triangles)
    const mesh=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide,map:reflection,depthWrite:false,
      transparent:true,forceSinglePass:true}))
    mesh.name='Terminal · glazing'
    mesh.renderOrder=2
    return mesh
  }
  // The headless scene graph can be built and raycast without a canvas.
  if(!atlas && typeof document!=='undefined') {
    atlas=pixels(2048,1024,drawAtlas)
    atlas.userData.local=false
  }
  users++
  function add(i,x,y,z,w,h,lean=0) {
    const first=pos.length/3
    for(const v of [-1,1])for(const u of [-1,1]) {
      pos.push(x+u*w/2,y+v*h/2,z+v*lean/2)
      uv.push((i%4+.5+.493*u)/4,1-(Math.floor(i/4)+.5-.477*v)/8)
    }
    indices.push(first,first+1,first+2,first+1,first+3,first+2)
  }
  // A cut from the sign sheet can also wrap a bottle or sit in a
  // recessed display. Rows run from bottom to top, left to right.
  function patch(i,[u,v,w,h],rows,heights,columns) {
    const n=rows[0].length
    for(let j=0;j<rows.length;j++)for(let k=0;k<n;k++){
      const p=pos.length/3
      pos.push(...rows[j][k])
      const t=heights?heights[j]:j/(rows.length-1)
      uv.push((i%4*512+u+w*(columns?columns[k]:k/(n-1)))/2048,1-(Math.floor(i/4)*128+v+h*(1-t))/1024)
      if(j&&k)indices.push(p-n-1,p-n,p-1,p-n,p,p-1)
    }
  }
  function build() {
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setIndex(indices)
    // Preserve lettering on its backing plate at the far end of the hall.
    const mesh=new T.Mesh(g,new T.MeshBasicMaterial({map:atlas??null,toneMapped:false,side:T.DoubleSide,
      polygonOffset:true,polygonOffsetUnits:-2}))
    mesh.name='Terminal · displays and interiors'
    return mesh
  }
  function release() {
    if(--users===0) {
      atlas?.dispose()
      atlas=undefined
      reflection?.dispose()
      reflection=undefined
    }
  }
  return {add,patch,indices,build,glaze,glass,release}
}
