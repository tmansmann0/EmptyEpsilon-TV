import {makeWalkPlan} from './walk-plan.js'
import {makeGait} from './gait.js'
export {walkSpeeds} from './gait.js'
import {generateNPC,characterNPC} from '../../../npc.js'
import {raceBy,factionBy} from '../../../peoples/catalog.js'
import {rig,sides} from './geometry.js'
import {jacket,boots} from './tailor.js'
import {sleeve,tools} from './equipment.js'
import {animator} from './transition.js'
import {ethereal} from './ethereal.js'
import {skandar} from './skandar.js'
import {cameraHead} from './nonhuman-faces.js'
import {hive} from './hive.js'
import {utensils} from './utensils.js'
import {wardrobe} from './wardrobe.js'
export {deckOutfits,outfitsFor} from './wardrobe.js'
import {fitBuild,measurements,kraylorWaist} from './build.js'

export const deckActions=Object.freeze(['idle','walk','guide','repair','carry','greet','inspect','haul','salute',
  'run','negotiate','panic','relief','surrender','eat','scan','spray','handoff','help',
  'applaud','dance','pose','pet','cheer','stroll','hurry','receive'])

function limb(r,parent,name,s,x,y,z,A,B,foot=false,aux=false){
  const label=name+(s>0?'.L':'.R')
  const upper=r.joint(parent,(foot?'Thigh':'Arm')+label,s*x,y,z)
  const lower=r.joint(upper,(foot?'Shin':'Forearm')+label,0,-A)
  const end=r.joint(lower,(foot?'Foot':'Hand')+label,0,-B)
  return {upper,lower,end,side:s,label,A,B,aux}
}

// Duty takes precedence over the seeded chassis when the job needs hands.
export function ghostForm(seed,role,form){
  if(form==='floating'||form==='full')return form
  if(['guide','repair','haul','carry','marshal','engineer','mechanic','spray','eat','scan','handoff','receive','surrender','help','pet'].includes(role))return 'full'
  return (Math.imul(seed^(seed>>>16),0x9e3779b1)>>>30)===1?'full':'floating'
}

// Same identity in workwear and in the training kit. A separate stream
// leaves the existing hair colour, build, uniform and animation untouched.
export function portraitFor(seed,override){
  if(override==='classic'||override==='dawn'||override==='dusk')return override
  let bits=Math.imul(seed^0x542771,0x7feb352d)
  bits=Math.imul(bits^(bits>>>15),0x846ca68b)
  const slot=(bits^(bits>>>16))>>>27
  return slot===15||slot===16?'dawn':slot===17||slot===18?'dusk':'classic'
}

// Synchronous. The hangar owns all placement and motion through the scene.
// Time is absolute in seconds, so a culled crew member can resume mid-stride.
export function createDeckActor({species,faction,role='idle',seed=1,sex,form,build,outfit,portrait}={}){
  const race=raceBy(species)||raceBy(factionBy(faction)?.primary)||raceBy('human')
  const post=factionBy(faction)||factionBy(race.home)
  const duty=({guide:'flight',marshal:'flight',repair:'engineering',engineer:'engineering',
    mechanic:'engineering',salute:'command',officer:'command',captain:'command',greet:'command'})[role]
  const look=post.looks.find(l=>l.uniform===duty)
  const tavi=race.id==='skandar'&&seed===202602&&post.id===race.home
  const a=tavi?characterNPC(race.fullBody.preset):generateNPC({species:race.id,sex,faction:post.id,seed:(seed&0x7fffffff)||2147483647,uniform:look?.uniform})
  if(!tavi&&look){a.cloth=look.cloth;a.trim=look.trim;a.uniform=look.uniform}
  const [,second,accent,light]=post.colors
  const sk=a.species==='skandar',kr=a.species==='kraylor',kt=a.species==='ktlitan',
    ar=a.species==='arlenian',ghost=a.species==='ghost',ex=a.species==='exuari'
  const {root,base,body,glow,joint,finish}=rig()
  const y=kt?.82:.923
  const hip=joint(base,'Pelvis',0,y),spine=joint(hip,'Spine',0,.068)
  const chest=joint(spine,'Thorax',0,(kt?.42:.49)-.068)
  const neckHeight={kraylor:.234,osari:.215,exuari:.22,human:.187+.014*a.extra,skandar:.232}
  const reach={kraylor:.063,osari:.021,exuari:.035,human:.018,ktlitan:.045}
  const head=joint(chest,'Head',0,neckHeight[a.species]??.262,reach[a.species]??.011)
  const width=a.species==='human'?1:kr?1.21:sk||ex?.91:kt||ar||ghost?.91+.15*a.weight:
    (a.sex==='female'?.843:.927)+.133*a.weight
  const floating=ghost&&ghostForm(a.seed,role,form)==='floating'
  const r={root,floating,base,hip,spine,chest,head,body,glow,joint,a,sk,kr,ex,kt,ar,ghost,post:post.id,
    y,width,cloth:a.cloth,second,light,accent,arms:[],legs:[],ties:[],offset:7.1*a.cheeks+.34*a.age}
  const t=((Math.imul(a.seed^(a.seed>>>13),0x6d2b79f5)>>>0)+.5)/4294967296
  const mean=race.fullBody.scale
  base.scale.setScalar(sk&&a.seed===202602?1:mean*(.895+.21*t))
  if(a.species==='human'||a.species==='osari'){
    r.portrait=portraitFor(a.seed,portrait??(a.species==='human'?'classic':undefined))
    r.fit=measurements(a,build)
    r.look=wardrobe(a,role,outfit)
    if(r.look){
      if(r.look.study||!r.fit.osari&&(r.look.skirt||r.look.id==='tee'))r.fit.shoulder-=r.fit.female?.012:.008
      r.cloth=a.cloth=r.look.cloth
      r.second=r.look.second
      r.accent=a.trim=r.look.trim
      r.light=r.look.light
    }
  }
  if(kr)r.waist=kraylorWaist(a,build?.waist)
  let secondary
  if(floating)secondary=cameraHead(r)
  else if(ar||ghost)secondary=ethereal(r)
  else if(kt)secondary=hive(r)
  else{
    if(!sk)jacket(r)
    for(const s of sides){
      const leg=limb(r,hip,'',s,.102,0,0,.422,.432,true)
      if(!sk)boots(r,leg)
      r.legs.push(leg)
    }
  }
  if(!floating)for(const s of sides){
    const arm=limb(r,chest,sk?'.High':'',s,.209*width,0,kt?.09:0,.316,.278)
    if(a.species==='osari')arm.upper.position.set(s*.2*width,-.019,0)
    if(sk)arm.fingers=joint(arm.end,'Grip'+arm.label,0,-.081)
    else sleeve(r,arm)
    r.arms.push(arm)
  }
  if(sk)for(const s of sides){
    const aux=limb(r,chest,'.Low',s,.161,-.192,-.039,.283,.254,false,true)
    aux.fingers=joint(aux.end,'Grip'+aux.label,0,-.081)
    r.arms.push(aux)
  }
  const fitted=r.fit?fitBuild(r):null
  for(const arm of r.arms)if(arm.cap)arm.cap.position.copy(arm.upper.position)
  if(!floating){
    tools(r)
    utensils(r)
    joint(r.arms[0].end,'Handoff',0,-.09,.037)
  }
  const {lit,dispose:release}=finish()
  const fullRig=sk?skandar(r):null
  // Mesh attributes now own the storage. Drop the authoring arrays.
  r.body=r.glow=null
  root.name='Deck • '+a.name
  root.userData={species:a.species,faction:post.id,role,seed,character:a.character,sex:a.sex,form:floating?'floating':'full',stature:base.scale.y,uniform:a.uniform}
  if(fitted){
    root.userData.portrait=r.portrait
    root.userData.build=fitted
    root.userData.outfit=r.look?.id??'uniform'
  }
  if(kr)root.userData.build={waist:r.waist}
  let disposed=false
  const rest=deckActions.includes(role)||(sk&&role==='juggle')?role:'idle'
  r.gait=makeGait(r)
  const sample=animator(r,lit,secondary,fullRig)
  function update(seconds,action=rest,transition){
    if(!disposed)sample(seconds,action,transition)
  }
  function dispose(){
    if(disposed)return
    disposed=true
    root.removeFromParent()
    fullRig?.dispose()
    release()
  }
  update(0)
  function walkPlan(keys,options){
    return makeWalkPlan(r.gait.scale,keys,{period:r.gait.period,cycle:options?.cycle})
  }
  return {root,update,walkPlan,dispose}
}
