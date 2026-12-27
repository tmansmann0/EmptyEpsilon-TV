// Orbit Roast and Daybreak share the terminal’s two opaque batches.
// Their old wall tiles now hold lettering, a lit recess and six wraps.
// The shelves, bottles, prep station and illuminated trims are solid.
import { paint, sides, steel, silver, dark, black, ceramic } from './assembly.js'
import { honey, cream, teal, lining } from './terminal-surfaces.js'

const cedar=paint(0x884636),bronze=paint(0xb87845),brass=paint(0xd89d52)
const porcelain=paint(0xf0dfbf),enamel=paint(0x23636b)
const words=[[5,3,102,51],[113,3,112,51],[231,3,212,51]]
const number=k=>[3+28*k,62,26,55]
const credits=[173,68,35,41],back=[447,62,58,55]
const pressure=[5,62,119,58],mat=[139,63,64,56]
const wraps=[
  ['#431c0b','#c26727','#f8e1b9','#a63c20'],['#052926','#157e78','#e4c992','#2a5651'],
  ['#270c19','#832c35','#ffc981','#6d292d'],['#324651','#829194','#fff4cf','#31596d'],
  ['#100e1b','#3d3141','#e2923d','#342634'],['#452617','#93533a','#f7e2be','#297573'],
]
const wrap=i=>[213+(i%3)*76,62,72,55]

export function drawBackbar(c,i,menu){
  const base=i?'#18363b':'#342224',ink=i?'#f7e8c9':'#ffe8ba',stamp=i?'#89e0cf':'#ffbd68'
  const rect=(paint,...dims)=>{c.fillStyle=paint;c.fillRect(...dims)}
  const line=(text,area,color)=>{
    const [x,y,w,h]=area
    c.fillStyle=color
    c.font='bold '+(h*.98)+'px Arial, sans-serif'
    c.textAlign='center'
    c.textBaseline='middle'
    c.fillText(text,x+w/2,y+h*.535,w-(w>42?9:4))
  }
  rect(base,0,0,512,128)
  for(let j=0;j<3;j++){
    line(menu[j],words[j],ink)
    if(!i)for(const k of [j,j+3])line(k+(k<3?3:4),number(k),stamp)
  }
  if(!i)line('CR',credits,ink)
  else {
    // Brew controller and rubber drainage mat share the other tile.
    rect('#081d29',2,59,126,64)
    line('93°',[9,70,44,25],'#beecde')
    line('9.1',[72,70,44,25],'#ffca71')
    line('TEMP',[9,94,44,11],'#edffea')
    line('BAR',[72,94,44,11],'#edffea')
    rect('#48616b',63,71,1,34)
    for(let j=0;j<18;j++)rect(j<14?'#6adfd6':'#284251',12+j*6,108,4,3)
    rect('#55403b',135,59,72,64)
    for(let j=0;j<13;j++)rect('#352526',137,j*5+59,68,1)
    const contact=c.createRadialGradient(171,91,10,171,91,29)
    contact.addColorStop(0,'#0b0811')
    contact.addColorStop(.68,'#110e17bc')
    contact.addColorStop(1,'#16121600')
    rect(contact,...mat)
  }
  // A brushed brass medallion carries the same orbit as the marquee.
  c.strokeStyle=stamp
  c.lineWidth=4
  c.beginPath()
  c.arc(479,29,17,0,Math.PI*2)
  c.moveTo(456,40);c.lineTo(502,18)
  c.stroke()
  const shade=c.createLinearGradient(0,61,0,118)
  ;['#ffe4a2','#bf7644','#6c3c2e','#36232a','#201c26'].forEach((color,n)=>shade.addColorStop(n/4,color))
  rect(shade,444,60,68,60)
  for(const x of [444,499])rect('#28142133',x,61,10,58)
  for(let j=0;j<3;j++){
    const n=i?j+3:j
    const [low,high,paper,mark]=wraps[n]
    const [x,y,w,h]=wrap(n)
    const glass=c.createLinearGradient(x,0,x+w,0)
    ;[low,low,high,low,high,low,low].forEach((color,k)=>glass.addColorStop(k/6,color))
    rect(glass,x-1,y-1,w+2,h+2)
    // Reserve the sharpest part of the wrap for the two facets facing
    // the aisle. Draw the seals independently of the browser's fonts.
    const height=i?28:22,upper=i?14:21
    rect('#ffc77080',x,y+(i?10:17),w,1)
    rect(paper,x+11,y+upper,50,height)
    rect(mark,x+11,y+upper,50,2)
    rect(mark,x+11,y+upper+height-2,50,1)
    rect(mark,x+24,y+upper+height-4,24,1)
    c.save()
    c.translate(x+36,y+upper+(height-2)/2)
    c.scale(2.1,i?1.15:1)
    c.fillStyle=c.strokeStyle=mark
    c.beginPath()
    if(j===0){
      c.arc(0,0,5,0,Math.PI*2)
      c.moveTo(-8,3.4);c.lineTo(8,-3.4)
      c.lineWidth=2
      c.stroke()
    }else if(j===1){
      c.moveTo(0,-7)
      for(const [u,v] of [[1.9,-2],[7,0],[1.9,2],[0,7],[-1.9,2],[-7,0],[-1.9,-2]])c.lineTo(u,v)
      c.fill()
    }else{
      c.moveTo(0,-6);c.lineTo(6.7,5);c.lineTo(-6.7,5);c.closePath()
      c.lineWidth=2.2;c.lineJoin='round'
      c.stroke()
    }
    c.restore()
    rect('#0604116e',x,y+h-5,w,5)
    rect('#c68b52',x,y,w,6)
    rect('#efbf70',x,y+1,w,3)
    rect('#25171f8c',x,y+6,w,1)
    for(const u of [7,9,62])rect('#ffffe964',x+u,y,1,h-5)
    rect('#fff1ceac',x+9,y+(i?10:17),13,1)
    rect('#fff8d98c',x+9,y+(i?12:17),1,8)
  }
}

function face(art,id,area,x,y,z,w,h){
  art.patch(id,area,sides.map(v=>sides.map(u=>[x+u*w/2,y+v*h/2,z])))
}

const wrapColumns=[0,2,6,13,36,59,66,70,72].map(u=>u/72)
// The back seam is hidden against the wall. One continuous UV strip
// follows the base, shoulder and neck, including the label and seal.
function vessel(y,art,x,h,z,type,height,radius,angle,close){
  const jar=type>=3
  // Below two pixels across, keep the same label and shoulder in a
  // shallow chevron. At that size even the caps occupy a single pixel.
  const profile=close?
    jar?[[0,1],[.76,1],[.87,.89],[.89,.98],[1,.98]]:
        [[0,1],[.6,1],[.73,.4],[.89,.38],[.9,.48],[1,.48]]:
    jar?[[0,1],[1,1]]:[[0,1],[.6,1],[1,.46]]
  const rows=profile.map(([v,r])=>Array.from({length:close?9:3},(_,k)=>{
    const a=(close?(k-4)*Math.PI/4:(k-1)*Math.PI/2)+angle
    return [x+radius*r*Math.sin(a),h+height*v,z+radius*r*Math.cos(a)]
  }))
  const area=wrap(type)
  if(!close){area[0]+=4;area[2]=64}
  const heights=profile.map(([v])=>v===.6?.69:v===.76?.81:v)
  art.patch(jar?28:24,area,rows,heights,close?wrapColumns:null)
  if(!close)return
  const top=rows.at(-1)
  y.skin(brass,[top.slice(0,4),top.slice(4,8).reverse()])
}

function pad(art,x,h,z,w,d){
  art.patch(28,mat,sides.map(v=>sides.map(u=>[x+u*w/2,h,z-v*d/2])))
}

function carafe(y,x,h,z,colour,close){
  if(!close)return y.rod(colour,[x,h,z],[x,h+.253,z],.103,.09,4)
  y.rod(dark,[x,h,z],[x,h+.033,z],.097,.105,8)
  y.rod(colour,[x,h+.033,z],[x,h+.229,z],.105,.085,8)
  y.rod(brass,[x,h+.229,z],[x,h+.253,z],.09,.09,8,true)
  y.rod(black,[x,h+.254,z],[x,h+.288,z],.033,.041,6,true)
  y.rod(colour,[x-.063,h+.101,z],[x-.158,h+.23,z],.051,.019,5,true)
  y.rod(dark,[x+.056,h+.2,z],[x+.156,h+.2,z],.019,.019,5)
  y.rod(dark,[x+.15,h+.2,z],[x+.157,h+.057,z],.019,.018,5,true)
  y.rod(dark,[x+.157,h+.057,z],[x+.074,h+.057,z],.018,.019,5)
}

function cups(y,x,h,z,count,close){
  if(!close)return y.rod(ceramic,[x,h,z],[x,h+.19+count*.033,z],.072,.091,4)
  y.rod(ceramic,[x,h,z],[x,h+.184,z],.067,.085,7)
  y.rod(cedar,[x,h+.032,z],[x,h+.128,z],.072,.082,7)
  for(let j=0;j<count;j++){
    const t=h+.184+j*.033
    y.rod(j===0?ceramic:porcelain,[x,t,z],[x,t+.032,z],.081,.091,7)
  }
  const t=h+.184+count*.033
  y.rod(steel,[x,t,z],[x,t+.009,z],.092,.092,7,true)
}

function rack(y,art,id,x,w,stock,props){
  y.box(cedar,x,1.844,-8.795,w,2.01,.09,'flr')
  for(const side of sides)y.box(bronze,x+side*(w/2-.045),1.873,-8.523,.09,1.913,.484,'flr')
  for(let row=0;row<3;row++){
    // The top of each shelf is .525 m above its base plus half the
    // thickness of the .075 m slab. Stock sits directly on that plane.
    const h=1.015+.5625*row
    face(art,id,back,x,h+.267,-8.744,w-.16,.54)
    y.box(dark,x,h+.525,-8.506,w,.075,.492,'flrtd')
    y.face(brass,x,h+.549,-8.254,w-.06,.017)
    y.floor(cream,x,h+.485,-8.452,w-.23,.039)
    const bottles=row>0
    const n=Math.floor((w-.22)/(bottles?.27:.38))
    const pitch=(w-.24)/n
    for(let j=0;j<n;j++){
      const key=(j*11+row*7+stock*17)%23
      const slot=x+(j-(n-1)*.5)*pitch,u=slot+.016*Math.cos(key)
      const z=-8.505+.042*Math.sin(key)
      pad(art,slot,h+.0005,-8.505,pitch,.432)
      if(row===0 && stock && (j===1||j===2)){
        props.push(close=>carafe(y,u,h,z,j===1?enamel:porcelain,close))
        continue
      }
      if(row===0 && !stock && j<2){
        props.push(close=>cups(y,u-.093,h,z,j===0?7:3,close))
        props.push(close=>cups(y,u+.093,h,z+.023,j===0?5:6,close))
        continue
      }
      if(row===2 && j===Math.floor(n*.68))continue
      const tall=bottles&&key%6!==0&&!(row===2&&j<2&&!stock)
      const r=tall?.071+.011*(key%3):.106+.009*(key%2)
      const type=(tall?0:3)+(row+stock+Math.floor(j/2))%3
      const height=tall?.337+.032*(key%4):.218+.041*(key%5)
      props.push(close=>vessel(y,art,u,h,z,type,height,r,.31*Math.cos(key),close))
    }
    // Retaining bar, inset behind the shelf lip in front of the stock.
    y.bar(bronze,x,h+.081,-8.295,w-.15,.022)
  }
}

function menu(y,art,id,x){
  y.box(black,x,2.15,-8.52,2.422,1.36,.29,'flrtd')
  y.box(bronze,x,2.15,-8.373,2.348,1.287,.082,'flrtd')
  y.box(dark,x,2.15,-8.331,2.277,1.223,.053,'flrtd')
  face(art,id,[5,56,88,2],x,2.15,-8.3,2.204,1.15)
  const widths=id===24?[.569,.693,1.23]:[.89,.69,.814]
  for(let k=0;k<3;k++){
    const h=2.417-.288*k,w=widths[k]
    face(art,id,words[k],x-.937+w/2,h,-8.296,w,.259)
    face(art,24,number(k+(id===24?0:3)),x+.637,h,-8.296,.167,.244)
    face(art,24,credits,x+.869,h-.008,-8.296,.201,.154)
    if(k<2)y.face(cedar,x,h-.144,-8.29,1.94,.009)
  }
  y.face(brass,x+.46,2.15,-8.296,.009,.927)
}

function station(y,art,x,props){
  // Display for the local water circuit and a separate power head.
  y.box(black,x-.735,1.239,-8.436,.523,.452,.326,'flrt')
  y.box(dark,x-.735,1.034,-8.378,.58,.037,.477,'flrt')
  face(art,28,pressure,x-.735,1.242,-8.269,.454,.228)
  y.box(silver,x-.735,1.061,-8.239,.546,.067,.176,'flrt')
  for(let i=0;i<4;i++)y.face(i===0?teal:lining,x-.914+i*.114,1.068,-8.147,.075,.025)
  y.box(enamel,x+.734,1.229,-8.441,.502,.428,.354,'flrt')
  y.box(dark,x+.734,1.034,-8.408,.58,.037,.456,'flrt')
  y.box(porcelain,x+.734,1.412,-8.397,.573,.096,.446,'flrt')
  y.face('inlet',x+.734,1.177,-8.257,.389,.14)
  y.face(honey,x+.71,1.324,-8.257,.196,.025)
  for(const s of sides){
    const u=x+s*.154
    pad(art,u,1.016,-8.285,.308,.338)
    props.push(close=>cups(y,u,1.017,-8.285,s===1?3:1,close))
  }
}

export function backbar(y,art,x,i,dir){
  const id=24+i,m=x+.505*dir,props=[]
  y.box(cedar,x,2.095,-9.46,7.422,4.19,1.373,'flr')
  // The cabinetry returns into the shop, clear of the adjoining door.
  for(const s of sides){
    const end=x+3.758*s
    y.box(enamel,end,2.095,-8.979,.222,4.19,2.099,'flr')
    y.box(bronze,end,1.57,-7.91,.183,3.14,.052,'flrt')
    y.face(dark,end,2.012,-7.878,.103,1.973)
    y.face(honey,end,2.012,-7.874,.034,1.87)
    y.box(dark,end,.43,-7.869,.222,.86,.087,'flrt')
    // Carry the two end panels forward to the counter. The staff door
    // opens into the passage beside the shop, clear of the guest lift.
    const side=end-.074*s
    y.side(enamel,side,2.096,-6.77,4.192,2.35)
    y.side(cedar,side-.01*s,.54,-6.77,1.08,2.35)
    y.side(brass,side-.016*s,1.08,-6.77,.044,2.35)
    y.side(s*x>0?'doors':'ribs',side-.023*s,1.19,-6.792,2.38,1.72)
    y.side(bronze,side-.028*s,2.468,-6.792,.165,1.78)
    y.side(honey,side-.033*s,2.466,-6.792,.038,1.421)
    y.face(bronze,side,1.49,-5.59,.092,2.98)
  }
  y.box(dark,x,.5,-8.544,7.357,1,.925,'flr')
  for(let k=-3;k<=3;k++){
    y.box(k===0?enamel:cedar,x+k*1.021,.499,-8.075,.993,.797,.043,'flrt')
    y.box(brass,x+k*1.021,.76,-8.024,.405,.038,.07,'flt')
  }
  y.box(porcelain,x,.958,-8.395,7.467,.114,.846,'flrt')
  y.face(bronze,x,.933,-7.968,7.462,.042)
  for(const s of sides){
    const edge=x+3.676*s,inner=m+1.211*s
    rack(y,art,id,(edge+inner)/2,Math.abs(edge-inner),s===dir?0:1,props)
  }
  menu(y,art,id,m)
  station(y,art,m,props)
  y.box(enamel,x,2.976,-8.511,7.508,.355,.686,'flrtd','ribs')
  y.bar(brass,x,2.853,-8.154,7.462,.045)
  for(const s of sides)y.face(honey,x+s*2.14,2.99,-8.156,2.366,.023)
  face(art,id,[454,4,50,50],m,2.983,-8.149,.29,.29)
  return {x,stock(close){for(const make of props)make(close)}}
}
