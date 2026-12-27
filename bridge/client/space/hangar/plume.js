import * as T from 'three'
import {flameVolume} from './fire-volume.js'
import { GPU,volumeNoise } from '../volume-field.js'

// Slice the volume from the manifold toward the open side. The camera is
// always on the aisle side. The depth test lets the pipes, raised cowl,
// actors and extinguisher interrupt the cloud at their actual positions.
function volume() {
  const position=[],index=[]
  const count=9
  for(let i=0;i<count;i++) {
    const k=2*(i%count)/(count-1)-1
    const start=position.length/3
    let row=0
    for(const h of [0,.94,2.11,3.82,5.18,6.5]) {
      const r=.71+.205*h
      const lean=.052*h*h
      for(const side of [-1,1])position.push(
        lean+side*(1.59+.28*h),h,r*k+.081*h)
      const a=start+row*2
      if(row++)index.push(a-2,a-1,a+1,a-2,a+1,a)
    }
  }
  const g=new T.BufferGeometry()
  g.setIndex(index)
  g.setAttribute('position',new T.Float32BufferAttribute(position,3))
  return g
}

// The low frequency flow bends the plume, the faster folds break it into
// separate tongues. Fuel runs out with height. The extinguishing jet cools
// one side first, exposing the motor and leaving a rising cloud of vapour.
function combustion(gpu,surround) {
  const f=gpu?'let':'float',v=gpu?'let':'vec3',n=gpu?'let':'vec4'
  const field=gpu?'eddy(volume,filtering,':'eddy('
  return `
    ${f} h=p.y;
    ${f} power=thermal.x;
    ${f} water=thermal.w;
    ${f} reach=1.+1.12*spread;
    ${v} q=vec3(p.x*reach-.052*h*h,h,p.z-.081*h);
    ${v} stream=vec3(q.x-.048*h,h-1.84*clock,q.z);
    ${n} swell=${field}stream*vec3(1.04,.91,1.17)+vec3(.46*clock,0.,.271*clock));
    ${v} swirl=vec3(swell.z,swell.w,swell.x);
    ${n} roll=${field}stream*vec3(2.86,2.04,2.74)+swirl*1.66+vec3(0.,-.94*clock,.526*clock));
    ${n} fold=${field}stream*vec3(6.89,4.37,6.08)+swirl*2.78+roll.yzx*1.24);
    ${n} curl=${field}stream*vec3(13.71,9.3,12.56)+roll.zxy*2.31+fold.wyz*.93);
    ${n} fine=${field}stream*vec3(24.73,15.4,19.85)+fold.zwx*2.34+curl.xyz*1.27);
    ${surround?`
    ${f} spreadHeight=smoothstep(0.,1.3,h);
    ${f} seal=length(vec2(p.x/(.31+.68*h),p.z/(.118+.53*h)));
    ${f} contact=(1.-smoothstep(.51,1.,seal))*(1.-spreadHeight);
    ${f} foot=mix(1.-smoothstep(.73,1.,seal),1.,spreadHeight);
    `:''}
    ${f} edges=${surround?'foot*smoothstep(-.012,.044,h)':'smoothstep(.08,.44,h+.24*fold.z+.19*roll.y)'}*(1.-smoothstep(4.16,6.45,h))*
      (1.-smoothstep(1.17,1.53,abs(p.x-.052*h*h)-h*.28))*
      (1.-smoothstep(.73,1.,abs(q.z)/(.71+.205*h)));
    ${f} deflect=water*smoothstep(.05,1.8,h);
    ${f} dx=q.x-.097*h-.32*deflect-(.188+.337*h)*swell.z-.34*roll.w-.168*fold.y;
    ${f} dz=q.z-.087-.351*swell.y-.24*roll.z;
    ${f} broad=max(0.,abs(dx)-spread*2.42);
    ${f} depth=broad*broad+1.67*dz*dz;
    ${f} jet=1.-smoothstep(.14,1.72,abs(q.x+.52)+h*.17);
    ${f} ducts=abs(sin(5.17*dx+2.29*swell.y+1.98*roll.y));
    ${f} burn=sqrt(power)*1.31-.463*h-1.15*depth-.46*water*jet+${surround?'contact*1.41+':''}
      swell.x*.68+roll.z*.75+fold.y*.52+curl.w*.345+fine.x*.198+
      (ducts-.66)*(.49+.15*roll.w);
    ${f} edge=roll.x*.26+.32*fold.w+.16*curl.y;
    ${f} fire=power*smoothstep(-.029,.32,burn+.134*edge)*(.69-.25*water);
    ${f} temp=clamp(1.061*burn-.038*h+.35*edge+.067+.09*ducts,0.,1.);
    ${v} red=mix(vec3(.92,.115,.012),vec3(1.,.388,.022),smoothstep(.01,.35,temp));
    ${v} flame=mix(red,vec3(1.,.878,.227),smoothstep(.24,.831,temp));
    ${v} core=mix(flame,vec3(1.,.997,.859),smoothstep(.78,1.,temp));
    ${f} steam=max(thermal.z,water);
    ${f} plume=1.-depth/(.34+.395*h+.15*steam)+.97*swell.y+1.22*roll.x+1.49*edge+.293*curl.w;
    ${f} soot=max(thermal.y,steam)*smoothstep(-.12,1.24,plume)*smoothstep(.29,1.69,h);
    ${f} vapor=smoothstep(.05,.92,${surround?'steam*(.28+.72*jet)*(.49+.51*water)':'steam'});
    ${f} light=power*max(0.,1.-.296*h)*smoothstep(-.29,.47,burn+.24);
    ${v} coal=vec3(.074,.082,.101)+vec3(.128*roll.g+.16*edge+.024*h)+light*vec3(.924,.264,.044);
    ${v} cloud=mix(coal,vec3(.73,.794,.897)+vec3(.2*edge+.26*roll.x),vapor);
    ${f} ash=soot*mix(.497,.283,vapor)*(1.-fire);
    ${f} weight=ash+fire;
    ${v} color=(cloud*ash+core*fire)/max(.0001,weight);
    ${f} opacity=clamp(weight*edges${surround?'*.85':''},0.,1.);
  `
}

const gpuShaders=[]
function material(useGPU,surround) {
  const options={transparent:true,depthWrite:false,toneMapped:false}
  const values={thermal:new T.Vector4(),spread:0,clock:0}
  const uniforms={}
  for(const [k,v] of Object.entries(values))uniforms[k]=useGPU?GPU.TSL.uniform(v):{value:v}
  if(useGPU) {
    const {wgslFn,texture3D,sampler,positionGeometry}=GPU.TSL
    const mat=new GPU.MeshBasicNodeMaterial(options)
    const tex=texture3D(volumeNoise())
    const gpuShader=gpuShaders[+surround]??=wgslFn(`
      fn plumeLight(p:vec3f,thermal:vec4f,spread:f32,clock:f32,volume:texture_3d<f32>,filtering:sampler)->vec4f {
        ${combustion(true,surround)}
        return vec4(color*color,opacity);
      }
      fn eddy(volume:texture_3d<f32>,filtering:sampler,location:vec3f)->vec4f {
        let coord=floor(location)+smoothstep(vec3(0.),vec3(1.),fract(location))+vec3(.5);
        return textureSample(volume,filtering,coord/16.)-vec4(.5);
      }
    `)
    mat.colorNode=gpuShader({...uniforms,p:positionGeometry,volume:tex,filtering:sampler(tex)})
    return {mat,uniforms}
  }
  uniforms.volume={value:volumeNoise()}
  uniforms.linear={value:false}
  const mat=new T.ShaderMaterial({...options,uniforms,
    vertexShader:`
      varying vec3 p;
      void main(){
        p=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      precision highp sampler3D;
      uniform sampler3D volume;
      uniform vec4 thermal;
      uniform float spread,clock;
      uniform bool linear;
      varying vec3 p;
      vec4 eddy(vec3 location) {
        vec3 coord=floor(location)+smoothstep(0.,1.,fract(location))+.5;
        return texture(volume,coord/16.)-.5;
      }
      void main(){
        ${combustion(false,surround)}
        gl_FragColor=vec4(linear?color*color:color,opacity);
      }`,
  })
  mat.onBeforeRender=renderer=>{uniforms.linear.value=!!renderer.getRenderTarget()}
  return {mat,uniforms}
}

export function plume(group,gpu,surround=false) {
  const {mat,uniforms}=material(gpu,surround)
  if(surround){
    mat.side=T.DoubleSide
    mat.forceSinglePass=true
  }
  const fire=surround&&flameVolume()
  const mesh=new T.Mesh(fire?fire.geometry:volume(),mat)
  if(fire){
    mesh.frustumCulled=false
    mesh.onBeforeRender=(_renderer,_scene,camera)=>fire.face(mesh,camera)
  }
  mesh.name='Manifold fire and smoke'
  mesh.renderOrder=4
  group.add(mesh)
  return (x,z,time,blaze,spread,smoke,steam,jet)=>{
    const energy=Math.max(blaze,spread)
    mesh.visible=Math.max(energy,smoke,steam,jet)>.001
    if(!mesh.visible)return
    mesh.position.set(x,.548,z+.208)
    mesh.scale.x=1+1.12*spread
    uniforms.thermal.value.set(energy,smoke,steam,jet)
    uniforms.spread.value=spread
    uniforms.clock.value=time
  }
}
