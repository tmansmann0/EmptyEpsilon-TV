import {paint,glow,pixels,plate,sides,black,dark,steel,silver} from './assembly.js'

const frame=paint(0x193437),teal=paint(0x276565),lip=paint(0xd19054)
const cherry=paint(0x8d2821),glass=glow(0xffbe6a,1.13),ember=glow(0xe14321,.98)
const paper=glow(0xffdfa2,1.07)

// Draw the enamel and inset neon at the physical aspect of the fascia.
// The insignia is a bowl, a crescent moon and two chopsticks.
function fascia(){
  return pixels(1792,224,(c,w,h)=>{
    const paint=c.createLinearGradient(0,0,0,h)
    paint.addColorStop(0,'#122528')
    paint.addColorStop(.36,'#224044')
    paint.addColorStop(1,'#101e23')
    c.fillStyle=paint;c.fillRect(0,0,w,h)
    c.lineCap='round'
    const line=(color,width,x,y,a,b)=>{
      c.beginPath();c.strokeStyle=color;c.lineWidth=width;c.moveTo(x,y);c.lineTo(a,b);c.stroke()
    }
    const disc=(x,y,r,color)=>{
      c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()
    }
    for(const y of [8,h-8]){
      line('#ae613e',4,8,y,w-8,y)
      for(const x of [14,246,w-270,w-14])disc(x,y,4,'#ead1a5')
    }
    for(const y of [26,h-26])line('#577579',2,269,y,w-289,y)
    disc(130,112,85,'#301916')
    disc(130,111,79,'#c94227')
    disc(115,87,44,'#ffcd73')
    disc(133,72,43,'#c94227')
    c.fillStyle='#ffedc4'
    c.beginPath();c.arc(125,118,56,0,Math.PI);c.fill()
    line('#be402b',7,68,132,182,132)
    line('#ffedc4',9,67,116,185,116)
    line('#ffedc4',7,108,173,140,173)
    for(const x of [119,143])line('#ffedc4',6,x,115,192,54+x-119)
    function letters(s,x,y,width,font,color){
      c.save();c.translate(x,y);c.font=font
      c.scale(width/c.measureText(s).width,1)
      c.fillStyle=color;c.fillText(s,0,0);c.restore()
    }
    c.save()
    c.transform(1,0,-.16,1,19,0)
    c.shadowColor='#f5661f';c.shadowBlur=15
    const font='900 154px "Arial Black", "Helvetica Neue", Arial, sans-serif'
    letters('NIGHT',291,168,554,font,'#fff0c6')
    letters('SHIFT',913,168,527,font,'#ffad5b')
    c.restore()
    for(const x of [243,1498]){
      line('#0b181a',10,x,24,x,200)
      line('#477074',3,x+6,24,x+6,200)
    }
    c.shadowColor='#74dacc';c.shadowBlur=9
    letters('NOODLE',1540,100,201,'bold 51px sans-serif','#a6eee3')
    letters('BAR',1540,165,171,'bold 68px sans-serif','#a6eee3')
    for(let n=0;n<8;n++)line('#91dfd5',3,1724,120+n*6,1741,120+n*6)
  })
}

function menu(west){
  return pixels(288,800,(c,w,h)=>{
    c.fillStyle='#102026';c.fillRect(0,0,w,h)
    c.fillStyle='#bb5630';c.fillRect(13,15,w-26,81)
    c.font='bold 41px sans-serif';c.textAlign='center';c.fillStyle='#ffeecc'
    c.fillText(west?'BOWLS':'SIDES',144,71)
    const choices=west?['MISO','CHILLI','GINGER','HOUSE']:['PICKLES','ROLLS','RICE','TEA']
    for(let j=0;j<4;j++){
      const y=127+j*155
      c.fillStyle='#1c373b';c.fillRect(19,y,250,130)
      c.fillStyle='#6d9790';c.fillRect(19,y,250,3)
      c.fillStyle='#e1ae6a';c.beginPath();c.ellipse(94,y+75,50,24,0,0,Math.PI*2);c.fill()
      c.fillStyle='#ffedc3';c.beginPath();c.ellipse(94,y+67,50,20,0,0,Math.PI*2);c.fill()
      for(let i=0;i<5;i++){
        c.fillStyle=['#ed6e43','#eec85e','#3e907b'][(j+i)%3]
        c.fillRect(56+i*15,y+55-(i%2)*7,17,19)
      }
      c.font='bold 38px sans-serif';c.fillStyle='#ffcc7e';c.fillText(String(west?6+j:2+j),206,y+74)
      c.fillStyle='#bbe5d2';c.font='bold 21px sans-serif';c.fillText(choices[j],190,y+107,125)
    }
    c.fillStyle='#fee9be';c.fillRect(20,762,248,7)
  })
}

export function noodleBar(y,root,x,z){
  y.box(frame,x,3.268,z+.035,7.292,.906,.758)
  y.box(black,x,3.286,z+.41,6.785,.811,.117)
  plate(root,fascia(),x,3.285,z+.475,6.652,.778)
  y.box(steel,x,3.761,z+.18,7.686,.134,1.096)
  y.box(lip,x,3.684,z+.65,7.563,.047,.146)
  y.box(cherry,x,2.82,z+.18,7.65,.133,1.078)
  y.box(lip,x,2.88,z+.673,7.374,.057,.132)
  y.box(black,x,2.732,z+.352,6.33,.089,.485)
  y.box(paper,x,2.691,z+.596,3.276,.061,.04)
  y.halo(x,2.669,z+.662,5.877,.814,0xffb05d,.22)
  for(const s of sides){
    const u=x+s*2.813,plane=z+.503
    y.box(lip,x+s*3.427,3.256,z+.43,.107,.792,.137)
    y.box(frame,x+s*3.531,1.215,z+.11,.344,2.45,.339)
    y.box(lip,x+s*3.531,.308,z+.11,.361,.59,.387)
    const q=x+s*2.704
    y.box(steel,q,1.762,z-4.587,1.198,3.134,.532)
    y.box(black,q,1.949,z-4.248,1.029,2.637,.218)
    plate(root,menu(s<0),q,1.949,z-4.127,.908,2.521)
    // Silk shades hang off the canopy rail, with two painted scarlet bands.
    const point=h=>[u,h,plane]
    y.rod(black,point(2.441),point(2.797),.026)
    const profile=[[1.897,.148],[1.961,.164],[2.053,.247],[2.116,.258],[2.365,.258],[2.418,.247],[2.496,.164],[2.552,.148]]
    for(let i=0;i<7;i++){
      const [a,b]=profile[i],[d,e]=profile[i+1]
      y.rod([black,glass,ember,paper,ember,glass,black][i],point(a),point(d),b,e,10)
    }
    y.rod(cherry,point(1.729),point(1.917),.037,.016)
    y.halo(u,2.245,plane+.24,1.323,1.759,0xff8939,.38)
    y.halo(u,.009,z+1.086,3.84,5.92,0xff752d,.048,'xz')
    for(const dx of [-1.53,-.91,-.298]){
      const xx=x+s*dx
      y.box(teal,xx,2.447,z+.283,.573,.521,.039)
      y.box(lip,xx,2.235,z+.309,.539,.023,.016)
      y.box(glass,xx,2.459,z+.309,.146,.073,.021)
    }
    y.box(frame,x+s*2.669,.527,z+.593,1.243,.831,.107)
    for(let i=0;i<5;i++)y.box(black,x+s*2.669,.341+i*.086,z+.649,.938,.052,.028)
    y.box(silver,x+1.992*s,.47,z+.577,.052,.912,.122)
  }
}
