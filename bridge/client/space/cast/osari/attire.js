import { Shell, vertex, sides, sample, tau, blend, mix } from './form.js'
import { uv } from './paint.js'
import { soften } from '../sela/surface.js'

function collar(body,a,w) {
  const { cloth, trim, ink, uniform } = a
  const high = uniform === 'command'
  const weave = uniform === 'civilian'
  const work = uniform === 'engineering'
  const rubber = blend(ink,0x0a0c16,.53)
  const lapel = weave ? blend(trim,cloth,.58) : work ? rubber : cloth
  const r = w + (high ? 56 : weave ? 68 : 36)
  const v = high ? 74 : weave ? 48 : 55
  for (const s of sides) {
    // Return the standing collar behind the neck, with a raised bound edge.
    const rim = sample(17,i => {
      const angle = i<=11 ? i*Math.PI/22 : Math.PI*(.5+(i-11)/10)
      const depth = Math.cos(angle)
      return [s*r*Math.sin(angle), (high ? 270 : weave ? 298 : 284) + v*Math.max(0,depth)**2.3,
        depth*(high ? 138 : 123)]
    })
    function ring(d,y,color,gain) {
      return rim.map(([x,h,z])=>vertex(x*d,h+y,z*d,color,gain*mix(.38,.98,Math.min(1,Math.max(0,(z+50)/66)))))
    }
    body.curved([ring(.91,49,rubber,.48),ring(.91,0,rubber,.64),ring(1,0,lapel,1.3),
      ring(1.015,6,lapel,.95),ring(1.014,9,trim,.99),ring(1.01,13,trim,.71),ring(1.009,14,lapel,.82),
      ring(1.02,55,lapel,.67),ring(1.022,62,rubber,.59)])
    if (high) {
      for (let i=0;i<3;i++) {
        const t0=.83+i*.094
        const stripe = sample(3,(_,t) => {
          const angle = t0+.044*t
          return [s*1.03*r*Math.sin(angle),274+v*Math.cos(angle)**2.3,144*Math.cos(angle)]
        })
        body.patch([17,40].map(y=>stripe.map(([x,h,z])=>vertex(x,h+y,z,trim,1.17))))
      }
    }
  }
  if (weave) {
    for(let i=0;i<3;i++) {
      const line = sample(29,(_,t) => {
        const b = (t-.5)*tau
        const v = Math.max(0,Math.cos(b))
        return [(r-5)*Math.sin(b),297+20*i + (57+3*i)*v + 7*Math.sin(3*b+i),
          (144+14*i)*Math.cos(b),18,18]
      })
      body.tube(line, i===1?blend(trim,cloth,.27):lapel,9)
    }
  }
}

function clasp(body, x, y, z, w, h, color) {
  const ring = (scale,depth,gain) => sample(8,i=>{
    const u = [.75,1,1,.75,-.75,-1,-1,-.75][i]
    const v = [-1,-.5,.5,1,1,.5,-.5,-1][i]
    return vertex(x+w*u*scale,y+h*v*scale,z+depth+5*v,color,gain)
  })
  body.patch([ring(1,-6,.33),ring(1,1,.76),ring(.91,5,1.4),ring(.68,5,1.1),
    ring(.61,2,.68),ring(.61,-5,.32),ring(0,-4,.12)],true)
  body.tube([[x-w*.77,y,z+3,3.2],[x+w*.77,y,z+3,3.2]],color)
}

function dress(body,a,w,span) {
  const { cloth, trim, uniform, ink } = a
  const rubber = blend(ink,0x0c0e18,.55)
  const command = uniform==='command', engineering = uniform==='engineering'
  for (const side of sides) {
    const arm = (x,y,z,color=cloth,gain=1) => vertex(x*side,y,z,color,gain)
    const slope = 26-10*a.weight
    const lines = [[0,350],[w,325],[w+48,313],[.58*span,320+slope],[.82*span,340+slope],
      [.92*span,368+slope],[span,438+slope],[span+20,495]]
    const rank = (y,z,color,gain,grow=0) => lines.map(([x,h],i)=>
      arm(x+grow*i/7,h+y,z*(1-.58*(i/7)**2),color,gain))
    body.curved([rank(12,-112,cloth,.52),rank(0,-27,cloth,.82),
      rank(11,37,cloth,1.18,5), rank(31,78,cloth,.95,8),
      rank(36,84,cloth,.79,9),rank(128,119,cloth,.86,16),rank(190,125,cloth,.58,16)])
    // Pleated undershirt inside the lapels.
    body.patch(sample(5,(_,t)=>[arm(t*w,358-29*t,82,rubber,.66),
      arm(t*w,375,97,rubber,.78),arm(t*w,505,127,rubber,.98)]))
    if (uniform!=='civilian') {
      const seam = [[w+14,300,-20],[w+19,315,26],[w+35,344,89],
        [w+28,373,113],[w-4,404,122],[20,465,136],[18,492,141]]
      const fold = soften(seam,1,4)
      body.curved([[0,0,rubber,.66],[3,2,cloth,1.14],[8,3,cloth,.68],[25,-2,cloth,.81],[30,-5,rubber,.53]]
        .map(([dx,dz,color,gain])=>fold.map(([x,y,z])=>arm(x+dx,y,z+dz,color,gain))))
    }
    if (command || engineering) {
      const metal = side>0 || engineering ? trim : blend(cloth,trim,.27)
      const x = span*(engineering ? .48 : .56)
      const plate = [[x,324,47],[.77*span,342,45],[.88*span,359,38],[.94*span,386,37]]
      const edge = [[x-31,401,137],[.72*span,411,129],[.89*span,435,118],[span+8,490,93]]
      const section = (t,gain,color,z=0) => plate.map(([x,h,d],i)=>arm(mix(x,edge[i][0],t),
        mix(h,edge[i][1],t),mix(d,edge[i][2],t)+z,color,gain))
      body.patch([section(0,.73,metal,-46),section(0,1.32,metal),section(.12,1.17,metal),
        section(.14,1,metal),section(.94,.8,metal),section(1,.67,metal,2),section(1.06,.46,rubber,-2)])
      for (let i=0;i<(engineering?3:1);i++) {
        const t = .37 + i*.16
        body.patch([section(t,.81,rubber,4),section(t+.065,.86,rubber,4)])
      }
      if (command) {
        body.patch([section(.77,1.15,trim,4),section(.8,.89,trim,4)])
        body.patch([section(.85,.98,trim,4),section(.88,.63,trim,4)])
      }
    }
    if (uniform==='flight'||engineering) {
      const pilot = uniform==='flight'
      const web = pilot ? trim : rubber
      const x = span * (pilot ? .51 : .43)
      const band = [[x,326,0],[x+3,335,56],[x+4,362,92],[x-6,412,126],[x-16,444,140],[x-36,500,151]]
      const d = pilot ? 24 : 17
      body.patch(band.map(([u,y,z]) => [-1,-.88,-.76,.76,.88,1].map((k,i)=>
        arm(u+d*k,y+4*k,z+4*(1-Math.abs(k)),web,[.31,1.13,.73,.97,1.09,.38][i]))))
      clasp(body,(x-11)*side,426,141,d+10,22,blend(trim,0xdcb792,.31))
      if (engineering) {
        const path = [[x-46,325,10,6],[x-53,342,74,7],[x-59,370,119,7],[x-64,425,136,6],[x-92,499,146,7]]
        body.tube(path.map(([x,...p])=>[x*side,...p]),trim)
      }
    }
  }
  if (command || uniform==='civilian') {
    const sash = [[-188,501,138],[-103,464,150],[56,409,189],[.37*span,377,172,.53,.82],
      [.45*span,344,151,.84,.53],[.465*span,324,103,1,.24],[.463*span,316,61,1,.2],
      [.46*span,312,17,1,.2],[.45*span,352,-59,1,.1]]
    body.patch(sash.map(([x,y,z,dx=.36,dy=1])=>[[-3,.34,rubber],[0,1,trim],[5,.77,trim],[6,1.11,cloth],
      [66,.77,cloth],[70,.89,trim],[74,.64,rubber]].map(([d,g,c])=>vertex(x+d*dx,y+d*dy,z,c,g))))
    const x = 94, y = 426
    const seal = (r,z,g,color) => sample(12,i=>vertex(x+r*Math.cos(i*tau/12),
      y+r*Math.sin(i*tau/12),z+27,color,g))
    body.patch([seal(27,147,.42,trim),seal(27,164,.8,trim),seal(24,167,1.47,trim),
      seal(19,167,1.25,trim),seal(17,164,.59,rubber),seal(0,165,.94,rubber)],true)
    body.fan(vertex(x,y,200,trim,1.63),[[0,-18],[6,0],[0,18],[-6,0],[0,-18]].map(([u,v])=>
      vertex(x+u,y+v,195,trim,.86)))
  }
}

export function uniform(rig) {
  const {a} = rig
  const body = new Shell(), throat = new Shell()
  const neck = .8*a.mandible + 10
  const mid = a.male ? 454 : 1330
  const width = a.male ? 174 : 121
  throat.curved([[214,.88,0,.49],[270,1,0,.65],[310,1.04,.36,.82],[338,1.07,.8,1.09],
    [367,1.15,.97,1]].map(([y,scale,t,gain]) => sample(32,i=>{
      const angle=tau*i/32, d=Math.sin(angle)
      const top=(a.male ? 678 : 661) - 71*d*d
      const v=mix(top,782-54*d*d,t)
      return uv(vertex(neck*scale*d,y,54*Math.cos(angle)-7,a.skin,gain),mid+width*d,v,1,gain)
    })),true)
  throat.attach(rig,rig.actor,rig.skin,'Throat')
  collar(body,a,neck)
  dress(body,a,neck,339+43*a.male+43*a.weight)
  body.attach(rig,rig.actor,rig.finish,'Collar, '+a.uniform+' dress and insignia')
}
