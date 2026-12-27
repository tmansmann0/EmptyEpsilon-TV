import { maintenanceStands } from './maintenance-stands.js'
import { classicModel } from '../../classic-model.js'
import { hangars, hullSize } from '../../hangars.js'
import { Assembly, paint, sides, black, dark, steel, silver, voidPanel, safety, gold, ice, white } from './assembly.js'
import { hullContacts, workshop } from './workshop.js'

// Keel fins can extend far below the fuselage. Raise each jack from the
// workbench to an actual contact on the loaded hull, even on a sloped wing.
function chocks(y,ship,mesh,x,base,z,w,d) {
  const pads=[]
  for(const i of [-1,0,1])for(const s of sides)pads.push([x+i*w*.307,z+s*d*.148])
  for(const p of hullContacts(ship,mesh,pads,true)) {
    const lift=p.y-base
    if(lift<.034)continue
    y.box(steel,p.x,base+.012,p.z,.213,.041,.158)
    y.rod(dark,[p.x,base,p.z],[p.x,base+lift*.58,p.z],.076,.063)
    y.rod(silver,[p.x,base+lift*.51,p.z],[p.x,p.y,p.z],.044,.046)
    y.box(safety,p.x,p.y-.023,p.z,.131,.031,.119)
    y.box(black,p.x,p.y-.005,p.z,.109,.018,.09)
  }
}

// These hulls are fixed scenery, bolted to repair benches. They never
// participate in the traffic schedule or enter the space object list.
function bench(y,x,h,z,w,d) {
  const floor=-2.24
  y.box(black,x,floor+.051,z,w*1.04,.162,d*1.05)
  y.box(voidPanel,x,floor+.162,z,w*.91,.249,d*.79)
  for(const s of sides) {
    for(const a of sides) {
      const u=x+s*w*.374,v=z+a*d*.346
      y.rod(dark,[u,floor,v],[u,h-.074,v],w*.091,w*.064)
      y.rod(silver,[u,h-.66,v],[u,h-.097,v],w*.067)
      y.rod(safety,[u,h-.257,v],[u,h-.201,v],w*.084)
    }
    y.box(steel,x+s*w*.282,h-.126,z,.098,.239,d*.83)
    y.box(dark,x,h-.173,z+s*d*.44,w,.168,.094)
    for(let i=-2;i<=2;i++)y.box(i%2?steel:safety,x+w*i*.19,h-.165,z+s*(d*.44+.047),w*.119,.091,.026)
    const base=x+s*w*.236
    y.rod(steel,[base,floor+.11,z-d*.325],[x-s*w*.241,h-.19,z-d*.325],.053)
    y.rod(steel,[base,floor+.11,z+d*.325],[x-s*w*.241,h-.19,z+d*.325],.053)
    y.box(gold,x+s*w*.331,floor+.206,z-d*.402,.259,.039,.032)
    y.box(ice,x,h-.078,z+s*d*.503,w*.522,.027,.015)
    y.box(white,x+s*w*.468,h-.051,z,w*.034,.012,d*.703)
  }
  y.box(steel,x,h-.089,z,w,.079,d)
  y.box(black,x,h-.048,z,w*.751,.092,d*.886)
  y.halo(x,h-.027,z-d*.526,w*1.52,.512,0x5cb8ff,.68)
}

function rack(y,x,h,z,w,d) {
  // A pair of insulated overhead jaws clamp the refuelling fitting.
  // No supports in the pilot's line of sight below the tanks.
  const hi=2.174
  y.box(black,x,hi,z,.695,.142,d)
  y.box(steel,x,hi+.084,z,.574,.22,d*.91)
  y.box(steel,x,h+.033,z,w*.51,.12,d*.442)
  y.box(voidPanel,x,h+.134,z,w*.391,.133,d*.381)
  for(const s of sides) {
    y.box(safety,x+s*.347,hi,z,.066,.126,d*.869)
    y.box(white,x+s*.272,hi-.08,z,.075,.021,d*.773)
    y.halo(x+s*.272,hi-.096,z,.55,d*1.22,0xffe2be,.51,'xz')
    y.box(gold,x,h+.064,z+s*d*.229,w*.41,.027,.032)
    const a=z+d*.123*s
    y.rod(silver,[x,h+.119,a],[x,hi,a],.061)
    y.rod(steel,[x,h+.425,a],[x,hi,a],.094)
    y.rod(safety,[x,h+.341,a],[x,h+.557,a],.113)
    y.rod(dark,[x,h+.616,a],[x+s*.138,hi-.056,a+s*d*.224],.042)
    // Flexible supply loop, with copper ferrules at the flanges.
    const pt=i=>[x+s*(.111+.216*Math.sin(Math.PI*i/12)),h+.067+(hi-h)*i/12,z+s*d*(.122+.153*i/12)]
    for(let i=0;i<12;i++)y.rod(i%10?paint(0x4b3931):safety,pt(i),pt(i+1),.027,.027,6)
  }
}

// A repair tender and a pair of ready racks close to the arrival lane give
// an approaching pilot scale cues, even on an entirely parked shift.
export function dryDock(root,y,style,seed,glow,wake) {
  const {scale}=hangars[style],port=style==='orbital'
  const parked=[],fittings=[],supports=new Assembly()
  let disposed=false
  function fixture(classicModelId,x,h,z,angle,w,d,hanging=false) {
    const spec={classicModel:classicModelId}
    const ship=classicModel(spec)
    ship.position.set(x,h,z)
    ship.rotation.y=angle
    ship.scale.multiplyScalar(1/scale)
    const {keel,roof}=hullSize(spec)
    if(hanging)rack(y,x,h+roof/scale,z,w,d)
    else bench(y,x,h-keel/scale,z,w,d)
    fittings.push(ship.userData.ready.then(mesh=>{
      if(disposed)return
      if(mesh && !hanging)chocks(supports,ship,mesh,x,h-keel/scale,z,w,d)
      for(const jet of ship.userData.engineEmitter)jet.visible=false
      wake?.()
    }))
    parked.push(ship)
    root.add(ship)
    return ship
  }
  const [first,...rest]=maintenanceStands(style,seed)
  const refit=fixture(...first)
  const weld=workshop(y,root,refit,glow,scale)
  for(const stand of rest)fixture(...stand)
  Promise.all(fittings).then(()=>{
    if(disposed)return
    root.add(supports.buildFixed('Keel supports',.76))
    wake?.()
  })
  return {weld,dispose(){
    disposed=true
    for(const ship of parked) {
      ship.removeFromParent()
      ship.userData.dispose()
    }
  }}
}
