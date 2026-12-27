import { Hardware } from './overhaul-detail.js'
import { paint, glow, sides, steel, black, voidPanel, dark, silver, safety, ice, white, mint, gold } from './assembly.js'
import { ribbon } from './overhaul-hull.js'
import { Group } from 'three'

const {sin}=Math
const bay=-11,amber=paint(0xe89332),charcoal=paint(0x374252),lemon=paint(0xffc24a)
const glass=paint(0x14537a),turquoise=glow(0x00aaf3,2.12),warm=glow(0xffba6b,2.46)
const columns=[-39,-30.33,7.51,11.03]

function consoleUnit(y,x,h,z) {
  // All three consoles have the same haptic target 1.15 m off the deck.
  const b=(c,u,v,w,a,d,e)=>y.box(c,x+u,h+v,z+w,a,d,e)
  const marker=(c,u,v,w,a,d,e)=>y.face(c,x+u,h+v,z+w+e*.5,a,d)
  b(black,0,.08,-.37,1.991,.16,1.01)
  b(steel,0,.718,-.491,1.49,1.179,.53)
  b(charcoal,0,.506,-.128,1.262,.499,.232)
  for(let j=0;j<4;j++)marker(j>0?dark:amber,0,.341+.111*j,.012,.872,.051,.041)
  for(const s of sides) {
    b(amber,.914*s,1.028,-.14,.113,.379,.244)
    b(silver,.884*s,1.578,-.329,.07,.547,.084)
    b(gold,.766*s,.953,-.052,.111,.048,.074)
  }
  b(voidPanel,0,1.08,-.352,2.08,.479,.541)
  b(black,0,1.47,-.473,1.842,.817,.231)
  b(glass,0,1.477,-.346,1.727,.681,.047)
  for(let j=0;j<13;j++) {
    const v=.09+.23*(.5+.49*sin(j*.817))
    marker(j<8?ice:gold,-.754+.071*j,1.31+v*.5,-.311,.044,v,.018)
  }
  for(let j=0;j<4;j++)marker(j===0?mint:white,.484,1.704-.109*j,-.315,.48-.038*j,.042,.019)
  for(let j=-5;j<=5;j++)marker(j%3===0?gold:steel,j*.154,1.293,-.131,.122,.061,.13)
  y.rod(silver,[x,h+1.15,z-.095],[x,h+1.15,z-.017],.131)
  y.rod(mint,[x,h+1.15,z-.02],[x,h+1.15,z],.079)
}

function floor(y,h,z,trim,lights) {
  const top=h===28
  y.box(charcoal,-14,h-.292,z,54,.584,9.6)
  y.box(steel,-14,h-.489,z+4.793,54,.901,.358)
  y.box(black,-14,h-.548,z+5.008,54,.364,.139)
  for(const v of [1.31,3.987])y.box(safety,-14,h+.012,z+v,53.8,.024,.107)
  y.box(dark,-14,h+.014,z+4.622,53.8,.031,.306)
  for(let i=0;i<18;i++) {
    const x=-39.5+3*i
    y.face(top?trim:amber,x,h-.634,z+5.122,2.69,.328)
    y.face(ice,x,h-.526,z+5.22,1.685,.118)
    y.box(dark,x-1.5,h+.536,z+4.646,.11,1.072,.116)
    y.quad(steel,[x-1.535,h+.031,z-4.59],[x-1.465,h+.031,z-4.59],
      [x-1.535,h+.031,z+4.59],[x-1.465,h+.031,z+4.59])
    if(i%3===1)lights.push([x,h-.573,z+5.321,7.52,3.04,0x6beaff,.31])
  }
  // The guardrail is deliberately low enough to see faces behind it.
  for(const up of [.53,1.077])y.rod(up>.6?amber:silver,[-41,h+up,z+4.646],[13,h+up,z+4.646],.064,.064,6)
  for(const x of columns) {
    y.box(black,x,h-1.21,z,1.113,1.736,8.91)
    y.rod(steel,[x,h-1.313,z+4.124],[x,h-5.7,z-.635],.386,.283,6)
  }
  consoleUnit(y,top?-19:-28,h,22.3)
}

function interior(y,lights) {
  // Recessed launch control, upper mezzanine and a pair of inspection
  // recesses remain visible around the launch, even at full extension.
  y.box(dark,bay,18.181,5.685,30.6,17.09,.54)
  y.box(black,bay,21.271,5.966,27.461,3.705,.483)
  for(let i=-5;i<=5;i++) {
    const x=bay+i*2.323
    y.box(i%3?glass:amber,x,21.282,6.298,2.157,2.763,.445)
    y.box(i%3?ice:warm,x,21.642,6.547,1.771,1.577,.215)
    y.box(black,x,21.364,6.741,2.284,.11,.222)
    y.box(steel,x,23.944,6.69,2.125,1.178,1.86)
    y.box(black,x,23.965,7.697,1.712,.771,.32)
    y.box(i%3?warm:white,x,25.712,10.426,1.469,.166,6.223)
    y.box(dark,x-1.156,25.951,10.684,.297,1.62,9.941)
    y.box(dark,x,19.204,8.438,.104,1.164,.104)
  }
  y.box(steel,bay,18.494,7.048,29.46,.483,3.452)
  y.box(gold,bay,18.372,8.887,28.323,.223,.188)
  y.rod(amber,[bay-14,19.813,8.433],[bay+14,19.813,8.433],.08)
  for(const s of sides) {
    const x=bay+s*12.1
    y.box(voidPanel,x,14.123,7.02,5.661,8.439,2.063)
    for(let i=0;i<3;i++) {
      const u=x+(i-1)*1.571
      y.rod(i===1?amber:steel,[u,10.511,8.67],[u,17.113,8.67],.648)
      y.rod(i===1?white:ice,[u,15.882,8.67],[u,16.288,8.67],.685)
      y.rod(black,[u,10.543,8.67],[u,10.991,8.67],.696)
    }
    for(let j=0;j<3;j++) {
      const z=8.183+j*2.787
      y.box(steel,bay+14.26*s,18.466,z,1.351,16.83,.649)
      y.box(warm,bay+13.461*s,18.433,z,.471,13.064,.293)
      y.rod(dark,[bay+14.17*s,22.61,z],[bay+10.07*s,26.33,z],.589)
    }
    y.box(black,bay+6.914*s,10.125,13.9,1.166,.246,16.711)
    y.box(silver,bay+6.914*s,10.265,13.9,.816,.143,16.711)
    y.box(ice,bay+6.914*s,10.373,13.9,.177,.117,16.711)
    lights.push([x,20.865,9.351,15.67,8.3,0xff9432,.38])
    for(let i=0;i<6;i++) {
      const u=bay+s*(1.18+i*1.38)
      y.box(i%3?steel:amber,u,14.011,6.149,1.217,7.43,.42)
      y.box(black,u,14.411,6.381,.872,4.628,.186)
      y.box(i%2?warm:turquoise,u,16.051,6.487,.557,.475,.122)
      y.box(dark,u,13.419,6.464,.486,1.952,.223)
    }
  }
}

function elevator(root,y,lights) {
  const x=-45,z=23
  y.box(black,x,.197,z,9.68,.394,7.418)
  for(const s of sides) {
    const u=x+3.819*s
    y.box(steel,u,15.976,z,1.025,31.95,4.912)
    y.box(voidPanel,u,15.98,z+2.473,.71,31.78,.133)
    y.box(gold,u,15.979,z+2.563,.214,31.786,.076)
    y.rod(silver,[u-s*.521,.228,z],[u-s*.521,31.541,z],.274)
    for(let j=0;j<8;j++)y.box(j%3?dark:amber,u,2.132+j*4,z,1.497,.886,5.458)
  }
  y.box(dark,x,32.434,z,9.516,1.382,5.57)
  y.box(amber,x,32.557,z+2.791,9.436,.71,.277)
  for(let j=-2;j<=2;j++)y.box(white,x+j*1.87,32.553,z+2.984,.783,.28,.123)
  lights.push([x,32.581,z+3.109,13,4,0xffc36a,.55])
  const lift=new Hardware()
  lift.box(black,0,-.179,0,6.365,.357,4.76)
  lift.box(amber,0,.379,0,6.101,.76,4.612)
  lift.box(steel,0,3.564,0,6.08,.464,4.616)
  lift.box(black,0,1.982,-.88,5.826,2.811,2.613)
  ribbon(lift,0,2.414,.456,4.937,6,ice,1.188)
  for(const s of sides) {
    lift.box(lemon,s*2.83,1.893,1.86,.413,3.49,.689)
    lift.box(gold,s*2.83,1.922,2.231,.183,1.827,.133)
    lift.box(steel,s*.999,1.258,1.526,1.355,1.052,.839)
    lift.box(turquoise,s*.999,1.499,1.957,.955,.282,.071)
  }
  lift.box(white,0,3.341,2.012,4.549,.131,.293)
  const cage=lift.buildLit('Gallery personnel lift',6.61)
  cage.position.set(x,.773,z)
  root.add(cage)
  return cage
}

export function berth(root,y,trim,lights) {
  for(const s of sides)lights.push([bay+s*15.195,18.84,18.91,3.74,22,0x7df7ff,.48])
  interior(y,lights)
  for(const h of [10,28])floor(y,h,21.3,trim,lights)
  for(const x of columns) {
    y.box(dark,x,.583,20.72,4.121,1.166,5.613)
    y.box(steel,x,13.78,20.78,1.66,27.42,2.011)
    y.box(amber,x,2.283,20.78,1.932,1.282,2.391)
    y.box(black,x,17.275,21.818,1.077,14.266,.166)
    y.rod(silver,[x,10.03,21.985],[x,25.8,21.985],.221)
    for(let j=0;j<5;j++) {
      y.box(j%2?dark:amber,x,12.61+j*3.08,20.917,1.937,.677,2.803)
      y.box(white,x,12.61+j*3.08,22.376,.847,.229,.227)
    }
  }
  consoleUnit(y,-52.6,0,27.98)
  const cage=elevator(root,y,lights)
  const craft=new Group(),leaves=[new Group(),new Group()]
  craft.name='Pinnace transfer table'
  leaves[0].name='Forward blast leaf'
  leaves[1].name='Aft blast leaf'
  root.add(craft,...leaves)
  function move(open,out,h) {
    for(let i=0;i<2;i++)leaves[i].position.x=bay+sides[i]*15.784*open
    craft.position.set(bay,0,10.184+7.26*out)
    cage.position.y=h
  }
  return {move,craft,leaves}
}
