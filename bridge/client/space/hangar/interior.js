import * as T from 'three'
import { Assembly, paint, sides, pixels, black, voidPanel, dark, steel, silver, safety, gold, ice, white } from './assembly.js'
import { hangars } from '../../hangars.js'
import { ground } from './parking.js'
import { center,floorGeometry } from './floor.js'
import { fullHall } from './full-hall.js'
import { surfaceMaps } from './tarmac.js'
import { rails as lanes,cradles } from './cradles.js'
import { dryDock } from './drydock.js'
import { terminal } from './terminal.js'

import { Station, honey } from './terminal-surfaces.js'

const iron=paint(0x364151)

// Align the markings with the very same coordinates used for clearance.
// One static deck texture for approach lighting and bounced light.
function runwayMap() {
  return pixels(2048,2048,(c,w,h)=>{
    c.translate(w/2,96)
    c.scale(96,96)
    c.fillStyle='#3e4a5b'
    c.fillRect(-11,-1,22,22)
    const rect=(color,x,z,w,l)=>{ c.fillStyle=color; c.fillRect(x-w/2,z-l/2,w,l) }
    for(let i=-13;i<=13;i++)rect('#273342',i*.81,10,.019,23)
    for(let j=0;j<26;j++)rect('#243140',0,j*.81,22,.023)
    for(let i=0;i<8;i++){
      const z=1.25+i*2.34
      const gradient=c.createLinearGradient(0,z-.91,0,z+.91)
      gradient.addColorStop(0,'rgba(7,14,23,0)')
      gradient.addColorStop(.5,'rgba(4,10,22,.66)')
      gradient.addColorStop(1,'rgba(7,14,23,0)')
      rect(gradient,0,z,22,1.82)
    }
    for(const z of [0,17.06])for(let i=-66;i<66;i++) {
      c.save()
      c.translate(.159*i,z)
      c.transform(1,0,-.52,1,0,0)
      rect('#d6a044',0,0,.076,.128)
      c.restore()
    }
    // Soft contact under the dry docks and rail bases, painted once rather
    // than putting every beam and fenestration in a live shadow map.
    function shade(x,z,w,d,weight) {
      c.save()
      c.translate(x,z)
      c.scale(w,d)
      const g=c.createRadialGradient(0,0,.19,0,0,1)
      g.addColorStop(0,'rgba(5,8,13,'+weight+')')
      g.addColorStop(.51,'rgba(7,12,18,'+weight*.69+')')
      g.addColorStop(1,'rgba(7,12,18,0)')
      rect(g,0,0,2,2)
      c.restore()
    }
    for(const s of sides)for(let i=0;i<8;i++)shade(10.4*s,1.7+i*2.34,1.94,3.62,.73)
    shade(-5.24,12.727,2.05,1.9,.97)
    shade(5.81,15.139,2.4,2.12,.96)
    shade(-1.57,16.918,1.83,1.22,.94)
    shade(.81,16.89,1.78,1.94,.93)
  })
}

// Deep service recesses, roll-up shutters and coolant runs below the
// galleries. Keep the loading doors staggered on opposite walls.
function serviceWall(y,s,i,z,mark) {
  const door=(i+(s===1?1:0))%3===1
  const panel=(color,x,h,u,w,d,l)=>y.box(color,x*s,h,z+1.167+u,w,d,l)
  panel(voidPanel,10.178,-1.227,0,.13,1.986,1.965)
  panel(black,10.136,-2.121,0,.35,.225,2.24)
  if(door) {
    panel(steel,10.082,-1.49,0,.114,1.509,1.726)
    y.side('doors',9.97*s,-1.467,z+1.167,1.441,1.609)
    y.side(mark,9.959*s,-1.169,z+1.167,.108,1.609)
    for(const t of sides) {
      panel(iron,10,-1.36,.899*t,.237,1.82,.181)
      panel(gold,9.873,-1.5,.899*t,.038,.724,.052)
      for(let j=0;j<5;j++)y.side(mark,9.849*s,-1.003-j*.23,z+1.167+.897*t,.09,.163)
    }
    panel(steel,10.056,-.656,0,.379,.249,1.679)
    panel(ice,9.851,-.673,0,.057,.059,1.12)
    y.halo(9.814*s,-.75,z+1.165,2.46,.887,0x72ccff,.54,'yz')
  } else {
    for(let j=0;j<4;j++) {
      const h=-.482-.137*j
      y.rod(j===1?mark:steel,[10.051*s,h,z+.11],[10.051*s,h,z+2.23],.053,.053,6)
    }
    for(const t of sides) {
      panel(steel,10.056,-1.517,.515*t,.091,.904,.899)
      panel(black,10.002,-1.519,.515*t,.063,.786,.802)
      y.side('inlet',9.963*s,-1.532,z+1.167+.515*t,.747,.781)
      panel(silver,10.012,-.683,.68*t,.163,.536,.084)
    }
  }
}

// Pressure ribs and gantries frame the sightline all the way to the field.
// The overhead cranes and high level galleries stay outside the swept hull.
export function chamber(style,host,glowMap,wake) {
  const seed=host.traffic?.seed??0
  const root=new T.Group(),{scale}=hangars[style]
  const y=new Station(),port=style==='orbital',mark=port?safety:paint(0x709ebd)
  y.box(black,0,-2.451,9.51,20.94,.2,19.86)
  y.box(voidPanel,0,3.16,9.6,20.92,.42,19.86)
  for(const s of sides) {
    y.box(dark,s*10.43,.26,9.43,.4,5.53,19.26)
    for(let i=0;i<8;i++) {
      const z=1.25+i*2.34
      y.box(steel,10.166*s,.316,z,.195,5.13,.35)
      if(i<7)serviceWall(y,s,i,z,mark)
      y.box(mark,10.047*s,-.12,z,.11,1.4,.37)
      y.box(black,10.177*s,.42,z+1.19,.19,1.21,1.98)
      for(let j=-2;j<=2;j++) {
        const lit=(i*7+j*3+s)%5
        y.side(lit?(i%4===0?honey:ice):steel,10.0575*s,.6,z+1.17+j*.355,.286,.286)
        y.post(iron,10.04*s,.35,z+1.337+j*.355,.038,1.19)
      }
      y.box(steel,9.99*s,-.16,z+.89,.47,.126,2.46)
      y.side(gold,9.7275*s,-.143,z+.89,.05,1.98)
      y.halo(9.737*s,-.141,z+.89,3.06,.56,0xff812e,.85,'yz')
      y.rod(silver,[9.827*s,.018,z],[9.827*s,.018,z+2.25],.021)
      for(let j=0;j<6;j++)y.post(iron,9.827*s,-.051,z+j*.373,.038,.179)
      y.rod(steel,[9.89*s,1.42,z],[8.71*s,2.693,z],.226,.161,6)
      y.rod(white,[9.694*s,1.4,z],[8.59*s,2.616,z],.048,.048)
      y.halo(s*9.71,.34,z+1.15,3.8,2.62,0x5ab9ff,.31,'yz')
    }
    for(let j=0;j<5;j++) {
      const ypos=2+j*.144
      y.rod(j%2?steel:mark,[10.054*s,ypos,0],[10.054*s,ypos,18.8],.078)
    }
  }
  for(let i=0;i<8;i++) {
    const z=1.25+i*2.34
    y.box(iron,0,2.82,z,19.65,.34,.4,'fbldr')
    y.box(steel,0,2.63,z,17.82,.092,.51,'fbldr')
    y.box(black,0,2.57,z,17.72,.039,.313,'fbldr')
    for(const x of lanes) {
      y.floor(i%3===0?ice:white,x,2.51,z,2.58,.166)
      y.halo(x,2.491,z,4.8,1.31,0x94deff,.59,'xz')

      y.box(dark,x,2.907,z+1.14,2.67,.191,1.78,'fblr')
      y.floor('ribs',x,2.8115,z+1.14,2.67,1.78)
    }
    for(const s of sides)for(const a of [2.3,6.71]) {
      const x=s*a
      y.box(steel,x,2.535,z,.45,.214,2.52)
      y.box(mark,x,2.392,z,.23,.154,2.38)
      y.box(black,x,2.3,z,.156,.065,2.31)
    }
  }
  const fixtures=new Assembly()
  const terminalMotion=terminal(fixtures,root,port,y)
  const gear=cradles(root,scale,wake)
  const district=fullHall(style,host,glowMap,wake)
  root.userData.plan=district.plan
  root.add(district.root)
  const shop=dryDock(root,fixtures,style,seed,glowMap,wake)
  fixtures.halos.push(...y.halos)
  root.add(y.buildFixed('Flight hall vault'),fixtures.buildFixed('Pressurized flight hall',3.2))
  root.userData.selectView=district.selectView
  root.userData.update=(t,poses,flights,camera,gpu)=>{
    district.update(t,flights,camera,gpu)
    gear(t,poses)
    shop.weld(t)
    terminalMotion(t)
  }
  root.userData.dispose=()=>{
    district.dispose()
    shop.dispose()
  }
  const surface=floorGeometry(district.plan)
  root.userData.syncFloor=surface.sync
  const floor=new T.Mesh(surface.geometry,new T.MeshPhongMaterial({
    ...surfaceMaps(scale,runwayMap()),color:0x424f61,specular:0x28384d,shininess:23,
  }))
  floor.rotation.x=-Math.PI/2
  floor.position.set(0,ground(scale)/scale,center)
  root.add(floor)
  return root
}
