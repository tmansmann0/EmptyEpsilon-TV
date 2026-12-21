import { Shell, vertex, sample, sides, mix, blend } from './form.js'
import { uv } from './paint.js'

export const hingeY = 196, hingeZ = 8, swing = .225

export function followJaw(v,p,w=1) {
  const y = v.y - hingeY, z = v.z - hingeZ
  const angle = p.jaw * swing * w
  v.y = hingeY + y * Math.cos(angle) + z * Math.sin(angle)
  v.z = hingeZ + z * Math.cos(angle) - y * Math.sin(angle)
}

export function muzzle(rig, face, cavity, side, upper, lower) {
  const { mouthW, mouthY, lips, male, ink, skin } = rig.a
  const lip = blend(skin,0x64364e,.16 + .11*(1-male))
  const line = blend(ink,0x240f1e,.53)
  const heights = [-(6.6 + 5*lips), -3, 0, 0, 3 + 3*lips, 8 + 6*lips]
  const colors = [skin,lip,line,line,lip,skin]
  const rows = heights.map((h, i) => sample(9, (_,t) => {
    const roll = 1 - t**2.7
    const arch = 2.25*Math.sin(t*5.5)**2 * (1-t)
    const x = side*t*mouthW
    const y = mouthY + t*t*(1+3*male) + h*roll - (i===0 ? arch : 0)
    const z = mix([125,130,127,127,130,123][i]+4*lips,105,t*t)
    const gain = [.74,.56,.27,.23,1.01,.6][i]
    return vertex(x,y,z,colors[i],gain,(v,p) => {
      const press = Math.min(1,4*p.jaw)
      const width = mouthW*(1-.116*p.jaw-.32*p.round+.115*p.wide+.16*p.smile+.1*(p.moodFear||0))
      const lift = (6*p.jaw + 7*p.frown - 14*p.smile)*t*t + 2.7*p.wide*press
      const raise = (3.5*p.jaw + 5.8*p.teeth*press)*(1-.82*p.round)
      v.x = side*t*width
      if (i>=3) followJaw(v,p,roll)
      else v.y -= raise*roll
      v.y += lift
      v.z += (10*p.round - 2*p.wide - 2*p.smile)*(1-.65*t)
    })
  }))
  const bridge = male ? 461 : 1333
  const mid = male ? [533,532,531,531,531,533,536,539,542] : [538,537,536,536,537,538,539,541,542]
  for(let i=0;i<6;i++) for (let j=0;j<9;j++) {
    const k = j/8
    const height = [-21,-6,-1,1,12,27][i]
    uv(rows[i][j],bridge+side*k*(male?97:69),mid[j]+height*(1-k*k),.97)
  }
  face.patch([upper.slice(0,9),...rows.slice(0,3)])
  face.patch([...rows.slice(3),lower.slice(0,9)])
  // Span the oral cavity with an articulated inner surface behind the teeth.
  const throat = []
  for (const i of [2,3]) {
    const inside = [0,1,2].map(j => rows[i].map(([x,y,z,u,v,c,motion],k) => {
      const color = [0x180e1a,0x0d0a16,i===2 ? 0x0b0811 : 0x2c151b][j]
      return vertex(x,y,z,color,1,(point,p) => {
        motion(point,p)
        point.y += (i===2 ? -1 : 1) * (1-k/8) * j
        if(j===1) point.z -= 5
        if(j===2) {
          point.z = 72
          point.x *= .85
        }
      })
    }))
    cavity.patch(inside)
    throat.push(inside[2])
  }
  cavity.patch(throat)
  return rows[0][8]
}

export function teeth(rig) {
  const { a, head, chin, paint } = rig
  for (const upper of [true,false]) {
    const teeth = new Shell()
    const direction = upper ? -1 : 1
    for (const s of sides) {
      for (let i = 0; i < 5; i++) {
        const cusp = i === 2 ? 2.5 : 0
        const span = a.mouthW * .18
        const slices = [0,.12,.51,.91,1].map((t,j) => {
          const v = i + t
          const x = v*span
          const y = a.mouthY + (upper?1:3) + direction * (.16*v*v - cusp*Math.sin(t*Math.PI))
          const z = (upper?114:110) - .94*v*v
          const gain = (j===0 || j===4 ? .47:1) * (upper ? 1 : .71) * (1-v*.16)
          return [[13,-5,0x2d1820],[5,-1,0x664f53],[1,0,0xab9790],[0,-2,0xb9ada2],
            [1,-7,0x2f191e]].map(([h,d,color]) =>
            vertex(s*x,y+direction*h,z+d,color,gain,(point,p) => {
              // Keep the roots inside the jaw even with a narrow chin.
              if (upper) point.y += 13*p.teeth - 8 - 5*p.jaw - 3*p.round
              else point.y = Math.min(a.mouthY+15,point.y + 2 - 2*p.teeth + 5*p.round)
            }))
        })
        teeth.patch(slices)
      }
    }
    if (!upper) {
      teeth.patch([[2,76,0x28131b],[3,89,0x3f2025],[8,101,0x4e2522],[13,96,0x27131a]]
        .map(([y,z,c]) => sample(9,(_,t) => {
          const d = 2*t-1
          return vertex(d*.72*a.mouthW,a.mouthY+y+3*d*d,z-9*d*d,c,1-.66*Math.abs(d))
        })))
    }
    teeth.attach(rig,upper ? head : chin,paint,upper ? 'Maxillary arch' : 'Lower teeth and tongue')
  }
}
