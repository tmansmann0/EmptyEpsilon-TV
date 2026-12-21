import { clamp } from './mesh.js'
import { attach, pigments } from './sculpt.js'
import model from './kraylor-model.js'

export function kraylor(r) {
  const {a}=r
  const colors=pigments(model,a)
  const width=(r.group?.width??1)+.16*(a.weight-.5)
  attach(r,model,'Kraylor',{
    Snout:2*a.nose-1,'Jaw width':2*a.jaw-1,Scutes:1.5*(a.cheeks-.5),
    Crown:2*a.extra-1,'Brow up':.42*(a.brow-.5)
  },colors,width,p=>{
    const fear=p.moodFear??0, concern=p.moodConcern??0
    const jaw=clamp((p.jaw*(.87+.24*a.lips)+.065*fear)*(1-.22*p.wide))
    const lids=(a.eyeShape-.5)*1.4-.98*p.squint+.51*p.browRaise+.87*fear
    const watch=(1-p.blink)*(1+.22*lids)
    return {
      Open:jaw, Round:p.round*(1-.58*p.wide), Spread:p.wide, Smile:p.smile,
      Tongue:clamp(.62*p.teeth+.24*p.wide+.05*jaw),
      Frown:p.frown, Flare:p.flare, 'Brow up':p.browRaise, 'Brow tilt':p.browBias,
      Anger:p.browFurrow, Concern:concern+.82*fear,
      Blink:p.blink,Lids:lids*(1-p.blink),'Gaze X':p.gazeX*(1-p.blink),'Gaze Y':p.gazeY*watch
    }
  })
  if(a.hair!=='bare') for(const side of [-1,1]){
    attach(r,model,side===1?'Horn.L':'Horn.R',{
      Hook:Number(a.hair==='crop'),Long:Number(a.hair==='long'),
      Broken:Number(a.hair==='curled' && side===a.scarSide)
    },colors,width)
  }
}
