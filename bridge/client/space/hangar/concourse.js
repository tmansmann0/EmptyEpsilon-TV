import * as T from 'three'
import { Assembly, paint, glow, sides, pixels, plate, sign, white, silver, steel, black, dark, voidPanel, ceramic,
  gold, mint, ice, blue, safety } from './assembly.js'

const {sin,cos,PI}=Math
const warm=glow(0xffc688,1.68),red=paint(0xa0301e),lacquer=paint(0xda5030),
  amber=glow(0xff6736,1.6),oak=paint(0x955438),tin=paint(0x85898b),cream=paint(0xf8d39e)

// The upper walk ends at two lift towers. Illuminated chevrons face the
// ship, but the doors themselves face the patrol walking down the gallery.
function landing(y,s,trim) {
  const z=-11.82
  y.box(dark,14.541*s,4.016,z,1.243,8.06,3.375)
  y.box(steel,14.541*s,7.992,z,1.506,.297,3.531)
  y.box(black,13.888*s,6.473,z,.108,2.721,2.646)
  for(const side of sides) {
    const u=z+side*.553
    y.box(steel,13.804*s,6.377,u,.089,2.557,1.061)
    y.box(voidPanel,13.744*s,6.771,u,.061,.831,.746)
    y.box(blue,13.708*s,6.775,u,.019,.635,.53)
    y.box(trim,13.738*s,5.513,u,.065,.209,1.026)
    y.box(ice,13.779*s,6.522,z+side*1.241,.097,2.051,.073)
    y.box(steel,14.553*s,3.886,z+side*1.696,1.012,7.821,.181)
    y.box(black,14.56*s,6.603,z+side*1.823,.852,1.933,.11)
    for(const i of [-1,1])for(const dir of [-1,1]){
      const x=14.557*s,b=6.597+i*.346,v=z+side*1.888
      y.rod(i>0?mint:warm,[x,b+i*.182,v],[x+.299*dir,b-i*.145,v],.039)
    }
    for(let j=0;j<13;j++)y.box(j===8?trim:dark,14.572*s,.206+j*.409,z+side*1.795,.888,.327,.087)
  }
  y.box(white,13.704*s,7.736,z,.183,.077,1.736)
  y.halo(14.556*s,6.6,z+1.961,1.972,3.04,0x62cfff,.41)
  for(let j=0;j<4;j++){
    const x=14.332*s
    y.rod(j===2?trim:silver,[x,.234,-8.031-j*.489],[x,4.979,-8.031-j*.489],.111)
    y.box(black,x,2.173,-8.025-j*.489,.253,.461,.242)
  }
}

// All distances on the passenger pier are metres. Food, staff and rails
// have consistent proportions from a fighter window or a dock camera.
function passengerBridge(y,trim) {
  y.box(dark,0,-.54,-12.03,30.4,1.006,5.46)
  for(const s of sides) {
    y.box(black,10*s,-.55,-10.852,1.74,1.51,4.8)
    y.rod(silver,[10*s,-8.64,-11],[10*s,-.91,-3.44],.321)
    y.rod(silver,[10*s,-8.64,-1],[10*s,-.91,-9.22],.321)
    y.box(steel,14.7*s,2.596,-11.28,.528,5.57,6.566)
    landing(y,s,trim)
    // The marked vehicle lane is open at both ends.
  }
  // Thin truss instead of a wall across the view. The road underneath
  // stays clear and the pressure field can be seen beyond the handrails.
  const deck=5.096,z=-11.82
  y.box(steel,0,deck-.182,z,28.73,.359,2.82)
  y.box(voidPanel,0,deck-.423,z,26.442,.141,2.72)
  for(const s of sides) {
    const v=z+s*1.383
    y.box(black,0,deck-.174,v,29.14,.294,.212)
    for(let i=-17;i<=17;i++) {
      const x=i*.827
      y.box(steel,x,deck+.518,v,.056,1.081,.077)
      y.box(i%4===0?warm:trim,x,deck+1.071,v,.086,.069,.088)
      y.box(i%5?trim:gold,x,deck-.18,v+s*.119,.756,.055,.048)
      y.box(dark,x,deck-.191,v+s*.126,.05,.274,.055)
    }
    for(const h of [.387,.643,1.033])y.box(silver,0,deck+h,v,28.84,.044,.048)
    y.rod(steel,[s*2.068,3.617,z+1.092],[s*.914,4.721,z+1.092],.132)
    y.rod(steel,[s*2.068,3.617,z-.944],[s*.914,4.721,z-.944],.132)
    for(const i of [2.123,9.957,13.947]) {
      const x=i*s
      y.box(steel,x,2.417,z,.429,4.812,2.182)
      y.box(dark,x,2.399,z+1.127,.283,4.679,.074)
      y.box(trim,x,2.741,z+1.195,.16,3.796,.093)
      y.box(white,x,3.015,z+1.279,.045,2.925,.082)
    }
    for(const v of [-14.887,-8.936])y.box(steel,s*7.987,3.619,v,11.96,.338,.296)
    y.box(dark,8*s,3.583,-11.92,11.891,.181,5.741)
    y.box(black,8*s,3.683,-11.949,11.856,.144,5.763)
    for(let i=0;i<7;i++) {
      const x=s*(2.909+1.637*i)
      y.box(voidPanel,x,4.179,-11.87,1.557,.824,2.517)
      y.box(steel,x,4.17,-10.559,1.465,.662,.138)
      for(let j=-1;j<=1;j++)y.box(dark,x,4.14+j*.136,-10.481,1.296,.09,.073)
    }
    for(const q of [0,1,2,3]){
      const x=(q+.612)*3.317*s
      y.box(warm,x,4.584,z+.735,2.46,.069,.252)
      y.halo(x,4.536,z+.733,3.582,1.257,0xffb25e,.59,'xz')
      if(q>0)y.box(white,x,3.463,z+.372,2.151,.032,.243)
    }
  }
  for(let i=-3;i<=3;i++) {
    y.box(steel,i*.544,.556,-14.772,.06,1.11,.07)
  }
  for(const h of [.397,.977])y.box(silver,0,h,-14.77,3.52,.05,.05)
}

function bulkhead(y,root,side) {
  const x=side*11.95
  const panel=new Assembly()
  panel.box(dark,0,1.5,0,1.542,3.003,.198)
  panel.box(steel,0,1.526,.115,1.344,2.819,.082)
  panel.box(voidPanel,0,1.765,.171,1.082,.525,.039)
  panel.box(blue,0,1.765,.206,.933,.332,.031)
  panel.box(safety,0,.471,.18,1.407,.154,.081)
  panel.box(black,-.716,1.561,.136,.078,2.87,.118)
  panel.box(mint,-.641,1.849,.192,.025,1.729,.022)
  for(const s of sides) {
    y.box(steel,x+s*1.502,1.652,-10.089,.653,3.321,.551)
    y.box(dark,x+s*1.502,1.653,-9.729,.547,3.12,.159)
    y.box(ice,x+s*1.391,1.592,-9.62,.092,2.602,.053)
    y.halo(x+s*1.378,1.592,-9.562,.94,3.354,0x46baff,.633)
    y.halo(x+s*1.257,.008,-9.383,1.88,4.56,0x6bd9ff,.062,'xz')
    y.box(voidPanel,x+s*1.52,1.639,-12.453,.302,3.379,4.126)
    for(let j=0;j<4;j++) {
      y.box(steel,x+s*1.439,1.634,-11.042-j*.999,.273,3.191,.227)
      y.box(warm,x+s*1.28,1.71,-11.042-j*.999,.067,1.905,.162)
    }
  }
  y.box(steel,x,3.276,-10.163,3.826,.357,.937)
  y.box(black,x,3.233,-9.597,3.199,.259,.273)
  y.box(mint,x,3.243,-9.414,1.839,.101,.11)
  y.box(silver,x,.022,-11.793,2.722,.047,5.064)
  y.box(dark,x,1.626,-14.537,3.22,3.207,.244)
  for(let i=-4;i<=4;i++)y.box(i===0?gold:steel,x+.293*i,1.579,-14.376,.174,2.861,.088)
  const leaf=panel.buildFixed('Lift door',3.2),other=leaf.clone()
  other.scale.x=-1
  root.add(leaf,other)
  return (t,force=0)=>{
    const gap=.77+1.229*Math.max(force,T.MathUtils.smoothstep(cos(.408*t+side*1.808),.18,.47))
    leaf.position.set(x+gap,0,-10.562)
    other.position.set(x-gap,0,-10.562)
  }
}

function flightBoard() {
  return pixels(1024,256,c=>{
    c.fillStyle='#071321';c.fillRect(0,0,1024,256)
    for(let i=0;i<52;i++){
      c.fillStyle='#102a3d';c.fillRect(i*20,0,1.5,256);c.fillRect(0,i*20,1024,1.5)
    }
    for(let i=0;i<2;i++) {
      const x=i?904:120
      for(let j=0;j<4;j++){
        c.strokeStyle=j%3?'#267cac':'#40dded'
        c.lineWidth=2
        c.beginPath();c.arc(x,128,103-j*23,0,PI*2);c.stroke()
      }
      for(let j=0;j<14;j++) {
        c.fillStyle=j%3?'#70f7ff':'#ffc579'
        c.fillRect(x+83*cos(j*2.44)*sin(2*j),128+89*sin(j*2.44),7,7)
      }
    }
    c.fillStyle='#d3fafc';c.font='bold 34px monospace'
    c.fillText('FLIGHT CONTROL',264,48)
    for(let i=0;i<7;i++)for(let j=0;j<24;j++){
      c.fillStyle=(j+i*3)%7?'#4fa7c8':'#f8bc5f'
      if((j+i)%4)c.fillRect(267+j*20,72+i*24,15,8)
    }
  })
}

function operations(y,root) {
  const x=-6.019,z=-9.774
  y.box(dark,x,1.732,-14.318,7.465,3.497,.262)
  y.box(voidPanel,x,2.254,-14.12,6.919,1.98,.139)
  plate(root,flightBoard(),x,2.257,-14.035,6.735,1.749)
  const wedge=pixels(128,128,c=>{
    for(let i=0;i<32;i++) {
      c.beginPath()
      c.moveTo(64,64)
      c.arc(64,64,62,i*.039,(i+1)*.039)
      c.fillStyle='rgba(81,232,255,'+(i/76)+')'
      c.fill()
    }
    c.fillStyle='#b8fff3'
    c.fillRect(64,63,63,2)
  })
  const sweeps=sides.map(s=>{
    const beam=plate(root,wedge,x+s*2.578,2.257,-14.017,1.404,1.404)
    beam.renderOrder=1
    return beam
  })
  y.box(steel,x,.223,-12.033,7.381,.447,4.661)
  y.box(dark,x,.503,-12.005,7.346,.098,4.637)
  y.box(black,x,.576,z,7.436,1.182,.446)
  for(let i=-4;i<=4;i++) {
    const a=x+i*.817
    y.box(steel,a,.571,z+.258,.791,.899,.124)
    y.box(ice,a,.986,z+.321,.72,.038,.042)
    for(let j=0;j<5;j++)y.box(dark,a,.211+j*.101,z+.327,.637,.043,.041)
  }
  y.halo(x,.993,z+.365,9.777,1.026,0x39caff,.51)
  for(let i=0;i<4;i++) {
    const a=x-3.684+2.456*i
    y.box(silver,a,2.171,z,.107,2.67,.193)
    y.box(black,a,2.17,z+.111,.061,2.653,.066)
  }
  for(const h of [1.179,3.192])y.box(silver,x,h,z,7.483,.104,.229)
  // The pane is a translucent physical surface with fine reflections.
  // Under it, operators and illuminated workstations have real depth.
  const pane=plate(root,pixels(1024,256,c=>{
    c.fillStyle='#5fcaf827';c.fillRect(0,0,1024,256)
    c.transform(1,0,-.51,1,172,0)
    for(const u of [0,53,449,517,814]){
      c.fillStyle='#dffaff1a';c.fillRect(u,-1,39,258)
      c.fillStyle='#dffaff2a';c.fillRect(u+44,-1,4,258)
    }
  }),x,2.176,z,7.311,2.013)
  pane.renderOrder=2
  for(const s of sides) {
    const a=x+1.27*s
    y.box(steel,a,.918,z-.858,2.081,.752,.614)
    y.box(voidPanel,a,1.352,z-.845,2.184,.145,.761)
    for(let i=-1;i<=1;i++) {
      y.box(black,a+i*.64,1.518,z-.681,.591,.328,.116)
      y.box(i===1?gold:ice,a+i*.64,1.553,z-.619,.332,.044,.019)
      y.box(i===1?gold:blue,a+i*.64,1.52,z-.751,.479,.208,.026)
    }
    y.box(steel,a,3.414,z-1.767,2.645,.114,.444)
    y.box(white,a,3.332,z-1.767,2.298,.048,.298)
    y.box(dark,x+s*3.715,1.668,z-2.079,.182,3.379,4.476)
  }
  return t=>{
    sweeps[0].rotation.z=-1.71*t
    sweeps[1].rotation.z=.628*t+1.05
  }
}

function noodleSign() {
  return pixels(1024,128,c=>{
    c.fillStyle='#4a1014';c.fillRect(0,0,1024,128)
    c.lineWidth=4;c.strokeStyle='#ff7451';c.strokeRect(6,6,1012,116)
    c.fillStyle='#ffe4a3'
    c.font='bold 88px monospace';c.textAlign='center'
    c.fillText('NIGHT SHIFT',517,95)
    c.strokeStyle='#ffe4a3';c.lineWidth=5
    for(const x of [113,912]){
      c.beginPath()
      c.arc(x,61,43,0,PI)
      c.fill()
      c.fillRect(x-49,58,98,6)
      c.fillRect(x-21,105,42,5)
      for(const u of [-17,0,17]){
        c.beginPath();c.moveTo(x+u,50)
        c.bezierCurveTo(x+u+16,38,x+u-14,36,x+u,19);c.stroke()
      }
    }
  })
}

function lunch(y,root) {
  const x=6.036,z=-9.188
  y.box(red,x,1.812,z-4.932,7.245,3.616,.348)
  for(const s of sides) {
    y.box(oak,x+s*3.531,1.842,z-2.394,.192,3.553,5.146)
    y.box(red,x+3.526*s,1.697,z,.282,3.444,.291)
    y.box(amber,x+3.526*s,1.704,z+.148,.058,2.632,.047)
    y.box(steel,x+s*2.72,1.667,z-4.625,1.186,3.27,.437)
    y.box(black,x+s*2.72,1.849,z-4.326,.912,2.577,.199)
    y.box(warm,x+s*2.72,1.809,z-4.181,.659,2.322,.082)
    for(let i=0;i<9;i++)y.box(dark,x+s*2.72,.881+i*.221,z-4.109,.817,.044,.071)
  }
  y.box(dark,x,.484,z,6.591,.972,1.063)
  y.box(lacquer,x,.519,z+.498,6.447,.73,.169)
  for(let i=-16;i<=16;i++)y.box(oak,x+.191*i,.514,z+.586,.109,.655,.031)
  y.box(black,x,.976,z,6.874,.078,1.141)
  y.box(cream,x,1.046,z,6.912,.096,1.163)
  y.box(gold,x,.912,z+.593,6.663,.034,.021)
  y.box(red,x,3.277,z,7.311,.736,.623)
  plate(root,noodleSign(),x,3.284,z+.332,6.918,.773)
  y.halo(x,3.148,z+.358,8.562,1.796,0xff4e1d,.46)
  // Ribbed pendant lanterns. Fit a row of tins and stacked bowls behind.
  for(const a of [-2.824,-1.537,1.537,2.824]){
    const u=x+a
    y.rod(black,[u,2.777,z+.51],[u,3.333,z+.51],.026)
    for(let i=-5;i<=5;i++) {
      const h=2.531+i*.052
      y.rod(i%2?amber:warm,[u,h,z+.51],[u,h+.05,z+.51],.216-i*i*.0026,.207-i*i*.0026,12)
    }
    for(const h of [2.226,2.846])y.rod(red,[u,h,z+.51],[u,h+.047,z+.51],.145)
    y.halo(u,2.558,z+.718,1.763,2.067,0xff6f25,.53)
    y.halo(u,.007,z+1.086,3.84,5.92,0xff752d,.044,'xz')
  }
  for(const h of [1.558,2.161,2.764]){
    y.box(oak,x,h,z-4.266,4.294,.102,.783)
    y.box(warm,x,h-.088,z-3.92,3.992,.053,.044)
    for(let j=-6;j<=6;j++){
      const col=j%3?ceramic:red
      y.rod(col,[x+j*.304,h+.054,z-4.039],[x+j*.304,h+.233+.065*cos(j*6+h),z-4.039],.092,.124)
    }
  }
  // Two covered stock pots and individual servings with chopsticks.
  for(const p of [-2.653,-1.765]){
    y.rod(tin,[x+p,1.095,z],[x+p,1.464,z],.337,.34,16)
    y.rod(silver,[x+p,1.461,z],[x+p,1.508,z],.361,.366,16)
    y.rod(oak,[x+p,1.508,z],[x+p,1.512,z],.292,.292,16)
    for(const s of sides)y.box(dark,x+p+.368*s,1.355,z,.13,.053,.174)
  }
  for(const a of [-.916,.719,2.58]) {
    const u=x+a
    y.rod(cream,[u,1.089,z+.248],[u,1.241,z+.248],.099,.185,14)
    y.rod(red,[u,1.211,z+.248],[u,1.228,z+.248],.18,.19,14)
    y.rod(safety,[u,1.241,z+.248],[u,1.245,z+.248],.164,.164,14)
    for(const s of sides)y.rod(oak,[u+.033*s,1.231,z+.245],[u+.151+.056*s,1.548,z+.262],.009)
  }
}

function steam(root) {
  const map=pixels(64,64,c=>{
    const g=c.createRadialGradient(32,32,0,32,32,32)
    g.addColorStop(0,'#eef9ffcd');g.addColorStop(.4,'#ffffff69');g.addColorStop(1,'#ffffff00')
    c.fillStyle=g;c.fillRect(0,0,64,64)
  })
  const mat=new T.MeshBasicMaterial({map,depthWrite:false,transparent:true,opacity:.31})
  const puffs=new T.InstancedMesh(new T.PlaneGeometry(1,1),mat,16)
  puffs.frustumCulled=false
  const transform=new T.Matrix4()
  root.add(puffs)
  return t=>{
    for(let i=0;i<16;i++) {
      const u=(t*.589+i*.5611)%1
      const x=(i%2?3.383:4.271)+.112*sin(7*u+i*5)+.244*u*u
      const s=.44*sin(u*PI)**.49
      transform.makeScale(s,s*1.966,1).setPosition(x,1.478+u*1.134,-9.155)
      puffs.setMatrixAt(i,transform)
    }
    puffs.instanceMatrix.needsUpdate=true
  }
}

function staffPosition(index,t,actor) {
  const p=actor.position
  switch(index) {
    case 0: p.set(-4.759,.552,-11.866);actor.rotation.y=-.19;break
    case 1: p.set(-7.289,.552,-11.965);actor.rotation.y=.296;break
    case 2: p.set(5.906,0,-10.99);actor.rotation.y=.164;break
    case 3: p.set(8.84,0,-7.59);actor.rotation.y=-2.38;break
    case 4: {
      // A full walk across the gallery. Turn around at the lift landings.
      const span=22.7,duration=span/1.15
      const a=t/(duration+1.4),q=(a%1)*(duration+1.4)
      const direction=Math.floor(a)%2?-1:1
      actor.rotation.y=direction*(.5-T.MathUtils.smoothstep(q,duration,duration+1.4))*PI
      p.set(direction*(Math.min(q,duration)*1.15-span*.5),5.096,-11.82)
      break
    }
  }
}

export const galleryRoles=['inspect','idle','greet','idle','walk']
// The restaurant, gallery and control cab share the starboard terminal
// wall. Everywhere else is an open stand with a personnel lift, a bench
// for breaks and the flight crew's equipment. No duplicated storefronts.
function openStand(group,side) {
  const y=new Assembly()
  const right=bulkhead(y,group,1)
  y.box(steel,11.95,1.692,-14.417,3.52,3.407,.296)
  y.box(silver,11.95,3.301,-12.077,3.689,.233,4.619)
  y.box(safety,11.95,3.453,-12.077,3.419,.126,4.143)
  y.box(dark,11.95,3.56,-12.077,1.91,.174,2.822)
  for(const x of [10.31,13.59]){
    y.box(dark,x,1.64,-12.614,.113,3.191,3.814)
    y.box(steel,x,1.58,-10.69,.287,3.07,.19)
    y.box(gold,x,3.49,-10.48,.086,.225,.078)
  }
  y.box(steel,5.98,.44,-9.415,3.828,.847,.63)
  y.box(black,5.98,.865,-9.415,3.997,.081,.807)
  y.box(side==='port'?mint:gold,5.98,.678,-9.087,3.572,.052,.055)
  for(const x of [4.36,7.65]){
    y.box(dark,x,1.145,-9.39,.387,.64,.531)
    y.box(white,x,1.411,-9.093,.276,.042,.041)
  }
  group.add(y.buildFixed('Crew access · '+side,3.13))
  return right
}

export function concourse(group,accent,crew,addStaff,side,wall) {
  if(!wall)return openStand(group,side)
  const bridge=new T.Group(),office=new T.Group(),walk=new Assembly(),y=new Assembly()
  bridge.position.z=-4.82
  office.position.set(0,5.096,-8.445)
  // A continuous wall carries the restaurant canopy and the upper
  // gallery back into the public terminal. Two passageways continue to
  // the elevated hotel promenade beyond the cab.
  const livery=paint(accent)
  y.box(dark,0,2.36,-19.534,30.08,4.714,8.021)
  y.box(steel,0,4.8,-20.482,31.04,.36,8.114)
  for(let i=-13;i<=13;i++) {
    const x=i*1.13
    y.box(i%3?steel:tin,x,1.82,-15.49,1.069,3.64,.239)
    if(Math.abs(i)>2)y.box(i%2?warm:livery,x,3.17,-15.354,1.012,.1,.053)
  }
  for(const s of sides) {
    y.box(dark,s*8,1.786,-14.935,11.89,3.526,1.169)
    y.box(steel,s*8,3.604,-14.98,11.98,.182,1.718)
    y.box(livery,s*8,3.656,-14.089,11.76,.158,.096)
    for(let k=0;k<9;k++){
      const z=-18.16-k*.743
      y.box(tin,11.738*s,5.039-k*.059,z,2.854,.089,.747)
      for(const i of sides)y.box(steel,s*11.738+1.365*i,5.54-.059*k,z,.066,1.01,.054)
    }
    for(const i of sides) {
      const x=s*11.738+1.365*i
      y.rod(tin,[x,6.065,-17.933],[x,5.588,-24.261],.05)
      y.rod(livery,[x,5.586,-17.933],[x,5.112,-24.261],.044)
    }
    y.box(steel,13.641*s,6.246,-19.879,.587,3.29,1.048)
    y.box(warm,13.647*s,7.37,-19.339,.398,.245,.071)
  }
  passengerBridge(walk,livery)
  const left=bulkhead(walk,bridge,-1),right=bulkhead(y,group,1)
  const booth=new Assembly(),radar=operations(booth,office)
  lunch(y,group)
  office.add(booth.buildFixed('Dispatch tower',3.5))
  group.add(office)
  bridge.add(walk.buildFixed('Lift towers and gallery',4))
  group.add(bridge,y.buildFixed('Counter and gate',3.7))
  const steamMotion=steam(group)
  for(const [i,species] of (crew.staff||[]).entries()) {
    const role=galleryRoles[i]
    addStaff(species,role,i,(actor,t)=>{
      const now=t+crew.seed%31
      staffPosition(i,now,actor.root)
      const p=actor.root.position
      if(i<2)p.add(office.position)
      if(i===4)p.add(bridge.position)
      if(i<4 && actor.root.userData.form==='floating')p.y+=.431
      const n=Math.floor((now+i*7)/8)
      const action=i===4?'walk':[
        ['scan','inspect','help','idle'],['idle','negotiate','inspect','scan'],
        ['handoff','greet','inspect','negotiate'],['negotiate','idle','scan','relief']
      ][i][n%4]
      actor.update(t+.736*i,action)
    })
  }
  return (t,door)=>{left(t);right(t,door);steamMotion?.(t);radar?.(t)}
}
