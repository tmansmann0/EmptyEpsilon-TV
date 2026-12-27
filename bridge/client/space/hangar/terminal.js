import * as T from 'three'
import { Assembly, paint, glow, sides, voidPanel, black, dark, steel, silver, ceramic, safety, ice,
  white, gold, red, mint } from './assembly.js'

const rust=paint(0xa54c28), ochre=paint(0xc68733), salt=paint(0xbcbfb6), warm=glow(0xffb769,1.55)
const smoke=paint(0x354861), reef=paint(0x215262), aqua=glow(0x79ddf3,.63)
const {sin,cos,PI}=Math

// Recessed cargo trunks continue beyond the flight line. At the far end a
// pair of counter-sliding blast doors leads to the inside of the station.
function passage(y,root,x,lit) {
  const door=new Assembly()
  for(const s of sides) {
    y.box(black,x+1.306*s,-.87,17.67,.333,2.87,2.22)
    y.box(steel,x+1.286*s,-.849,16.534,.364,2.826,.096)
    y.box(dark,x+1.308*s,-.903,16.463,.22,2.353,.073)
    y.box(lit,x+1.307*s,-.786,16.413,.065,1.472,.028)
    y.box(black,x+1.307*s,-1.852,16.387,.247,.504,.129)
    for(const j of [-1,0,1])y.box(safety,x+1.307*s,-1.868+j*.139,16.313,.209,.046,.02)
    y.halo(x+1.306*s,-.783,16.372,.8,3.52,lit===mint?0x24dcac:0xff8122,.6)
    y.box(steel,x+s*.75,-2.208,17.61,.15,.067,2.63)
    y.box(white,x+s*.75,-2.169,17.61,.039,.018,2.57)
  }
  for(let i=0;i<6;i++) {
    const z=16.614+i*.401
    for(const s of sides) {
      y.box(i%2?steel:smoke,x+s*1.064,-.89,z,.174,2.731,.149)
      y.rod(steel,[x+s*1.056,-.036,z],[x+s*.59,.336,z],.113)
      y.box(warm,x+.93*s,-.899,z,.116,1.212,.057)
      y.halo(x+.91*s,-.89,z-.04,.45,2.72,0xff852f,.39)
    }
    y.box(black,x,.376,z,2.2,.168,.387)
    y.box(white,x,.256,z,1.38,.09,.124)
    y.box(steel,x,-2.228,z,1.34,.055,.171)
  }
  y.box(voidPanel,x,.572,17.438,2.977,.373,1.934)
  y.box(steel,x,.584,16.403,2.68,.284,.187)
  y.box(black,x,.583,16.277,2.499,.196,.104)
  for(let j=-6;j<=6;j++)y.box(j%3?lit:white,x+.176*j,.58,16.204,.122,.058,.038)
  y.box(reef,x,-.783,18.795,2.126,2.806,.205)
  for(let j=-4;j<=4;j++)y.box(j%4?smoke:warm,x+.177*j,-.763,18.661,.083,2.346,.129)
  door.box(dark,0,-.819,0,1.066,2.831,.091)
  for(let j=0;j<5;j++) {
    door.box(j===3?rust:smoke,0,-1.953+j*.512,-.064,.931,.454,.071)
    door.box(steel,0,-1.957+j*.512,-.099,.797,.069,.023)
  }
  door.box(warm,-.479,-.86,-.104,.029,2.637,.034)
  const a=door.buildFixed('Freight door',1.61),b=a.clone()
  b.scale.x=-1
  root.add(a,b)
  return t=>{
    const gap=.53+T.MathUtils.smoothstep(sin(.46*t+x*1.2),-.5,.19)*.627
    a.position.set(x+gap,0,18.167)
    b.position.set(x-gap,0,18.167)
  }
}

function catwalk(y,start,end,height,z) {
  const n=Math.ceil((end-start)/.326)
  const length=end-start,x=(end+start)/2
  y.box(steel,x,height-.083,z,length,.144,.492)
  y.box(voidPanel,x,height-.086,z-.255,length,.117,.065)
  for(let i=0;i<=n;i++) {
    const u=start+length*i/n
    y.box(silver,u,height+.093,z-.218,.021,.206,.027)
    if(i===n)break
    y.box(i%7?ochre:gold,u+length/(2*n),height-.077,z-.292,length/n*.83,.034,.018)
    if(i%3===0)y.rod(steel,[u,height-.07,z-.196],[u,height-.483,z+.317],.048)
  }
  for(const h of [.05,.174])y.box(silver,x,height+h,z-.22,length,.022,.027)
}

function watch(y,port) {
  // Chamfered observation bay with a backlit second level, glass frames,
  // dispatch consoles and a separate walkway along its lower edge.
  const start=-4.492,end=6.986
  y.box(black,1.25,1.704,18.501,11.78,1.786,.631)
  y.box(port?rust:reef,1.25,1.561,18.146,11.41,1.106,.084)
  for(let i=0;i<25;i++) {
    const x=start+.234+i*.454
    const col=i%7===0?aqua:i%3?warm:gold
    y.box(voidPanel,x,1.589,18.081,.413,.849,.073)
    for(const h of [1.414,1.742]){
      y.box(col,x,h,18.036,.384,.233,.031)
      y.box(dark,x,h-.04,17.934,.361,.144,.113)
      y.box(i%2?steel:dark,x+.123,h-.003,17.855,.11,.19,.071)
      y.box(i%2?ice:mint,x-.081,h-.003,17.865,.129,.023,.029)
    }
    y.box(steel,x+.209,1.601,17.876,.043,.864,.419)
    if(i%4===0)y.halo(x,1.615,17.597,2.42,1.45,i%7===0?0x49c6ff:0xff8936,.403)
  }
  for(const h of [1.144,1.584,2.035]) {
    y.box(steel,1.25,h,17.897,11.709,.077,.416)
    y.box(black,1.25,h,17.665,11.738,.055,.06)
  }
  y.box(steel,1.25,2.178,17.971,11.962,.201,1.104)
  y.box(black,1.25,2.164,17.331,11.867,.173,.18)
  y.box(port?ochre:smoke,1.25,2.138,17.209,11.74,.082,.061)
  for(const s of sides){
    y.box(steel,1.25+s*5.804,1.55,17.962,.285,1.2,.831)
    y.box(ice,1.25+s*5.804,1.55,17.509,.085,.79,.085)
    y.rod(dark,[1.25+s*5.744,2.186,17.821],[1.25+s*6.74,2.713,17.821],.157)
  }
  catwalk(y,-9.879,9.879,.882,17.744)
  for(const s of sides) {
    const x=s*8.222
    y.box(steel,x,-.624,17.98,.589,3.023,.726)
    y.box(voidPanel,x,-.584,17.49,.377,3.166,.54)
    y.box(ice,x,-.534,17.192,.053,2.727,.037)
    for(let j=0;j<6;j++)y.box(safety,x,-1.858+.492*j,17.15,.137,.084,.035)
    for(const q of sides) {
      const p=x+q*.832
      y.box(black,p,1.6,18.072,1.131,1.475,1.171)
      y.windows(p,1.591,17.467,1.073,8,s===1?warm:aqua,.122)
      for(let i=0;i<3;i++)y.box(steel,p,1.143+i*.431,17.427,1.134,.072,.084)
    }
  }
}

// Freight lives on a single fenced loading spur, locked into keyed pallet
// positions. The hoist traverses between the rack and the ship-side bolster.
function pallet(y,x,h,z,tint) {
  y.box(black,x,h+.032,z,.694,.063,.393)
  y.box(tint,x,h+.204,z,.619,.289,.347)
  for(let i=-4;i<=4;i++)y.box(i%4?steel:dark,x+i*.068,h+.199,z-.176,.019,.221,.019)
  for(const s of sides) {
    y.box(silver,x,h+.202+s*.126,z,.642,.032,.376)
    y.box(dark,x+s*.246,h+.213,z,.046,.313,.396)
    y.box(ochre,x+s*.245,h+.164,z-.206,.043,.129,.019)
  }
  y.box(white,x+.169,h+.26,z-.19,.072,.035,.018)
}

function freight(y,root) {
  const z=13.526,top=-.686
  y.box(black,8.221,-2.143,14.727,3.411,.186,3.523)
  y.box(steel,8.221,-2.027,14.727,3.367,.096,3.474)
  for(const x of [6.69,7.482,8.274,9.066,9.858]) {
    y.box(dark,x,-1.36,14.736,.089,1.36,3.442)
    y.box(safety,x,-1.306,12.977,.078,1.251,.063)
    y.box(white,x,-.796,12.93,.043,.096,.034)
  }
  y.box(steel,8.274,top-.074,14.752,3.374,.148,3.558)
  y.box(black,8.274,top-.048,12.958,3.429,.165,.106)
  for(let i=-9;i<=9;i++)y.box(ochre,8.274+i*.17,top-.049,12.89,.111,.058,.045)
  for(let j=0;j<4;j++)for(let k=0;k<4;k++) {
    const x=7.086+j*.792,v=14.246+k*.508
    const stack=[1,2,1,3][j]+(k>1?1:0)
    for(let i=0;i<stack;i++)pallet(y,x,top+.365*i,v,[rust,smoke,reef,salt][(j+Math.floor(k/2))%4])
  }
  for(const x of [6.635,9.915]) {
    y.box(steel,x,.07,15.139,.081,1.674,.112)
    y.box(gold,x,.721,15.139,.116,.126,.144)
    y.rod(silver,[x,.26,14.049],[x,.26,16.39],.021)
  }
  // Powered roller table running out to the edge of the tender.
  y.box(dark,6.011,-1.498,z,1.496,1.553,.639)
  for(let j=0;j<14;j++)y.rod(silver,[5.339+j*.097,top-.039,z-.29],[5.339+j*.097,top-.039,z+.29],.044)
  for(const s of sides) {
    y.box(ochre,7.53,1.919,z+s*.31,4.658,.161,.126)
    y.box(black,7.53,1.819,z+s*.31,4.667,.048,.147)
    for(const x of [5.43,7.863,9.627])y.box(steel,x,2.298,z+s*.31,.118,.721,.131)
  }
  const rail=new Assembly(),trolley=new Assembly(),line=new Assembly()
  trolley.box(steel,0,0,0,.881,.273,.824)
  trolley.box(ochre,0,-.072,0,.812,.159,.89)
  trolley.box(ice,0,-.093,-.452,.364,.039,.022)
  rail.box(ochre,0,.383,0,.713,.069,.423)
  for(const s of sides)for(const k of sides) {
    rail.box(steel,.32*s,.314,.16*k,.083,.162,.116)
    line.rod(steel,[.292*s,0,.147*k],[.292*s,1,.147*k],.012)
  }
  pallet(rail,0,0,0,rust)
  const crane=trolley.buildFixed('Bridge crane'),load=rail.buildFixed('Spreader and pallet'),wire=line.buildFixed('Hoist')
  root.add(crane,load,wire)
  return t=>{
    const u=(1-cos(t*PI/8))*.5
    const x=8.274-2.48*T.MathUtils.smoothstep(u,.21,.79)
    const h=top+1.653*T.MathUtils.smoothstep(Math.min(u,1-u),.009,.211)
    crane.position.set(x,1.688,z)
    load.position.set(x,h,z)
    wire.position.set(x,h+.401,z)
    wire.scale.y=1.58-h-.401
  }
}

export function terminal(y,root,port,trim) {
  y.box(dark,0,.25,18.93,21,5.51,.191)
  for(let i=-12;i<=12;i++) {
    const x=i*.816
    y.box(i%3?smoke:steel,x,-.848,18.755,.786,2.836,.126)
    for(let j=-1;j<=1;j++)trim.face(j?'inlet':'ribs',x,-.803+j*.843,18.605,.622,.79)
    if(i%4===0)y.box(gold,x,.351,18.534,.403,.032,.111)
  }
  for(const x of [-9.23,-3.664,1.544,5.153,9.642]){
    y.box(steel,x,-.61,18.059,.282,3.197,.688)
    y.box(black,x,-.63,17.631,.228,2.78,.196)
    y.box(ice,x,-.03,17.52,.058,1.217,.052)
    y.halo(x,-.047,17.454,1.4,2.71,0x56bfff,.63)
  }
  watch(y,port)
  const starboard=passage(y,root,3.32,mint),portside=passage(y,root,-5.983,gold)
  const load=freight(y,root)
  return t=>{starboard(t);portside(t);load(t)}
}
