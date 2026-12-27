import * as T from 'three'
import { Assembly, paint, glow, mint, ice, white, red, gold, sides, silver, steel, black, dark } from './assembly.js'

// Shared trim sheet for the street furniture, pressure plant and terminal.
// One UV set addresses paint, instrument light and recessed metalwork.
// Keep the pilot's view independent of image loading and network timing.
export const cream=glow(0xffdd9f,1.26)
export const honey=glow(0xffc178,1.51),teal=glow(0x5acecd,.86)
export const shadow=glow(0x14222d,.9),alloy=glow(0x7e97a1,.88),lining=glow(0xdb8856,.813)
const lights=[gold,red,mint,ice,white,cream,honey,teal,shadow,alloy,lining]
const neutral=paint(0xffffff),unlit=paint(0)
const size=1024
const panels={
  plate:[0,0,256,256], run:[256,0,512,128], edge:[256,128,512,64], pipe:[256,192,512,64],
  jacket:[768,0,256,256], pavers:[0,256,512,256], vending:[512,256,128,256],
  checkin:[640,256,128,256], meter:[768,256,128,256], lights:[896,256,128,96], soil:[896,352,128,32], frond:[896,384,128,128],
  bridge:[0,512,256,256], doors:[256,512,256,256],
  scope:[512,512,256,128], plot:[512,640,256,128],
  inlet:[768,512,256,128], port:[768,640,256,128],
  radar:[0,768,512,64], tread:[0,832,512,64], flow:[0,896,512,128],
  wood:[512,768,256,128], ribs:[512,896,256,128], landing:[768,768,128,256], shaft:[896,768,128,256],
}

// Insets are painted together with their height and surrounding shadow.
// Lamps carry their actual linear intensity in a small row of swatches.
function makeMaps(){
  const maps=['map','bumpMap','emissiveMap'].map(key=>{
    const canvas=document.createElement('canvas')
    canvas.height=canvas.width=size
    const map=new T.CanvasTexture(canvas)
    if(key!=='bumpMap')map.colorSpace=T.SRGBColorSpace
    map.name='Concourse • '+key
    map.anisotropy=4
    return map
  })
  const [ink,heights,light]=maps.map(m=>m.image.getContext('2d'))
  let seed=17291
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  function rect(color,x,y,w,h,c=ink){
    c.fillStyle=color
    c.fillRect(x,y,w,h)
  }
  function gradient(colors,x,y,w,h,horizontal=false) {
    const g=ink.createLinearGradient(x,y,horizontal?x+w:x,horizontal?y:y+h)
    colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c))
    rect(g,x,y,w,h)
  }
  function glow(color,x,y,w,h) {
    rect('#183044',x,y,w,h)
    rect(color,x,y,w,h,light)
  }
  function line(color,width,x,y,u,v,c=ink){
    c.lineWidth=width
    c.strokeStyle=color
    c.beginPath()
    c.moveTo(x,y)
    c.lineTo(u,v)
    c.stroke()
  }
  function circle(color,x,y,r,c=ink){
    c.fillStyle=color
    c.beginPath()
    c.arc(x,y,r,0,Math.PI*2)
    c.fill()
  }
  function recess(x,y,w,h,color='#101b26') {
    rect('#0006',x-2,y-2,w+4,h+4)
    rect('#f2fbff77',x-1,y-1,w+2,h+2)
    rect('#111822',x,y,w,h)
    rect(color,x+2,y+3,w-4,h-5)
    rect('#353535',x,y,w,h,heights)
    rect('#a2a2a2',x-1,y+h,w+2,1,heights)
  }
  function studs(x,y,w,h) {
    for(const a of [x,x+w])for(const b of [y,y+h]){
      circle('#ecfaffaa',a,b+1,2.45)
      circle('#263442',a,b,2.2)
      circle('#aeb7bd',a,b,1.31)
      circle('#383838',a,b,1.7,heights)
    }
  }
  function slats(x,y,w,n,step){
    recess(x,y,w,step*n+5)
    for(let j=0;j<n;j++){
      rect('#3c4d60',x+3,y+3+j*step,w-6,step*.46)
      rect('#8da5b2',x+3,y+4+j*step,w-6,1.5)
      rect('#8a8a8a',x+3,y+3+j*step,w-6,step*.45,heights)
    }
  }
  function seam(x,y,w,h) {
    rect('#18263966',x-1,y-1,w+2,h+2)
    rect('#222736',x,y,w,h)
    rect('#edfaffb0',x+(h>w?1:0),y+(h>w?0:1),w,h)
    rect('#353535',x,y,w,h,heights)
  }
  function sheen(x,y,w,h) {
    rect('#efffff28',x,y,w,h*.068)
    for(const [u,d] of [[.45,.074],[.54,.019],[.91,.03]])
      line('#e7ffff19',w*d,x+u*w,y,x+(u-.24)*w,y+h)
  }
  function tile(name,fn){
    const [x,y,w,h]=panels[name]
    for(const c of [ink,heights,light]){
      c.save()
      c.translate(x,y)
      c.beginPath()
      c.rect(0,0,w,h)
      c.clip()
    }
    fn(w,h)
    for(const c of [ink,heights,light])c.restore()
  }
  const cyan='#56bec2',warm='#f9b467',frost='#88bde1'
  rect('#232e3b',0,0,size,size)
  rect('#888',0,0,size,size,heights)
  rect('#000',0,0,size,size,light)
  tile('lights',()=>{
    for(const [i,c] of lights.entries())
      rect('#'+new T.Color(...c.rgb).multiplyScalar(1/3).getHexString(),i%4*32,Math.floor(i/4)*32,32,32,light)
  })
  tile('soil',(w,h)=>{
    rect('#ce9957',0,0,w,h)
    recess(5,5,w-10,h-10,'#2a231c')
    for(let i=0;i<190;i++)rect(i%3?'#68543c':'#344d36',9+random()*109,9+random()*13,1.7,1.4)
  })
  tile('frond',(w,h)=>{
    gradient(['#37605a','#5b9761','#8eba60','#99d386'],0,0,w,h)
    for(let i=-5;i<14;i++){
      const y=i*10
      line('#bed97377',2,0,y,128,y+17)
      line('#214f4629',2,y,128,y+17,0)
    }
    line('#cce1839c',3,0,128,128,0)
  })
  for(const name of ['plate','run','edge','pipe'])tile(name,(w,h)=>{
    gradient(['#7f8081','#d6d8d6','#fffefa','#eaece7','#d2d6d6','#9b9fa6'],0,0,w,h)
    rect('#ffffffbe',0,4,w,2)
    rect('#26384d66',0,h-7,w,3)
    const n=name==='edge'?6:name==='run'?4:2
    for(let i=0;i<n;i++){
      const x=Math.round(i*w/n),d=Math.round((i+1)*w/n)-x
      rect(['#1528360a','#fff1c914','#1628330f','#f7f3df0c'][i%4],x,0,d,h)
      seam(x,0,1,h)
      studs(x+9,11,d-18,h-22)
      if(name==='run' || name==='plate'){
        seam(x,i%2?Math.round(h*.32):h-34,d,1)
        if(i===0)slats(x+12,h-65,d*.37,4,5)
        else recess(x+d-37,18,23,10,'#b5c0bf')
      }
    }
    if(name==='plate'){
      recess(144,126,94,94,'#d6d8d5')
      studs(154,136,74,74)
      rect('#5f717c',158,147,29,4)
      rect('#79858f',158,154,14,3)
    }
  })
  tile('pavers',(w,h)=>{
    for(let j=0;j<5;j++)for(let i=0;i<10;i++) {
      const x=i*51,y=j*51
      rect(['#414f59','#475761','#44525c','#425562'][(i*7+j*3)%4],x,y,51,51)
      rect('#1a2531',x,y,1,51)
      rect('#1a2531',x,y,51,1)
      rect('#b7c6cc55',x+1,y+1,1,50)
      rect('#b7c6cc55',x+1,y+1,50,1)
      for(let k=0;k<4;k++)rect('#21253922',x+9,y+9+10*k,32,1)
    }
    for(const x of [8,w-18])slats(x,6,12,40,6)
    for(const y of [8,h-10]){
      rect('#9f9e92',24,y,w-48,2)
      for(let i=0;i<9;i++)glow('#337f86',44+52*i,y-1,8,3)
    }
  })
  tile('jacket',(w,h)=>{
    gradient(['#566879','#dddcd3','#e9e2d5','#d2d2c6','#96a1a0'],0,0,w,h)
    for(let i=0;i<8;i++){
      seam(i*32,0,1,h)
      studs(i*32+6,42,19,161)
    }
    for(const [y,c] of [[18,'#c24624'],[84,'#425364'],[167,'#ae4122'],[222,'#364653']]){
      rect('#182330',0,y,w,15)
      rect(c,0,y+2,w,10)
      rect('#efefdd88',0,y+2,w,1)
      rect('#bababa',0,y+2,w,10,heights)
      studs(8,y+6,w-16,0)
    }
    for(let x=8;x<245;x+=64){
      rect('#304250',x,52,15,9)
      rect('#cbd2cd',x+2,54,11,1)
      rect('#a6b2af',x+2,57,6,1)
    }
  })
  tile('vending',(w,h)=>{
    gradient(['#626f74','#bac2bc','#6a787a','#36414c'],0,0,w,h,true)
    recess(7,7,114,24)
    glow('#98cdd6',12,11,104,14)
    for(let i=0;i<4;i++){
      const y=38+i*36
      recess(7,y,114,33)
      for(let j=0;j<5;j++) {
        const x=14+j*21,k=12+random()*8
        const color=[cyan,warm,'#ca5530','#afddd6','#6592ac'][(i*2+j)%5]
        glow(color,x,y+26-k,13,k)
        glow(color,x+4,y+22-k,6,5)
        rect('#182837',x,y+19,13,4,light)
        rect('#b8d6dc',x+2,y+21,7,1,light)
      }
      sheen(9,y+2,110,29)
    }
    slats(10,188,50,4,4)
    recess(68,187,48,22)
    for(let i=0;i<5;i++)glow(i===4?warm:cyan,72+i*8,191,6,10)
    recess(14,217,100,28)
    studs(5,5,118,246)
  })
  tile('checkin',(w,h)=>{
    gradient(['#abb6bc','#657588','#4d606b','#354254'],0,0,w,h)
    recess(8,12,112,28)
    glow(warm,14,19,100,10)
    recess(9,63,110,105,'#132739')
    for(let j=0;j<6;j++){
      glow(j===2?warm:cyan,17,77+j*13,14,5)
      glow(frost,37,77+j*13,29+random()*36,2)
      glow(cyan,96,77+j*13,15,3)
    }
    sheen(12,67,104,97)
    slats(14,182,46,5,5)
    recess(67,181,48,27)
    glow(cyan,73,187,36,4)
    seam(0,222,w,1)
    studs(10,50,108,187)
  })
  tile('meter',(w,h)=>{
    gradient(['#394353','#172637','#495968'],0,0,w,h,true)
    studs(11,12,106,232)
    recess(35,15,58,224)
    for(let i=0;i<23;i++){
      const y=220-i*9
      glow(i<18?cyan:i===18?warm:'#233441',43,y,42,6)
      rect('#d7ded4',i%5?26:16,y,i%5?6:16,2)
    }
    for(let i=0;i<5;i++)rect('#d8e1dd',100,39+i*45,10,4)
  })
  tile('bridge',(w,h)=>{
    gradient(['#0f1b2a','#384e64','#1b3848','#152333'],0,0,w,h)
    for(let i=0;i<3;i++){
      const x=10+i*80
      glow(i===1?warm:'#709aae',x,19,71,6)
      recess(x,58,72,67)
      for(let j=0;j<11;j++){
        const u=x+7+random()*46
        glow(j===3?warm:cyan,u,66+j*4.8,4+random()*15,1.5)
      }
      rect('#080e17',x-7,144,84,24)
      glow('#438da2',x+10,133,44,3)
    }
    rect('#181c25',0,161,w,95)
    rect('#b4c3c666',0,47,w,3)
    sheen(2,2,252,246)
    rect('#2b708b20',0,0,w,h,light)
  })
  tile('doors',(w,h)=>{
    rect('#142333',0,0,w,h)
    for(const x of [6,130]){
      gradient(['#424e5b','#7d8d99','#64707a','#475563'],x,5,120,246)
      recess(x+12,34,96,145,'#143049')
      gradient(['#294459','#0d1c28','#263745'],x+15,38,90,136)
      sheen(x+15,38,90,136)
      glow(cyan,x+17,18,86,4)
      seam(x,192,118,1)
      slats(x+18,211,84,4,5)
      studs(x+8,11,102,231)
    }
    seam(126,0,3,256)
    for(const x of [108,141]){
      rect('#182330',x-4,116,13,56)
      rect('#b6c3c7',x,112,7,56)
      rect('#bbb',x,112,7,56,heights)
    }
  })
  for(const name of ['plot','scope','flow'])tile(name,(w,h)=>{
    gradient(['#101b26','#173341','#091520'],0,0,w,h)
    rect('#191919',0,0,w,h,heights)
    const flow=name==='flow',accent=name==='plot'?warm:cyan
    for(let i=0;i<w;i+=12)rect('#326074',i,0,1,h)
    for(let i=0;i<h;i+=12)rect('#325365',0,i,w,1)
    glow(accent,8,8,w-16,3)
    if(!flow){
      for(const r of [13,29,46]){
        light.strokeStyle=accent
        light.lineWidth=1.1
        light.beginPath()
        light.arc(62,67,r,0,2*Math.PI)
        light.stroke()
      }
      const x=name==='scope'?1:-1
      line(cyan,2,62,67,62+32*x,43,light)
      for(let j=0;j<12;j++)circle(j%4?frost:warm,32+61*random(),39+57*random(),1.6,light)
      for(let j=0;j<7;j++){
        glow(j%4?accent:frost,124,23+j*13,24,5)
        glow(frost,155,23+j*13,17+random()*44,2)
        glow(j===3?warm:cyan,222,23+j*13,21,5)
      }
    } else {
      for(let j=0;j<18;j++){
        const x=15+j*27,k=5+Math.round(Math.sin(2.36*j)**2*7)
        for(let i=0;i<k;i++)glow(j%5?cyan:warm,x,108-i*6.8,20,5)
        glow('#6699ba',x,20,18,2)
      }
    }
    sheen(5,6,w-10,h-11)
  })
  tile('inlet',(w,h)=>{
    gradient(['#6c7883','#3b4d5e','#687884'],0,0,w,h)
    for(let j=0;j<7;j++)slats(12+j*34,12,29,17,5.8)
    studs(7,7,242,114)
    for(let i=0;i<6;i++)glow(i===4?warm:cyan,21+i*11,115,7,3)
  })
  tile('port',(w,h)=>{
    gradient(['#909b9f','#697983','#4a5664'],0,0,w,h)
    recess(6,11,244,106)
    for(let i=0;i<5;i++){
      const x=14+47*i
      gradient(['#22445b','#092635'],x,17,40,87)
      glow(i===3?'#172731':i%2?warm:cyan,x,29,40,55)
      rect('#182331',x,62,40,5,light)
      sheen(x,17,40,87)
    }
  })
  tile('radar',(w,h)=>{
    gradient(['#192c3a','#889498','#b8c5c6','#596b74','#23313c'],0,0,w,h)
    rect('#1d2630',5,6,502,52)
    rect('#383838',5,6,502,52,heights)
    for(let i=0;i<6;i++){
      const x=8+83*i
      rect('#77868b',x,9,81,46)
      rect('#bbbbbb',x,9,81,46,heights)
      gradient(['#0f232f','#254459','#142633','#0c151b'],x+3,10,75,43)
      rect('#303030',x+3,10,75,43,heights)
      for(let k=0;k<4;k++)for(let j=0;j<7;j++){
        const a=x+9+j*10+(k%2)*3,b=15+k*10
        circle('#101d27',a,b,4.52)
        circle('#587987',a,b,3.33)
        circle('#173140',a+.6,b+.83,2.94)
        circle('#828282',a,b,3.1,heights)
        if((i+j*3+k*7)%17===0)circle('#6ed5df',a,b,1.6,light)
      }
      glow(i===1||i===4?'#fca346':'#83ebf8',x+14,52,21,2)
      rect('#e0c394',x+61,52,11,2)
    }
  })
  tile('tread',(w,h)=>{
    gradient(['#687986','#475a6a','#526070','#43505e','#192434'],0,0,w,h)
    for(let x=12;x<502;x+=10)seam(x,8,1,41)
    rect('#dbcba9',4,50,504,9)
    glow('#c29765',9,53,494,3)
  })
  for(const name of ['wood','ribs'])tile(name,(w,h)=>{
    const bar=name==='wood'
    gradient(bar?['#351d1a','#804b33','#90553c','#593326']:['#091826','#164051','#1c5260','#0c2531'],0,0,w,h)
    glow(bar?warm:cyan,0,10,w,4)
    for(let x=6;x<252;x+=16) {
      rect('#0d202d83',x,20,5,97)
      rect(bar?'#cf8f4a':'#36707b',x,20,2.5,94)
      rect('#b4b4b4',x,20,3,92,heights)
    }
  })
  tile('landing',(w,h)=>{
    gradient(['#233041','#4c6779','#233041'],0,0,w,h,true)
    recess(34,6,60,244)
    glow(cyan,54,8,20,240)
    for(let j=0;j<25;j++){
      rect('#364857',27,10+j*9.6,74,2,light)
      rect('#777',26,10+j*9.6,76,2,heights)
    }
  })
  tile('shaft',(w,h)=>{
    for(let i=0;i<23;i++){
      const y=i*11
      rect('#394656',0,y,w,6)
      rect('#515f6f',0,y,w,1)
      rect('#696969',0,y,w,4,heights)
    }
    for(const x of [17,110])rect('#9ca8a7',x,0,2,h)
  })
  // Flecks and rain tracks remain subtle even under full deck lights.
  for(let i=0;i<14500;i++){
    const x=random()*size,y=random()*size
    rect(i%2?'#0813211d':'#faf1df1c',x,y,1+random()*4,.5+random()*1.4)
    if(i%61===0)rect('#22334713',x,y,random()*6,3+random()*58)
  }
  return maps
}

let maps,users=0
function useSurfaces(mat){
  if(typeof document==='undefined')return
  maps??=makeMaps()
  mat.map=maps[0]
  mat.bumpMap=maps[1]
  mat.bumpScale=.072
  mat.emissiveMap=maps[2]
  mat.emissive.setRGB(3,3,3)
  users++
  function release(){
    mat.removeEventListener('dispose',release)
    if(--users===0){
      for(const map of maps)map.dispose()
      maps=undefined
    }
  }
  mat.addEventListener('dispose',release)
}

// A pair of canted receiver wings and a central waveguide. The slotted
// receivers, fasteners and lamps use the station bump and emissive maps.
// The trunnion sits over the existing yaw bearing on either mast.
export function approachArray(trim,span=1){
  const y=new Station()
  y.rod(black,[0,-.81,0],[0,-.39,0],.61,.626,6)
  y.box(trim,0,.208,0,1.76,1.409,1.042,'flrtb')
  y.box(steel,0,1.01,0,1.365,.225,.826,'flrtb')
  y.post(dark,0,1.326,0,.542,.511)
  y.post(gold,0,1.58,0,.406,.105)
  for(const s of sides){
    const left=.702*s,right=4.697*s*span
    const edge=(x,h,z,d)=>[[x,h-.097,z-d],[x,h,z],[x,h-.097,z+d],
      [x,-h+.097,z+d],[x,-h,z],[x,-h+.097,z-d]]
    y.skin(steel,[edge(left,.98,0,.38),edge(right,.684,.723,.25)],true)
    // Outer cheek guards, diagonally striped end-beacons and feedhorns.
    y.box(trim,right,.007,.731,.32,1.397,.644,'flbrtd')
    y.post(black,right,.728,.731,.247,.205)
    y.post(red,right,.845,.731,.186,.106)
    for(const k of sides){
      const r=right-.166*s
      const a=.91*s
      const face=(u,v)=>y.skin('radar',[[[a,-u,k*.411],[r,-v,.696+k*.283]],
        [[a,u,k*.411],[r,v,.696+k*.283]]])
      face(.742,.469)
      y.surface(silver,[a,.736,k*.422],[r,.467,.696+k*.302],
        [a,.833,k*.422],[r,.538,.696+k*.302],3.9,.11)
    }
    y.rod(dark,[0,.196,.502*s],[0,.196,.885*s],.608,.451,6)
    y.box(silver,0,.196,.871*s,.711,.647,.144,s>0?'flrtd':'blrtd')
    y.face('inlet',0,.196,.947*s,.656,.598)
    y.face(ice,0,-.282,.533*s,.47,.07)
  }
  return y
}

// Faces use f/b for the two frontages, l/r for the ends and t/d for the
// roof and underside. Omit buried surfaces at construction, including the
// back of each inset. A tile name in place of a paint binds an instrument.
export class Station extends Assembly {
  coords=[]
  // Closed construction can cull hidden faces. Other sets include cards
  // and cutaways which need to be visible from both directions.
  constructor({solid=false}={}) {
    super()
    this.solid=solid
  }
  skin(c,rings,close=false,cap=false,tile='plate',rotate=false,flip=false) {
    const lamp=c.finish==='light'
    const picture=typeof c==='string'
    if(picture)tile=c
    if(lamp)tile='lights'
    const [x,y,w,h]=panels[tile]
    const index=lamp?lights.indexOf(c):-1
    if(lamp&&index<0)throw new Error('Unknown terminal lamp')
    const n=rings[0].length
    for(let j=0;j<rings.length;j++)for(let i=0;i<n;i++){
      const u=i/(n-1),v=j/(rings.length-1)
      const a=lamp?index%4*32+16:4+(w-8)*(rotate?v:u)
      const b=lamp?Math.floor(index/4)*32+16:4+(h-8)*(1-(rotate?u:v))
      this.coords.push((x+a)/size,1-(y+b)/size)
    }
    if(cap)for(let j=0;j<2*n;j++)this.coords.push((x+w/2)/size,1-(y+h/2)/size)
    const first=this.solid&&flip?(this.layers.get('enamel')?.indices.length??0):null
    super.skin(lamp?unlit:picture?neutral:c,rings,close,cap)
    // Reverse only the triangle winding. UV orientation stays unchanged.
    if(first!==null){
      const {indices}=this.layers.get('enamel')
      for(let k=first;k<indices.length;k+=3){
        const a=indices[k]
        indices[k]=indices[k+1]
        indices[k+1]=a
      }
    }
  }
  surface(c,a,b,d,e,w,h,flip) {
    const aspect=Math.max(w,h)/Math.min(w,h)
    this.skin(c,[[a,b],[d,e]],false,false,aspect>6?'edge':aspect>2?'run':'plate',typeof c!=='string'&&h>w,flip)
  }
  face(c,x,y,z,w,h,normal=-1) {
    this.surface(c,[x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x-w/2,y+h/2,z],[x+w/2,y+h/2,z],w,h,normal>0)
  }
  floor(c,x,y,z,w,d,normal=-1) {
    this.surface(c,[x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x-w/2,y,z-d/2],[x+w/2,y,z-d/2],w,d,normal>0)
  }
  side(c,x,y,z,h,d,normal=-Math.sign(x)) {
    this.surface(c,[x,y-h/2,z-d/2],[x,y-h/2,z+d/2],[x,y+h/2,z-d/2],[x,y+h/2,z+d/2],d,h,normal<0)
  }
  box(c,x,y,z,w,h,d,mask='fblrtd',front) {
    if(mask.includes('f'))this.face(front??c,x,y,z+d/2,w,h,1)
    if(mask.includes('b'))this.face(c,x,y,z-d/2,w,h)
    if(mask.includes('l'))this.side(c,x-w/2,y,z,h,d,-1)
    if(mask.includes('r'))this.side(c,x+w/2,y,z,h,d,1)
    if(mask.includes('t'))this.floor(c,x,y+h/2,z,w,d,1)
    if(mask.includes('d'))this.floor(c,x,y-h/2,z,w,d)
  }
  // Crossed strips preserve the sightline of slim rails and balusters.
  post(c,x,y,z,r,h) {
    this.face(c,x,y,z,r,h)
    this.side(c,x,y,z,h,r)
  }
  bar(c,x,y,z,w,r) {
    this.face(c,x,y,z,w,r)
    this.floor(c,x,y,z,w,r)
  }
  rod(c,p,q,r,end=r,n=6,cap=false) {
    const axis=new T.Vector3(...q).sub(new T.Vector3(...p))
    const rotate=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),axis.normalize())
    const rings=[p,q].map(([x,y,z],j)=>Array.from({length:n+1},(_,i)=>{
      const a=i*2*Math.PI/n,k=j?end:r
      const v=new T.Vector3(k*Math.sin(a),k*Math.cos(a),0).applyQuaternion(rotate)
      return [x+v.x,y+v.y,z+v.z]
    }))
    if(cap)this.skin(c,rings.map(row=>row.slice(0,-1)),true,true,'pipe',typeof c!=='string')
    else this.skin(c,rings,false,false,'pipe',typeof c!=='string')
  }
  buildMesh(name) {
    const {positions,colors,indices}=this.layers.get('enamel')
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(this.coords,2))
    g.setIndex(indices)
    g.computeVertexNormals()
    const mat=new T.MeshPhongMaterial({vertexColors:true,side:this.solid?T.FrontSide:T.DoubleSide,specular:0x232c35,shininess:29})
    useSurfaces(mat)
    const mesh=new T.Mesh(g,mat)
    mesh.name=name+' / enamel'
    return mesh
  }
  buildFixed(name) {
    const group=new T.Group()
    group.name=name
    group.add(this.buildMesh(name))
    return group
  }
}
