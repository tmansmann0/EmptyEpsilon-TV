// One sheet shared by all the cases. The large marks are readable from
// across the apron. The little waybills are only seen at the counter.
export const enamel=[838,9,176,176],fan=[838,265,176,176],tape=[838,518,176,104]
export const catchPlate=[838,638,80,164],plug=[838,836,176,176]
export const linen=[838,198,176,54],optics=[838,454,176,54],lens=[934,638,80,80]
export const caution=[8,182,480,42]
export const marking=row=>[8,row*256+8,480,216]
export const docket=row=>[504,row*256+8,312,216]

export function caseArt(c){
  const ink='#172534',paper='#fff5d7',sun='#ffb928',post='#a32a2b',pine='#14533b'
  function rect(color,...p){c.fillStyle=color;c.fillRect(...p)}
  function line(color,width,...p){
    c.strokeStyle=color
    c.lineWidth=width
    c.beginPath()
    for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1])
    c.stroke()
  }
  function text(color,s,x,y,size,w){
    c.fillStyle=color
    c.font='900 '+size+'px Arial, sans-serif'
    c.fillText(s,x,y,w)
  }
  function disc(color,x,y,r){
    c.fillStyle=color
    c.beginPath()
    c.arc(x,y,r,0,2*Math.PI)
    c.fill()
  }
  function bolt(x,y){
    disc(ink,x,y,7)
    disc('#abb1af',x,y-1,5)
    line('#45484b',2,x-3,y-3,x+3,y+3)
  }
  let seed=753
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  function tile([x,y,w,h],base,draw){
    c.save()
    c.translate(x,y)
    rect(base,-5,-5,w+10,h+10)
    c.beginPath()
    c.rect(0,0,w,h)
    c.clip()
    draw(w,h)
    // Pitting, scuffed edges and runs where water gathered beneath the rim.
    for(let i=0;i<w*3;i++){
      const u=random()*w,v=random()*h
      rect(i%2?'#16100917':'#ffffe62c',u,v,1+random()*4,random()*2)
      if(i%8===0)rect('#2b100e0b',u,v,1,random()*h*.35)
    }
    for(let i=0;i<85;i++){
      const u=random()*w,v=(i&1?h:0)+(i&1?-1:1)*random()**3*10
      rect('#100c0b3a',u,v,2+random()*14,1+random()*2)
      rect('#fffdec93',u,v+1,1+random()*9,1)
    }
    c.restore()
  }
  function slashes(x,y,w,h,a,b,step){
    c.save()
    rect(a,x,y,w,h)
    c.beginPath();c.rect(x,y,w,h);c.clip()
    for(let i=-h;i<w+h;i+=step)line(b,step*.39,x+i,y+h+12,x+i+h+24,y-12)
    c.restore()
  }
  function snow(x,y,r){
    c.save()
    c.translate(x,y)
    for(let i=0;i<6;i++){
      c.rotate(Math.PI/3)
      line(paper,r*.133,0,1,0,-r)
      line(paper,r*.119,-.27*r,-.77*r,0,-.51*r,.27*r,-.77*r)
    }
    c.restore()
  }
  rect('#ceccc0',0,0,1024,1024)
  tile(enamel,'#faf9f5',(w,h)=>{
    const g=c.createLinearGradient(0,0,0,h)
    for(const [v,t] of [[0,.32],[.026,0],[.23,.012],[.84,.05],[1,.24]])
      g.addColorStop(v,'rgba(54,32,12,'+t+')')
    rect(g,0,0,w,h)
    for(let i=0;i<57;i++){
      const x=random()*w,y=random()*h
      line('#38200d2b',.68,x,y,x+random()*28,y+random()*10)
      const r=(i%2?w:0)+(i%2?-1:1)*random()**3*7
      rect('#130e0740',r,y,1+random()*2,1+random()*9)
    }
  })
  tile(marking(0),ink,(w,h)=>{
    slashes(0,174,w,42,sun,ink,54)
    disc(sun,111,59,37)
    line(sun,32,111,59,47,127)
    disc(sun,47,127,22)
    disc(ink,47,127,9)
    line(ink,30,105,65,147,23)
    text(paper,'TOOLS',162,112,105,299)
    text(sun,'DECK SERVICE     /     04',167,149,26,281)
    bolt(15,15);bolt(465,15)
  })
  tile(marking(1),'#093c66',(w,h)=>{
    snow(96,108,77)
    text('#adffff','–18°',195,139,143,250)
    text(paper,'COLD CHAIN',216,184,31,224)
    for(let i=0;i<9;i++)rect(i<7?'#6bffff':'#3675a1',198+i*29,21,23,12)
  })
  tile(marking(2),paper,(w,h)=>{
    c.fillStyle=pine
    c.beginPath()
    c.moveTo(93,126)
    c.quadraticCurveTo(24,132,18,56)
    c.quadraticCurveTo(82,54,93,106)
    c.quadraticCurveTo(93,36,171,24)
    c.quadraticCurveTo(171,112,109,116)
    c.lineTo(109,175);c.lineTo(93,175);c.fill()
    line(pine,11,47,178,155,178)
    text(pine,'LIVE',191,123,113,259)
    text(pine,'SEEDLINGS',198,167,36,256)
    for(const x of [14,w-14])for(const y of [14,h-14])bolt(x,y)
  })
  tile(marking(3),paper,(w,h)=>{
    for(const y of [0,189])slashes(0,y,w,27,'#19406b',post,76)
    rect(post,30,65,141,92)
    line(paper,10,25,69,100,118,176,69)
    text(ink,'MAIL',191,142,103,267)
  })
  for(let i=0;i<4;i++)tile(docket(i),paper,(w,h)=>{
    const accent=[ink,'#175e94',pine,post][i]
    rect(accent,0,0,w,53)
    text(paper,['SERVICE','FRAGILE','THIS WAY UP','PRIORITY'][i],14,41,39,w-28)
    if(i===1){
      rect(accent,22,70,84,56);disc(accent,64,124,42)
      line(accent,12,64,156,64,192);rect(accent,29,188,70,10)
      line(paper,7,76,67,52,98,72,98,50,128)
    }else if(i===2){
      for(const x of [39,91]){
        line(pine,15,x,83,x,173)
        line(pine,12,x-23,113,x,81,x+23,113)
      }
      rect(pine,14,181,104,12)
    }else text(accent,i===3?'P1':'04',12,169,112,107)
    text(ink,'LQ  /  '+['M4','C2','B3','A1'][i],139,101,36,153)
    for(let x=139;x<290;x+=4+random()*6)rect(ink,x,118,1+random()*6,70)
  })
  tile(fan,'#0d202c',()=>{
    disc('#7a91a0',88,88,86)
    disc('#102634',88,88,77)
    c.translate(88,88)
    for(let i=0;i<12;i++){
      c.rotate(Math.PI/6)
      line('#557181',22,-6,25,13,65)
    }
    for(const r of [38,54,69]){
      c.beginPath();c.arc(0,0,r,0,Math.PI*2)
      c.strokeStyle='#132430';c.lineWidth=7;c.stroke()
    }
    disc('#8daeb9',0,0,24);disc(ink,0,0,15)
  })
  tile(tape,paper,(w,h)=>{
    for(let i=-70;i<w;i+=88){
      line(post,25,i,h,i+70,0)
      line('#133b60',25,i+44,h,i+114,0)
    }
  })
  tile(catchPlate,'#748494',(w,h)=>{
    rect('#e6e4d5',0,0,w,5)
    rect('#2f333d',0,h-7,w,7)
    for(const x of [15,65])for(const y of [17,147])bolt(x,y)
    rect(ink,10,34,60,87)
    rect('#c4c9c6',15,38,50,64)
    rect('#536071',18,44,44,36)
    rect('#ffffff',11,100,58,6)
  })
  tile(plug,'#18222a',()=>{
    disc('#776649',88,88,84)
    disc('#bbab76',88,86,78)
    disc('#35271a',88,88,71)
    for(let i=0;i<320;i++){
      const a=i*2.4,r=random()*68
      disc(i%3?'#77553c':'#120d08',88+r*Math.cos(a),88+r*Math.sin(a),1+random()*3)
    }
  })
  // These fit in the spaces between the hardware patches. Large consignments
  // need neither a second material nor a higher resolution sheet.
  tile(linen,'#07625f',()=>{
    for(let i=0;i<3;i++){
      const y=11+i*14,x=i===1?11:6
      rect(paper,x,y-5,34,10)
      disc(paper,x,y,5)
      disc('#07625f',x,y,2)
    }
    text(paper,'LINEN',53,41,39,118)
  })
  tile(optics,ink,()=>{
    disc(sun,27,27,22)
    disc(ink,27,27,16)
    disc('#89e7ef',27,27,10)
    disc(paper,32,22,4)
    text(paper,'OPTICS',55,41,38,115)
  })
  tile(lens,'#162431',()=>{
    for(const [r,color] of [[38,'#8697a0'],[35,ink],[28,'#29a2b9'],[25,'#0d495d'],[16,ink]])
      disc(color,40,40,r)
    for(const i of [4,76]){
      line(paper,2,i,40,(i+40)*.5,40)
      line(paper,2,40,i,40,(i+40)*.5)
    }
    disc('#91dae3',46,33,5)
    disc(paper,54,27,3)
  })
}
