import * as T from 'three'
import {inflateSync} from 'three/addons/libs/fflate.module.js'
import data from './skandar-data.js'
import {deckMap} from './paint.js'

const {sin,cos,max,min,sqrt}=Math
const X=new T.Vector3(1,0,0),Y=new T.Vector3(0,1,0),Z=new T.Vector3(0,0,1)
const point=new T.Vector3(),alpha=new T.Vector3(),beta=new T.Vector3(),axis=new T.Vector3()
const pole=new T.Vector3(),swing=new T.Quaternion(),bend=new T.Quaternion(),delta=new T.Quaternion()
const task=new T.Quaternion(),turn=new T.Quaternion(),bias=new T.Vector3(),pivot=new T.Vector3()

// Decode once on first use. Each actor has private pose data, a private
// position buffer and its own skeleton. The texture is shared while in use.
let shared
function unpack(encoded,Type=Float32Array){
  let raw
  if(Uint8Array.fromBase64)raw=Uint8Array.fromBase64(encoded)
  else {
    const s=atob(encoded)
    raw=new Uint8Array(s.length)
    for(let i=0;i<s.length;i++)raw[i]=s.charCodeAt(i)
  }
  const out=inflateSync(raw)
  return new Type(out.buffer,out.byteOffset,out.byteLength/Type.BYTES_PER_ELEMENT)
}
function load(){
  const map=deckMap(data.image,'Skandar S2')
  if(map)map.flipY=false
  const morph=Object.values(data.morph).map(s=>unpack(s))
  let start=Infinity,end=0
  for(const d of morph)for(let j=0;j<d.length;j+=4){
    start=min(start,3*d[j]);end=max(end,3*d[j]+3)
  }
  const rig={map,users:0,iris:unpack(data.iris,Uint8Array),morph,start,end,xyz:unpack(data.xyz),inv:unpack(data.inv),
    uv:unpack(data.uv),rgb:unpack(data.rgb),normal:unpack(data.normal),
    weight:unpack(data.weight),index:unpack(data.index,Uint16Array),bone:unpack(data.bone,Uint8Array)}
  // Lay the detached instep bands over the boot. Both are rigid to
  // their foot joint and share the same quarter-turn in the bind pose.
  const {xyz,normal,bone}=rig
  for(const [name,i,n] of data.regions){
    if(name!=='boot')continue
    for(let j=i;j<i+n;j++){
      if(!data.rig[bone[4*j]][0].startsWith('Foot.'))continue
      const k=3*j,y=xyz[k+1],ny=normal[k+1]
      xyz[k+1]=xyz[k+2]+0.025
      xyz[k+2]=0.176-y
      normal[k+1]=normal[k+2]
      normal[k+2]=-ny
    }
  }
  return rig
}
// Vertex ranges retain the Blender material names even though the GPU
// sees just one draw. Keep Tavi's actual fabric, skin and markings intact.
// Other crew use the same reference swatches as the hail portrait.
function colors(a,original,iris){
  if(a.seed===202602)return original
  function tint(hex,ref){
    const c=new T.Color(hex),d=new T.Color(ref)
    return c.setRGB(c.r/d.r,c.g/d.g,c.b/d.b)
  }
  const coat=tint(a.cloth,'#603851'),skin=tint(a.skin,'#bd6746')
  const trim=tint(a.trim,'#779587')
  const colors={
    coat,wrist:coat,border:coat,weave:coat,cuff:trim,edge:trim,braid:trim,
    skin,fur:skin,throat:skin,lid:skin,mane:skin,palm:skin,nail:skin,
    spot:new T.Color(0xffffff).lerp(skin,.22),
    crest:tint(a.hairColor,'#91402b'),iris:tint(a.eyes,'#e8bc43')
  }
  const rgb=original.slice()
  for(const [name,start,n] of data.regions){
    const c=colors[name]
    if(!c)continue
    for(let j=3*start;j<3*(start+n);j+=3){
      const amount=name==='iris'?iris[j/3-start]/255:1
      rgb[j]*=1+amount*(c.r-1)
      rgb[j+1]*=1+amount*(c.g-1)
      rgb[j+2]*=1+amount*(c.b-1)
    }
  }
  return rgb
}

function original(r){
  const src=shared??=load()
  src.users++
  const byName={},joints=[],inverses=[]
  for(const [name,parent,xyz,rotation] of data.rig){
    const b=new T.Bone()
    byName[name]=b
    b.name=name
    if(xyz)b.position.fromArray(xyz)
    if(rotation)b.quaternion.fromArray(rotation).normalize()
    const inverse=new T.Matrix4().fromArray(src.inv,joints.length*16)
    const bind=inverse.clone().invert()
    b.home=b.quaternion.clone()
    b.bindRotation=new T.Quaternion().setFromRotationMatrix(bind.extractRotation(bind)).normalize()
    b.dir=Y.clone().applyQuaternion(b.bindRotation)
    ;(parent<0?r.base:joints[parent]).add(b)
    joints.push(b)
    inverses.push(inverse)
  }
  const g=new T.BufferGeometry(),p=new T.BufferAttribute(src.xyz.slice(),3)
  g.setAttribute('position',p.setUsage(T.DynamicDrawUsage))
  g.setAttribute('uv',new T.BufferAttribute(src.uv,2))
  g.setAttribute('normal',new T.BufferAttribute(src.normal,3))
  g.setAttribute('color',new T.BufferAttribute(colors(r.a,src.rgb,src.iris),3))
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(src.bone,4))
  g.setAttribute('skinWeight',new T.BufferAttribute(src.weight,4))
  g.setIndex(new T.BufferAttribute(src.index,1))
  const mat=new T.MeshStandardMaterial({side:T.DoubleSide,map:src.map,vertexColors:true,roughness:.83})
  const mesh=new T.SkinnedMesh(g,mat)
  mesh.name='Skandar S2'
  mesh.userData.regions=data.regions
  mesh.bind(new T.Skeleton(joints,inverses),new T.Matrix4())
  mesh.boundingSphere=new T.Sphere(new T.Vector3(0,.99,0),1.36)
  mesh.castShadow=mesh.receiveShadow=true
  r.root.add(mesh)
  // Keep the original sparse shape keys. Expanding them into 32 textures
  // for every body vertex would cost 20 MB per skinned actor.
  const ids=mesh.morphTargetDictionary=Object.fromEntries(Object.keys(data.morph).map((k,i)=>[k,i]))
  const w=mesh.morphTargetInfluences=new Array(src.morph.length).fill(0)
  const rest=src.xyz.subarray(src.start,src.end),range={start:src.start,count:rest.length}
  const {a}=r,tavi=a.seed===202602
  const fan=!tavi&&a.hair==='curled'?.42:0,fold=!tavi&&a.hair==='braid'?.68:0
  if(!tavi){
    w[ids.Jawline]=2*a.jaw-1
    w[ids.Cheek]=2*a.cheeks-1
    w[ids.Snout]=2*a.nose-1
    w[ids['Lip width']]=2*a.lips-1
    w[ids.Length]=2*a.extra-1
    w[ids.Tuft]=({bare:-1,crop:-.55,swept:0,long:.96,curled:.32,braid:-.19})[a.hair]??0
  }
  function face(t,action){
    const juggle=action==='juggle',check=action==='inspect'||action==='scan',greet=action==='greet'
    const fear=action==='panic',calm=action==='relief',talk=action==='negotiate'||action==='help'
    const alert=fear||action==='surrender'||action==='help'
    const blink=max(0,1-Math.abs(t%3.51-.12)*11)
    w[ids['Blink L']]=w[ids['Blink R']]=blink
    w[ids['Blink high L']]=w[ids['Blink high R']]=min(1,blink*1.2)
    w[ids['Look X']]=juggle?.51*sin(t*9.1):.29*sin(t*1.75)
    w[ids['Look Y']]=juggle?.56:check?-.39:.13*sin(t*2.7)
    w[ids['Track X']]=juggle?.77*cos(t*11.34):.44*cos(t*1.83)
    w[ids['Track Y']]=juggle?.72:.16
    w[ids.Widen]=(1-blink)*(alert?(fear?.76:.33):tavi?0:max(0,.42*(a.eyeShape-.5)))
    w[ids.Narrow]=(1-blink)*(calm?.24:alert||tavi?0:max(0,.43*(a.brow-.5)))
    w[ids.Worry]=alert?(fear?.74:.41):0
    w[ids.Lift]=talk?.24+.18*sin(t*5.7):0
    w[ids.Frown]=alert?.34:0
    w[ids['Ear fan L']]=fan+.105*sin(4*t+.55)
    w[ids['Ear fan R']]=fan+.105*sin(4*t)
    w[ids['Ear fold L']]=w[ids['Ear fold R']]=fold+.08+.062*sin(t*4.3)
    const cheering=action==='cheer',happy=cheering||action==='applaud'||action==='dance'||action==='pose'||action==='pet'
    w[ids.Smile]=alert?0:happy?.76:juggle||greet?.66:calm?.35:.13
    w[ids.Open]=cheering?.28+.094*sin(t*7.1):fear?.32+.063*sin(t*7.4):talk?.124+.094*sin(t*13.4):greet?.088+.06*sin(t*9):.015
    apply()
  }
  function apply(){
    p.array.set(rest,src.start)
    for(let j=0;j<w.length;j++){
      if(!w[j])continue
      const d=src.morph[j]
      for(let k=0;k<d.length;k+=4){
        const i=3*d[k]
        p.array[i]+=d[k+1]*w[j]
        p.array[i+1]+=d[k+2]*w[j]
        p.array[i+2]+=d[k+3]*w[j]
      }
    }
    p.updateRanges[0]=range
    p.needsUpdate=true
  }
  function dispose(){
    mesh.removeFromParent()
    joints[0].removeFromParent()
    g.dispose()
    mat.dispose()
    mesh.skeleton.dispose()
    if(--src.users===0){
      src.map?.dispose()
      shared=undefined
    }
  }
  return {bones:byName,face,dispose,apply,mesh}
}

function chain(b,c,arm){
  const suffix=c.label
  const top=b[(arm?'Arm':'Thigh')+suffix],mid=b[(arm?'Forearm':'Shin')+suffix],end=b[(arm?'Hand':'Foot')+suffix]
  const anchor=arm?new T.Vector3(c.side*(c.aux?.11:.13),c.aux?-.12:.052,0):top.position
  const correction=end.bindRotation.clone(),digits=[]
  let shoulder
  if(arm){
    // Leave the inner deltoid anchored to the ribs and seat the ball of
    // the joint outside the piping. Follow the same shift in the IK solve.
    const local=top.parent.bindRotation.clone().invert()
    const offset=new T.Vector3(c.side*.049,c.aux?.005:0,0)
    anchor.add(offset)
    top.position.add(offset.applyQuaternion(local))
    shoulder={x:anchor.x,base:top.position.clone(),out:new T.Vector3(c.side,0,0).applyQuaternion(local)}
    // In the GLB fingers follow +Y of the hand bone. In the dock control
    // rig they follow -Y, with +Z perpendicular to the palm.
    const y=end.dir.clone().negate(),x=y.clone().cross(Z).normalize(),z=x.clone().cross(y)
    correction.premultiply(new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z)).invert())
    for(const name of ['Index','Middle','Outer','Thumb'])for(let i=1;i<=3;i++){
      const bone=b[name+'.'+i+suffix]
      const axis=bone.dir.clone().cross(Z).normalize().applyQuaternion(bone.bindRotation.clone().invert())
      const factor=({Index:.28,Middle:.34,Outer:.39,Thumb:.115})[name]*[0,.89,1.23,.87][i]
      digits.push({bone,axis,factor,index:name==='Index'})
    }
  }
  return {c,top,mid,end,anchor,hip:arm?null:top.position.clone(),shoulder,correction,digits,A:mid.position.y,B:end.position.y}
}

// Sample the target in the controller's local frame. This never reads the
// externally controlled world transform or mutates the hangar placement.
function target({c}){
  point.copy(c.end.position).applyQuaternion(c.lower.quaternion).add(c.lower.position)
    .applyQuaternion(c.upper.quaternion).add(c.upper.position)
  task.copy(c.upper.quaternion).multiply(c.lower.quaternion).multiply(c.end.quaternion)
}
function solve(limb,px,py,pz,stretch){
  const {top,mid,end,A,B,anchor,correction}=limb
  axis.copy(point).sub(anchor)
  const length=axis.length()
  axis.normalize()
  const factor=min(stretch,max(1,length/(A+B-.002)))
  const a=A*factor,b=B*factor
  mid.position.y=a
  end.position.y=b
  const d=max(Math.abs(a-b)+.001,min(length,a+b-.0002))
  pole.set(px,py,pz)
  pole.addScaledVector(axis,-pole.dot(axis)).normalize()
  const x=(d*d+a*a-b*b)/(2*d)
  alpha.copy(axis).multiplyScalar(x).addScaledVector(pole,sqrt(max(0,a*a-x*x)))
  beta.copy(axis).multiplyScalar(d).sub(alpha).normalize()
  swing.setFromUnitVectors(top.dir,alpha.normalize()).multiply(top.bindRotation)
  bend.setFromUnitVectors(mid.dir,beta).multiply(mid.bindRotation)
  top.quaternion.copy(top.parent.bindRotation).invert().multiply(swing)
  mid.quaternion.copy(swing).invert().multiply(bend)
  end.quaternion.copy(bend).invert().multiply(task).multiply(correction)
}

// A hanging panel follows its thigh. Both ties have three independent
// hinges, with successively later responses to the step.
function cloth(b){
  const panels=[b['Panel.R'],b['Panel.L']]
  const ties=['Short','Long'].map((name,i)=>[0,1,2].map(j=>{
    const bone=b['Tie.'+name+'.'+(j+1)]
    return {bone,angle:Math.atan2(bone.dir.z,-bone.dir.y),lap:[.185,.19,.057][j],
      rest:[.39,.105,-.04][j]+(i===1?.094:.153),lift:[.74,.72,.52][j]}
  }))
  return (t,right,left,seated)=>{
    for(let i=0;i<2;i++){
      const panel=panels[i]
      panel.quaternion.setFromAxisAngle(X,-.043-.79*(i?left:right)).multiply(panel.home)
      let last=0
      for(let j=0;j<3;j++){
        const {bone,angle,rest,lift,lap}=ties[i][j]
        const flex=rest+lift*left-(seated?lap:0)+.018*sin(t*4.4-.47*j)-angle
        turn.setFromAxisAngle(X,last-flex)
        turn.multiply(delta.setFromAxisAngle(Z,.034*sin(t*4.1-.52*j+i)+(i?.012:-.014)))
        bone.quaternion.copy(bone.bindRotation).invert().multiply(turn).multiply(bone.bindRotation)
          .premultiply(bone.home)
        last=flex
      }
    }
  }
}

// A seated corrective folded from the original cut. The long and short
// panels use a common thigh and pelvis blend on the rear. Lift that hem
// onto the seat and overlap the opening behind the belt.
function seatFold(mesh,legs,seatDrop){
  const pos=mesh.geometry.attributes.position
  const {skinIndex:idx,skinWeight:wt}=mesh.geometry.attributes
  const bones=mesh.skeleton.bones
  const {smoothstep:smooth}=T.MathUtils
  // The exporter needs a bind-space delta in vertex order and one
  // scalar for its Blender shape key. Populate the buffer on first use.
  const shape=mesh.userData.seatFold={start:0,delta:null,weight:0}
  let range
  function fold(){
    // The two material regions are the skirt and its piping.
    const regions=mesh.userData.regions
    const k=regions.findIndex(([name,i])=>name==='coat'&&bones[idx.getX(i)].name==='Belt')
    const [,start,count]=regions[k],n=count+regions[k+1][2]
    range={start:start*3,count:n*3}
    shape.start=start
    const delta=shape.delta=new Float32Array(n*3)
    const m=new T.Matrix4(),local=new T.Vector3(),turned=new T.Vector3(),unit=new T.Vector3(1,1,1)
    for(const leg of legs){
      const id=bones.indexOf(leg.top),s=leg.c.side
      // Feet fixed on the deck give a stable thigh orientation. Shorter
      // crew swing their feet freely, so take a neutral sample instead.
      const flex=new T.Vector3(s*.175,s<0?-.24:-.21,.96).normalize()
      const tilt=new T.Quaternion().setFromUnitVectors(leg.top.dir,flex).multiply(leg.top.bindRotation)
      const tr=new T.Matrix4().compose(leg.top.position,seatDrop>.076?leg.top.quaternion:tilt,unit)
        .multiply(mesh.skeleton.boneInverses[id])
      const base=mesh.skeleton.boneInverses[bones.indexOf(leg.top.parent)]
      const panel=s<0?'Panel.R':'Panel.L'
      for(let i=start;i<start+n;i++){
        const main=bones[idx.getX(i)]
        const w=idx.getX(i)===id?wt.getX(i):idx.getY(i)===id?wt.getY(i):0
        if(main.name===panel){
          local.fromBufferAttribute(pos,i)
          const edge=(1-smooth(Math.abs(local.x),.02,.12))*smooth(local.z,.098,.144)
          delta[(i-start)*3]=-s*.027*edge
          if(s<0)delta[(i-start)*3+1]=-.021*edge
        }
        if(!w)continue
        local.fromBufferAttribute(pos,i)
        const {x,y,z}=local,back=smooth(-z,0,.117)
        if(!back)continue
        // The two backs measure 370 and 242 mm down from the belt.
        // Shape a rounded profile in pelvis space, then undo skinning
        // once so every later pose can use the same bind-space offset.
        const t=min(1,max(0,(1.152-y)/(s<0?.37:.242)))
        for(let j=0;j<16;j++)m.elements[j]=tr.elements[j]*w+base.elements[j]*(1-w)
        turned.copy(local).applyMatrix4(m)
        const close=1-smooth(Math.abs(x),.025,.174)
        const overlap=smooth(t,0,.14)
        const flare=smooth(Math.abs(x),.05,.17)
        const dx=(x-s*(.024*t*t+.003)-turned.x)*close*overlap-s*.032*t*flare
        const dy=.132-.304*(2*t-t*t)+.014*flare*t-turned.y
        const dz=-.084-.054*sin(t*Math.PI)+.097*t**3+.064*flare*t*t+s*.002*close-turned.z
        turned.x+=dx*min(1,back*1.65)
        turned.y+=dy*back
        turned.z+=dz*back
        turned.applyMatrix4(m.invert()).sub(local).toArray(delta,(i-start)*3)
      }
    }
  }
  return ()=>{
    // The animator blends the hip joints on entry and exit. Follow that
    // blend without adding a channel to the original facial controls.
    const t=min(1,max(0,(legs[0].hip.y-legs[0].top.position.y)/seatDrop))
    if(shape.weight!==t){
      if(!shape.delta)fold()
      for(let i=0;i<range.count;i++)pos.array[i+range.start]=shared.xyz[i+range.start]+t*shape.delta[i]
      shape.weight=t
      pos.updateRanges[1]=range
    }
  }
}

export function skandar(r){
  const {bones:b,face,dispose,apply:features,mesh}=original(r)
  const legs=r.legs.map(c=>chain(b,c,false)),arms=r.arms.map(c=>chain(b,c,true))
  // A taller officer bends farther to reach the same stool.
  const extra=max(0,1-1/r.base.scale.y),seatDrop=.076+.55*extra
  const dress=cloth(b),fold=seatFold(mesh,legs,seatDrop)
  function fitLeg(leg){
    target(leg)
    // The sole sits .152 below the ankle, with a .074 offset at the hip.
    point.y+=.065-.074
    point.x+=leg.c.side*.031
    // At deck level the ankle and thigh can align along +Z. Follow
    // the controller's bent knee instead of turning the kneecap under
    // the floor as the leg unfolds. Standing and stool poses stay put.
    if(b.Pelvis.position.y<.48){
      pivot.copy(leg.c.lower.position).applyQuaternion(leg.c.upper.quaternion)
      solve(leg,pivot.x,pivot.y,pivot.z,1.035)
    }else solve(leg,.17*leg.c.side,0,1,1.035)
  }
  function apply(){features();fold()}
  function update(t,action){
    t+=r.offset
    const gesturing=action==='panic'||action==='surrender'||action==='help'||action==='negotiate'||action==='relief'||
      action==='dance'||action==='pet'||action==='cheer'||action==='pose'||action==='applaud'
    const seated=action==='eat'||action?.seated
    const juggling=action==='juggle',caseHeld=action==='carry'||action==='haul'
    b.Pelvis.position.copy(r.hip.position)
    b.Pelvis.position.y+=.074
    b.Spine.quaternion.copy(r.spine.quaternion)
    b.Head.quaternion.copy(r.head.quaternion)
    face(t,action)
    let right=0,left=0
    for(let i=0;i<2;i++){
      const leg=legs[i]
      leg.top.position.copy(leg.hip)
      if(seated){
        // Seat the femur inside the robe while leaving the torso,
        // shoulders and both ankle targets where the controller put them.
        leg.top.position.y-=seatDrop
        leg.top.position.z-=.019
      }
      fitLeg(leg)
      const flex=max(0,Math.atan2(alpha.z,-alpha.y))
      if(i===0)right=flex
      else left=flex
    }
    fold()
    // In the seated pose the long left panel settles over the lap.
    const stride=caseHeld?.9:1
    if(action?.seated)dress(t,min(2.86,1.08*right+.16),min(2.54,1.05*left+.23),true)
    else if(seated)dress(t,.92+.68*extra,1.2+.69*extra,true)
    else dress(t,right*stride,left*stride,false)
    // Offset between controller and S2 chest, expressed in chest axes.
    bias.set(0,.156,0).applyQuaternion(delta.copy(r.spine.quaternion).invert())
    bias.y-=.19
    for(let i=0;i<arms.length;i++){
      const arm=arms[i],c=arm.c
      target(arm)
      point.sub(bias)
      // Tavi's palm is 20 mm shorter and 7 mm shallower than the mitt.
      pivot.set(0,-.02,.007).applyQuaternion(task)
      point.add(pivot)
      // Set the empty upper palm on the raised lap panel.
      if(action==='eat'&&!c.aux&&c.side>0){
        point.y+=.104-.34*extra
        point.z+=.027
        point.x+=.023
      }
      // Raising the batons rolls the shoulder out past the bound opening.
      const lift=min(1,max(0,(point.y-.095)*4))
      const out=caseHeld&&c.aux?.023:.037*lift*lift*(3-2*lift)
      arm.top.position.copy(arm.shoulder.base).addScaledVector(arm.shoulder.out,out)
      arm.anchor.x=arm.shoulder.x+c.side*out
      const held=caseHeld||action?.seated||action==='applaud'||!c.aux&&(action?.grasp||action==='repair'||action==='guide'||action==='inspect'||
        action==='scan'||action==='spray'||action==='eat'||action==='pet'||action==='dance'||action==='receive'||action==='handoff')
      const tapping=action==='scan'&&!c.aux&&c.side<0
      const resting=!held&&!juggling&&!gesturing&&(c.aux||c.side>0||action!=='salute'&&action!=='greet')
      if(resting){
        // Pull free elbows a little behind the ribs. The upper pair rest
        // farther out so the lower wrists can swing during a stride.
        point.lerp(arm.anchor,.236)
        point.x+=c.side*(c.aux?.014:-.022)
        point.z+=c.aux?action==='eat'?.028:-.033:.066
      }
      // Carrying a crate leaves both lower forearms alongside the moving
      // pockets. Turn those elbows out without changing the palm targets.
      const flare=c.aux?1.8:juggling?.76:held?2.04:1.14
      const forward=c.aux?(caseHeld?-.15:-.37):-.56
      solve(arm,c.side*flare,-1,forward,held?1.34:juggling?1.17:1)
      if(resting){
        // Reduce wrist flexion without undoing the palm's inward twist.
        axis.copy(Y).applyQuaternion(arm.end.quaternion)
        delta.setFromUnitVectors(axis,Y)
        turn.identity().slerp(delta,c.aux?.68:.75)
        arm.end.quaternion.premultiply(turn)
      }
      for(let j=0;j<arm.digits.length;j++){
        const {bone,axis,factor,index}=arm.digits[j]
        const curl=(tapping&&index?.15:-c.fingers.rotation.x)*factor*(resting?1.43:1)
        bone.quaternion.copy(bone.home).multiply(delta.setFromAxisAngle(axis,curl))
      }
    }
  }
  function ground(){
    for(let i=0;i<legs.length;i++)fitLeg(legs[i])
  }
  return {update,dispose,apply,mesh,ground}
}
