import { Surface, vertex, tint, sample, tau, sides } from './model.js'
import { soften } from '../sela/surface.js'

function neck({ actor, a, cloth }) {
  const throat = new Surface()
  const width = 53 + 13*a.male + a.weight*6
  const circumference = sample(11,i=>{
    const angle = i<=7 ? i*Math.PI/14 : Math.PI*(.5+(i-7)/6)
    const z = Math.cos(angle)
    return [Math.sin(angle),z,.68+.08*z-.16*z**6-.16*Math.max(0,-z)]
  })
  for (const side of sides) {
    throat.curved([[183,.98,.13],[238,1,.13],[279,.96,.23],[313,1.1+.05*a.male,.49],[368,1.3,.4],[390,1.6,.14]]
      .map(([y,scale,gain]) => circumference.map(([x,z,ao]) =>
        vertex(side*x*width*scale,y,z*48-26,a.skin,gain*ao))))
  }
  throat.mount(actor,cloth,'Neck and tendons')
}

// A ring runs from nape to chest on each side, with the front edges
// turned back to show the lining and a narrow welt.
function collar(surface, a, side) {
  const { cloth,trim,uniform } = a
  const duty = uniform==='command'
  const pilot = uniform==='flight'
  const work = uniform==='engineering'
  const width = 1 + .084*a.male + .06*a.weight
  const shadow = '#15151f'
  // High gauge knit underneath the turned collar
  surface.curved([[287,0,.37],[291,4,.98],[309,3,.55],[317,3,.93],[371,24,.54],[442,63,.48]]
    .map(([h,extra,gain])=>sample(12,(_,t)=>{
      const angle = t*Math.PI*.66
      return vertex(side*(63*width+extra)*Math.sin(angle),h+22*Math.cos(angle),
        (71+extra)*Math.cos(angle),duty ? '#353441' : cloth,gain)
    })))
  const opening = duty ? 11 : pilot ? 32 : 54
  const lapel = [
    [0,255,-103],[63,263,-83],[93,277,-36],[100,282,4],[96,291,38],
    [78,302,73],[53,317,98],[opening,329,112],
  ]
  if (work) lapel[6][0] += 11
  const fold = soften(lapel,3,6)
  const height = duty ? 0 : pilot ? 13 : 24
  surface.curved([
    [66,-15,-16,shadow,.34],[-3,-8,-10,shadow,.78],[-5,-3,-5,cloth,1.1],
    [-2,0,0,duty ? trim : cloth,1],[3,1,1,duty ? trim : cloth,1.1],
    [6,1,1,cloth,1.1],[19,2,3,cloth,.83],[60,7,5,cloth,.59],[67,5,7,shadow,.6],
  ].map(([dy,dx,dz,color,gain]) => fold.map(([x,y,z])=>
    vertex(side*(x*width+dx*Math.min(1,x/58)),y+height+dy,z+dz,color,gain))))
  // Collar end caps and rank bars
  const x = opening*width
  surface.patch([[-5,0,0],[0,1,1],[6,2,2],[60,3,6],[67,4,6]].map(([dy,dx,dz]) =>
    [[0,0],[-4,-2],[-4,-13]].map(([u,v],i) =>
      vertex(side*(x+dx+u),329+height+dy,112+dz+v,cloth,[.97,.54,.28][i]))))
  if (duty) {
    for (const offset of [0,10,20]) {
      surface.patch([[0,0],[4,1],[6,-1]].map(([d,z]) => [[29,0,0],[57,-11,-14]].map(([x,y,dz]) =>
        vertex(side*x*width,333+offset+y+d,121+dz+z,trim,z<0?.55:1.2))))
    }
  }
}

function seal(surface, side, x, y, z, color) {
  const rows = [[22,-6,'#151624',.4],[21,0,'#332731',.8],[20,4,color,.79],[17,5,color,1.35],
    [15,3,color,.78],[14,2,'#21202d',.85],[0,3,'#201e28',.68]]
  surface.patch(rows.map(([r,d,c,gain])=>sample(16,i=>{
    const theta = tau*i/16
    return vertex(side*(x+r*Math.cos(theta)),y+r*Math.sin(theta),z+d-r*Math.cos(theta)*.18,c,gain)
  })),true)
  surface.patch([[1,6],[0,9]].map(([scale,d]) => sample(8,i=>{
    const theta = tau*i/8
    const r = i%2 ? 5 : i%4===0 ? 11 : 15
    return vertex(side*(x+r*Math.cos(theta)*scale),y+r*Math.sin(theta)*scale,
      z+d-r*Math.cos(theta)*.18,color,i%3 ? 1.3 : .75)
  })),true)
}

// Shoulder panels have distinct beveled silhouettes and sweep forward
// past the arm seam. The webbing follows the section, not the screen.
function jacket(surface, a, side) {
  const { cloth, trim, uniform } = a
  const duty = uniform==='command', pilot = uniform==='flight', work = uniform==='engineering'
  const stand = duty || work || pilot
  const w = .945 + .12*a.male + .076*a.weight
  const fabric = duty ? cloth : tint(cloth,.67)
  const lining = '#191b28'
  const width = x => side*x*w
  const yoke = [
    [0,331,54],[72,321,51],[114,326,49],[168,341,43],[217,352,33],
    [244,360,22],[269,374,4],[289,392,-16],[337,486,-23],
  ]
  surface.curved([
    [-106,0,cloth,.44],[0,0,cloth,1.12],[23,9,cloth,1.25],
    [60,37,cloth,.9],[78,55,cloth,.65],[82,59,fabric,.49],
    [107,88,fabric,.84],[128,172,fabric,.55],
  ].map(([dz,dy,color,gain]) => yoke.map(([x,y,z],i) =>
    vertex(width(x+dy*.22*Math.max(0,i-4)/4),y+dy,z+dz*(1-.47*i/8),color,gain*(i<2?.5:1)))))
  // Eliminate any gaps in the sloped shoulder seam behind the opening.
  surface.patch([[340,-26],[383,21],[480,81]].map(([y,z]) =>
    [[0,45],[99,25],[163,0]].map(([x,dz])=>vertex(width(x),y,z+dz,cloth,.56))))

  if (duty) {
    const board = [[122,322,59],[190,341,54],[207,345,52],[244,354,45],[252,357,39]]
    surface.patch([[-18,19,.38],[-3,2,.83],[0,0,1.3],[9,22,.84],[15,25,.47],[34,2,.38]]
      .map(([dy,dz,gain]) => board.map(([x,y,z],i) =>
        vertex(width(x-dy*.24),y+dy,z+dz,i===2 ? cloth : trim,gain))))
    surface.patch([[0,385,154],[151,343,126],[217,361,118]]
      .map(([x,y,z]) => [[0,-3,lining],[3,2,trim],[8,3,trim],[10,0,cloth],[82,16,cloth],[158,18,cloth]]
        .map(([dy,dz,color]) => vertex(width(x+dy*.16*Math.min(1,x/125)),y+dy,z+dz,color,.88))))
    if (side>0) {
      const loose = a.hair==='long' || a.hair==='braid'
      seal(surface,side,loose ? 80 : 131,loose ? 413 : 401,176,trim)
    }
  }
  if (work || pilot) {
    const belt = pilot ? tint(trim,.58) : tint(cloth,.34)
    const webbing = [[194,336,-4],[191,334,54],[186,345,77],[174,384,112],[150,494,171]]
    surface.patch(webbing.map(([x,y,z]) =>
      [[-30,-6,lining],[-29,-1,belt],[-26,1,belt],[-21,2,belt],[-20,2,pilot ? belt : trim],
        [-7,2,pilot ? belt : trim],[-6,2,belt],[24,2,belt],[27,1,belt],[30,-4,lining]]
        .map(([dx,dz,color]) => vertex(width(x+dx),y+dx*.23,z+dz-dx*.18,color))))
    for (const [dy,len] of [[0,54],[34,54]]) {
      const metal = pilot ? trim : '#9d9990'
      surface.patch([[-3,-8,.54],[0,1,1.36],[7,3,.81],[10,0,.47]].map(([h,dz,gain])=>
        [-1,1].map(sign => vertex(width(169+sign*len*.59-(dy+h)*.22),399+dy+h+sign*6,
          138+dz+(dy+h)*.51-sign*4,metal,gain))))
    }
    for (const sign of sides) {
      surface.patch([[0,0],[43,-10]].map(([dy,dx])=>[[-5,0],[0,4],[5,0]].map(([u,z]) =>
        vertex(width(169+sign*31+dx+u),399+dy+sign*6,138+dy*.51-sign*4+z,
          pilot ? trim : '#9d9990'))))
    }
    if (work) {
      for (const offset of [0,20]) {
        surface.patch([[221,356,58],[244,363,45],[273,382,29],[286,394,17]]
          .map(([x,y,z])=>[0,12].map(d=>vertex(width(x+(offset+d)*.38),y+offset+d,
            z+(offset+d),trim))))
      }
    }
  }
  if (stand) collar(surface,a,side)
}

function scarf(surface, a) {
  const { cloth,trim } = a
  const hem = tint(cloth,.59)
  for (const side of sides) {
    const edge = [[0,278,-108],[75,291,-69],[97,301,9],[91,319,61],[64,336,93],
      [0,359,114],[-74,376,127],[-113,418,135],[-136,492,143]]
    const fold = soften(edge,2,5)
    surface.curved([[-12,-14,hem,.61],[0,0,trim,.7],[8,8,trim,.9],[12,9,cloth,1.3],[40,14,cloth,.71],
      [46,9,hem,.48],[51,8,cloth,1.14],[76,19,cloth,.68],[109,22,hem,.89],[187,30,hem,.48]]
      .map(([dy,dz,color,gain])=>fold.map(([x,y,z]) =>
        vertex(side*(x+dy*.36),y+dy+(side>0?12:0),z+dz+(side>0?30:0),color,gain))))
  }
  seal(surface,1,a.hair==='long' || a.hair==='braid' ? 73 : 92,409,195,trim)
}

export function uniform(rig) {
  const { a, actor, cloth } = rig
  neck(rig)
  const surface = new Surface()
  for (const side of sides) jacket(surface,a,side)
  if (a.uniform==='civilian') scarf(surface,a)
  surface.mount(actor,cloth,'Jacket and insignia')
}
