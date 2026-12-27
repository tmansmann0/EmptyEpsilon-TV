// Stage dressing for the standalone review camera only. The game owns its
// own furniture, parcels, extinguishing plume and animal paths.
import * as T from 'three'
import {createDeckActor} from '../../../client/space/cast/deck/index.js'
import {createPet} from '../../../client/space/hangar/pet.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

const {sin,cos,PI}=Math
export function props(stage,camera){
  const stool=new T.Group(),parcel=new T.Group(),pet=createPet(4)
  const metals=new Map()
  function part(group,geometry,hex,x,y,z){
    if(!metals.has(hex))metals.set(hex,new T.MeshStandardMaterial({color:hex,metalness:.28,roughness:.6}))
    const mesh=new T.Mesh(geometry,metals.get(hex))
    mesh.castShadow=mesh.receiveShadow=true
    mesh.position.set(x,y,z)
    group.add(mesh)
  }
  const dark=0x202e40,steel=0x617589,bronze=0xb17738
  // Reproduce the four actual 12-sided sections of the pier stool in
  // world units. Shorter builds should not get a proportionally lower seat.
  function section(r0,r1,lo,hi,hex){
    part(stool,new T.CylinderGeometry(r1,r0,hi-lo,12),hex,0,(lo+hi)*.5,0)
  }
  section(.289,.212,0,.075,steel)
  section(.098,.074,.07,.451,dark)
  section(.142,.31,.383,.46,0x9faeba)
  section(.303,.301,.456,.54,0x84384b)
  part(parcel,new RoundedBoxGeometry(.281,.199,.234,1,.016),0xab6133,0,0,0)
  for(const s of [-1,1])part(parcel,new RoundedBoxGeometry(.023,.208,.244,1,.006),dark,.096*s,0,0)
  part(parcel,new T.BoxGeometry(.118,.056,.008),0xe5e1da,0,.034,.117)
  part(parcel,new T.BoxGeometry(.122,.009,.011),bronze,0,-.004,.117)
  // Meet at a shared support height without changing either rig's size.
  // Each right palm supports one strap of the same rigid parcel.
  const exchange=new T.Group()
  stage.add(exchange)
  exchange.add(parcel)
  const p=new T.Vector3(),offset=new T.Vector3()
  const donor=new T.Vector3(),recipient=new T.Vector3()
  let lead,worker,give,take
  function detach(){
    if(!lead)return
    delete lead.root.userData.handoffHeight
    delete lead.root.userData.handoffPalm
  }
  function prepare(actor,action){
    if(action!=='handoff'||actor===lead||actor.root.userData.form==='floating')return
    detach()
    lead=actor
    worker?.dispose()
    const {species,stature}=actor.root.userData
    worker=createDeckActor(species==='human'?{species:'osari',faction:'tide',seed:7866,sex:'female'}:
      {species:'human',faction:'navy',seed:stature<1?45:65,sex:'male'})
    const other=worker.root
    exchange.add(other)
    other.rotation.y=PI
    give=actor.root.getObjectByName('Handoff')
    take=other.getObjectByName('Handoff')
    const height=((species==='ktlitan'?1.096:1.255)*stature+1.255*other.userData.stature)*.5
    actor.root.userData.handoffHeight=other.userData.handoffHeight=height
    // The pose supplies the marker-to-centre vector for each hand.
    actor.root.userData.handoffPalm=donor
    other.userData.handoffPalm=recipient
    actor.update(1.53,'handoff')
    worker.update(1.53,'receive')
    give.getWorldPosition(offset)
    take.getWorldPosition(p)
    other.position.set(offset.x-p.x+donor.x+recipient.x,0,offset.z-p.z+donor.z+recipient.z)
  }
  function transfer(t){
    worker.update(t,'receive')
    // Transfer only during the interval in which both palms are up.
    // The label keeps facing the recipient as they draw the load in.
    give.getWorldPosition(parcel.position)
    parcel.position.add(donor)
    take.getWorldPosition(p)
    p.add(offset.set(-recipient.x,recipient.y,-recipient.z))
    parcel.position.lerp(p,T.MathUtils.smoothstep(t,1.45,1.64))
  }
  // Radial falloff on one instanced set of camera-facing mist droplets.
  const pixels=new Uint8Array(64*64*4)
  for(let i=0;i<64*64;i++){
    const r=Math.hypot((i%64-31.5)/31.5,(Math.floor(i/64)-31.5)/31.5)
    const density=Math.max(0,1-r*r)**2
    pixels.set([255,255,255,Math.round(255*density)],4*i)
  }
  const map=new T.DataTexture(pixels,64,64)
  map.magFilter=map.minFilter=T.LinearFilter
  map.needsUpdate=true
  const air=new T.InstancedMesh(new T.PlaneGeometry(2,2),
    new T.MeshBasicMaterial({map,transparent:true,opacity:.48,depthWrite:false,side:T.DoubleSide}),304)
  const pale=new T.Color(0xeaffff),shaded=new T.Color(0x92b5cf),tint=new T.Color()
  for(let i=0;i<air.count;i++)air.setColorAt(i,tint.copy(pale).lerp(shaded,.33+.31*sin(i*3.45)))
  air.material.forceSinglePass=true
  air.frustumCulled=false
  const pos=new T.Object3D()
  const resting={speed:0,distance:0,action:'idle'}
  pet.root.scale.setScalar(.722)
  pet.root.position.z=.831
  pet.root.rotation.y=PI
  stage.add(pet.root,stool)
  let anchor
  function clear(){
    detach()
    lead=give=take=null
    worker?.dispose()
    worker=null
    exchange.visible=false
  }
  function bind(root){
    anchor=root.getObjectByName('Foam nozzle')
    air.removeFromParent()
    if(anchor)anchor.add(air)
    exchange.visible=air.visible=false
  }
  function update(t,action,species){
    stool.visible=action==='eat'&&species!=='arlenian'&&species!=='ghost'&&species!=='ktlitan'
    pet.root.visible=action==='pet'
    if(pet.root.visible)pet.update(t,resting)
    exchange.visible=!!worker&&action==='handoff'
    if(exchange.visible)transfer(t)
    air.visible=!!anchor&&action==='spray'
    if(!air.visible)return
    anchor.getWorldQuaternion(pos.quaternion).invert().multiply(camera.quaternion)
    for(let i=0;i<air.count;i++){
      const u=(t*(2.37+.27*sin(13*i))+.61803399*i)%1
      const v=i*2.4328+1.9*u
      const r=(.029+.136*u)*(.86+.27*cos(11.43*i))
      const spray=i%5===0
      const spread=(.012+.146*u**1.4)*(spray?1.38:.74)*sin(i*11.41)
      pos.position.set(sin(v)*spread,.019*u-.27*u*u+cos(v)*spread+.025*u*sin(12*t-7.3*u),u*1.27)
      pos.scale.setScalar(r*(spray?.17:1)*Math.min(1,(1-u)*5.2))
      pos.updateMatrix()
      air.setMatrixAt(i,pos.matrix)
    }
    air.instanceMatrix.needsUpdate=true
  }
  return {bind,prepare,update,clear}
}
