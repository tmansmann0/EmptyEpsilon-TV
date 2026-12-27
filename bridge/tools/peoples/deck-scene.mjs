// Sample the live rigs directly. No intermediate GLB, skin re-binding or
// external textures are required by the resulting Blender project.
import { exercises, poseFor } from './deck-viewer/anatomy.js'
import { comparisons } from './deck-viewer/portraits.js'
import costume from '../../client/space/cast/deck/skandar-data.js'
import { readFileSync,createWriteStream } from 'node:fs'
import { createGzip,inflateRawSync } from 'node:zlib'
import { pipeline } from 'node:stream/promises'
import { Matrix4, Quaternion, Vector3 } from 'three'
import { createDeckActor, deckActions } from '../../client/space/cast/deck/index.js'
import { factionBy, raceBy } from '../../client/peoples/catalog.js'

const file=process.argv[2]
if(!file)throw Error('Usage: node tools/peoples/deck-scene.mjs /tmp/deck.json.gz [--wardrobe | --anatomy | --looks]')
const anatomy=process.argv.includes('--anatomy')
const fps=24,frames=anatomy?145:168
const checkFrames=[1,27,71,96,128,frames]
const looks=process.argv.includes('--looks')
const wardrobe=process.argv.includes('--wardrobe')
if([looks,anatomy,wardrobe].filter(Boolean).length>1)throw Error('Choose one deck library at a time')
// The first twelve numbered cameras form the main contact sheet. The
// side bays have their own numbered cameras.
const roster=looks?comparisons.map(({faction,species,seed,sex,build,outfit,portrait})=>
  [faction,species,'idle',seed,'full',outfit,sex,build,portrait]):anatomy?[
  ['usn','human','arc',31,'full','study','female'],
  ['tide','osari','reach',31,'full','study','female'],
  ['navy','human','lunge',65,'full','study','male'],
  ['tide','osari','rotate',96,'full','study','male'],
  ['usn','human','balance',34,'full','study','female'],
  ['tide','osari','squat',96,'full','study','female'],
  ['navy','human','arch',28,'full','study','male'],
  ['tide','osari','stance',206,'full','study','male'],
  ['navy','human','rotate',938,'full','study','male'],
  ['tide','osari','lunge',11,'full','study','female'],
  ['usn','human','reach',45,'full','study','female'],
  ['tide','osari','balance',540,'full','study','male']
]:wardrobe?[
  ['navy','human','walk',45,'full','tee','male'],
  ['cuf','human','greet',938,'full','jacket','female'],
  ['navy','human','pose',196,'full','suit','male'],
  ['tsn','human','idle',529,'full','formal','female'],
  ['usn','human','walk',757,'full','dress','female'],
  ['usn','human','idle',34,'full','evening','female'],
  ['tide','osari','walk',112,'full','casual','female'],
  ['tide','osari','greet',206,'full','jacket','male'],
  ['tide','osari','pose',96,'full','suit','male'],
  ['tide','osari','idle',460,'full','formal','female'],
  ['tide','osari','walk',34,'full','dress','female'],
  ['tide','osari','idle',7866,'full','evening','female'],
  ['navy','human','idle',11,'full','casual','female'],
  ['independent','skandar','greet',202602],
  ['usn','human','walk',31,'full','cocktail','female']
]:[
  ['navy', 'human','guide',45], ['tide','osari','inspect',96],
  ['kraylor','kraylor','salute',431], ['exuari','exuari','repair',1102],
  ['arlenians','arlenian','idle',116], ['independent','skandar','greet',202602],
  ['ktlitans','ktlitan','carry',332], ['ghosts','ghost','inspect',15],
  ['tsn','human','salute',757], ['usn','human','walk',938],
  ['cuf','human','repair',529], ['independent','human','haul',315],
  ['ghosts','ghost','greet',15,'floating'], ['tide','osari','idle',7866]
]

const images=[],tailoring={}
function skin(mesh,bones){
  const map=mesh.material.map
  const image=map?.userData.deckImage
  const ids=mesh.skeleton.bones.map(b=>bones.indexOf(b))
  const {attributes:a,index,morphAttributes}=mesh.geometry
  const texture={}
  if(image){
    if(!a.uv)throw Error('No texture coordinates for '+mesh.name)
    if(!images.includes(image))images.push(image)
    texture.atlas=images.indexOf(image)
    texture.satin=!!mesh.material.roughnessMap?.name?.startsWith('Satin')
    texture.portraitWidth=map.userData.portraitWidth
    texture.uv=[]
    for(let i=0;i<a.uv.count;i++){
      texture.uv.push(a.uv.getX(i),map.flipY?a.uv.getY(i):1-a.uv.getY(i))
    }
  }
  // Deck coordinates are joint-local. Retain compact indices for rigid
  // vertices and store the other weights sparsely. getComponent decodes
  // normalized integer attributes, including the collar's byte weights.
  const joints=[],mixed=[],probe=[]
  for(let i=0;i<a.position.count;i++){
    const weights=[]
    let sum=0
    for(let k=0;k<a.skinWeight.itemSize;k++){
      const w=a.skinWeight.getComponent(i,k)
      if(w===0)continue
      const j=ids[a.skinIndex.getComponent(i,k)]
      if(!(j>=0&&w>0&&w<=1))throw Error('Invalid influence on '+mesh.name+' #'+i)
      weights.push([j,w])
      sum+=w
    }
    if(Math.abs(sum-1)>1e-6)throw Error('Unnormalized weights on '+mesh.name+' #'+i)
    const j=weights[0][0]
    joints.push(j)
    if(weights.length>1)mixed.push([i,weights])
    if(weights.length>1||bones[j].name==='Cervical')probe.push(i)
  }
  const expressions={}
  for(const shape of (morphAttributes.position??[]).slice(1)){
    // Keep the expression deltas sparse. Only the moved vertices need
    // round-trip checks, and the rest of the outfit can change freely.
    const rows=expressions[shape.name]=[]
    for(let i=0;i<shape.count;i++){
      const x=shape.getX(i),y=shape.getY(i),z=shape.getZ(i)
      if(x||y||z)rows.push([i,x,y,z])
    }
    if(rows.length)probe.push(rows[0][0],rows[rows.length>>1][0],rows.at(-1)[0])
  }
  return {
    expressions,name:mesh.name,lit:mesh.material.isMeshStandardMaterial===true,
    points:Array.from(a.position.array),colors:Array.from(a.color.array),
    indices:Array.from(index.array),joints,mixed,probe,checks:{},...texture,
    normals:Array.from(a.normal.array),
    blink:morphAttributes.position?.length?Array.from(morphAttributes.position[0].array):null
  }
}
// Keep the full S2 mesh in Blender. Transfer poses, facial keys, the
// seated fold and equipment. Attach props to the same working hands.
function castBones(root,tools,tavi){
  if(!tavi)return tools
  const source=new Set(tavi.skeleton.bones)
  const ordered=[]
  root.traverse(b=>{if(source.has(b))ordered.push(b)})
  if(ordered.length!==source.size)throw Error('Incomplete S2 hierarchy')
  return ordered.concat(tools.filter(b=>/^(Signal\.|Transit case|Work order|Torque driver|Arc|Cascade |Mess cup|Extinguisher|Scan line|Touch indicator|Foam nozzle|Handoff)/.test(b.name)))
}
function capture([faction,species,role,seed,form='full',outfit,requestedSex,measurements,portrait]){
  const actor=createDeckActor({species,faction,role,seed,form,outfit,sex:requestedSex,
    build:measurements,portrait})
  const tavi=actor.root.getObjectByName('Skandar S2')
  if(species==='skandar'&&!tavi)throw Error('Expected the original Skandar S2 rig')
  const meshes=actor.root.children.filter(m=>m.isSkinnedMesh&&m!==tavi)
  const bones=castBones(actor.root,meshes[0].skeleton.bones,tavi)
  const skeleton=bones.map((b,i)=>{
    let parent=bones.indexOf(b.parent)
    if(tavi&&parent<0&&b.name!=='Root'){
      const anchor=b.name.startsWith('Signal.')?b.name.replace('Signal.','Hand.'):
        b.name==='Torque driver'||b.name==='Handoff'?'Hand.High.R':'Chest'
      parent=bones.findIndex(bone=>bone.name===anchor)
    }
    if(parent>=i||parent<0&&b.parent!==actor.root&&b.name!=='Root')throw Error('Unexpected parent for '+b.name)
    if(b.name==='Waist'||b.name.startsWith('Lumbar.'))return {name:b.name,parent,bindSpace:'Thorax'}
    if(/^(Trouser|Shorts|Gaiter|Hem|Train|Knee|Instep|OuterHip|Quadriceps|Hamstring|Calf|HipCrest|HipFold|UpperThigh|Patella|Kneecap|Seat|Adductors|Tensor)\./.test(b.name))return {name:b.name,parent,bindSpace:'Pelvis'}
    if(b.name.startsWith('Hock.'))return {name:b.name,parent,bindSpace:'Thigh.'+b.name.split('.')[1]}
    if(/^(Shoulder|Sleeve|Elbow|Elbow arc [6-8]|Biceps|ForearmRoll|Wrist|Palm|Digits|Pointer|Carpus|Thumb|Fingertip [0-3]|Radius|Proximal radius|Cubital [0-9]|Upper fold|Cuff buttons|HumerusLow|HumerusHigh)\./.test(b.name))return {name:b.name,parent,bindSpace:'Arm.'+b.name.split('.')[1]}
    if(/^(Deltoid|Socket|Axilla|Scapula)\./.test(b.name))return {name:b.name,parent,bindSpace:'Thorax'}
    if(b.name==='Cervical')return {name:b.name,parent,bindSpace:b.parent.name==='Head'?'Thorax':'Head'}
    return {name:b.name,parent}
  })
  const expressive=tavi??meshes[0]
  const morphs=Object.keys(expressive.morphTargetDictionary??{}).filter(k=>tavi||k!=='Blink')
  const local=new Matrix4(),inv=new Matrix4(),p=new Vector3(),q=new Quaternion(),s=new Vector3()
  function pose(t,action){
    actor.update(t,poseFor[action]??action)
    if(tavi)actor.root.updateMatrixWorld(true)
    const sample=[meshes[0].morphTargetInfluences?.[0]||0]
    for(const [i,bone] of bones.entries()){
      const parent=bones[skeleton[i].parent]
      if(!tavi||parent===bone.parent){
        const {position:p,quaternion:q,scale:s}=bone
        sample.push(p.x,p.y,p.z,q.w,q.x,q.y,q.z,s.x,s.y,s.z)
      }else{
        // The S2 root inherits Deck scale. Equipment comes from a second
        // skeleton. A stowed tool has zero determinant and no orientation.
        local.copy(bone.matrixWorld)
        if(parent)local.premultiply(inv.copy(parent.matrixWorld).invert())
        if(local.determinant()===0){
          p.setFromMatrixPosition(local)
          q.identity()
          s.setScalar(0)
        }else local.decompose(p,q,s)
        sample.push(p.x,p.y,p.z,q.w,q.x,q.y,q.z,s.x,s.y,s.z)
      }
    }
    for(const key of morphs)sample.push(expressive.morphTargetInfluences[expressive.morphTargetDictionary[key]])
    if(tavi)sample.push(tavi.userData.seatFold.weight)
    if(!sample.every(Number.isFinite))throw Error('Invalid pose '+species+' '+action)
    return sample
  }
  const bind=pose(0,'idle')
  const skins=meshes.map(m=>skin(m,bones))
  const checked=skins.filter(part=>part.probe.length)
  let seat
  if(tavi){
    // The bind-space corrective is built on the first seated sample.
    actor.update(0,'eat')
    seat=alterations(tavi.userData.seatFold)
  }
  const clips={}
  const duties=looks?['idle','greet','panic','relief','pose','negotiate','scan']:anatomy?exercises.map(p=>p.id):species==='skandar'?[...deckActions,'juggle']:deckActions
  for(const duty of duties){
    // Start the contact sheet during the crossed-baton stop. Seven seconds
    // accommodate both approach sweeps plus the stop and release.
    const start=({guide:2,repair:.59})[duty]||0
    clips[duty]=Array.from({length:frames},(_,i)=>{
      const sample=pose(start+i/fps,duty)
      if(seat&&checkFrames.includes(i+1)){
        const xyz=seat.checks[duty+'-'+(i+1)]=[]
        for(const index of seat.probe){
          tavi.getVertexPosition(index,p)
          xyz.push(p.x,-p.z,p.y)
        }
      }
      if(checked.length&&checkFrames.includes(i+1)){
        actor.root.updateMatrixWorld(true)
        for(const part of checked){
          const mesh=meshes[skins.indexOf(part)]
          const xyz=part.checks[duty+'-'+(i+1)]=[]
          for(const index of part.probe){
            mesh.getVertexPosition(index,p)
            xyz.push(p.x,p.y,p.z)
          }
        }
      }
      return sample
    })
  }
  const {sex,stature,uniform,character,build}=actor.root.userData
  const result={faction,species,seed,role,form,sex,stature,uniform,character,build,portrait:actor.root.userData.portrait,outfit:actor.root.userData.outfit,skeleton,bind,clips,morphs,
    skins,seat,
    race:raceBy(species).name,post:factionBy(faction).name,colors:factionBy(faction).colors}
  console.log(species,faction,seed,role,bones.length+' joints')
  actor.dispose()
  return result
}
// Record just the cloth alterations, keyed by original material and
// position. GLB vertices split along UV edges, while the native .blend
// keeps a single sewn corner. Carry back the cut without changing its rig.
function alterations({start,delta}){
  const path=new URL('../../docs/peoples/skandar.glb',import.meta.url)
  const bytes=readFileSync(path),n=bytes.readUInt32LE(12)
  const {meshes,materials,accessors,bufferViews}=JSON.parse(bytes.toString('utf8',20,20+n))
  const unpack=s=>inflateRawSync(Buffer.from(s,'base64'))
  const fitted=unpack(costume.xyz),bone=unpack(costume.bone),weight=unpack(costume.weight)
  const seat={patches:{},probe:[],checks:{}},seams=new Map()
  const read=(b,at)=>[b.readFloatLE(at),-b.readFloatLE(at+8),b.readFloatLE(at+4)]
  let cursor=0
  for(const mesh of meshes)for(const p of mesh.primitives){
    const a=accessors[p.attributes.POSITION],view=bufferViews[a.bufferView]
    if(a.componentType!==5126||a.type!=='VEC3'||view.byteStride)throw Error('Unexpected S2 position format')
    const name=materials[p.material].name,begin=28+n+(view.byteOffset||0)+(a.byteOffset||0)
    for(let i=0;i<a.count;i++,cursor+=12){
      const xyz=bytes.subarray(begin+i*12,begin+i*12+12)
      const k=cursor/4-3*start
      if(k>=0&&k<delta.length&&(delta[k]||delta[k+1]||delta[k+2])){
        const from=read(xyz,0),offset=[delta[k],-delta[k+2],delta[k+1]]
        const key=JSON.stringify([mesh.name,name,from]),seen=seams.get(key)
        if(seen){
          if(seen.some((v,j)=>v!==offset[j]))throw Error('Conflicting S2 seat seam '+key)
        }else{
          seams.set(key,offset)
          const group=seat.patches[mesh.name]??={}
          ;(group[name]??=[]).push([from,offset,seat.probe.length])
          seat.probe.push(cursor/12)
        }
      }
      if(xyz.equals(fitted.subarray(cursor,cursor+12)))continue
      const from=read(xyz,0),to=read(fitted,cursor)
      const data=tailoring[mesh.name]??={}
      const influences=[]
      if(mesh.name==='Piping and front folds'){
        const start=cursor/3
        for(let j=start;j<start+4;j++){
          const w=weight.readFloatLE(4*j)
          if(w>0)influences.push([costume.rig[bone[j]][0],w])
        }
      }
      ;(data[name]??=[]).push([from,to,influences])
    }
  }
  if(cursor!==fitted.length)throw Error('Repack the S2 deck costume first')
  if(!seat.probe.length)throw Error('Missing S2 seated fold')
  return seat
}

// The full library exceeds V8's maximum string size. Capture one rig at
// a time, then append the atlas and tailoring tables collected by capture.
function* scene(){
  yield '{"actors":['
  for(const [i,spec] of roster.entries()){
    if(i)yield ','
    yield JSON.stringify(capture(spec))
  }
  yield '],'
  yield JSON.stringify({fps,frames,images,checkFrames,tailoring,wardrobe,anatomy,looks}).slice(1)
}
await pipeline(scene(),createGzip({level:2}),createWriteStream(file))
