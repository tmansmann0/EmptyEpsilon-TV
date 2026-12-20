import * as T from 'three'
import { Surface, sample, mix, sides, tau, randomSequence, vertex, tint } from './model.js'

// Sweep a ridged cross-section normal to the projected centerline. The
// last two values at a station are half-width and loft toward the camera.
function lock(surface, color, stations, gain=1) {
  const section = [[-1,0,.34],[-.74,.63,.84],[-.45,.75,.72],[-.31,.9,1.1],[0,1,.96],
    [.21,.94,1.13],[.59,.72,.78],[.82,.46,.7],[1,0,.34],[.55,-.83,.31],[-.55,-.83,.39]]
  const last = stations.length-1
  surface.patch(stations.map(([x,y,z,w,h],i)=>{
    const before = stations[Math.max(0,i-1)], after = stations[Math.min(last,i+1)]
    const dx = after[0]-before[0], dy = after[1]-before[1]
    const r = Math.hypot(dx,dy) || 1
    return section.map(([t,d,shade]) => vertex(x+dy/r*w*t, y-dx/r*w*t, z+d*h,
      color, shade*gain*(i===0 || i===last ? .62 : 1)))
  }), true)
}

function crown(surface, a, side, random) {
  const { hairColor: color, hair } = a
  const recede = (a.age*.8 + a.male*.25)*7 + side*a.tilt*2
  const long = hair==='long' || hair==='braid'
  const edge = [[0,83,94],[15,76,95],[34,75,92],[53,81,83],
    [65,91,76],[72,105,69],[76,114,62],[80,114,53],
    [82,131,46],[85,152,42],[87,164,38],[91,139,27],[96,117,9]]
  // Successive hairline rings flow from forehead to temples into the nape.
  const tips = [[0,23,-12],[12,24,-10],[20,25,-15],[28,26,-15],[39,30,-18],
    [49,34,-19],[56,37,-22],[64,41,-22],[69,44,-26],[74,50,-28],
    [82,61,-29],[88,76,-26],[94,97,-25]]
  const sections = [[0,0,0,.64],[.24,3,51,.99],[.5,5,50,1.27],
    [.76,6,37,.95],[.94,2,12,.82],[1,-2,0,.63],[1.02,-4,-13,.27]]
  const streak = edge.map(()=>.78+.37*random())
  surface.patch(sections.map(([t,puff,lift,gain]) => edge.map(([x,y,z],i)=>{
    const [x0,y0,z0] = tips[i]
    const u = i/12
    return vertex(side*(mix(x0,x,t)+puff*Math.min(1,u*2)),mix(y0,y+recede*(1-u)*Math.min(1,x/15),t),
      mix(z0,z,t)+lift*(1-u*.34),color,gain*streak[i])
  })))
  // Continue behind the cranium. Keep the front edge tucked into the cap.
  const rows = [[22,0,.01],[28,30,30],[40,63,61],[58,83,86],[85,95,105],[109,98,117],
    [136,93,117],[165,88,108],[195,85,100],[224,74,88],[246,49,71]]
  surface.patch(rows.map(([y,w,h])=>sample(10,(_,t)=>{
    const angle = t*1.65
    return vertex(side*w*Math.cos(angle),y+Math.sin(angle)*7,-h*Math.sin(angle)+Math.min(-14,84-y*.58),
      color,.59-.3*t)
  })))
  if (hair==='crop') {
    // Alternating short sections swept back from a broken hairline.
    for (let i=0;i<6;i++) {
      const [x,y,z] = edge[i]
      const root = x*side
      const end = y+recede*(1-i/12)*Math.min(1,x/15)+random()*4-2
      const streak = random()*.37+.91
      lock(surface,color,[[root*.8+8,27+i*7,14,3,4],[root*.93+7,34+i*7,60-i*4,9,11],
        [root+side*3,48+i*6,87-i*3,11,15],[root+side*4,end-12,z+10,9,12],
        [root,end-4,z+5,7,6],[root-side*4,end+3,z+1,.4,.7]],streak)
    }
  }
  if (long || hair==='swept') {
    const t = side
    const rear = [[t*46,42,0,5,12],[t*74,61,3,18,17],[t*93,101,-5,18,15],
      [t*95,157,-32,21,20],[t*84,212,-44,18,18],[t*63,235,-58,4,8]]
    lock(surface,color,rear,.72)
  }
}

function swept(surface, a, long) {
  const color = a.hairColor
  const side = a.seed%2 ? 1 : -1
  const strand = (path,gain=1) => lock(surface,color,path.map(([x,...v])=>[side*x,...v]),gain)
  strand([[40,61,66,4,8],[34,37,70,20,20],[10,30,65,21,24],[-34,37,57,25,27],
    [-68,59,49,23,22],[-90,91,27,17,12],[-95,134,7,2,2]],1.08)
  strand([[32,67,76,7,11],[17,45,85,14,16],[-7,48,91,22,23],[-48,66,83,24,22],
    [-72,89,72,18,15],[-88,125,53,11,10],[-85,157,35,1,4]],1.17)
  strand([[34,66,74,3,4],[46,43,73,15,14],[69,57,61,18,20],[86,83,48,15,13],
    [94,128,28,8,10],[88,159,30,2,3]],.96)
  strand([[34,70,82,3,3],[53,62,75,11,8],[78,82,67,13,14],[87,116,48,8,9],
    [85,145,46,1,2]],1.09)
  strand([[28,70,89,2,3],[14,57,103,8,10],[-13,72,106,11,13],
    [-52,92,92,11,10],[-72,108,81,4,6],[-75,long?147:128,74,.1,.2]],1.1)
  if (!long) {
    strand([[6,56,103,6,8],[-14,62,116,7,8],[-37,94,113,5,5],[-43,127,111,.1,.3]],1.3)
    return
  }
  strand([[21,45,90,3,4],[4,53,114,10,14],[-19,83,113,12,13],
    [-45,104,102,8,10],[-67,122,87,4,7],[-69,151,76,.4,1]],1.03)
  strand([[38,54,85,6,6],[61,65,90,10,13],[73,96,77,9,9],
    [68,124,79,3,6],[71,161,70,.4,1]],1.24)
  for (const s of sides) {
    for (let i=0;i<4;i++) {
      const z = -66+i*33
      strand([[s*72,64,z+28,9,14],[s*(92+i),115,z+27,18,22],
        [s*(100-i*2),169,z+14,23,25],[s*(110-i*5),232,z+16,29,33],
        [s*(127-i*4),296,z+6,32,36],[s*(122+i),361,z+23,31,35],
        [s*(109+i*4),417+i*12,z+6,18,24],[s*(90+i*10),481,z,2,6]],.63+i*.12)
    }
    strand([[s*66,78,75,7,6],[s*82,109,72,14,14],[s*83,155,65,12,16],[s*78,201,55,9,14],
      [s*87,249,55,4,8],[s*80,279,55,.2,.1]],1.02)
    const sweep = s<0 ? 1 : -.4
    strand([[s*80,107,49,2,4],[s*96,160,58,12,14],[s*111,216,64,15,21],
      [s*(118+sweep*12),274,63,19,24],[s*121,328,110,15,23],[s*121,379,180,8,16],
      [s*(125+sweep*13),416,212,2,6],[s*133,441,218,.1,.2]],.94)
    strand([[s*91,158,46,2,4],[s*105,174,67,5,12],[s*115,210,80,6,9],
      [s*123,249,79,4,7],[s*(117+sweep*12),284,86,.3,.4]],1.32)
  }
}

function curls(surface, a, random) {
  for (let band=0;band<4;band++) {
    const count = [12,16,18,16][band]
    for (let i=0;i<count;i++) {
      const theta = ((i+random()*.38)/(count-.62) - .5) * Math.PI*1.17
      const x = (100-band*3)*Math.sin(theta)
      const y = 123 - (92 - band*13)*Math.cos(theta*.97) + (random()-.5)*11
      const z = (33 + band*19)*Math.cos(theta) + 14
      const radius = 15 + 8*random()
      const gain = (.78+random()*.62)*(1-band*.075)
      const ring = sample(10,i=>.81+random()*.35)
      surface.patch([[1,-6,.48],[.96,5,.81],[.64,12,1.06],[.29,15,.85],[0,13,.6]]
        .map(([r,d,shade])=>sample(10,i=>{
          const t = tau*i/10+d*.036
          return vertex(x+Math.cos(t)*r*radius*ring[i],y+Math.sin(t)*r*radius*ring[i],
            z+d*ring[i],a.hairColor,gain*shade)
        })),true)
    }
  }
}

function braid(rig) {
  const { a, actor, cloth } = rig
  const plait = new Surface(), color = a.hairColor
  const side = a.seed%2 ? 1 : -1
  const path = [[59,170,-57,19,23],[87,208,-17,24,30],[108,244,19,25,29],
    [122,287,46,23,31],[130,340,102,22,28],[133,388,148,19,26],
    [125,422,181,17,23],[133,462,192,16,20],[143,499,204,2,8]]
  lock(plait,color,path.map(([x,...v])=>[side*x,...v]),.52)
  for(let i=1;i<path.length-2;i++){
    const [x0,y0,z0] = path[i], [x1,y1,z1] = path[i+1]
    for (const s of sides) {
      const w = 17-i*.88
      lock(plait,color,sample(5,(_,t)=>{
        const base = t*.86 + (s===1?.17:-.17)
        const dx = w*s*(Math.sin(Math.PI*t)*1.34+.3)
        return [side*(mix(x0,x1,base)+dx),mix(y0,y1,base),mix(z0,z1,base)+18*t,
          w*(1.03-t*.34),w*1.27]
      }),s>0?.98:1.24)
    }
  }
  lock(plait,tint(a.trim,.78),[[side*125,416,191,23,19],[side*125,422,192,25,22],
    [side*126,432,195,23,23],[side*126,435,194,20,22]])
  plait.mount(actor,cloth,'Braided tail and clasp')
}

export function hair(rig) {
  const { a, head, cloth } = rig
  if (a.hair==='bare') return
  const surface = new Surface(), random = randomSequence(a.seed)
  for (const side of sides) crown(surface,a,side,random)
  if (a.hair==='swept' || a.hair==='long') swept(surface,a,a.hair==='long')
  if (a.hair==='curled') curls(surface,a,random)
  if (a.hair==='braid') {
    braid(rig)
    for (const side of sides) {
      for(let i=0;i<3;i++) {
        lock(surface,a.hairColor,[[side*5,70-i*15,85-i*21,1,3],[side*26,60-i*14,85-i*16,9,11],
          [side*55,64-i*10,78-i*14,11,14],[side*81,95-i*13,54-i*17,13,16],
          [side*96,136-i*11,16-i*16,7,7],[side*88,167,-17-i*12,1,3]],1.07-i*.12)
      }
    }
  }
  if (a.hair==='long') {
    // The roots turn with the skull, but the ends rest on the shoulders.
    // Counter-rotate with increasing weight down the length of each lock.
    const inverse = new T.Quaternion()
    const end = new T.Vector3()
    const bone = head.parent
    rig.animate.push(() => inverse.copy(bone.quaternion).invert())
    for (const vertex of surface.points) {
      if (vertex[1]<215) continue
      const weight = .94*T.MathUtils.smoothstep(vertex[1],215,401)
      vertex[6] = p => {
        end.set(p.x,174-p.y,p.z).multiply(bone.scale).applyQuaternion(inverse).divide(bone.scale)
        end.y = 174-end.y
        p.lerp(end,weight)
      }
    }
  }
  rig.animate.push(surface.mount(head,cloth,'Hair'))
}
