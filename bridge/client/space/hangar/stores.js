import * as T from 'three'
import { Assembly,paint,glow,black,steel,safety,white,silver,ice,mint,red,sides,voidPanel } from './assembly.js'
import { angle,bench,gateX,gateZ } from './freight.js'
import { bayX,bayZ } from './work-orders.js'

const {sin,cos,PI}=Math
function crate(color) {
  const y=new Assembly()
  y.box(color,0,0,0,.464,.306,.325)
  for(const s of sides) {
    y.box(black,0,.144*s,0,.488,.041,.342)
    y.box(steel,.171*s,0,0,.054,.331,.365)
    y.box(white,.2*s,.133,.192,.032,.021,.011)
  }
  y.box(silver,0,.03,.177,.223,.105,.027)
  y.box(mint,0,-.082,.175,.161,.021,.013)
  return y.buildFixed('Tracking seal',1.16)
}

function scanGate() {
  const y=new Assembly()
  for(let i=0;i<12;i++) {
    const x=(i-5.5)*.081
    y.rod(ice,[x,.99,0],[x,2.138,0],.004)
  }
  y.halo(0,1.42,0,1.92,1.27,0x28f5ff,.56)
  return y.buildFixed('Reading manifest')
}

function signal(y,c,x,y0,z,n) {
  y.box(c,x,y0,z,.894,.108,.149)
  for(const s of sides)y.box(c,x+.53*s,y0,z,.064,.128,.136)
  y.halo(x,y0,z+.084,2.62,.853,n,.62)
}

function parcel() {
  const y=new Assembly()
  y.box(paint(0xab6133),0,0,0,.281,.199,.234)
  for(const s of sides)y.box(steel,s*.096,0,0,.021,.219,.247)
  y.box(white,0,.044,.118,.11,.056,.019)
  return y.buildFixed('Purchase')
}

function held(item,person,amount) {
  item.visible=!!person && amount>.001
  if(!item.visible)return
  const palm=person.root.getObjectByName('Handoff')
  if(!palm){item.visible=false;return}
  if(item.parent!==palm) {
    palm.add(item)
    item.position.set(0,0,.091)
    item.rotation.x=PI/2
  }
  item.scale.setScalar(amount)
}

export function stores(root) {
  const [x,z]=bench
  const box=crate(safety),inside=crate(safety),scanner=scanGate()
  const stop=new Assembly(),allow=new Assembly(),light=new Assembly(),shutters=new Assembly()
  signal(stop,red,x,2.222,z-.367,0xff370e)
  signal(allow,mint,x,2.222,z-.367,0x2bff95)
  signal(light,mint,1.36,2.162,-4.779,0x67ffb4)
  // The leaves ride in a slot behind the header. Leave a 3 mm running
  // gap above the belt at rest and room inside the top housing on opening.
  for(let j=0;j<6;j++)shutters.box(j%2?steel:silver,x,1.172+j*.18,z-2.558,1.08,.177,.077)
  const barrier=shutters.buildFixed('Bonded stores')
  const heldUp=stop.buildFixed('Hold'),ok=allow.buildFixed('Cleared'),locker=light.buildFixed('Parts desk')
  const wares=parcel(),delivery=parcel(),sold=parcel()
  const coins=new Assembly()
  for(let j=0;j<5;j++){
    const r=j*PI*.4
    coins.rod(j%2?mint:glow(0xffb317),[.18*cos(r),0,.18*sin(r)],[.18*cos(r),.07,.18*sin(r)],.061,.035)
  }
  const price=coins.buildFixed('Offer')
  const lines=new Assembly()
  for(const s of sides)lines.rod(safety,[s*.49,.5,0],[s*.34,.49,1],.033)
  const cables=lines.buildFixed('Recovery ropes')
  root.add(box,inside,scanner,heldUp,ok,price,locker,barrier,wares,sold,delivery,cables)
  return {
    update({script:s,local:t},people){
      const read=k=>s.read(k,t)
      const load=read('consignment')
      box.visible=load>.009
      box.position.set(x,1.246,z-.032-read('transfer')*2.84)
      box.scale.setScalar(load)
      inside.visible=read('stowed')>.01
      inside.position.set(gateX-3.39*sin(angle),.793,gateZ-3.39*cos(angle))
      inside.rotation.y=angle
      inside.scale.setScalar(read('stowed'))
      scanner.visible=read('scanner')>.01
      scanner.position.set(x,0,z+.18+.492*sin(4*t))
      heldUp.visible=read('quarantine')>.02 && sin(8*t)>.1
      ok.visible=read('approved')>.04
      locker.visible=read('locker')>.04
      barrier.position.y=.53*read('barrier')
      wares.position.set(6.38,1.104,-1.16)
      wares.rotation.y=.52
      wares.scale.setScalar(read('goods'))
      price.visible=read('goods')>.01 && read('price')>.01
      price.scale.setScalar(.395+.206*read('price'))
      price.position.set(6.38,1.484+.037*sin(3*t),-1.16)
      price.rotation.y=t*.848
      held(sold,people.buyer,read('purchased'))
      held(delivery,people.chief,read('received'))
      cables.visible=read('cable')>.01 && !!people.tractor
      if(cables.visible) {
        cables.position.set(bayX,0,bayZ+read('tow')*1.31)
        cables.scale.z=read('cable')*(people.tractor.root.position.z-cables.position.z-.59)
      }
    },
    detach(){root.add(sold,delivery)},
  }
}
