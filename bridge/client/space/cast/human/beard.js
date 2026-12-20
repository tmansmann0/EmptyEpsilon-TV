import { vertex, randomSequence, clamp } from './model.js'

// Pin each lock to its own follicle. The moustache rides on the upper lip
// while the jaw carries the lower tufts around its hinge.
function tuft(ref, x, y, z, color, gain, fan = 0, skin = 0) {
  const [rx,ry,rz,,,,muscle] = ref
  const lock = vertex(rx+x,ry+y,rz+z,color,gain,(p,pose) => {
    p.set(rx,ry,rz)
    if (muscle) muscle(p,pose)
    p.x += x + fan*pose.round
    p.y += y
    p.z += z
  })
  // Sample the skin underneath each root. The tip fades back to the
  // hair pigment without transparent edges or a second lighting pass.
  lock.plate = [ref.plate[0],ref.plate[1],skin]
  return lock
}

export function whiskers(surface, side, a, upper, chin, cheek) {
  if (a.beard==='none' || a.beard==='stubble') return
  const random = randomSequence(a.seed+side*215)
  const color = a.hairColor.clone().multiplyScalar(.73)
  const full = a.beard==='full'
  // Pale hair transmits more of the complexion in the thinnest areas.
  const pale = clamp(.62*a.hairColor.r+.73*a.hairColor.g+.17*a.hairColor.b)
  // Taper small locks across the broad planes. Both ends inherit the
  // muscle weights of the hair beneath, including on rounded vowels.
  function feather(roots,tips,direction,cheek=false) {
    for (let i=1;i<roots.length;i++) {
      const width = .58+random()*.82
      const drift = side*direction*(1+random()*2)
      const gain = (cheek ? .51 : .57)+random()*.51
      const start = surface.points.length
      const blend = roots[i].plate[2]*.83
      surface.points.push(
        tuft(roots[i],-width,-.5,.38,color,gain*.73,0,blend),
        tuft(roots[i],width,0,.54,color,gain,0,blend*.66),
        tuft(tips[i],drift,.5+1.8*random(),.7,color,gain*.74,0,tips[i].plate[2]*.7))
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
      return tuft(ref,x,y,dz+1.8,color,gain*fleck[i],side*t*(1+row*.98),row===0 ? .6 : 0)
    }))
  surface.patch(mustache)
  feather(mustache[2],mustache[4],1)
  if (a.beard==='mustache') return
  const count = full ? chin[0].length : 9
  const texture = chin[0].map(()=>.54+random()*.72)
  const length = full ? 8 : 6
  const jaw = chin.map((line,row)=>line.slice(0,count).map((ref,i)=>{
    const t = i/(count-1)
    const spread = full ? t*5 : t*7
    const turn = full && !row ? t*t : 0
    const x = side*(spread*row*.24 + 1.65*turn)
    const top = -6*clamp(1-i/4) - (full ? 4*t : 0)
    const y = [top,0,1,3,length][row] + (i ? random()*3.5 : 0)
    const z = [1,5,7,7,4][row] + (i ? random()*2.6 : 0) + 7*turn
    const fade = [(.46+.42*pale)*(full ? .78-.5*t : .61),.08*pale,0,0,0][row]
    return tuft(ref,x,y,z,color,texture[i]*[.54+.13*t,.75,.85,.68,.4][row],0,fade)
  }))
  surface.patch(jaw)
  for (let j=0;j<4;j++) feather(jaw[j],jaw[j+1],-1)
  if (!full) return
  // Carry the chin section through the sideburns. The top boundary
  // slopes up and behind the cheekbone, breaking up its painted edge.
  const edge = jaw[0].slice(-cheek[0].length)
  const rows = cheek.slice(0,2).map((row,j)=>row.map((ref,i)=>{
    const t = i/(row.length-1)
    const y = (j ? 4*(1-t) : 15-21*t) + random()*4
    const x = side*(j ? .61+2*(1-t) : 1.9*(1-t))
    const streak = texture[count-row.length+i]
    // Ease the inner edge into the moving corner of the mouth.
    const corner = clamp(1-i/2)
    const blend = j ? (.42-.17*t)*(.33+.67*pale) + .36*corner : .75+.21*pale-.16*t
    return tuft(ref,x,y,(j ? 2.5 : .15)+random()*1.4,color,streak*(j ? .69 : .5)+random()*.15,
      j && !i ? side*11 : 0,blend)
  }))
  surface.patch([...rows,edge])
  feather(rows[0],rows[1],-1,true)
  feather(rows[1],edge,-1,true)
}
