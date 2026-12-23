import * as T from 'three'
import {buildWallRotor} from './windows/wall-rotor.js'
import {beaconDrive} from './windows/beacon-drive.js'
import {grain,steel,Batch,sweep,circle,pose} from './windows/cabin-model.js'

const origin=new T.Matrix4()
const whiteSteel=0xa7aeb4
const wallFront=.33
export const beaconSeat={x:7.424,y:4.012,z:.391,d:.516}

function fastener(batch,frame,x,y,z,angle){
  const base=pose(frame,x,y,z,angle)
  sweep(batch,base,circle(20),[[.022,.004,.14],[.029,.004,.17],[.036,.002,.53],[.04,-.003,.17]],0x36353c,true)
  sweep(batch,base,circle(20),[[.011,.010,.29],[.017,.010,.8],[.024,.009,1],[.027,.004,.62],[.027,0,.2]],whiteSteel,true)
  sweep(batch,base,circle(6),[[.010,.011,.13],[.013,.011,.4],[.013,.009]],0x1d2029,true)
}

function wallSeat(batch,x,y,side){
  // Fan the two locating screws out along the head and jamb. The diagonal
  // edge stops short of the original trim and its inner molded return.
  const face=pose(origin,x,y,wallFront)
  const outline=new T.Path()
  // Follow the existing outer chrome in the corner instead of bridging the
  // bend with a straight diagonal. Leave a reveal between chassis and trim.
  outline.moveTo(-.591,.319)
  outline.quadraticCurveTo(-.664,.319,-.664,.248)
  outline.lineTo(-.664,.125)
  outline.quadraticCurveTo(-.664,.061,-.575,.026)
  outline.bezierCurveTo(-.238,-.147,.036,-.398,.194,-.635)
  outline.quadraticCurveTo(.215,-.685,.261,-.685)
  outline.lineTo(.29,-.685)
  outline.quadraticCurveTo(.336,-.685,.336,-.619)
  outline.lineTo(.336,.224)
  outline.quadraticCurveTo(.336,.319,.237,.319)
  const contour=outline.getPoints(14).map(p=>new T.Vector2(p.x*side,p.y))
  if(side<0)contour.reverse()
  sweep(batch,face,contour,[[.008,.015,.18],[.019,.014,.45],[.025,.004,.15],[.027,-.005,.07]],0x14141a,true)
  sweep(batch,face,contour,[[0,.047,.88],[.004,.046,.91],[.013,.034,.76],[.014,.019,.36],[.017,.011,.25]],0x727784,true)
  sweep(batch,face,contour,[[-.004,.0474,.43],[0,.0476,.25],[.003,.0464,.85],[.005,.045,.74]],whiteSteel)
  sweep(batch,face,circle(72),[[.225,.061,.15],[.255,.06,.6],[.266,.059,.28],[.277,.048,.16]],0x191922,true)
  for(const [a,b] of [[-.548,.202],[.253,-.529]])fastener(batch,face,a*side,b,.048,a*3+side)
}
// Small in-camera halation confined to a single quad in front of each ruby
// cover. All throw on the bridge itself comes from the actual spinning fan.
function lensFlare(scene,x,y,z,scale) {
  const heat={value:0}
  const turn={value:new T.Vector2()}
  const mat=new T.ShaderMaterial({
    uniforms:{heat,turn},
    transparent:true,depthWrite:false,depthTest:true,toneMapped:false,blending:T.AdditiveBlending,
    vertexShader:`
      varying vec2 vPos;
      void main() {
        vPos=uv-.5;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 vPos;
      uniform vec2 turn;
      uniform float heat;
      void main(){
        float r=length(vPos);
        float lens=exp(-r*r*255.)*.27+exp(-r*10.6)*.52;
        float mist=exp(-r*r*21.)*.13;
        float leading=smoothstep(-.01,.036,dot(vPos,turn));
        float a=(lens+.9*mist)*(.78+.47*leading)*(1.-smoothstep(.36,.50,r));
        gl_FragColor=vec4(vec3(.98,.105,.026)+vec3(.02,.24,.135)*lens,heat*a);
      }`
  })
  const mesh=new T.Mesh(new T.PlaneGeometry(1.78,1.78),mat)
  mesh.name='Lens halation'
  mesh.renderOrder=10
  mesh.frustumCulled=false
  scene.add(mesh)
  return (sin,cos,drive)=>{
    const centerX=x+.094*scale*sin
    const centerY=y+.094*scale*cos
    const centerZ=z+.39*scale
    const plane=z+.65*scale
    const project=(18-plane)/(18-centerZ)
    mesh.position.set(centerX*project,centerY*project,plane)
    turn.value.set(sin,cos)
    heat.value=drive*.8
    mesh.visible=heat.value>.0005
  }
}

// The mounting plate catches a glancing red stripe from the mirror.
function mountFinish(bulbs,axes) {
  return shader=>{
    steel(shader)
    shader.uniforms.uBulbs={value:bulbs}
    shader.uniforms.uAxes={value:axes}
    shader.fragmentShader='uniform vec4 uBulbs[2];uniform vec3 uAxes[2];\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 fixedPoint=vec3(-vViewPosition.xy,18.-vViewPosition.z);
      vec3 view=normalize(vViewPosition);
      for(int i=0;i<2;i++){
        vec3 path=fixedPoint-uBulbs[i].xyz;
        vec3 axis=uAxes[i].xyz;
        vec2 lateral=normalize(vec2(axis.y,-axis.x));
        float dist=dot(path,axis);
        float along=clamp(dist/.3,0.,1.);
        float u=dot(lateral,path.xy)/(.088+.136*max(dist,0.));
        float energy=exp(-.51*u*u)*along*exp(-1.72*length(path));
        float edge=1.-max(normal.z,0.);
        float sheen=pow(max(dot(normal,normalize(view-normalize(path))),0.),17.);
        float scatter=.046*exp(-4.6*dot(path,path));
        outgoingLight+=uBulbs[i].w*vec3(1.,.008,.002)*(scatter+energy*(.14+.095*edge+.48*sheen));
      }
      #include <opaque_fragment>
    `)
  }
}

export function bridgeBeacons(parent,quality) {
  const bulbs=[], axes=[]
  const batch=new Batch('Corner hardware',{roughness:.366,metalness:.48,bumpMap:grain(),bumpScale:.0024},mountFinish(bulbs,axes))
  const {y,z,d}=beaconSeat
  const lamps=[-1,1].map((side,i)=>{
    const x=side*beaconSeat.x
    wallSeat(batch,x,y,side)
    const rotor=buildWallRotor({x,y,w:d,h:d},i,quality)
    rotor.group.position.z=z
    const beam=new T.SpotLight(0xff180a,0,7,.78,.85,1.6)
    beam.name=(i?'Starboard':'Port')+' reflector'
    parent.add(rotor.group,beam,beam.target)
    const bulb=bulbs[i]=new T.Vector4()
    const axis=axes[i]=new T.Vector3()
    const glare=lensFlare(parent,x,y,z,d)
    let motor=beaconDrive(i)
    return {
      reset(){ motor=beaconDrive(i) },
      update(power){
        const sample=motor(power)
        // Start the two mirrors out of sync, swinging in opposite
        // directions. The motors retain their actual angles on stand-down.
        const phase=(i?-1.998:1.647)-side*sample.phase
        const {drive}=sample
        const sin=Math.sin(phase),cos=Math.cos(phase)
        rotor.update(phase,drive)
        glare(sin,cos,drive)
        axis.set(sin,cos,-.16).normalize()
        beam.position.set(x+.14*sin*d,y+.14*cos*d,z+.51*d)
        beam.target.position.copy(beam.position).add(axis)
        beam.intensity=drive*.36
        bulb.set(beam.position.x,beam.position.y,beam.position.z,drive)
        return sample.moving
      },
    }
  })
  batch.addTo(parent)
  return {
    bulbs,axes,
    moving:false,
    update(power){
      this.moving=false
      for(const lamp of lamps) if(lamp.update(power)) this.moving=true
    },
    reset(){
      this.moving=false
      for(const lamp of lamps)lamp.reset()
    },
  }
}
