import { Surface, sample, mix, clamp } from './surface.js'

// Each section runs from the temple or hairline, across a swept ridge,
// to the silhouette at the back of the head.
const locks = [
  [333,182,20, 322,166,35, 316,199,-10],
  [337,178,49, 327,165,57, 303,189, -7],
  [342,147,59, 321,161,64, 295,146,-12],
  [344,128,64, 324,137,68, 304,121,-12],
  [351, 94,69, 325,109,70, 304, 93, -8],
  [365, 81,81, 330, 82,69, 322, 58, -6],
  [376, 72,86, 361, 48,77, 351, 35, -4],
  [396, 68,91, 385, 33,88, 371, 14,  0],
  [416, 74,93, 410, 33,89, 405, 11,  4],
  [433, 71,91, 438, 39,89, 426, 10,  2],
  [451, 67,88, 464, 51,77, 477, 36, -1],
  [466, 79,83, 483, 63,73, 490, 56, -6],
  [479, 96,71, 492, 76,63, 511, 84,-10],
  [487,127,65, 507,104,58, 517,110,-14],
  [493,148,57, 503,124,62, 528,137,-11],
  [504,167,41, 512,160,52, 528,178, -9],
  [514,185, 9, 518,177,20, 515,196,-19]
]

function crown(head, material) {
  const hair = new Surface()
  hair.patch(locks.map(([x,y,z, sx,sy,sz, ex,ey,ez]) => [
    [x,y,z], [mix(x,sx,.45),mix(y,sy,.45),mix(z,sz,.45) + 6],
    [sx,sy,sz], [mix(sx,ex,.7),mix(sy,ey,.7),mix(sz,ez,.7) + 14],
    [ex,ey,ez], [mix(ex,416,.12),mix(ey,142,.12),-57,sx,sy,.67],
    [mix(ex,416,.53),mix(ey,142,.53),-93,sx,sy,.42],
    [416,142,-108,sx,sy,.28]
  ]))
  // Volume behind the front locks and chin, extending down to the nape.
  hair.patch([[38,38,36], [75,73,69], [128,95,89], [175,93,86], [214,87,61],
    [235,78,49], [251,65,28], [255,41,12]].map(([y,rx,rz]) =>
    sample(24, i => {
      const a = i * Math.PI / 12, c = Math.cos(a), s = Math.sin(a)
      const nape = clamp((y-175)/40)
      const u = 416 + Math.sign(s) * (90 + c*14)
      return [416+rx*s,y,-19+rz*c-16*nape,u,112+nape*38,.55-.11*nape]
    })), true)
  hair.mount(head, material, 'Silver crown and nape')
}

function ears(head, texture) {
  const ears = new Surface()
  // Outward curl of the helix, recessed concha and lobe.
  for (const side of [-1, 1]) {
    const cx = side === 1 ? 501 : 333
    const helix = [[157, 7,15], [166,13,24], [180,14,28], [195,13,27],
      [208,11,22], [219,6,17], [224,1,14]]
    ears.patch(helix.map(([y,w,z]) => sample(12, i => {
      const angle = i * Math.PI / 6
      const x = cx + side*(w * Math.sin(angle) - (y-185)*.08)
      const tuck = clamp((y-204)/17)
      const u = side < 0 ? Math.max(325+tuck*6,x) : Math.min(510-tuck*10,x)
      return [x,y,5 + z*Math.cos(angle) - (i === 0 ? 10 : 0),u,y]
    })), true)
  }
  const radio = [
    [169,317,328,37], [183,317,330,44], [188,317,340,52],
    [205,316,341,51], [211,316,329,40], [216,316,318,32]
  ]
  ears.patch(radio.map(([y,l,r,z]) => {
    const v = Math.min(y,209)
    return [
      [l+4,y,2,325,v,.54], [l,y,z-10,l+5,v,.76], [l+1,y,z,l+2,v], [r-1,y,z+1,r-1,v],
      [r,y,z-4,r,v], [r-1,y,2,r-3,v,.49]
    ]
  }), true)
  ears.mount(head, texture, 'Ears and receiver')
}

function fringe(head, texture) {
  const fringe = new Surface()
  fringe.patch([[17,409,410,68], [25,397,420,82], [37,383,405,98], [42,378,403,102],
    [69,375,395,111], [102,369,385,115], [126,365,374,111], [153,360,360,98]]
    .map(([y,l,r,z]) => [
      [l,y,z-4], [mix(l,r,.45),y,z], [r,y,z-3],
      [mix(l,r,.5),y,z-10,mix(l,r,.4),y,.64]
    ]), true)
  fringe.mount(head, texture, 'Forelock')
}

export function hair(head, material, texture) {
  crown(head, material)
  ears(head, texture)
  fringe(head, texture)
}

// Sections of the plait around the shoulder, ending in the leather clasp.
// The root is bound to the occiput and the tail rests against the jacket.
export const plait = [
  [214,478,492,-52], [222,475,503,-43], [232,473,522,-28], [243,474,537,-6],
  [260,476,544,17], [269,484,546,38], [279,496,559,55],
  [292,509,568,74], [304,505,571,87], [317,512,570,95],
  [331,527,580,106], [344,524,585,116], [363,518,592,120],
  [377,525,586,121], [391,535,583,122], [409,532,595,126],
  [426,539,590,127], [434,543,589,126], [448,545,589,125],
  [453,543,591,124], [466,539,596,124], [498,531,602,120]
]

export function braid(root, texture) {
  const braid = new Surface()
  braid.patch(plait.map(([y,x1,x2,z]) => sample(16, i => {
    const a = Math.PI * i / 8, c = Math.cos(a)
    const radius = (x2 - x1) / 2, x = x1 + radius * (1 + Math.sin(a))
    const weight = clamp((362 - y) / 125) ** 2
    const loose = clamp((y - 350) / 120)
    const u = x - clamp((340-y)/24)*clamp((x-x2+7)/7)*3
    return [x,y,z + radius*c + 2*Math.cos(a*4+y*.125), u, y, c < 0 ? .67 : 1,
      (p, pose) => {
        const { yaw, roll, pitch } = pose
        p.x += (yaw * z + roll * (y-174)) * weight - loose * (roll * 35 + yaw * 7)
        p.y += (pitch * z - roll * (x-418)) * weight
        p.z -= (yaw * (x-418) + pitch * (y-174)) * weight
      }]
  })), true)
  return braid.mount(root, texture, 'Shoulder braid')
}
