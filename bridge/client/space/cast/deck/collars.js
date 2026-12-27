import {color,mix,shade,sides,tau} from './geometry.js'
const {cos,sin,abs,max,sign,pow,PI}=Math
const rounded=(x,e)=>sign(x)*pow(abs(x),e)

// Build a lined standing collar in the thorax frame. Each pattern has its
// own rise at the nape, throat depth and overlap. The turned edge continues
// inside the opening so that looking down into the neck never shows a hole.
export function neckline(r,neck){
  const {body:m,chest:b,kr,ex,cloth,accent,second}=r
  const n=kr?20:32
  const rx=neck+(kr?.013:.012)
  const rz=kr?max(.097,neck+.006):max(.081,neck+.01)
  const binding=accent,outer=kr?second:mix(second,cloth,.62)
  const lining=shade(second,.38)
  function point(t,d,height){
    const f=cos(t),s=sin(t),front=max(f,0),back=max(-f,0)
    const corner=kr?.715:.823
    const cut=kr?.086+.031*back-.04*front**5:
      .071+.067*back+.046*abs(s)**4-.034*front**3
    const flare=ex?max(0,cut-.045)*(.11+.11*back):0
    const loosen=.005*front**3
    return [(rx+d+flare)*rounded(s,corner),height+cut,
      (rz+d+loosen+flare)*rounded(f,corner)-.003]
  }
  function band(stations,start=0,end=tau,count=n){
    const offset=m.xyz.length/3,closed=end-start===tau
    for(const [rad,up,dye,g=1] of stations){
      const ink=color(dye)
      for(let j=0;j<(closed?count:count+1);j++){
        const t=start+j*(end-start)/count
        const pt=point(t,rad,up??0)
        if(up==null){
          // Both bottom edges enter the jacket inside its uppermost
          // complete chest ring, including the deep rear Exuari flare.
          pt[1]=-.026
          pt[2]=cos(t)*(rad<0?.069:.091)
        }
        m.vertex(b,...pt,ink,g)
      }
    }
    m.strip(offset,count+(closed?0:1),stations.length,closed)
  }
  const lip=kr?.011:.007
  band([[kr?.026:.019,null,outer,.6],[.012,-.029,outer,.92],[.004,-.022,outer,.85],
    [.002,-lip,outer,1.15],[.003,-lip*.84,binding,.84],
    [.003,0,binding,1.22],[-.003,.002,binding,1.05],[-.007,-.001,lining,.96],
    [-.034,-.017,lining,.57],[-.025,null,lining,.31]])
  // Close the space under the tall neck armour with an elastic facing.
  // Raise it behind the larynx, keeping the throat low when nodding.
  const first=m.xyz.length/3
  for(const [v,k,ink] of [[-.034,.021,.58],[-.009,.014,.94],[0,.011,1.15],[.002,.004,.81],[-.005,-.012,.57]]){
    for(let j=0;j<20;j++){
      const t=tau*j/20,f=cos(t),h=kr?.074:.082
      m.vertex(b,(neck+k)*sin(t),h+v-.022*max(0,f)+.008*max(0,-f),
        (neck+k-(kr?.008:.004))*f-.003,lining,ink)
    }
  }
  m.strip(first,20,5)
  if(kr){
    // Overlapping armoured cheek guards, each with a brass pivot.
    for(const s of sides){
      const start=s>0?.39:PI+.083,end=s>0?PI-.083:tau-.39
      band([[.004,-.038,second,.61],[.018,-.026,second,.91],[.016,.004,second,1.06],
        [.014,.011,binding,1.16],[.004,.014,binding],[.002,-.006,lining]],start,end,11)
      m.rod(b,binding,[s*.081,.061,.066],[s*.087,.061,.104],.012,.01,8)
    }
  }else if(ex){
    // High swept lapels opening under the broad jaw.
    for(const s of sides){
      const start=s>0?.17:PI+.09,end=s>0?PI-.09:tau-.17
      band([[.002,-.018,outer],[.006,-.013,binding],[.005,-.008,binding,1.19],
        [.004,.003,outer],[.011,.016,binding],[.002,.016,binding],[-.002,-.012,lining]],start,end,14)
    }
  }
}
