// Use identical heads, builds and viewing order in Blender and the motion study.
import {cuts,fields} from '../../../client/space/cast/deck/proportions.js'

const athletic=Object.fromEntries(fields.map((k,i)=>[k,cuts.Athletic[i]]))
export const base=[
  {species:'human',faction:'usn',sex:'female',seed:31,build:athletic},
  {species:'osari',faction:'tide',sex:'female',seed:31,build:athletic},
  {species:'human',faction:'navy',sex:'male',seed:65,build:athletic},
  {species:'osari',faction:'tide',sex:'male',seed:96,build:athletic}
]

export const styles=['classic','dawn','dusk']
const lineup=[base[0],base[2],base[1],base[3]]
const titled=portrait=>portrait[0].toUpperCase()+portrait.slice(1)
export const dressed=portrait=>lineup.map(spec=>({...spec,portrait,outfit:'study',label:titled(portrait)}))
export const comparisons=styles.flatMap(dressed)

// A second cast shows both cuts on independent, normally seeded builds.
function samples(species,faction,seeds){
  return seeds.map((seed,i)=>{
    const sex=i<4?'female':'male',portrait=(i&2)?'dusk':'dawn'
    return {species,faction,sex,seed,portrait,label:titled(portrait),outfit:'uniform'}
  })
}
export const humans=samples('human','usn',[90,177,64,334,77,156,276,129])
export const osari=samples('osari','tide',[113,185,3,328,12,4,56,214])
export const principals=[humans[2],humans[4],osari[2],osari[5]]
