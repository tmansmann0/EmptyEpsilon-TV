import { Color } from 'three'
import { Assembly,steel,black,safety,silver,dark,paint } from './assembly.js'
import { gate,windowAt,liftAt,bridgeDeck,controls,driveStroke,bearing } from './breakdown-watch.js'
import { mix } from './choreography.js'
import { signals } from './breakdown-signals.js'

const {sin,cos,PI,floor,max}=Math
const tau=PI*2
const phase=t=>t-floor(t)
const sides=[-1,1]
const brass=paint(0xcf9749),lilac=paint(0x625991),jade=paint(0x187664)
const gold=new Color(0xffb23d),blue=new Color(0x4ebdff),white=new Color(0xffedcb)
const vermilion=new Color(0xff4120),aqua=new Color(0x4effd4)
const graphite=new Color(0x3b4b60),steelLight=new Color(0x91a3ab),bronze=new Color(0xbd793c)
function pedestal(y,x,z,h,r=.4,trim=safety){
  y.rod(dark,[x,0,z],[x,.16,z],r,r*.87,6)
  y.rod(steel,[x,.16,z],[x,h-.187,z],r*.61,r*.44,6)
  y.rod(trim,[x,h-.187,z],[x,h,z],r*.91,r,6)
}

function handles(a,model,i){
  const {x,y,z,dx,dz}=controls(model,i)
  for(const side of sides){
    const u=x+side*dx,v=z+side*dz
    a.rod(steel,[u-1.43*dz,y-.153,v+1.43*dx],[u,y-.054,v],.044,.043,4)
    a.rod(model==='lantern'?brass:safety,[u,y-.092,v],[u,y+.092,v],.037,.037,6)
  }
}

// Reconstruct the carriage position at emission so the falling sparks
// don't follow the hot lug sideways. One bounce on the raised steel tray
// and rapid quenching. All distances and velocities are in SI units.
function spatter(fx,t,s,spec,period,x,h,tray,wet){
  const g=9.81
  for(let i=0;i<22;i++){
    const age=phase(t/.989+i*.381966)*.989
    const u=s.u-age/period
    const heat=windowAt(u,.261,.273,.323,.358)
    if(heat<=.001)continue
    const theta=i*2.39996+1.671*floor((t-age)*1.12)
    const vx=2.19+.678*sin(theta),vy=.274+1.026*cos(theta),vz=.708*sin(i*3.58)
    const impact=Math.sqrt(vy*vy+2*g*(h-tray))
    const hit=(vy+impact)/g,bounce=impact*(.326-.147*wet)
    const air=2*bounce/g
    if(age>=hit+air)continue
    const z=spec.contact[2]-3+spec.travel[2]*driveStroke(u,1,s.variant)
    const second=age>hit,dt=second?age-hit:age
    const before=max(0,dt-(second?.047:.039))
    const a=second?hit+dt*.51:dt,b=second?hit+before*.51:before
    const y=second?tray+.012:h,v=second?bounce:vy
    const light=heat*(1-.608*wet)*(second?.49*(1-dt/air):1-.374*dt)
    fx.tube(x+vx*a,y+dt*(v-.5*g*dt),z+vz*a,x+vx*b,y+before*(v-.5*g*before),z+vz*b,
      second?.011:.014,second||i%3===0?vermilion:gold,light,.003,3)
  }
}

function coolant(fx,t,wet,cx,cy,cz,x,h,z){
  // A narrow broken stream and the flecks that rebound off the lug.
  for(let j=0;j<14;j++){
    const f=phase(t*3.36+j*.618),w=max(0,f-.048)
    const dy=.084*sin(3.11*j),dz=.129*cos(1.108*j)
    fx.tube(mix(cx,x,f),mix(cy,h,f)+dy*f,mix(cz,z,f)+dz*f,
      mix(cx,x,w),mix(cy,h,w)+dy*w,mix(cz,z,w)+dz*w,
      .012,blue,wet*.658,.006,3)
  }
  for(let i=0;i<8;i++){
    const f=phase(t*2.78+i*.393),w=max(0,f-.103)
    const dx=.317+.215*sin(i*1.71),dy=.117+.442*cos(i*2.4),dz=.481*sin(i*2.71)
    fx.tube(x+f*dx,h+f*(dy-.568*f),z+f*dz,x+w*dx,h+w*(dy-.568*w),z+w*dz,
      .009,blue,wet*.619*(1-f),.004,3)
  }
}

function frontier(root,metal,fx,spec,period){
  // The basket travels outside the delta wing. Its fixed base and the
  // lockout switch on the opposite station remain well clear of exhaust.
  const a=new Assembly(),b=new Assembly()
  a.box(black,31.52,.067,44.65,3.26,.134,3.21)
  a.box(lilac,31.52,.119,44.65,3.169,.058,3.115)
  pedestal(a,31.21,49.39,1.021,.403,lilac)
  a.box(dark,31.21,1.073,49.39,.463,.27,.751)
  a.box(steel,31.125,1.266,49.39,.272,.296,.608)
  a.box(black,31.262,1.293,49.39,.033,.186,.561)
  b.box(dark,31.52,-.052,44.65,2.923,.104,2.75)
  b.box(safety,31.52,-.088,44.65,2.964,.045,2.79)
  for(const s of sides){
    const z=44.65+1.33*s
    b.box(silver,31.52,.924,z,2.897,.063,.061)
    b.box(lilac,31.52,.102,z,2.897,.218,.068)
    for(let i=0;i<11;i++){
      const x=30.114+i*.248,v=z+s*.036
      b.quad(i%2?safety:silver,[x,.034,v],[x+.127,.034,v],[x+.096,.176,v],[x+.223,.176,v])
    }
    for(const x of [30.11,32.93])b.box(steel,x,.47,z,.059,.94,.063)
    b.box(steel,s<0?30.11:32.93,.667,44.65,.065,.057,2.638)
  }
  b.box(safety,30.65,.581,44.65,.299,1.162,.453)
  b.box(steel,30.597,1.1,44.65,.506,.32,.543)
  b.box(dark,30.65,.209,44.65,.379,.418,.494)
  b.box(black,30.717,1.274,44.65,.237,.05,.439)
  // The remote nozzle is on the hot side of the screen. The operator
  // and both grips stay behind the dark inspection glass.
  b.box(steel,30.791,1.617,44.65,.073,1.66,1.922)
  b.box(black,30.791,1.762,44.65,.079,1.194,1.782)
  b.box(dark,27.307,-.099,44.347,2.213,.068,5.138)
  b.box(silver,28.39,-.052,44.347,.037,.08,5.138)
  for(const s of sides){
    b.box(steel,29.194,-.084,44.65+s*.934,1.796,.078,.103)
    const z=44.65+s*.285
    b.rod(black,[30.588,1.115,z],[30.588,1.115,z+.039*s],.099,.099,6)
  }
  handles(b,'frontier',0)
  handles(a,'frontier',1)
  const platform=b.buildFixed('Cooling basket')
  root.add(a.buildFixed('Cutoff station'),platform)
  return (t,s,p)=>{
    const {u,retry,variant}=s
    const y=liftAt(s)
    platform.position.y=y
    for(const sign of sides){
      const x=31.52+sign*.813
      if(y>.263){
        metal.tube(x,.14,44.65,x,.14+.56*(y-.25),44.65,.218,graphite,1,.214,6)
        metal.tube(x,.149,44.65,x,y-.093,44.65,.139,steelLight,1,.136,6)
      }
    }
    // A point on the starboard bayonet lug, 3 m forward of the centre
    // of the drive face. Both move along the same carriage.
    const x=p.x+4.09584,z=p.z-3,h=p.y
    const hot=retry?windowAt(u,.249,.264,.332,.375):0
    const back=retry?windowAt(u,.677,.703,.728,.759):0
    const wet=windowAt(u,retry?.279:.306,.32,.378,.417)
    const cx=30.65,cy=y+1.127,cz=44.65
    const range=.186
    const nozzleX=cx+(x-cx)*range,nozzleY=cy+(h-cy)*range,nozzleZ=cz+(z-cz)*range
    metal.tube(cx,cy,cz,nozzleX,nozzleY,nozzleZ,.142,steelLight,1,.098,6)
    metal.bead(nozzleX,nozzleY,nozzleZ,.153,graphite)
    const pressure=hot+back>.1?vermilion:wet>.23?blue:aqua
    fx.bead(31.451,1.108,49.39,.074,pressure,1.4,.064)
    const level=.065+.367*Math.min(1,hot+.39*back+.32*wet)
    fx.tube(31.286,1.333,49.179,31.286,1.333,49.179+level,.019,pressure,1.211)
    fx.tube(31.286,1.266,49.179,31.286,1.266,49.459,.009,blue)
    fx.tube(30.839,y+1.305,44.489,30.839,y+1.305,44.822,.013,pressure)
    fx.tube(30.838,y+1.621,44.31,30.838,y+1.621,44.31+level,.012,pressure)
    fx.tube(30.838,y+1.534,44.31,30.838,y+1.534,44.876,.009,blue,.48)
    if(hot>.001)fx.tube(x+.012,h-.042,z,x+.012,h+.042,z,.026,gold,hot*1.47,.017)
    if(retry&&u>.26&&u<.39)spatter(fx,t,s,spec,period,x,h,y-.065,wet)
    if(wet>.001)coolant(fx,t,wet,nozzleX,nozzleY,nozzleZ,x,h,z)
    // A long second test gets a visible confirmation at the second lock.
    const clear=windowAt(u,.75,.781,.822,.851)
    if(variant===4)fx.ring(p.x,p.y,p.z+.068,0,0,1,2.19,.134,aqua,clear)
  }
}

function bastion(root,metal,fx,{pivot,contact}){
  const y=new Assembly(),deck=bridgeDeck
  const length=contact[1]-pivot[1]
  for(const side of sides){
    const x=side*3.18
    handles(y,'bastion',side>0?1:0)
    y.box(dark,x,.357,39.71,.696,.714,.725)
    y.box(safety,x,.725,39.71,.77,.154,.773)
    y.rod(steel,[x-.375,.944,39.71],[x+.375,.944,39.71],.23,.23,8)
    for(const i of sides){
      const q=x+i*.359
      y.rod(dark,[q,.944,39.71],[q+i*.082,.944,39.71],.306,.306,8)
    }
    // Guard rails stand on the raised brass strips, clear of the sweep.
    for(let j=0;j<4;j++)y.box(steel,side*5.611,.592,35.368+j*1.893,.091,1.14,.095)
    y.box(brass,side*5.611,1.17,38.214,.093,.066,5.85)
  }
  const winches=y.buildFixed('Signal capstans')
  winches.position.y=deck
  root.add(winches)
  return (t,s,p)=>{
    const {u,retry,port}=s
    const foul=(retry?windowAt(u,.171,.196,.342,.418):0)
      +(s.variant===4?.81*windowAt(u,.48,.506,.532,.556):0)
    for(const sign of sides){
      const x=sign*3.18,y0=deck+1.151,z0=39.71
      const strain=(sign<0)===port?foul:0
      const sag=.43+.142*sin(1.313*t)-strain*.396
      const lit=strain>.12?vermilion:s.power>.12?aqua:gold
      // Run via the fairlead at the outer end of the actual yardarm.
      // A direct line to the masthead cuts through the spar as it folds.
      const x1=sign*2.743
      const y1=mix(pivot[1],p.y,8.862/length),z1=mix(pivot[2],p.z,8.862/length)
      const drum=Math.hypot(x1-x,y1-y0,z1-z0)/.228
      metal.bead(x1,y1,z1,.132,bronze)
      for(const side of sides){
        const u=x+side*.451,v=deck+.944
        metal.tube(u,v,39.71,u,v+.222*cos(drum),39.71+.222*sin(drum),.047,bronze)
        metal.bead(u,v,39.71,.081,steelLight)
      }
      fx.bead(x,y0+.014,z0,.13,lit,1.35+.49*sin(t*8)*strain)
      let ax=x,ay=y0,az=z0
      for(let j=1;j<=14;j++){
        const low=j<=10,f=low?j/10:(j-10)/4
        const px=low?mix(x,x1,f):mix(x1,p.x,f)
        const py=low?mix(y0,y1,f)-4*sag*f*(1-f):mix(y1,p.y,f)
        const pz=low?mix(z0,z1,f)+.131*sin(t*2.18+f*3.6)*sin(f*PI):mix(z1,p.z,f)
        metal.tube(ax,ay,az,px,py,pz,.036,steelLight,1,.038,3)
        if(j<14&&j%(s.variant===3?2:3)===0){
          const k=(1-strain*.74)*(.93+.184*sin(3.56*t+j))
          const wave=.317*sin(3.78*t-j*1.726)
          metal.pennant(ax,ay,az,px,py,pz,sign*.921*k,-.362*k,wave,
            s.variant===3?(j%4?blue:white):j%2?gold:white)
          if(!strain)fx.bead(px,py,pz,.117,lit,s.power*1.79)
        }
        if(strain>.003)fx.tube(ax,ay,az,px,py,pz,.068,vermilion,strain*.68,.077,3)
        ax=px;ay=py;az=pz
      }
    }
    fx.bead(p.x,p.y,p.z,.217+(retry?.133*foul:0),foul>.14?vermilion:blue,.26+1.4*foul+s.power)
    if(foul>.01)fx.ring(p.x,p.y+.067,p.z,0,1,0,.57+phase(t*1.13)*1.044,.064,vermilion,
      foul*(1-phase(t*1.13)))
  }
}


// A twin-pod transponder rises clear of the bows before running a ranging
// arc. The level return goes to its forward receiver, at the dish height.
// If tracking fails the link drops to a short acquisition pulse at source.
function sounder(root,metal,fx,{pivot,radians,contact}){
  const y=new Assembly()
  pedestal(y,0,-25,.77,1.033,jade)
  y.rod(dark,[0,.765,-25],[0,.988,-25],.286,.13,6)
  for(const s of sides){
    y.rod(steel,[s*.774,.78,-25],[s*.414,1.163,-25],.082,.105,6)
    y.box(safety,s*.423,1.137,-25,.144,.152,.32)
  }
  root.add(y.buildFixed('Beacon cradle'))
  const radius=pivot[2]-contact[2]
  return (t,s,p)=>{
    const {u,power,retry,variant}=s
    const up=windowAt(u,.061,.188,.747,.873)
    const orbit=windowAt(u,.15,.23,.669,.767)
    const arc=bearing(s)*radians
    const distance=32-(variant===1?6.4:3.92)*windowAt(u,.248,.338,.506,.613)
    const x=mix(0,pivot[0]-distance*sin(arc),orbit)
    const z=mix(-25,pivot[2]-distance*cos(arc),orbit)
    const h=mix(1.512,p.y,up)
    const nx=(p.x-pivot[0])/radius,nz=(p.z-pivot[2])/radius
    const length=Math.hypot(pivot[0]-x,pivot[2]-z)
    const ax=(pivot[0]-x)/length,az=(pivot[2]-z)/length
    const error=Math.hypot(x-pivot[0]-distance*nx,z-pivot[2]-distance*nz)
    const lock=power*(1-gate(error,.032,.246))
    const hunt=(retry?windowAt(u,.288,.322,.532,.598):0)*(1-lock)
    const open=windowAt(u,.073,.146,.796,.863)
    const alert=hunt>.087?gold:lock>.122?aqua:blue
    // An arm on each side of the ballast pod opens into a ducted drive.
    // Bank the pair differentially under lateral acceleration.
    const bank=.219*(windowAt(u,.152,.177,.194,.229)-windowAt(u,.674,.713,.742,.774))
    const width=.675+1.238*open
    metal.tube(x,h-.399,z,x,h+.338,z,.324,graphite,1,.511,7)
    metal.bead(x,h+.34,z,.516,bronze,1,.265)
    metal.bead(x,h-.363,z,.325,steelLight,1,.221)
    for(const side of sides){
      const dx=x+side*width*az,dz=z-side*width*ax,dy=h+.134+side*bank
      metal.tube(x,h+.115,z,dx,dy,dz,.121,steelLight,1,.084)
      metal.tube(dx,dy-.241,dz,dx,dy+.182,dz,.284,graphite,1,.332,6)
      metal.tube(dx,dy+.171,dz,dx,dy+.275,dz,.328,bronze,1,.19,6)
      metal.tube(dx,dy-.231,dz,dx,dy-.368,dz,.164,steelLight,1,.222,6)
      metal.bead(dx,dy+.266,dz,.191,graphite,1,.057)
      fx.bead(dx,dy+.329,dz,.064,alert,.563,.044)
      if(up>.001){
        const jet=.346+up*(.353+.066*cos(17*t+side))
        fx.tube(dx,dy-.346,dz,dx,dy-jet,dz,.135,blue,.222*up,.019)
      }
    }
    metal.tube(x,h+.511,z,x,h+.809,z,.038,steelLight)
    fx.bead(x,h+.832,z,.074,alert,.413+.337*sin(t*5.74))
    const bx=x+ax*.793,bz=z+az*.793
    metal.tube(x+ax*.33,h,z+az*.33,bx,h,bz,.178,bronze,1,.306,7)
    metal.tube(bx,h,bz,bx+ax*.048,h,bz+az*.048,.269,graphite,1,.243,7)
    const tx=bx+ax*.049,tz=bz+az*.049
    fx.bead(tx,h,tz,.173,alert,.308+.412*lock)
    if(lock>.001){
      fx.tube(p.x,p.y,p.z,tx,h,tz,.048,aqua,lock*.471,.024)
      for(let i=0;i<(variant===1?2:1);i++){
        const f=phase(1.25*t+i*.5)*.958,g=f+.042
        fx.tube(mix(tx,p.x,f),p.y,mix(tz,p.z,f),mix(tx,p.x,g),p.y,mix(tz,p.z,g),
          .089,blue,lock*sin(PI*f),.021)
      }
    }
    if(hunt>.001){
      const k=phase(t*1.89)
      fx.tube(p.x,p.y,p.z,p.x+nx*(2.37+k*3.47),p.y,p.z+nz*(2.37+k*3.47),
        .104,gold,hunt*(1-k)*.742,.013)
    }
    fx.bead(p.x,p.y,p.z,.151,alert,.63*max(hunt,lock))
    fx.ring(0,.784,-25,0,1,0,.694,.057,alert,.182+.27*lock)
  }
}

// Tide sailors send two lights up the lee of the vane. A delayed light
// waits astern, away from the blade, while its partner signals a recall.
// On the second bow the pair reunite and return to their own bowls.
function lantern(root,metal,fx){
  const y=new Assembly()
  for(const s of sides){
    const x=s*3.21,z=58.91
    pedestal(y,x,z,.885,.596,brass)
    handles(y,'lantern',s>0?1:0)
    y.rod(dark,[x,.885,z],[x,.966,z],.417,.541,8)
    y.rod(steel,[x-.179,.975,z],[x+.179,.975,z],.061,.061,6)
    for(const j of sides)y.rod(brass,[x+j*.459,.956,z],[x+j*.534,1.25,z],.043,.021,4)
  }
  root.add(y.buildFixed('Tide bowls'))
  return (t,s,p)=>{
    const {u,power,variant,retry,port}=s
    const dip=retry?windowAt(u,.286,.354,.386,.496):0
    const theta=tau*gate(u,retry?.448:.373,.585)*(variant===3||variant===2?-1:1)
    for(let i=0;i<2;i++){
      const side=sides[i],q=u-i*.011
      const stalled=port===!!i?dip:0
      const up=windowAt(q,.099,.309,(retry&&variant===2&&port===!!i)?.621:.65,.809)
      const reach=windowAt(q,.274,.386,.591,.665)*(1-.964*stalled)
      const foot=side*3.21
      const x=mix(foot,p.x+side*(4.4-1.11*cos(theta)),reach)
      const z=mix(58.91,p.z+5.97+side*1.27*sin(theta),reach)
      const h=mix(1.318,p.y+2.86,up)+side*.89*sin(theta)*reach-6.67*stalled
      const tint=stalled>.35?vermilion:i?aqua:gold
      const sent=windowAt(q,.071,.089,.819,.841)
      const light=(.011+.148*sent+.101*up)*(1-.876*stalled)
      const spread=.356+up*.196
      metal.tube(x,h-.27,z,x,h-.184,z,.218,bronze,1,spread,8)
      metal.tube(x,h+.253,z,x,h+.336,z,spread,bronze,1,.116,8)
      for(const j of sides){
        const r=spread*j
        metal.tube(x+r,h-.207,z,x+r*.79,h+.303,z,.038,bronze)
        if(up>.012)metal.pennant(x+.65*r,h+.258,z,x+r,h-.213,z,up*j*.778,-.333,
          up*.56*cos(t*1.22+j),i?steelLight:bronze)
        metal.pennant(x+r*.87,h-.217,z,x+r*.52,h-.217,z,.118*j,-.776*up-.074,
          up*.351*sin(t*2.71+j),i?blue:gold)
      }
      metal.tube(x,h-.204,z,x,h+.274,z,spread*.751,i?graphite:bronze,1,spread*.689,6)
      fx.tube(x,h-.18,z,x,h+.249,z,spread*.802,tint,light*(1+.094*sin(t*4.01)),spread*.74,6)
      const pull=Math.hypot(x-foot,h-1.3,z-58.91)
      const turn=pull/.127
      metal.tube(foot-.182,.975,58.91,foot-.182,.975+.062*cos(turn),58.91+.062*sin(turn),.018,bronze)
      // Each kite pays out on its own side of the dorsal fin. A signal
      // passes from the hands, around the reel, up the line and to the vane.
      metal.tube(foot,1.032,58.91,x,h-.27,z,.024,steelLight,1,.021,3)
      fx.tube(foot,1.03,59.286,foot,1.034,58.91,.021,tint,sent*.77)
      fx.ring(foot,.972,58.91,0,1,0,.417,.043,tint,.438*sent+stalled*.37)
      if(up>.001){
        const f=phase(t*.524+i*.25)*.966,g=f+.034
        fx.tube(mix(foot,x,f),mix(1.032,h-.27,f),mix(58.91,z,f),
          mix(foot,x,g),mix(1.032,h-.27,g),mix(58.91,z,g),.041,tint,sent*.689,.023,3)
      }
      const answer=power*gate(reach,.858,.996)
      if(answer>.001){
        const f=phase((variant===1?.821:.516)*t-i*.24)
        fx.tube(p.x,p.y,p.z,x,h,z,.022,tint,answer*(.101+.146*sin(PI*f)),.034)
        fx.bead(mix(x,p.x,f),mix(h,p.y,f),mix(z,p.z,f),.069,tint,answer*sin(f*PI))
      }
    }
    fx.bead(p.x,p.y,p.z,.147,dip>.38?gold:aqua,power*.423)
  }
}

const jobs={frontier,bastion,sounder,lantern}
export function serviceKit(root,model,spec,period){
  const metal=signals(root,model+' fittings',false)
  const fx=signals(root,model+' lights',true)
  const sample=jobs[model](root,metal,fx,spec,period)
  return (t,s,p)=>{
    metal.begin()
    fx.begin()
    sample(t,s,p)
    metal.finish()
    fx.finish()
  }
}
