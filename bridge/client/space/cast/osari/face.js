import { Shell, vertex, sides, mix, blend, sample } from './form.js'
import { eye } from './eye.js'
import { followJaw, muzzle, teeth } from './mouth.js'
import { uv } from './paint.js'

function half(rig, face, cavity, side) {
  const { a } = rig
  const { width, noseH, noseW, mouthW, mouthY, eyeX, eyeY, eyeR, skin, male,
    brow, fullness, chin, mandible, chinWidth, ink, weight } = a
  const v = (x,y,z,gain=1,move) => vertex(side*x,y,z,skin,gain,move)
  const origin = male ? 458 : 1332
  const map = (row, maleChart, femaleChart) => {
    const chart = male ? maleChart : femaleChart
    row.forEach((q,i) => uv(q,origin+side*chart[i][0],chart[i][1]))
  }
  const [upper, lower] = eye(rig,face,side)
  const ridge = (pt,p) => {
    const t = Math.abs(pt.x) / width
    const bias = side*(p.browBias || 0)*Math.min(1,t*4,(1-t)*3)
    pt.y += (-11+8*t)*p.browRaise + (6-11*t)*p.browFurrow + 1.4*p.squint - 4.85*bias
    pt.y += (t-.52)*(12*(p.moodConcern||0)+9*(p.moodFear||0))
    pt.z += 3*p.browFurrow + 1.4*p.browRaise
  }
  // On a slim skull, leave room for the outer globe under the temple.
  const temple = width*.85
  const orbit = [v(0,eyeY-7,121,.83,ridge),v(11,eyeY-8,124,.75,ridge),...upper,
    v(temple,eyeY-4,68 + 3.2*Math.max(0,36-(temple-eyeX)),.58),v(width,eyeY,7,.47)]
  const socket = [orbit[0],orbit[1],...lower,orbit[11],orbit[12]]
  const bow = [
    v(0,eyeY-29,117,.9,ridge), v(10,eyeY-17,123,.98,ridge),
    ...sample(9,(_,t) => {
      const x = eyeX + (2*t-1)*eyeR
      const y = eyeY - 22 - 18*t - (3+6*brow)*Math.sin(Math.PI*t) + 12*(brow-.5)*(1.5-2*t)
      return v(x,y,132 + 12*(brow-.5) - 26*t*t,1.06-.12*t,ridge)
    }),
    v(width*.84,eyeY-38,82,.9,ridge), v(width*.98,eyeY-25,21,.76),
  ]
  const shelf = bow.map(([x,y,z],i) => v(Math.abs(x),y+4+5*brow,z+3, i<2 ? .87 : .75,ridge))
  const recess = shelf.map(([x,y,z],i) => v(Math.abs(x),y+3,z-6,i===0 ? .74 : .29,ridge))
  const browOffsets = [0,23,53,65,77,89,101,113,125,137,149,178,206]
  for (const [row,dy] of [[bow,-19],[shelf,0],[recess,13]]) {
    const levels = male ? [314,330,317,311,305,300,295,291,286,282,279,281,300] :
      [307,334,320,315,309,304,300,295,292,289,288,291,301]
    row.forEach((q,i)=>uv(q,origin + side*browOffsets[i]*(male?1:.92),levels[i]+dy))
  }
  for (const i of [0,1,11,12]) {
    uv(orbit[i],origin+side*browOffsets[i]*(male?1:.95),
      (male ? [330,342,329,334]:[337,355,337,352])[[0,1,11,12].indexOf(i)])
  }
  function dome(w,y,depth,light) {
    return bow.map(([x],i) => {
      const t = Math.abs(x) / (width*.98)
      const rise = 1 - t*t
      return v(w*t,y+11*t*t,depth*Math.sqrt(Math.max(0,rise)) + (i===0 ? 7 : 0),light-.19*t)
    })
  }
  const top = dome(11,35,32,.52)
  const front = bow.map(([x,y,z],i) => v(Math.abs(x)*.96,y-21,z-(i<2?4:14),.96))
  const skull = [top,dome(.53*width,44,64,.76),dome(.83*width,65,94,.89),
    dome(.91*width,81,108,.96),front,bow,shelf,recess]
  const crown = male ? [[9,52],[110,65],[170,128],[191,173],[205,235]]
    : [[9,70],[105,88],[165,139],[189,187],[201,242]]
  crown.forEach(([w,h],i) => skull[i].forEach((q,j) => {
    const t=browOffsets[j]/206
    uv(q,origin+side*w*t,h+[7,35,36,33,17][i]*t*t)
  }))
  face.patch([...skull,orbit])
  const convexity = 8*fullness + 3.5*weight
  const malar = [v(0,eyeY+25,136,1.06), v(noseW*.56,eyeY+25,131,1.03),
    v(noseW+1,eyeY+26,118,.75),v(eyeX-12,eyeY+28,115,.76),
    v(eyeX-6,eyeY+28,112,.85),v(eyeX+2,eyeY+27,112,.98),v(eyeX+11,eyeY+25,110,.99),
    v(eyeX+16,eyeY+22,109,.93),v(eyeX+20,eyeY+19,105,.85),v(width*.74,eyeY+16,99,.91),
    v(width*.82,eyeY+13,86,.93),v(width*.95,eyeY+9,57,.88),v(width,eyeY+12,24,.62)]
  const tip = 139 + 21*a.nose
  const cheek = width * (.89 + .055*fullness + .017*weight)
  const nose = [
    v(0,noseH,tip,1.1),v(.5*noseW,noseH,tip-3,1.03),v(noseW,noseH+2,128,.89),
    v(noseW+6,noseH-3,117,.83),v(eyeX-3,noseH+1,111,.98),v(eyeX+6,noseH+1,108,1.06),
    v(eyeX+11,noseH,106+convexity*.43,1.09),v(width*.67,noseH-3,101+convexity,1.08),
    v(width*.73,noseH-5,95+convexity,.99),v(width*.785,noseH-8,85+convexity,.77),
    v(width*.86,noseH-12,74,.54),v(width*.94,noseH-16,56,.43),v(width*.99,noseH-19,15,.43),
  ]
  const nares = [
    v(0,noseH+11,126,.42),vertex(side*noseW*.52,noseH+6,129,ink,.42),
    vertex(side*noseW*.94,noseH+4,121,ink,.31),v(noseW+5,noseH+6,119,.78),
    v(eyeX-5,noseH+11,111,.89),v(eyeX+2,noseH+11,107,.86),
    v(eyeX+9,noseH+11,104+convexity*.55,.88),
    ...sample(6,(_,t)=>v(mix(width*.66,cheek,t),noseH+10-15*t, mix(92+convexity,8,t),.64-.26*t)),
  ]
  // The high cheek plates flare out over the softer jaw. Their inner
  // edges lift on a squint or a smile, leaving the gill hinge in place.
  for (const band of [malar,nose,nares]) {
    const reach = band===malar ? 1 : band===nose ? .85 : .37
    for (let i=4;i<band.length;i++) {
      const q = band[i]
      const outer = (i-4)/8
      const lift = Math.sin(outer*Math.PI)*reach
      q[0] += side*outer*outer*reach*fullness*6
      q[1] -= lift*fullness*5.5
      q[2] += lift*fullness*3
      q[3] = q[0]
      q[4] = q[1]
      if (i<12) q[6] = (pt,p) => {
        const pull = lift*(p.smile + .65*p.squint)
        pt.y -= 3*pull
        pt.z += 2*pull
      }
    }
  }
  map(malar,
    [[0,385],[23,385],[47,389],[65,391],[79,393],[99,391],[118,386],[135,383],[149,379],[161,376],[180,373],[197,370],[209,366]],
    [[0,403],[18,403],[40,400],[62,404],[82,407],[101,406],[115,402],[126,399],[142,396],[154,393],[167,391],[182,388],[194,386]])
  map(nose,
    [[0,449],[20,449],[48,451],[59,442],[82,449],[101,450],[122,449],[143,440],[151,429],[168,412],[181,401],[196,391],[211,379]],
    [[0,464],[16,464],[37,467],[53,450],[73,454],[96,454],[108,451],[123,447],[133,436],[149,427],[163,414],[176,406],[190,400]])
  map(nares,
    [[0,476],[22,465],[44,460],[57,462],[76,473],[93,474],[113,472],[131,467],[146,463],[161,458],[171,450],[183,440],[192,431]],
    [[0,487],[18,480],[33,472],[46,474],[71,481],[88,482],[107,479],[118,474],[127,468],[139,458],[148,454],[157,448],[167,440]])
  face.patch([socket,malar,nose,nares])

  // Below the cheekbone the tissue follows the jaw, weighted toward
  // the lips and chin, leaving the gill hinge and upper maxilla stable.
  const row = (x,y,z,outer,offset,depth,gain,motion) => [
    ...sample(9,(_,t) => v(x*t,y+offset*t*t,z-depth*t*t,gain-.2*t,motion)),
    ...sample(4,(i,t) => {
      const k = .25 + t*.75
      return v(mix(x,outer,k),y+offset-7*k,
        mix(z-depth,9,k)+Math.sin(k*Math.PI)*(6+convexity),
        gain-.24-.18*k,motion && ((pt,p) => followJaw(pt,p,1-k*.86)))
    }),
  ]
  const muzzleTop = row(mouthW,mouthY-16,125,cheek,1,17,.96)
  const underLip = row(mouthW*.91,mouthY+17,111,mandible,4,12,.61,followJaw)
  const corner = muzzle(rig,face,cavity,side,muzzleTop,underLip)
  const center = [corner,...row(mouthW,mouthY+3,122,mix(cheek,mandible,.52),2,15,.87).slice(9)]
  function lips(row, inside, outside, y, lift) {
    row.forEach((q,i) => {
      const t = i/8, k = Math.max(0,i-8)/4
      const x = inside*Math.min(1,t) + k*(outside-inside)
      uv(q,origin+side*x,y+lift*Math.min(1,t*t)-12*k)
    })
  }
  lips(muzzleTop,male?98:78,male?187:155,498,11)
  lips(underLip,male?94:77,male?169:143,580,1)
  center.slice(1).forEach((q,i) => uv(q,origin+side*((male?95:69)+20*(i+1)),536-3*i))
  face.patch([nares,muzzleTop])
  face.patch([muzzleTop.slice(8),center,underLip.slice(8)])
  const mental = row(chinWidth,Math.max(chin-21,mouthY+25),116,
    Math.max(chinWidth+12,mandible*(.7+.12*a.jaw)),0,7,.93,followJaw)
  const edge = sample(13,(_,t) => v(chinWidth*t,chin-4*t*t,102-6*t*t,.76-.13*t,followJaw))
  lips(mental,male?57:39,male?117:82,male?618:608,-8)
  edge.forEach((q,i) => uv(q,origin+side*(male?60:32)*i/12,(male?658:646)-5*(i/12)**2))
  face.patch([underLip,mental,edge])

  // Sweep the complete silhouette around the temple to the occiput,
  // with the under-jaw returning to the nape.
  const outline = [...top, ...[...skull.slice(1),orbit,malar,nose,nares,muzzleTop,center,
    underLip,mental].map(r => r.at(-1)), ...edge.slice().reverse()]
  const back = outline.map(([x,y,z,,,color,move]) => {
    const neck = Math.max(0,y-226)
    const scale = Math.min(1,Math.max(0,(y-35)/97))**.47
    return [vertex(x,y,z,color,1,move), ...sample(6,i => {
      const t = (i+1)/6
      const d = t*Math.PI*.5
      return vertex(x*Math.cos(d),y-.78*neck*t,mix(z,-112*scale+.47*neck,Math.sin(d)),
        blend(skin,ink,.16),.55-.31*t, move && ((pt,p) => followJaw(pt,p,(1-t)*neck/90)))
    })]
  })
  face.patch(back)
}

export function sculpt(rig) {
  const face = new Shell(), cavity = new Shell()
  for (const s of sides) half(rig,face,cavity,s)
  face.attach(rig,rig.head,rig.skin,'Cranium, movable brow plates, eyelids, cheekbones and jaw')
  cavity.attach(rig,rig.head,rig.paint,'Palate and lip lining')
  teeth(rig)
}
