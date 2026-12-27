// Sample the same truck and cargo transforms the dock renders. A mesh in
// the linked Blender study uses the same local origin as an instance.
import {mkdir,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {Matrix4,Quaternion,Vector3} from 'three'
import {createSpillKit} from '../../client/space/hangar/spill-kit.js'
import {skidAt} from '../../client/space/hangar/spill-dynamics.js'
import {incidentRun} from '../../client/space/hangar/traffic-order.js'

const out=process.argv[2]
if(!out)throw new Error('Expected an output directory')
await mkdir(out,{recursive:true})
const {root,update,dispose}=createSpillKit()
const tracks={},matrix=new Matrix4(),p=new Vector3(),q=new Quaternion(),s=new Vector3()
const route={start:0,spills:[{when:0,period:180}]}
const travel=[],beacon=[]
// The study uses a straight 6 m/s service lane. Its motion lives on an
// independent parent so artists can also inspect a stationary mechanism.
// Frame 64 is impact. Include 2.625 seconds of signed wheel travel first.
for(let f=-63;f<=744;f++){
  const t=f/24,x=incidentRun(route,t,6),{yaw,z}=skidAt(t,{})
  travel.push([f+64,x,-z,0,Math.cos(yaw*.5),0,0,Math.sin(yaw*.5),1,1,1].map(n=>Math.round(n*1e6)/1e6))
  update(t,x)
  root.updateMatrixWorld(true)
  root.traverse(node=>{
    if(!node.isMesh||node.name==='Apron shadows')return
    if(node.name==='Alarm')beacon.push([f+64,node.material.emissiveIntensity])
    const count=node.isInstancedMesh?node.count:1
    for(let i=0;i<count;i++){
      const samples=tracks[node.name+'.'+i]??=[]
      if(node.isInstancedMesh)node.getMatrixAt(i,matrix).premultiply(node.matrixWorld)
      else matrix.copy(node.matrixWorld)
      matrix.decompose(p,q,s)
      // +Y up in game, +Z up in Blender.
      const key=node.visible?[f+64,p.x,-p.z,p.y,q.w,q.x,-q.z,q.y,s.x,s.z,s.y]:
        [f+64,0,0,0,1,0,0,0,0,0,0]
      samples.push(key.map(n=>Math.round(n*100000)/100000))
    }
  })
}
dispose()
// Keep the first and last keys of every static interval. Changing
// physics or a timing cue needs no hand-maintained hold list.
const equal=(a,b)=>a.every((v,i)=>!i||v===b[i])
const compact=keys=>keys.filter((k,i)=>!i||i===keys.length-1||!equal(k,keys[i-1])||!equal(k,keys[i+1]))
for(const [name,keys] of Object.entries(tracks))tracks[name]=compact(keys)
await writeFile(join(out,'pose.json'),JSON.stringify(tracks))
await writeFile(join(out,'road.json'),JSON.stringify({travel:compact(travel),beacon:compact(beacon)}))
