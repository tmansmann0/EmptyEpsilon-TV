import { vertex, randomSequence, clamp } from './model.js'

// Pin each lock to its own follicle. The moustache rides on the upper lip
// while the jaw carries the lower tufts around its hinge.
function tuft(ref, x, y, z, color, gain, fan = 0) {
  const [rx,ry,rz,,,,muscle] = ref
  return vertex(rx+x,ry+y,rz+z,color,gain,(p,pose) => {
    p.set(rx,ry,rz)
    if (muscle) muscle(p,pose)
    p.x += x + fan*pose.round
    p.y += y
    p.z += z
  })
}

export function whiskers(surface, side, a, upper, chin, cheek) {
  if (a.beard==='none' || a.beard==='stubble') return
  const random = randomSequence(a.seed+side*215)
  const color = a.hairColor.clone().multiplyScalar(.73)
  // Taper small locks across the broad planes. Both ends inherit the
  // muscle weights of the hair beneath, including on rounded vowels.
  function feather(roots,tips,direction) {
    for (let i=1;i<roots.length;i++) {
      const width = .58+random()*.82
      const drift = side*direction*(1+random()*2)
      const gain = .57+random()*.51
      const start = surface.points.length
      surface.points.push(
        tuft(roots[i],-width,-.5,.38,color,gain*.73),
        tuft(roots[i],width,0,.54,color,gain),
        tuft(tips[i],drift,.5+1.8*random(),.7,color,gain*.74))
      surface.faces.push(start,start+1,start+2)
    }
  }
  const fleck = upper.map(()=>.55+random()*.66)
  const mustache = [[-8,-1,.35],[-6,2,.76],[-2,4,.91],[0,3,.66],[1,1,.39]]
    .map(([dy,dz,gain],row)=>upper.map((ref,i)=>{
      const t = i/(upper.length-1)
      const sweep = 1.3+Math.sin(t*Math.PI)*1.7
      const x = i ? side*(sweep*(.16+row*.38)+.68*random()) : 0
      const dip = i===0 ? 1.8-row*.7 : i===1 ? 0 : -.65
      const y = dy+dip+((row===4 ? 4 : 2)*t**4)+(i ? random()*1.65 : 0)
      // The outer whiskers flex less than the skin when the lips purse.
      return tuft(ref,x,y,dz+1.8,color,gain*fleck[i],side*t*(1+row*.98))
    }))
  surface.patch(mustache)
  feather(mustache[2],mustache[4],1)
  if (a.beard==='mustache') return
  const full = a.beard==='full'
  const count = full ? chin[0].length : 9
  const texture = chin[0].map(()=>.54+random()*.72)
  const length = full ? 8 : 6
  const jaw = chin.map((line,row)=>line.slice(0,count).map((ref,i)=>{
    const t = i/(count-1)
    const spread = full ? t*5 : t*7
    const x = side*spread*row*.24
    const top = -6*clamp(1-i/4) - (full ? 4*t : 0)
    const y = [top,0,1,3,length][row] + (i ? random()*3.5 : 0)
    const z = [1,5,7,7,4][row] + (i ? random()*2.6 : 0)
    return tuft(ref,x,y,z,color,texture[i]*[.54+.13*t,.75,.85,.68,.4][row])
  }))
  surface.patch(jaw)
  for (let j=0;j<4;j++) feather(jaw[j],jaw[j+1],-1)
  if (!full) return
  // Carry the chin section through the sideburns. The top boundary
  // slopes up and behind the cheekbone, breaking up its painted edge.
  const edge = jaw[0].slice(-cheek[0].length)
  const rows = cheek.slice(0,2).map((row,j)=>row.map((ref,i)=>{
    const t = i/(row.length-1)
    const y = (j ? 5*(1-t) : 14-22*t) + random()*5
    const x = side*((j ? 3 : 6)*(1-t)+t)
    const streak = texture[count-row.length+i]
    return tuft(ref,x,y,(j ? 4 : 1)+random()*2,color,streak*(j ? .62 : .47)+random()*.14)
  }))
  surface.patch([...rows,edge])
  feather(rows[0],rows[1],-1)
  feather(rows[1],edge,-1)
}
