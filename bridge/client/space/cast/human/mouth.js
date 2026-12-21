import { uv } from './portrait.js'
import { whiskers } from './beard.js'
import { Surface, vertex, joint, sample, sides, bell, mix, clamp } from './model.js'

const line = 234
const hinge = 179
const angle = .218

function palate({ head, paint, animate }) {
  const jaw = joint(head, 'Mandible', 0, hinge, 0)
  const interior = new Surface()
  // Let the cavity narrow with the chin so its corners stay behind the
  // cheek even when the officer looks up.
  interior.patch([[216,42,53,'#23101c'],[235,42,53,'#130c15'],[250,39,53,'#21121a'],[259,19,41,'#2d171d']]
    .map(([y,width,z,color]) => sample(17, (_,t) => {
      const x = (2*t-1)*width
      return vertex(x,y,z-x*x*.009,color)
    })))
  interior.mount(head,paint,'Oral cavity')
  const tongue = new Surface()
  tongue.patch([[223,65,.12],[227,72,.56],[232,76,1],[241,78,.58]]
    .map(([y,z,gain]) => sample(17, (_,t) => {
      const x = t*51-25.5
      return vertex(x,y+x*x*.012 + bell(x,0,5),z-x*x*.016,'#57282f',gain)
    })))
  tongue.mount(jaw.body,paint,'Tongue')
  const enamel = paint.clone()
  for (const bottom of [false,true]) {
    const arch = new Surface()
    for (const side of sides) {
      let x0 = 0
      for (const width of bottom ? [6.7,6.3,6.2,5.5,4.8,4] : [9,8,6.5,5.7,4,3]) {
        arch.patch([[-13,-3,.11],[-6,-.4,.59],[-1.5,0,1],[-.3,-.5,.85],[0,-2,.54]]
          .map(([h,z,gain]) => sample(5, (j,t) => {
            const x = x0 + width*t
            const edge = j === 0 || j === 4 ? 1 : 0
            const y = line + (bottom ? 3-h+edge*.53 : h-edge*.53) - x*x*.0018
            const depth = (bottom ? 86 : 90) + z - x*x*.018 - edge*.85
            return vertex(side*x,y,depth,bottom ? '#877065' : '#ae9686',
              gain*(1-.48*edge)*clamp(1-(x/36)**2))
          })))
        x0 += width
      }
    }
    arch.mount(bottom ? jaw.body : head,enamel,bottom ? 'Lower teeth' : 'Upper teeth')
  }
  animate.push(pose => {
    jaw.bone.rotation.x = angle * pose.jaw
    jaw.bone.position.z = 4 * pose.jaw
    enamel.color.setScalar(.46 + .39*pose.teeth - .22*pose.round)
  })
}

// Weight vertices back toward the ear hinge as they leave the chin.
function rotate(p, pose, strength) {
  const turn = angle*pose.jaw, y = p.y-hinge, z = p.z
  p.y += strength*(y*(Math.cos(turn)-1)+z*Math.sin(turn))
  p.z += strength*(z*(Math.cos(turn)-1)-y*Math.sin(turn)+4*pose.jaw)
}

export function mouth(rig, side, face, detail, beard, top) {
  if (side === -1) palate(rig)
  const { a } = rig
  const pigment = a.skin.clone().multiply({r: .87, g: .49, b: .65})
  const fullness = .73 + a.lips*.68 - .13*a.male - .16*a.age
  const rows = [
    // Vertical offset, depth, pigment, tone, pull, jaw weight
    [-18,102,a.skin,.93,.21,0],
    [-10,105,a.skin,.98,.78,0],
    [-8,106,pigment,.97,1,0],
    [-4,108,pigment,.83,1,0],
    [-.8,105,pigment,.44,1,0],
    [0,101,'#28141f',.67,1,0],
    [0,101,'#28141f',.67,1,1],
    [1.5,106,pigment,.54,1,1],
    [5.4,109,pigment,1.22,1,1],
    [9.8,105,pigment,.97,.89,1],
    [11,103,a.skin,.76,.76,1],
    [17,99,a.skin,.74,.37,1],
    [22,99,a.skin,.95,.07,1],
  ]
  const corner = 10
  const rings = rows.map(([h,z,color,gain,tension,weight], j) => top.slice(0,corner+1).map(([x],i) => {
    const d = Math.abs(x)
    const t = d/Math.abs(top[corner][0])
    const outer = clamp(t)**2
    const arc = 1 - t**2.55
    const bow = -1.9 * bell(d,9,5.5) * bell(h,-9,4)
    const ridge = 1.25 * bell(d,7,4) * bell(h,-16,5)
    const dip = 1.13 * bell(d,0,5) * bell(h,0,3)
    const border = j===0 || j===rows.length-1
    const tall = mix(1,fullness,clamp((19-Math.abs(h))/8))
    const y = line + (h*tall + bow + dip)*(border ? 1 : arc)
      + (a.age*3.5 + .65 - a.tilt*side*1.75 + a.sneer*2.6)*outer
    const pull = i===corner && !border ? 1 : tension
    const lower = i===corner && !border ? .34 : weight
    const depth = mix(z + ridge + (fullness-1)*5*pull,border ? 84 : 88.5,outer)
    const width = 35 + a.male*1.2 + a.lips*2 + a.tilt*1.2
    const px = side*t*(border ? 42 : width)
    return vertex(px,y,depth,color,gain*(1-.29*outer),(p,pose) => {
      const { smile,frown,jaw,teeth,wide,round } = pose
      rotate(p,pose,pull*mix(.34,lower,arc)+lower*(1-pull))
      // The lower lip drapes over the incisors as the jaw drops.
      const lift = lower ? 2.8*teeth-2.75*jaw-.6*round : -4.7*teeth-2.5*jaw+.5*round
      p.x += side*t*pull*(3.1*wide+5*smile-16*round-5*jaw+3.8*(pose.moodFear||0))
      p.y += pull*(outer*(7*frown-10.6*smile) + arc*lift)
      p.z += pull*arc*(6.1*round-1.75*wide)
    })
  }))
  const lipY = a.male ? [566,580,588,601,608,612,613,616,631,642,647,659,675]
    : [574,587,595,607,616,620,621,626,642,652,657,665,678]
  const point = a.male ? 616 : 625
  const span = a.male ? 106 : 94
  const edge = a.male ? 119 : 108
  rings.forEach((ring,j) => ring.forEach((p,i)=>{
    const t = Math.abs(top[i][0]/top[corner][0])
    const border = !j || j===12
    const y = border ? lipY[j] : mix(lipY[j],point,t**2.4)
    uv(p,a,side*t*(border ? edge : span),y)
  }))
  face.patch([top.slice(0,corner+1),...rings.slice(0,2)])
  detail.patch(rings.slice(1,6))
  detail.patch(rings.slice(6,11))
  face.patch(rings.slice(10))
  const cheek = [0,5,12].map((row,j) => top.slice(corner).map(([x,y,z],i) => {
    if (!i) {
      const edge = rings[row][corner].slice()
      edge[5] = a.skin.clone().multiplyScalar(j === 1 ? .58 : .87)
      return edge
    }
    const d = Math.abs(x)
    const edge = clamp((d-42)/43)
    const near = clamp((59-d)/17)
    const hollow = bell(d,58,18)
    // A prominent cheekbone narrows into the hollow. Soft tissue falls
    // lower on a heavy or older face, independently of the jaw angle.
    const jowl = (a.weight + a.age-.5)*[.15,.65,1][j]
    const turn = edge**2 * [0,.14,1][j] * (2.9+1.85*a.jaw)
    const px = side*(d+edge**1.25*[.16,.57,1][j]*(a.jaw*6+6*a.male-12) + edge*3.5*jowl - turn)
    const py = [218,235,256][j] - [4,6,11][j]*edge + edge*(3.2*jowl+3.5*a.jaw*j/2) - .62*turn
    const pz = z - [2,3,4][j]*(1-edge) + hollow*(a.weight*5 - 3*a.age - 4*a.cheeks)
    return vertex(px,py,pz,a.skin,1 - .3*edge - .14*hollow,
      (p,pose) => {
        rotate(p,pose,[0,.33,1][j]*(1-.69*edge))
        const lift = near*[.42,1,.27][j]
        p.x += side*lift*(3*pose.smile-6*pose.round)
        p.y += lift*(5*pose.frown-8*pose.smile)
      })
  }))
  cheek.forEach((row,j) => row.forEach((p,i) => {
    const t = i/(row.length-1)
    const y = mix([lipY[0],point,lipY[12]][j],[565,597,646][j],t)
    uv(p,a,side*mix(j===1 ? span : edge,a.male ? 218 : 193,t),y)
  }))
  face.patch([top.slice(corner),...cheek])
  const start = [...rings.at(-1),...cheek.at(-1).slice(1)]
  const chin = [[266,102,.912,1],[278,99,.64,.91],[286,94,.39,.75],[290,87,.21,.41]]
    .map(([y,z,scale,gain],j) => start.map(([x,py,pz]) => {
      const t = Math.abs(x/start.at(-1)[0])
      const power = [2.7,2.6,2.3,2.18][j] + .51*a.jaw
      const taper = t ** power
      const broad = (a.male + 1.42*a.jaw - .6) * [1,5,4,2][j]
      const px = x*scale + side*broad*t
      const height = a.male*5 + a.chin*8 - 3
      const yy = y + height*[.29,.64,.92,1][j] - [11,7,4,1][j]*taper
      const zz = z + 7*a.chin - taper*[63,33,12,6][j]
      return vertex(px,yy,zz,a.skin,gain,(p,pose)=>rotate(p,pose,1-taper*[.52,.15,.04,0][j]))
    }))
  chin.forEach((row,j) => row.forEach((p,i) => {
    const t = Math.abs(p[0]/row.at(-1)[0])
    const v = a.male ? [705,739,764,775][j] : [704,731,752,762][j]
    uv(p,a,side*t*(a.male ? [193,147,103,65] : [171,128,92,52])[j],v-t*t*[36,23,12,6][j])
  }))
  face.patch([start,...chin])
  whiskers(beard,side,a,rings[1],[start,...chin],cheek)
  return [...cheek.map(row => row.at(-1)),...chin.slice(0,-1).map(row => row.at(-1)), ...chin.at(-1).slice().reverse()]
}
