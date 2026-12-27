import { movement, ease, clamp, mix } from './choreography.js'

const {PI,sin}=Math
export const gate=(u,a,b)=>ease((u-a)/(b-a))
export const windowAt=(u,a,b,c,d)=>gate(u,a,b)-gate(u,c,d)
export const bridgeDeck=43.827
export const liftHome=.249

// Midpoint and half-spacing of each handrail in hull space. The same
// pair of points is used for the meshes, the crowd and the close actors.
export function controls(model,i){
  const side=i?1:-1
  switch(model){
    case 'frontier':return i?
      {x:31.577,y:1.119,z:49.39,dx:0,dz:.155}:
      {x:31.038,y:1.112,z:44.65,dx:0,dz:.183}
    case 'bastion':return {x:side*3.18,y:1.098,z:39.226,dx:.177,dz:0}
    case 'lantern':return {x:side*3.21,y:1.041,z:59.458,dx:-.163,dz:0}
  }
}

export function liftAt({u,retry}){
  const test=windowAt(u,.132,.258,.486,.604)
  const back=retry?windowAt(u,.639,.709,.752,.815):0
  return liftHome+10.27*test+6.87*back
}

// Keep all excursions within the work mesh's measured stroke. These are
// absolute samples of the command. Never feed yesterday's error into it.
export function driveStroke(u,a,variant){
  const chatter=windowAt(u,.181,.217,.283,.354)
  const catchAt=variant===4?.42:.67
  return clamp(mix(a,catchAt+.034*sin(u*186),chatter)
    -.084*windowAt(u,.702,.72,.724,.738))
}
// The scheduled sweep includes a hunting error in a failed turn.
// Keep the drone on its commanded arc while the receiver oscillates.
export function bearing({u,a,retry,elapsed}){
  return retry?a-.07*sin(elapsed*1.27)*windowAt(u,.43,.461,.613,.712):a
}
export function faultMotion(model,state){
  const {u,a,variant,retry}=state
  switch(model){
    case 'frontier':return retry?driveStroke(u,a,variant):a
    case 'bastion':{
      if(!retry)return a
      const caught=mix(a,.594+.044*sin(94*u),windowAt(u,.14,.18,.353,.431))
      return clamp(caught-(variant===4?.12*windowAt(u,.48,.512,.53,.556):0))
    }
    case 'sounder':
      return retry?clamp(mix(bearing(state),.53+.42*sin(u*39+variant),windowAt(u,.281,.365,.514,.601))):a
    case 'lantern':{
      // The lead vane answers the returning lights. If one fails to rise,
      // dip the vane before repeating the invitation.
      const bow=windowAt(u,.34,.406,.443,.521)
      return clamp(a*(1-(retry?.42:.071)*bow))
    }
    default:return a
  }
}

// A separate pressure basket rides outside the swept wing. The mechanic
// travels with the deck while the operator stays clear of the nozzle cone.
function frontier(p,s,i){
  const {retry,variant}=s
  if(i===0){
    const f=-PI/2
    const a=movement([31.48,44.65,f])
    a.until(.055*p,'idle').until(.116*p,'scan',f)
      .until(.208*p,'inspect',f)
      .until(.257*p,retry?'help':'point',retry?[33.02,50.4]:f)
      .until(.301*p,retry?'panic':'scan',f)
      .until(.379*p,'diag',f)
      .until(.436*p,retry?'relief':'inspect',f)
      .until(.512*p,'guide',[33.02,50.4])
      .until(.602*p,'idle',f)
    if(retry){
      a.until(.658*p,'negotiate',[33.02,50.4])
        .until(.719*p,'scan',f).until(.767*p,'diag',f)
        .until(.819*p,'inspect',f)
    }else{
      a.until(.707*p,'chat',[33.02,50.4])
        .until(.764*p,variant?'scan':'greet',f).until(.822*p,'inspect',f)
    }
    return a.until(.876*p,variant===4?'relief':'salute',f).until(p,'idle',f)
  }
  const home=[33.02,50.4,-2.18]
  const post=[31.21,49.39]
  const a=movement(home)
  a.until(.036*p,'idle').go(33.51,44.61).until(.153*p,'guide',[31.48,44.65])
    .until(.211*p,'inspect',[25.83,42.1])
  if(retry){
    a.hold(1.8,'panic',post).go(33.09,49.39,'run',2.8)
      .go(32.02,49.39,'hurry',1.65).until(.327*p,'diag',post)
      .until(.362*p,'help',[31.48,44.65])
      .until(.419*p,variant===4?'scan':'relief',post)
  }else{
    a.go(33.09,49.39,'walk').go(32.02,49.39).until(.326*p,'scan',post)
      .until(.414*p,variant===0?'idle':'point',[31.48,44.65])
  }
  a.until(.459*p,'scan',post).go(33.51,46.32)
    .until(.596*p,'guide',[31.48,44.65])
    .until(.641*p,retry?'negotiate':'greet',[31.48,44.65])
  if(retry){
    a.go(33.09,49.39,'hurry',1.65).go(32.02,49.39)
      .until(.738*p,'diag',post).until(.779*p,'salute',[31.48,44.65])
  }else a.until(.735*p,variant===3?'camera':'chat',[31.48,44.65])
  return a.back().until(.838*p,'inspect',home[2])
    .until(.886*p,retry?'cheer':'relief',home[2]).until(p,'idle',home[2])
}

function bastion(p,s,i){
  const side=i?1:-1,loose=s.port!==!!i,winch=[3.18*side,39.71]
  const home=[3.16*side,32.62,0]
  const a=movement(home)
  a.until(.036*p,'idle').until(.079*p,'salute',0)
    .go(3.17*side,36.71).until(.167*p,'inspect',[0,40])
  if(s.retry){
    if(loose){
      a.hold(1.52,'help',winch).go(3.18*side,38.81,'hurry',1.65)
        .until(.305*p,'diag',winch).hold(1.24,'panic',[0,43])
        .until(.378*p,'diag',winch).until(.43*p,'relief',[0,41])
    }else{
      a.until(.23*p,'point',[0,43]).go(3.18*side,38.81)
        .until(.315*p,'scan',winch).until(.432*p,'guide',[-3.18*side,38.81])
    }
  }else{
    a.go(3.18*side,38.81).until(.264*p,loose?'scan':'inspect',winch)
      .until(.346*p,s.variant===1?'salute':'chat',[-3.18*side,38.81])
      .until(.427*p,loose?'diag':'scan',winch)
  }
  a.until(.489*p,'inspect',[0,45.8])
  if(s.variant===4)a.until(.556*p,loose?'diag':'help',winch)
  else a.until(.561*p,s.variant===3?'camera':'salute',[0,45.8])
  return a.go(3.16*side,36.14).until(.664*p,loose?'guide':'inspect',[0,39])
    .back().until(.766*p,'inspect',0)
    .until(.842*p,s.variant===3?'applaud':s.retry&&loose?'relief':'salute',0)
    .until(p,'idle',0)
}

function sounder(p,s,i){
  const side=i?1:-1
  const home=[side*2.19,-26.36,-side*.991]
  const a=movement(home)
  a.until(.045*p,'idle').until(.12*p,i?'guide':'scan',[0,-25])
    .go(3.23*side,-23.25).until(.238*p,'inspect',-.338)
    .until(.291*p,'scan',0)
  if(s.retry){
    a.hold(1.47,i?'point':'panic',-.76)
      .go(5.76*side,-19.01,i?'hurry':'run',i?1.65:2.8)
      .until(.407*p,'help',[0,-20])
      .until(.46*p,i?'point':'scan',-1.16)
      .go(2.8*side,-22.18,'hurry',1.65)
      .until(.572*p,i?'guide':'scan',-.55)
  }else{
    a.go(4.38*side,-20.67)
      .until(.419*p,s.variant===1?'camera':'point',-.78)
      .until(.504*p,'scan',-1.03).go(2.8*side,-22.18)
  }
  return a.until(.635*p,s.retry?'relief':'inspect',-.99)
    .until(.701*p,s.variant===3||s.retry?'cheer':'point',-.799)
    .back().until(.822*p,i?'guide':'inspect',home[2]).until(p,'idle',home[2])
}

function lantern(p,s,i){
  const side=i?1:-1,delayed=s.retry&&s.port===!!i
  const home=[side*4.63,60.39,-side*2.28],bowl=[side*3.21,58.91]
  const a=movement(home)
  a.until(.035*p,'idle').go(3.21*side,59.92)
    .until(.103*p,'handoff',bowl).until(.171*p,i?'guide':'greet',bowl)
    .go(4.04*side,60.62).until(.296*p,'inspect',[0,35])
  if(s.retry){
    a.until(.365*p,delayed?'help':'point',bowl)
      .until(.425*p,delayed?'inspect':'greet',[-side*4.04,60.62])
      .until(.526*p,delayed?'relief':'guide',[0,35])
  }else{
    a.until(.38*p,s.variant===3?'dance':'salute',[0,35])
      .until(.493*p,i?'greet':'salute',[-side*4.04,60.62])
  }
  return a.until(.608*p,s.variant===1?'pose':'cheer',[0,35])
    .until(.683*p,delayed?'applaud':'inspect',[0,35])
    .go(3.21*side,59.92).until(.806*p,'guide',bowl)
    .until(.842*p,'receive',bowl).back().until(p,'idle',home[2])
}

const jobs={frontier,bastion,sounder,lantern}
export function watch(model,period,s,i){return jobs[model](period,s,i)}
