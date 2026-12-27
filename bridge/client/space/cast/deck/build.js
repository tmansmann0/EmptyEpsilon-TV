import {cinch} from './lumbar.js'
import {joinUniform} from './uniform-sleeve.js'
import {shoulderGrain} from './wardrobe.js'
import {thorax,upperBack} from './frame.js'
import {clavicles} from './neck.js'
import {lineCrewNeck} from './tee.js'
import {joinShoulders} from './shoulders.js'
import {MathUtils} from 'three'
import {fitBodice,tension,measureBodice,modelNeckline} from './bodice.js'
import {seededBuild} from './proportions.js'

const {clamp,smoothstep}=MathUtils

export function measurements(a,overrides){
  const female=a.sex==='female',osari=a.species==='osari'
  const build=seededBuild(a,overrides)

  // All panels meet on the same cross sections. These are half-widths
  // and depths measured in metres at unit stature, including garment ease.
  const {weight:w,shoulders,chest,hips,waist,belly,seat}=build
  const flesh=w*(.64+.36*w)
  const fullness=smoothstep(w,.42,1)*(.78+.22*belly)
  // Follow the frame, with a smaller response on Osari whose fins and
  // crest already extend the silhouette. Keep the skull close to its
  // portrait aspect ratio while allowing for fuller cheeks and neck.
  const frame=.52*w+.21*shoulders+.12*chest+.08*waist+.07*hips
  const medium=smoothstep(frame,.26,.58)*(osari?.76:1)
  const large=(.6*smoothstep(frame,.42,1)+.4*smoothstep(w,.4,1))*(osari?.76:1)
  const shoulder=(female?.167:.18)+.038*shoulders+.017*w+.008*chest
  return {
    build,osari,female,
    headWidth:1+.036*medium+.158*large,
    headHeight:1+.025*medium+.115*large,
    headDepth:1+.029*medium+.128*large,
    neck:1+.035*medium+.193*large,
    shoulder,armSpan:shoulder-(female?.012:.008),
    sleeve:(female?.72:.794)+.108*shoulders+.163*flesh+.04*chest,
    belt:(female?.143:.138)+.041*hips+.014*waist+.028*flesh+.010*fullness-(osari?.003:0),
    front:.100+.016*waist+.031*flesh+.022*belly+.012*fullness,
    rear:.096+.023*seat+.015*flesh+.009*hips,
    waist:(female?.108:.119)+.039*waist+.045*flesh+.009*chest+.009*hips+.013*fullness-(osari?.006:0),
    belly:.08+.022*waist+.056*flesh+.032*belly+.024*fullness,
    back:.085+.016*waist+.031*flesh+.003*seat
  }
}

// Scale the soft section between Kraylor plates over a short range.
// Neither leg placement nor the width of the hip armour moves with it.
export const kraylorWaist=(a,value)=>Number.isFinite(value)?clamp(value,0,1):.61*a.weight+.39*a.extra

export function fitBuild(r){
  const fit=r.fit,{build}=fit
  for(const arm of r.arms){
    arm.upper.position.x=arm.side*fit.shoulder
    arm.upper.position.y=-.023+.009*build.shoulders-(r.armholes?.012:0)
    arm.clearance=Math.max(-.014,.68*(fit.belt-.18)+.19*(.202-fit.shoulder)+.014*(build.weight-.3)+.005)
    if(r.look?.skirt)arm.clearance+=fit.osari?.047:.022
  }
  // Use the same body landmarks for every garment on this build.
  fit.waistSpan=Math.max(fit.belt*(fit.female?.741:.81),fit.waist-(fit.female?.004:.002)+.013*build.weight)
  fit.waistDepth=fit.belly-.003+.012*build.weight
  fit.waistBack=fit.back-.008+.013*build.weight
  fitBodice(r,fit)
  if(!fit.female)thorax(r)
  tension(r)
  if(!r.look)joinUniform(r)
  if(r.armholes)joinShoulders(r)
  if(r.look?.id==='tee')lineCrewNeck(r)
  if(r.look?.skirt)clavicles(r)
  upperBack(r)
  const edgeStart=r.body.xyz.length/3
  r.gownEdge?.()
  delete r.gownEdge
  r.body.settle()
  modelNeckline(r,edgeStart)
  r.necklace?.()
  delete r.necklace
  if(r.armholes&&r.arms[0].blade)shoulderGrain(r,edgeStart)
  cinch(r)
  measureBodice(r,fit)
  delete r.body.settle
  return build
}
