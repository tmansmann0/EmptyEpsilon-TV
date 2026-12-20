import * as T from 'three'

// Four independent fields in one 3D sample. All bays on an output share
// the same small, tileable volume. The simulation clock moves through it.
export function densityNoise(){
  const n=48,bytes=new Uint8Array(n*n*n*4)
  let seed=296107
  for(let i=0;i<bytes.length;i++) {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    bytes[i]=seed>>>24
  }
  const tex=new T.Data3DTexture(bytes,n,n,n)
  tex.minFilter=tex.magFilter=T.LinearFilter
  tex.wrapS=tex.wrapT=tex.wrapR=T.RepeatWrapping
  tex.needsUpdate=true
  return tex
}

// Start behind the severed conductors and billow out over the lip.
// The actual cables and swinging hatch occlude the roots of the flames.
function volume(){
  const geometry=new T.BoxGeometry(1,1,1,1,4,1)
  const p=geometry.attributes.position
  const profile=[[-.11,.278],[.246,.278],[.316,.472],[.54,.63],[.89,.71]]
  for(let i=0;i<p.count;i++){
    const [y,z]=profile[Math.round((p.getY(i)+.5)*4)]
    p.setY(i,y)
    p.setZ(i,p.getZ(i)>0?z:.012)
  }
  return geometry
}

const vertexShader=`
  uniform float bayScale;
  out vec2 cell;
  void main(){
    cell=position.xy;
    // Anchor the bends in panel space even as the plume subsides.
    if(cell.y>0. && cell.y<.8)cell.y*=bayScale;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(cell,position.z,1.);
  }
`

const fragmentShader=`
  precision highp sampler3D;
  uniform sampler3D flow;
  uniform float t,steam,fire,alarm,seed;
  in vec2 cell;
  out vec4 pixel;

  vec4 noise(vec3 p){
    vec3 st=floor(p)+smoothstep(0.,1.,fract(p));
    return 2.*texture(flow,(st+seed+.5)/48.)-1.;
  }

  // Ellipsoidal fuel pockets. Each jet starts at a different wire, with
  // a rounded underside, then narrows as the rising gas runs out of fuel.
  float jet(vec2 q,float h,vec2 root,float r,float reach){
    vec3 d=vec3((q-root)/r,min(0.,h)*23.);
    return 1.-length(d)-max(0.,h)/reach;
  }

  void main(){
    float x=cell.x, y=cell.y;
    float rise=max(0.,y);
    float envelope=(1.-smoothstep(.73,.884,y))*(1.-smoothstep(.35,.49,abs(x)))
        *smoothstep(-.106,-.058,y);
    if(envelope<.001||abs(x)>.28+.75*rise)discard;
    float phase=t*3.1+seed;
    float lean=sin(seed+1.12);
    float sway=.129*sin(phase-y*12.)+.126*lean;
    float reach=(.345+.201*fire)*(.98+.09*cos(phase*1.74)+.08*lean);
    float h=y/reach;
    float width=.031+.226*rise;
    // The large eddies move whole columns of gas. Advect the fine
    // folds through this domain once per ray so they stay coherent
    // through the volume instead of blurring together across slices.
    vec3 draft=vec3(x*5.6,y*4.4-.84*t,.28*t+seed);
    vec4 billow=noise(draft);
    vec4 steamCurl=noise(draft*2.23+1.8*billow.zxy);
    float steamLine=rise*(.15*lean+.115*billow.x+.071*steamCurl.z);
    float spray=steam*smoothstep(-.01,.113,y)*(1.-smoothstep(.35,.85,y+.19*billow.w+.11*steamCurl.y));
    float ignition=fire*(1.-smoothstep(.95,1.34,h));
    if(ignition+spray<.001)discard;
    vec3 axis=vec3(x*9.,y*5.9-t*3.55,.71*t);
    vec4 swirl=noise(axis+vec3(seed,0.,0.));
    vec4 fold=noise(axis*2.13+.98*swirl.yzw);
    vec4 strand=noise(axis*4.16+1.03*fold.zyw+swirl.xwy*1.31);
    float bend=(.35*swirl.x+.18*fold.y+.066*strand.y)*(.028+.46*rise);
    float sheet=.27*swirl.z+.23*fold.x+.17*strand.z;
    vec3 light=vec3(0.);
    float transmittance=1.;
    float stepSize=1./float(STEPS);
    // March the orthographic rays front to back. Changes in the cross
    // section with altitude keep the fine detail around the wire ends.
    for(int i=0;i<STEPS;i++){
      float z=(.5-(float(i)+.5)*stepSize)*(.223+.52*rise);
      vec3 p=vec3(x,y,z);
      float mist=0.;
      vec3 smoke=vec3(0.);
      if(spray>.001){
        vec3 advect=p*vec3(10.,8.,6.)+billow.zxy*1.4+vec3(-.18*t,-1.54*t,seed);
        vec4 roll=noise(advect);
        vec4 curl=noise(advect*1.91+roll.yzx*.98+steamCurl.zyx);
        vec2 eddy=vec2(x-steamLine,z*.71)+(roll.xy+.49*curl.yw)*(.019+.143*rise);
        float d=dot(eddy,eddy)/(width*width);
        float cloud=clamp(.61+.91*roll.w+.58*curl.x+.62*steamCurl.y,0.,1.63);
        mist=spray*exp(-1.42*d)*cloud;
        smoke=mix(vec3(.61,.7,.83),vec3(.65,.37,.31),alarm*.72);
        smoke*=.84+.29*roll.z+.16*curl.z;
        smoke+=fire*vec3(.54,.13,.016)*(1.-smoothstep(.09,.47,y));
      }

      float burn=0.;
      vec3 hot=vec3(0.);
      if(ignition>.001){
        vec3 current=p*vec3(14.,7.,9.)+vec3(seed,-t*4.14,0.);
        vec4 whorl=noise(current+swirl.xyz*.83);
        vec4 braid=noise(current*2.42+whorl.zxy*.87+fold.xyz*.87+vec3(t,-.84*t,0.));
        vec2 q=p.xz+(.019+.114*rise)*(whorl.xy+.41*braid.zw)
            -vec2(sway*rise+bend,.032*rise);
        float a=jet(q,h+.034,vec2(-.059-.129*rise,-.023),.066,.69+.179*lean);
        float b=jet(q,h-.049,vec2(.071+.101*rise,.021),.068,.67-.162*lean);
        float c=jet(q,h,vec2(.023*lean+.039*fold.z,-.009),.071,.99);
        float fuel=max(max(a,b),c)+.27*whorl.w+.2*braid.x+sheet;
        float temp=clamp(fuel+.16*whorl.z-.17*rise,0.,1.);
        burn=ignition*(.88*smoothstep(.003,.23,fuel)+.12*smoothstep(-.48,.12,fuel));
        hot=mix(vec3(1.,.14,.008),vec3(1.,.655+.076*lean,.048),smoothstep(.046,.61,temp));
        hot=mix(hot,vec3(1.,.97,.64),smoothstep(.55,.92,temp));
      }
      // Fire emits through the cooler, translucent filaments ahead of it.
      // Steam scatters light and obscures what's behind it.
      float extinction=(2.44*mist+3.52*burn)*stepSize;
      light+=transmittance*stepSize*(smoke*2.44*mist+hot*5.87*burn);
      transmittance*=exp(-extinction);
      if(transmittance<.018)break;
    }
    if(transmittance>.998)discard;
    pixel=vec4(light,1.-transmittance)*envelope;
  }
`

export function buildPlume(texture,low,index) {
  const uniforms={flow:{value:texture},seed:{value:5.17*index}}
  for(const name of ['t','fire','steam','alarm','bayScale'])uniforms[name]={value:0}
  const material=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,
    glslVersion:T.GLSL3,defines:{STEPS:low?7:14},transparent:true,depthWrite:false,
    premultipliedAlpha:true})
  const box=new T.Mesh(volume(),material)
  box.renderOrder=8
  box.visible=false
  // A shared density volume is intentionally outside material texture slots.
  box.userData.density=texture
  function update(x,y,w,h,time,steam,fire,alarm,depth=1) {
    box.visible=steam+fire>.005
    if(!box.visible)return
    box.scale.set(w,h,depth)
    box.position.set(x,y,.14)
    uniforms.bayScale.value=depth/h
    uniforms.t.value=time
    uniforms.steam.value=steam
    uniforms.fire.value=fire
    uniforms.alarm.value=alarm
  }
  return {box,update}
}
