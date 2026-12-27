import * as T from 'three'
import { reflections } from './liner-art.js'
import { Cladding, dockFinish, outline, porcelain, nickel, steel, iron, blue, ochre } from './hull-surface.js'

const {PI,cos,sin}=Math
const sides=[-1,1]
const centre=.34
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)

// Match the actual pressure curtain. Only the four 0.43-unit mitres clip
// its corners. The lamp grooves, guide rails and pressure lips are all
// faces on one sweep, without stacks of penetrating, coplanar frames.
function throat(y,halo,orbital) {
  const color=orbital?porcelain:nickel
  const edge=(d,z)=>outline(0,centre,z,10.24+d,2.59+d,.43+.57*d)
  let last=edge(0,.34)
  const profiles=[
    [0,-.46,'beam',steel],
    [.084,-.527,'edge',iron],
    [.126,-.54,'blue'],
    [.239,-.57,'edge',steel],
    [.299,-.577,'slate'],
    [.56,-.577,'approach'],
    [.615,-.604,'edge',nickel],
    [.705,-.593,'snow',ochre],
    [.838,-.374,'edge',iron],
    [1.22,-.205,'rim',color],
    [1.35,.129,'edge',color],
  ]
  for(const [d,z,tile,tint] of profiles) {
    const next=edge(d,z)
    for(let j=0;j<8;j++) {
      const k=(j+1)%8
      const n=j%4===0?(tile==='rim'?4:2):1
      const face=j%2&&(tile==='approach'||tile==='rim')?'cassette':tile
      for(let i=0;i<n;i++) {
        const a=i/n,b=(i+1)/n
        y.quad(face,mix(next[j],next[k],a),mix(next[j],next[k],b),
          mix(last[j],last[k],a),mix(last[j],last[k],b),tint)
      }
    }
    last=next
  }
  for(const s of sides) {
    for(let i=0;i<16;i++) {
      const x=(i-7.5)*1.251
      const hot=i%8===0||i%8===7
      halo.add(x,centre+s*3.017,-.62,1.61,.53,hot?0xff9435:0x49cafe,.5,true)
    }
    for(const k of sides)halo.add(s*10.615,centre+k*1.13,-.64,.56,2.48,0x63cdff,.25,true)
  }
  apronEdge(y)
  return last
}

// The tarmac projects to z=-1. Fit a pressure sill below its leading
// edge so the lip has thickness from below and at a grazing approach angle.
// Its five recessed guides line up with the lanes of the curtain.
function apronEdge(y) {
  const edge=10.713
  const section=[
    [-2.25,-.443],[-2.25,-1.004,'plate',iron],
    [-2.277,-1.042,'edge',steel],[-2.35,-1.042,'guide',steel],
    [-2.392,-.984,'edge',iron],[-2.432,-.625,'beam',iron],
  ]
  const bounds=[-edge,-10.25,-6.85,-2.35,2.35,6.85,10.25,edge]
  for(let i=1;i<section.length;i++){
    const [h,z,tile,tint]=section[i],[before,start]=section[i-1]
    for(let j=0;j<bounds.length-1;j++){
      const a=bounds[j],b=bounds[j+1]
      const face=j===0||j===6?'slate':tile==='guide'&&j===3?'axis':tile
      y.quad(face,[a,before,start],[b,before,start],[a,h,z],[b,h,z],tint)
    }
  }
  for(const s of sides){
    const x=s*edge
    // Capped, countersunk ends and a tapered return to the pressure lip.
    for(let i=2;i<section.length;i++){
      const [h,z]=section[i],[before,start]=section[i-1]
      y.quad('slate',[x,before,start],[x,before,-.443],[x,h,z],[x,h,-.443],steel)
    }
  }
}

// Continuous outside walls with fore and aft reveals. The rear bulkhead
// is aft of the real terminal at z=18.93. It also closes the hull when
// the interior is culled on a long-range view.
function vessel(y,first,orbital) {
  const band=orbital?'roof':'plate'
  let last=first
  for(const [z,w,h,r,finish,tint] of [
    [.9,11.915,4.08,1.34,'edge',steel],
    [3.26,12.037,4.514,1.45,band,orbital?nickel:blue],
    [7.38,12.203,4.715,1.48,'plate',nickel],
    [11.99,12.217,4.757,1.54,band,orbital?steel:blue],
    [16.91,12.139,4.61,1.36,'plate',orbital?nickel:steel],
    [19.61,11.829,4.354,1.14,band,orbital?nickel:blue],
    [20.35,11.164,3.957,1.03,'edge',steel],
    [20.52,10.81,3.761,.866,'slats',steel],
  ]){
    const next=outline(0,centre,z,w,h,r)
    for(let j=0;j<8;j++){
      const k=(j+1)%8
      const n=j%4===0?3:1
      for(let i=0;i<n;i++){
        const a=i/n,b=(i+1)/n
        y.quad(j%2?'beam':finish,mix(last[j],last[k],a),mix(last[j],last[k],b),
          mix(next[j],next[k],a),mix(next[j],next[k],b),tint)
      }
    }
    last=next
  }
  y.cap('stern',last,steel)
  y.cap('stern',outline(0,centre,19.43,10.76,3.719,.858),iron)
  for(const s of sides) {
    y.shell(5.573*s,centre+1.32,[
      [20.907,4.49,.902,.207],[20.765,4.691,1.08,.288,'edge'],[20.41,4.733,1.16,.29,'seal'],
    ],'deck',nickel)
    y.shell(5.573*s,centre-1.306,[
      [20.852,4.49,1.09,.237],[20.697,4.716,1.27,.329,'edge'],[20.435,4.762,1.29,.346,'slate'],
    ],'exchanger')
  }
  y.shell(0,centre,[[20.973,.587,2.777,.221],[20.766,.817,2.945,.289],[20.42,.839,2.948,.29,'beam']],'gallery')
}

// The entrance board sits down in the sill. Three side-glass and radiator
// runs span the mitred corner posts, leaving the field itself clear.
function lintel(y,orbital) {
  const trim=orbital?nickel:steel
  const shoulder=orbital?'deck':'exchanger'
  for(const s of sides){
    y.shell(6.917*s,4.604,[
      [-.209,3.05,.521,.183],[-.239,3.132,.607,.222,'edge',steel],
      [.205,3.36,.818,.398,'edge',trim],[2.76,3.468,1.013,.512,'roof',trim],
    ],shoulder,trim,'beam')
    y.shell(6.84*s,-3.764,[
      [-.239,3.15,.491,.18],[-.25,3.221,.57,.216,'edge',steel],
      [.281,3.342,.72,.329,'edge',trim],[2.59,3.52,.928,.438,'plate',steel],
    ],'exchanger',nickel,'beam')
    y.shell(3.889*s,4.354,[
      [-.62,.162,.638,.095],[-.453,.332,.781,.171,'edge',ochre],[.304,.348,.848,.239,'edge',steel],
    ],'chute')
  }
  y.shell(0,4.406,[
    [-.201,3.693,.562,.08],[-.369,3.774,.616,.117,'edge',iron],
    [-.232,3.921,.712,.204,'edge',trim],[1.79,4.397,.985,.295,'rib',steel],
  ],orbital?'watch':'operations',porcelain,'beam')
  y.shell(0,-3.823,[
    [-.431,3.371,.558,.205],[-.242,3.651,.709,.251,'edge',trim],
    [.7,3.903,.859,.32,'seal'],[2.68,4.288,.956,.377,'plate',trim],
  ],orbital?'visor':'exchanger',nickel,'beam')
}

function masts(y,x,y0,z,count,height) {
  for(let j=0;j<count;j++){
    const u=x+j*.459,h=y0+height*(1-Math.abs(j-1)*.148)
    y.spar([u,y0,z],[u,h-1.31,z],.112,.065,'edge',nickel,4)
    y.spar([u,h-1.31,z],[u,h,z],.056,.028,'snow',steel,4)
    y.spar([u,h,z],[u,h+.107,z],.059,.05,'red',porcelain,5,'red')
  }
}

// Bearing race. Each uninterrupted thirty-degree section carries four
// glazed blocks, an outer service deck and a ventilated inner passage.
// The same moving mesh presents a finished facade on either approach.
function habitat(material) {
  const y=new Cladding()
  const point=(a,r,z)=>[r*cos(a),r*sin(a),z]
  const pitch=PI/6
  for(let i=0;i<12;i++){
    const a=i*pitch
    const panes=i%3?'city':'district'
    const profile=[
      [14.79,8.17],[15.084,7.77,'edge',steel],[15.223,7.731,'edge',ochre],
      [15.396,7.891,'slate'],[17.725,7.891,panes],[17.891,7.701,'edge',nickel],
      [18.143,7.791,'edge',ochre],[18.39,8.153,'edge',nickel],
      [18.39,14.491,'belt'],[18.048,14.868,'edge',ochre],
      [17.71,14.96,'edge',nickel],[15.289,14.96,panes,nickel],
      [15.046,14.887,'edge',ochre],[14.79,14.55,'edge',steel],[14.79,8.17,'track',nickel],
    ]
    for(let j=1;j<profile.length;j++){
      const [r,z,tile,tint]=profile[j]
      const [prior,start]=profile[j-1]
      const columns=[]
      for(let k=0;k<=7;k++){
        const u=a+pitch*k/7
        const pair=[point(u,r,z),point(u,prior,start)]
        columns.push(j>8?pair.reverse():pair)
      }
      y.strip(tile,columns,tint)
    }
    // Canted key plates cover the UV joint. The beacon projects forward
    // from the key, giving the slow rotation a readable parallax cue.
    const key=[[14.68,7.685],[15.008,7.352],[17.677,7.352],
      [18.48,8.083],[18.48,14.685],[17.833,15.205],[15.024,15.205],[14.68,14.536]]
    const skin=key.map(([r,z])=>[-1,1].map(s=>point(a+s*.019,r,z)))
    skin.push(skin[0])
    y.strip('beam',skin,i%3?steel:porcelain)
    for(const s of sides) {
      const p=(r,z)=>point(a+s*.019,r,z)
      const face=key.map(([r,z])=>p(r,z))
      y.radialCap(face,key)
    }
    if(i%2===0){
      y.spar(point(a,16.993,7.41),point(a,16.993,6.651),.309,.206,'edge',porcelain,8,'port')
      y.spar(point(a,16.993,6.65),point(a,16.993,6.575),.087,.079,'red',porcelain,6,'red')
    }
  }
  return y.mesh('Lantern · rotating habitat',material)
}

function orbitalHull(y) {
  // A recessed tower at each jamb links the edge gallery to the swept
  // side shoulders. Both sides stay outside the clear width of the hall.
  for(const s of sides) {
    const x=12.335*s
    y.shell(x,centre,[
      [-.464,.677,1.887,.24],[-.544,.737,1.981,.262,'slate'],
      [-.554,.841,2.134,.287,'edge',ochre],[-.427,1.053,2.497,.35,'rim'],
      [.268,1.494,3.184,.629,'plate'],[1.657,1.697,3.737,.781,'edge',nickel],
      [5.52,1.693,3.924,.808,'roof',nickel,true],
      [8.75,1.589,3.811,.819,'beam',porcelain,true],
      [14.967,1.568,3.794,.803,'plate',steel,true],
      [17.247,1.63,3.731,.727,'roof',nickel,true],
      [20.514,1.419,2.945,.657,'edge',steel,true],
      [21.26,.992,2.23,.403,'rib',steel],
    ],'gallery',porcelain,'chute')
    // Fixed splayed support yokes terminate on the inside bearing race.
    // No stationary beam crosses the ring's exposed rotating fascia.
    for(const k of sides){
      y.spar([s*5.15,k*4.59,11.36],[s*8.66,k*12.245,11.36],1.15,.817,'roof',steel,8)
      y.spar([s*5.15,k*4.68,10.552],[s*8.66,k*12.13,10.559],.379,.273,'edge',porcelain,6)
      y.spar([s*10.913,k*3.38,12.14],[s*10.64,k*10.534,12.14],.721,.516,'edge',nickel,6)
      y.spar([s*10.913,k*3.38,11.481],[s*8.394,k*10.982,11.481],.244,.194,'edge',ochre,5)
    }
    y.spar([0,s*4.4,11.314],[0,s*14.97,11.314],1.325,.938,'rib',nickel,8)
    y.spar([0,s*7.33,11.314],[0,s*8.674,11.314],2.203,1.547,'deck',nickel,10,'hub')
  }
  y.shell(0,5.937,[
    [1.196,4.823,1.028,.506],[1.11,5.03,1.126,.591,'edge',steel],
    [2.965,6.264,1.628,.77,'plate',nickel],[6.56,6.333,1.738,.782,'roof'],
    [12.8,5.736,1.682,.962,'plate',nickel],[16.434,4.747,1.39,.763,'rib'],
    [18.04,3.686,.903,.425,'edge',steel],
  ],'atrium',porcelain,'visor')
  y.shell(0,-5.193,[
    [1.176,4.826,.936,.423],[1.365,5.268,1.22,.56,'edge',steel],
    [3.42,6.398,1.573,.775,'plate',nickel],[11.206,5.556,1.505,.966,'beam'],
    [16.9,4.681,1.387,.677,'rib'],[18.74,3.832,.932,.466,'edge',nickel],
  ],'stern',nickel,'exchanger')
  masts(y,-.782,7.319,5.74,5,4.91)
  for(const s of sides){
    y.spar([s*2.464,-6.624,6.6],[s*2.464,-8.21,6.6],.236,.144,'edge',nickel,6,'port')
    y.spar([s*2.464,-8.21,6.6],[s*2.464,-10.185,6.6],.091,.051,'edge',steel,5,'red')
  }
}

function carrierHull(y,halo) {
  // Blue armour sweeps forward over the twin launch rails. The orange
  // transverse bands and aft collectors are integral to the nacelle skin.
  for(const s of sides) {
    const x=13.616*s
    y.shell(x,.467,[
      [-.146,1.041,1.209,.511],[.554,1.551,1.958,.77,'edge',steel],
      [2.692,2.066,2.904,.999,'plate',blue,true],
      [5.925,2.281,3.376,1.109,'roof',nickel,true],
      [6.212,2.356,3.525,1.176,'edge',steel],
      [8.426,2.356,3.525,1.176,'plate',ochre,true],
      [8.72,2.256,3.453,1.029,'edge',steel],
      [14.864,2.181,3.378,.913,'shield',porcelain,true],
      [17.58,2.113,3.266,.898,'beam',porcelain,true],
      [19.83,1.991,3.071,.85,'roof',nickel,true],
      [21.933,1.776,2.35,.907,'plate',blue,true],
    ],'hub',nickel,'sink')
    y.spar([x,.467,.268],[x,.467,-.32],.872,.782,'edge',iron,12,'port')
    y.spar([x,.467,-.325],[x,.467,-.353],.313,.277,'slate',porcelain,10,s>0?'green':'red')
    halo.add(x,.467,-.391,2.41,2.41,s>0?0x30ff9a:0xff593a,.8,true)
    y.spar([x,.467,20.742],[x,.467,22.656],2.01,1.626,'beam',steel,16)
    y.spar([x,.467,22.656],[x,.467,23.69],1.626,1.514,'edge',nickel,16,'drive')
    halo.add(x,.467,23.727,8.92,8.92,0x46b6ff,.85,true)
    for(const k of sides){
      const u=11.924*s,h=centre+3.189*k
      y.shell(u,h,[
        [.064,.775,.883,.429],[.536,.935,1.052,.467,'edge',nickel],
        [3.87,1.327,1.339,.536,'plate',blue,true],
        [6.643,1.435,1.489,.644,'roof',nickel,true],
        [10.371,1.418,1.484,.615,'plate',steel,true],
        [14.115,1.471,1.556,.593,'rib',porcelain,true],
        [18.6,1.366,1.483,.578,'plate',blue,true],
        [21.93,1.246,1.44,.517,'edge',steel,true],
      ],'sink',nickel,'slate')
      y.spar([u,h,20.741],[u,h,22.762],1.576,1.32,'beam',nickel,12)
      y.spar([u,h,22.762],[u,h,23.431],1.32,1.264,'edge',steel,12,'drive')
      halo.add(u,h,23.47,6.53,6.53,0x43aeff,.73,true)
      for(const rail of [5.872,8.486]){
        y.shell(s*rail,centre+k*4.405,[
          [1.955,.764,.475,.214],[3.559,1.053,.774,.314,'plate',steel,true],
          [7.442,1.091,.82,.339,'rib',nickel,true],
          [15.36,1.085,.821,.342,'plate',blue,true],
          [19.627,.955,.665,.243,'plate',iron,true],
        ],'chute',steel,'sink')
      }
    }
  }
  // Offset three-storey command gallery leaves the centre gunwale clear.
  y.shell(2.9,5.513,[
    [1.573,2.313,.789,.246],[3.456,2.648,1.122,.411,'edge',nickel],
    [8.897,2.578,1.683,.615,'shield',porcelain,true],
    [14.156,2.317,1.847,.596,'roof',nickel,true],
    [18.38,1.677,1.31,.479,'beam',steel,true],
  ],'visor',nickel,'stern')
  y.shell(2.9,6.882,[
    [5.495,2.146,.752,.313],[7.814,2.569,1.121,.493,'plate',nickel],
    [12.9,2.378,1.086,.464,'rib',nickel,true],[15.4,1.932,.983,.384,'edge',steel],
  ],'atrium',nickel,'visor')
  masts(y,2.141,7.792,11.351,5,3.127)
}

export function exteriorHull(style) {
  const root=new T.Group(),orbital=style==='orbital'
  root.name=orbital?'Orbital port':'Fleet carrier'
  const {material,ready}=dockFinish()
  const y=new Cladding(),halo=reflections()
  const lip=throat(y,halo,orbital)
  vessel(y,lip,orbital)
  lintel(y,orbital)
  if(orbital)orbitalHull(y)
  else carrierHull(y,halo)
  const lights=halo.build()
  lights.name='Final approach lights'
  lights.material.blending=T.AdditiveBlending
  root.add(y.mesh(root.name+' / pressure vessel',material),lights)
  const ring=orbital?habitat(material):null
  if(ring)root.add(ring)
  if(ready)root.userData.ready=ready
  return {root,ring}
}
