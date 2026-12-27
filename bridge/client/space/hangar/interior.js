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

// Shared boundaries, ordered from the aisle to the outer wall.
const railFace=9.6675,ribFace=9.823,wallFace=10.0685,recess=10.113,wallBack=10.23
const ribPitch=2.34,ribHalfWidth=.175,opening=ribPitch-2*ribHalfWidth
const rackBack=9.983,pipeRadius=.053,rackFace=rackBack-pipeRadius*Math.sqrt(.75)

// A wall conduit only needs the half facing the hall. A closed tube's
// far facets can win the depth test through its own curved silhouette.
// Keep the rolled highlight without duplicate surfaces at grazing angles.
function conduit(y,s,c,x,h,r,from,to){
  const front=s*(x-r*Math.sqrt(.75))
  const end=z=>[[s*x,h+r,z],[front,h+r/2,z],[front,h-r/2,z],[s*x,h-r,z]]
  y.skin(c,[end(from),end(to)],false,false,'pipe',true,s>0)
}

const hasDoor=(s,i)=>i>=0&&i<7&&(i+(s===1?1:0))%3===1

// Deep service recesses, roll-up shutters and coolant runs below the
// galleries. Keep the loading doors staggered on opposite walls.
function serviceWall(y,s,i,z,mark) {
  const door=hasDoor(s,i)
  const mid=z+ribPitch/2
  const panel=(color,x,h,u,w,d,l,mask)=>y.box(color,x*s,h,mid+u,w,d,l,mask)
  // The rim and its insert share edges, even on the two lower grilles.
  function framed(x,back,h,u,height,span,insert,ih,iw,mask='fbtd') {
    panel(steel,(x+back)/2,h,u,back-x,height,span,mask)
    for(const t of sides){
      y.side(steel,x*s,h+(height+ih)*.25*t,mid+u,(height-ih)/2,span)
      y.side(steel,x*s,h,mid+u+(span+iw)*.25*t,ih,(span-iw)/2)
    }
    y.side(insert,x*s,h,mid+u,ih,iw)
  }
  const sill=9.961,shutter=1.617
  y.side(voidPanel,recess*s,-1.227,mid,1.986,opening)
  panel(black,(sill+wallFace)/2,-2.121,0,wallFace-sill,.225,door?shutter:opening,
    (door?'':'fb')+(s>0?'ltd':'rtd'))
  if(door) {
    // Each jamb meets the pillar flush. Only build reveals where they
    // are exposed, so an internal end face can't show through on a pan.
    const depth=9.97-ribFace,frame=(opening-shutter)/2,band=frame-.052
    const x=ribFace*s
    y.side('doors',9.97*s,-1.4485,mid,1.12,shutter)
    y.side(mark,9.97*s,-.8345,mid,.108,shutter)
    for(const t of sides) {
      const outer=mid+opening*.5*t,inner=mid+shutter*.5*t
      const center=(outer+inner)/2,stripe=outer-band*.5*t
      const reveal=(u,normal,low,high)=>y.face(iron,(ribFace+depth/2)*s,(low+high)/2,u,depth,high-low,normal)
      reveal(outer,t,-2.27,-.992)
      reveal(inner,-t,-.5315,-.223)
      reveal(inner,-t,-2.27,-.7805)
      y.side(iron,x,-.5905,center,.735,frame)
      y.side(iron,x,-2.119,center,.302,frame)
      y.side(gold,x,-1.463,inner+.026*t,1.01,.052)
      for(let j=0;j<5;j++){
        y.side(mark,x,-1.003-j*.23,stripe,.09,band)
        if(j<4)y.side(iron,x,-1.118-j*.23,stripe,.14,band)
      }
    }
    framed(ribFace,9.97,-.656,0,.249,shutter,ice,.059,1.12,'td')
    y.halo(9.68*s,-.75,mid,2.46,.887,0x72ccff,.54,'yz')
  } else {
    // Terminate each run at the retaining clips, including its back edge.
    const left=mid-.68,right=mid+.68,clip=.042
    const spans=[[z+ribHalfWidth,left-clip],[left+clip,right-clip],[right+clip,z+ribPitch-ribHalfWidth]]
    for(let j=0;j<4;j++) {
      const h=-.482-.137*j
      for(const [a,b] of spans)conduit(y,s,j===1?mark:steel,rackBack,h,pipeRadius,a,b)
    }
    for(const t of sides) {
      // Stop the projecting lip at the wall studs. The dark recess
      // continues behind both vents, clear of the lip even side-on.
      framed(9.963,wallFace,-1.517,.515*t,.904,.899,'inlet',.747,.781)
      panel(silver,(rackFace+9.805)/2,-.683,.68*t,rackFace-9.805,.536,2*clip,s>0?'fbltd':'fbrtd')
    }
  }
}

// From the opposite end of the hall, a pane and a backing plate a few
// metres apart can land on the same depth sample. Tile the visible face
// with glass, spandrels and mullions. No dark surface behind the glass
// belongs to this panel. The edge light shares the walkway the same way.
function gallery(y,s,i,z){
  const x=wallFace*s
  y.box(black,(wallFace+wallBack)*.5*s,.42,z+ribPitch/2,wallBack-wallFace,1.21,opening,'td')
  let edge=z+ribHalfWidth
  for(let j=-2;j<=2;j++){
    const mid=z+ribPitch/2+j*.355
    const left=mid-.143
    y.side(iron,x,.42,(edge+left)/2,1.21,left-edge)
    const lit=(i*7+j*3+s)%5
    y.side(black,x,.136,mid,.642,.286)
    y.side(lit?(i%4===0?honey:ice):steel,x,.6,mid,.286,.286)
    y.side(black,x,.884,mid,.282,.286)
    edge=mid+.143
  }
  const end=z+ribPitch-ribHalfWidth
  y.side(iron,x,.42,(edge+end)/2,1.21,end-edge)

  walkway(y,s,i,z)
}

function walkway(y,s,i,z){
  const rail=railFace*s,mid=z+.89,back=10.225
  // The deck plate ends at each orange rib. Its underside must not
  // continue through the top of the rib, even when seen from below.
  for(const normal of sides){
    const h=-.16+normal*.063
    const plate=(a,b,from,to)=>y.floor(steel,(a+b)*.5*s,h,(from+to)/2,b-a,to-from,normal)
    plate(railFace,ribFace,mid-ribPitch/2,mid+ribPitch/2)
    if(i===0)plate(ribFace,back,mid-ribPitch/2,z-ribHalfWidth)
    plate(ribFace,back,z+ribHalfWidth,i===7?mid+ribPitch/2:z+ribPitch-ribHalfWidth)
  }
  if(i===0 || i===7){
    const direction=i===0?-1:1
    y.face(steel,(railFace+back)*.5*s,-.16,mid+direction*ribPitch/2,back-railFace,.126,direction)
  }
  y.side(steel,rail,-.1955,mid,.055,ribPitch)
  y.side(steel,rail,-.1075,mid,.021,ribPitch)
  y.side(gold,rail,-.143,mid,.05,1.98)
  for(const end of sides)y.side(steel,rail,-.143,mid+1.08*end,.05,.18)

  // Top rails touch across bays. Each folded upright stops below its
  // handrail instead of poking through it as a pair of crossed planes.
  conduit(y,s,silver,9.699,.018,.021,z,z+ribPitch)
  for(let j=0;j<6;j++){
    const u=z+j*ribPitch/6
    const cross=h=>[[9.706*s,h,u-.019],[9.681*s,h,u-.015],[9.681*s,h,u+.015],[9.706*s,h,u+.019]]
    y.skin(iron,[cross(-.097),cross(-.003)],false,false,'edge',true,s>0)
  }
}

// The lamp replaces the middle strip of the lower facet. A second
// tube here intersects the brace along the entire length of the light.
function ceilingBrace(y,s,z){
  const length=Math.hypot(1.18,1.273)
  const section=(x,h,r)=>{
    const d=r*Math.sqrt(.75)/length
    const p=(u,w)=>[s*(x-1.273*d*u),h-1.18*d*u,z+w]
    return [p(1,.041),p(1,r/2),p(0,r),p(-1,r/2),p(-1,-r/2),p(0,-r),p(1,-r/2),p(1,-.041)]
  }
  const rings=[section(9.89,1.42,.226),section(8.71,2.693,.161)]
  y.skin(steel,rings,false,false,'pipe',true,s>0)
  y.skin(white,rings.map(row=>[row.at(-1),row[0]]),false,false,'pipe',true,s>0)
}

export function vaultWalls(y,mark){
  for(const s of sides) {
    y.box(dark,s*10.43,.26,9.43,.4,5.53,19.26)
    for(let i=0;i<8;i++) {
      const z=1.25+i*ribPitch
      // Terminate the stud returns at the inset panel. At an oblique
      // angle the steel ends would otherwise cut through the dark bay.
      y.box(steel,(wallFace+recess)*.5*s,.316,z,recess-wallFace,5.13,2*ribHalfWidth,s>0?'fbltd':'fbrtd')
      if(i<7)serviceWall(y,s,i,z,mark)
      // End the rib's cheeks at the tangent of the pipes. Extending
      // the sides into the pipes makes pixels along each join unstable.
      const cheek=(bottom,top,mask)=>y.box(mark,(ribFace+rackFace)/2*s,(top+bottom)/2,z,
        rackFace-ribFace,top-bottom,2*ribHalfWidth,(s>0?'l':'r')+mask)
      cheek(-.097,.58,'fbt')
      cheek(-.992,-.223,'d'+(hasDoor(s,i)?'':'f')+(hasDoor(s,i-1)?'':'b'))
      gallery(y,s,i,z)
      // Keep the pools on the viewer side of the walkway, even at the
      // depth precision of a close inspection lens across the hall.
      y.halo(9.53*s,-.141,z+.89,3.06,.56,0xff812e,.85,'yz')
      ceilingBrace(y,s,z)
      y.halo(s*9.53,.34,z+1.15,3.8,2.62,0x5ab9ff,.31,'yz')
    }
    for(let j=0;j<5;j++) {
      const ypos=2+j*.144
      conduit(y,s,j%2?steel:mark,9.93,ypos,.064,0,18.8)
    }
  }
}

// Pressure ribs and gantries frame the sightline all the way to the field.
// The overhead cranes and high level galleries stay outside the swept hull.
export function chamber(style,host,glowMap,wake) {
  const seed=host.traffic?.seed??0
  const root=new T.Group(),{scale}=hangars[style]
  const y=new Station({solid:true}),port=style==='orbital',mark=port?safety:paint(0x709ebd)
  y.box(black,0,-2.451,9.51,20.94,.2,19.86)
  y.box(voidPanel,0,3.16,9.6,20.92,.42,19.86)
  vaultWalls(y,mark)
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
