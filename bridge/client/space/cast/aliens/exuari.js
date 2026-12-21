import { clamp } from './mesh.js'
import { attach, pigments } from './sculpt.js'
import model from './exuari-model.js'

// The long nose stays clear of the lip roll. Direct the folded lids, throat,
// jaw and cheek lights independently so the actor can talk through a cue.
export function exuari(r) {
  const {a}=r
  const count=['bare','crop','swept','long','curled','braid'].indexOf(a.hair)
  const width=(r.group?.width??1)+.17*(a.weight-.5)
  attach(r,model,'Exuari',{
    Snout:2*a.nose-1,'Jaw width':2*a.jaw-1,Scutes:2*a.cheeks-1,
    Hood:1.35*(.5-a.brow)
  },pigments(model,a),width,p=>{
    const resolve=p.moodResolve??0, wary=p.moodWary??0, concern=p.moodConcern??0
    const anger=p.moodAnger??0, relief=p.moodRelief??0, surprise=p.moodSurprise??0
    const fear=p.moodFear??0, grief=p.moodGrief??0
    const attention=1-p.blink, bias=p.browBias*(1-.96*wary)
    const part=.50*surprise+.21*fear+.02*relief
    const jaw=clamp(p.jaw*(.81+.22*a.lips)*(1-.24*p.wide)+part*(1-p.jaw))
    const glow=.78+.3*p.energy+.26*relief+surprise+1.4*anger-.55*grief-.62*fear
    r.skin.uniforms.spots.value.set(count,3.9+2.6*a.extra,glow,
      Math.max(-1,Math.min(1,.42*bias-.98*wary)))
    return {
      Open:jaw,Round:p.round*(1-.62*p.wide)+.11*surprise,Spread:p.wide+.37*fear,
      Tongue:clamp(.26*p.teeth+.37*p.wide+.44*jaw),
      Smile:.57*p.smile, Frown:clamp(.53*p.frown+.42*resolve+.32*wary+.55*concern+
        .69*anger+.29*surprise+.36*fear+.65*grief+.18*relief),
      Press:anger, Sneer:.33*p.browBias, Flare:p.flare, Cheeks:.48*p.smile-.42*grief,
      Blink:p.blink,'Gaze X':p.gazeX*attention,'Gaze Y':p.gazeY*attention,
      'Brow tilt':bias,Dilate:(.68*fear+.22*wary+.18*concern-.13*anger)*attention,
      Widen:(.91*surprise+1.08*fear+.51*(a.eyeShape-.5))*attention,
      Lids:clamp(.64*p.squint*(1-wary)+.25*resolve+.22*anger+.45*relief+.65*grief+.07*concern)*attention,
      Anger:anger, Concern:concern+1.45*fear+.28*surprise+.37*relief,
      Grief:grief, Lift:.69*surprise+.39*fear+.36*relief-.38*resolve
    }
  })
}
