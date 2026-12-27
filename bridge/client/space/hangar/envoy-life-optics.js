import {sides,tau,up,hold,cycle,bone,ink,alloy,iron,teal,bronze,mint,aqua,azure,white,amber,coral,lilac,
  tool,mover,signals} from './envoy-life-tools.js'

const {sin,cos,PI,abs,hypot}=Math

// Two superposed star sightings. The first bronze parallax curve misses
// the reference by a visible chord. Only the final sight converges.
const charts=[
  [[-7,-.3],[-5,2.58],[-2.63,1.5],[0,3.543],[3.86,2.762],[5.14,-.563],[7,-2.083]],
  [[-6,-1.84],[-5.61,2.19],[-2,4.73],[.74,2.13],[1.05,-.32],[4.38,-2.113],[6.8,.94]],
  [[-6,1.881],[-4.11,-1.32],[-1.84,-3.19],[0,1.64],[2.474,.335],[5.02,2.15],[6.18,4.331]],
]
export function parallax(parent,rig){
  const X=15.84,Z=43.277,Y=2.677
  const scope=tool(parent,'Sight circle',y=>{
    for(let i=0;i<3;i++){
      const a=i*tau/3,x=1.457*cos(a),z=1.457*sin(a)
      y.rod(ink,[x,0,z],[x,.171,z],.276,.287,6)
      y.rod(bone,[x,.161,z],[x*.143,2.257,z*.143],.103,.088,5)
      y.rod(bronze,[x*.526,1.16,z*.526],[0,.847,0],.071,.088,4)
    }
    y.rod(iron,[0,.417,0],[0,2.357,0],.147,.178,6)
    y.rod(bronze,[0,1.883,0],[0,2.272,0],.386,.632,8)
    y.rod(ink,[0,2.227,0],[0,2.372,0],.633,.642,8)
    y.rod(teal,[-.64,Y,0],[.64,Y,0],.371,.365,8)
    for(const sign of sides){
      y.rod(bone,[sign*.471,2.143,0],[sign*.52,Y,0],.132,.162,5)
      y.rod(ink,[sign*.46,1.686,.335],[sign*.46,2.179,.205],.095,.138,5)
    }
  })
  scope.position.set(X,0,Z)
  const barrel=tool(parent,'Verifying instrument',y=>{
    y.hull(bronze,[[-.38,.332,.332],[.45,.218,.218],[.932,.367,.367],[1,.367,.367]],1,9)
    y.hull(ink,[[.702,.364,.364],[.831,.365,.365]],1,9)
    y.hull(teal,[[.995,.288,.288],[1.019,.288,.288]],1,9)
    y.box(bone,0,.246,.174,.293,.236,.421)
  },1)
  const m=mover(),fx=signals(parent,'Arlenian parallax',97)
  return (t,s)=>{
    const u=s.u,{x,y,z}=rig.primary.contact
    const ax=x-X,ay=y-Y,az=z-Z,len=1.873/hypot(ax,ay,az)
    const bx=X+ax*len,by=Y+ay*len,bz=Z+az*len
    m.join(barrel,0,X,Y,Z,bx,by,bz)
    barrel.instanceMatrix.needsUpdate=true
    fx.begin()
    fx.dot(bx,by,bz,.293,aqua,.92+s.power)
    const field=hold(u,.159,.204,.571,.693)
    if(field>.001){
      const fault=s.retry?hold(u,.356,.408,.476,.52):0
      const pulse=up(u,.373,.474)-.745*fault
      const skew=1-pulse
      const star=charts[s.load]
      const off=s.port?1:-1
      const angle=.315*sin(s.variant+u*3.041)
      const R=8.19*field
      const a0=17.78,b0=22.57,c0=40.383
      fx.line(bx,by,bz,x,y,z,.109,amber,s.power*1.437)
      fx.line(X,Y,Z,a0,b0,c0,.115,aqua,field*.646)
      fx.line(x,y,z,a0,b0,c0,.08,white,field*.392+s.power*.562)
      fx.dot(x,y,z,2.131,amber,field*.652+s.power)
      for(let j=0;j<22;j++){
        const d=tau*j/22-.311*t,e=d+.237
        const A=a0+R*cos(d),B=b0+R*sin(d)
        const C=c0+R*.311*cos(d)
        fx.line(A,B,C,a0+R*cos(e),b0+R*sin(e),c0+R*.311*cos(e),.122,azure,field*1.38)
        if(j%3===0)fx.line(A,B,C,A-.614*cos(d),B-.614*sin(d),C,.182,white,field*.961)
      }
      for(let pass=0;pass<2;pass++){
        const d=angle+pass*off*.381*skew
        const tone=pass?(fault>.25?coral:amber):aqua
        let A=0,B=0,C=0
        for(let i=0;i<star.length;i++){
          const p=star[i][0],q=star[i][1]
          const a=a0+(p*cos(d)-q*sin(d))*field+2.117*pass*off*skew
          const b=b0+(p*sin(d)+q*cos(d))*field+pass*skew*2.081
          const c=c0+(a-a0)*.311+field*1.621*sin(i*4.319)
          fx.dot(a,b,c,.729+.143*sin(t*2.81+i),tone,field*1.611)
          if(i>0)fx.line(A,B,C,a,b,c,.129,tone,field*1.47)
          if(!pass)fx.dot(a,b,c,.324,white,field*2.671)
          A=a;B=b;C=c
        }
      }
      const align=hold(u,s.retry?.521:.483,s.retry?.537:.506,.578,.649)
      for(let i=0;i<16;i++){
        const d=tau*i/16+.087*t
        const r=R*1.214
        fx.line(a0+r*cos(d),b0+r*sin(d),c0+.311*r*cos(d),a0+(r+1.141)*cos(d),
          b0+(r+1.141)*sin(d),c0+.311*(r+1.141)*cos(d),.195,mint,align*1.98)
      }
    }
    fx.end()
  }
}

// A Ghost answers the boot call with a projected optic. The four
// quadrants, closing shutters and voice bars reproduce the physical
// geometry of the attendant on the deck. Nothing stays when it flies.
export function handshake(parent,rig){
  const X=37.96,Z=-14.39
  const fx=signals(parent,'Ghost identity handshake',142)
  return (t,s)=>{
    fx.begin()
    const u=s.u,on=hold(u,.092,.201,.429,.527)+hold(u,.606,.691,.8,.873)
    if(on>.001&&!s.away){
      const p=rig.primary.contact,issue=s.retry?hold(u,.244,.287,.463,.506):0
      const lost=issue*(.5+.5*cos(31*t))
      const reply=up(u,.605,.641)
      const hue=issue>.53?coral:reply?mint:aqua
      const Y=12.603+.438*sin(t*1.586+s.variant)
      const blink=1-.974*hold(cycle(t*.318),.037,.095,.11,.16)
      const look=.896*sin(t*1.09)+.19*sin(t*5.19)
      const voice=on*(.641+.242*sin(t*4.143)+.109*sin(t*6.913))
      const shift=lost*1.319
      // Light packets leave the actual translated processor socket.
      const sourceX=p.x+.314
      for(let i=0;i<22;i++){
        const f=cycle(i/22+t*.341),r=sin(PI*f)
        const a=sourceX+(X-sourceX)*f+8.677*r
        const b=p.y+(Y+3.183-p.y)*f
        const c=p.z+(Z-p.z)*f+1.179*r*sin(t*4.66+i*.638)
        fx.line(a,b,c,a+.251,b-.485,c,.236,i%4?azure:hue,on*1.671)
      }
      fx.dot(sourceX,p.y,p.z,1.892,hue,on*1.879)
      const turn=.172*sin(t*.72)
      for(let j=0;j<4;j++){
        const lean=lost*(j%2?1:-1)
        const d=j*PI/2+turn+.133+lean*.227
        const center=Z+lean*1.41,r=on*(4.347+.114*cos(2*t+j)+lost)
        for(let k=0;k<6;k++){
          const a=d+k*.211,b=a+.214
          fx.line(X,Y+r*sin(a),center+r*cos(a),X,Y+r*sin(b),center+r*cos(b),.298,hue,on*1.587)
        }
        for(let k=0;k<2;k++){
          const a=d+1.266*k
          fx.line(X,Y+r*sin(a),center+r*cos(a),X-.41,Y+(r-.761)*sin(a),center+(r-.761)*cos(a),.209,white,on)
        }
      }
      for(let i=0;i<24;i++){
        const a=i*tau/24,b=a+.27,r=2.676*on
        fx.line(X+.4,Y+r*sin(a),Z+shift+r*cos(a),X+.4,Y+r*sin(b),Z+shift+r*cos(b),
          .226,hue,on*1.367)
      }
      for(let i=-6;i<=6;i++){
        const a=i*.148
        const span=2.26*blink*on*Math.sqrt(1-a*a)
        const y=Y+.621*issue*(1-1.921*abs(a))
        const z=Z+on*2.16*a+shift
        fx.line(X+.71,y-span,z,X+.71,y+span,z,.344,hue,on*.547)
      }
      const w=on*blink
      fx.dot(X+1.261,Y-.623,Z+look+shift,1.562*w,hue,1.344)
      fx.dot(X+1.498,Y-.652,Z+look+shift,.839*w,white,2.113)
      for(let j=-5;j<=5;j++){
        const z=Z+j*.467,c=Y-5.692
        const d=.118+voice*(.774-.089*abs(j))*(1+.621*cos(7.1*t+j*1.438))
        fx.line(X,c-d,z,X,c+d,z,.214,j%2?hue:white,on*1.463)
      }
      fx.line(X,Y-6.988,Z,41.71,1.923,-16.524,.092,lilac,on*.494)
    }
    fx.end()
  }
}
