import { radarView } from '../main-screen.js'
import * as T from 'three'
import {impactBearing} from '../damage-zones.js'
import {viewYaw} from './flight.js'

const {smoothstep:s,clamp}=T.MathUtils
const bell=(t,x,w)=>Math.exp(-(((t-x)/w)**2))

// Cue IDs also select the motion of the optical exposure in the shader.
const HIT=0,UP=1,DOWN=2,POWER=3,WEAK=4
export function shieldCue(game,time,reduced=false,yaw) {
  if (!game || reduced) return null
  // An explicit bearing belongs to a physical window. Its shimmer sits
  // behind the projector, even if a chart or call covers part of the glass.
  if (yaw===undefined) {
    if (game.hail?.onScreen || radarView(game.view)) return null
    yaw=viewYaw(game)
  }
  const p=game.player
  const changed=p.shieldChangedAt??-Infinity
  const event=game.events.findLast(e=>e.type==='impact' && e.to.id===(p.id??'player') && e.time<=time)
  const charge=clamp(p.shields/100,0,1)
  const system=p.systems.shields
  const power=clamp(system.power*system.health/10000,0,1)
  let kind,age,energy,x=0,y=1,heat=0
  if (event?.absorbed>0 && event.time>=changed && time-event.time<1.43) {
    kind=HIT
    age=time-event.time
    x=clamp(Math.sin((impactBearing(event)-yaw)*Math.PI/180),-.95,.95)
    const force=.58+.42*s(event.absorbed,0,14)
    energy=force*(.30+.70*s(age,0,.083))*(1-s(age,.31,1.43))
    heat=bell(age,.14,.125)
  } else if (time>=changed && time-changed<(p.shieldsUp?1.68:1.31) && !(event?.time>changed)) {
    age=time-changed
    if (p.shieldsUp) {
      kind=UP
      energy=s(age,0,.27)*(1-s(age,.81,1.68))
      y=clamp(age*2.46-1,-1,1)
    } else {
      kind=DOWN
      energy=s(age,0,.17)*(1-s(age,.35,1.31))
      y=clamp(1-age*2.45,-1,1)
    }
  } else if (p.shieldsUp && charge>0 && (power<.75 || charge<=.30)) {
    // Distinct warning trains, separated by quiet stretches of clear space.
    const a=(time-(p.shieldStrainAt??0))%5.8
    if (a<0 || a>3.02) return null
    age=a
    if (charge>.30) {
      kind=POWER
      energy=(.10+.76*bell(a,.28,.155)+.44*bell(a,.62,.093)+.57*bell(a,1.14,.196)
        +.79*bell(a,1.74,.133)+.56*bell(a,2.36,.245)+.29*bell(a,2.74,.079))*
        (1-power)*1.27*s(a,0,.2)*(1-s(a,2.61,3))
      x=.78*Math.sin(a*4.1)
    } else {
      kind=WEAK
      energy=(.12+.36*bell(a,.28,.16)+.52*bell(a,.83,.23)+.80*bell(a,1.29,.135)
        +.63*bell(a,1.78,.19)+.86*bell(a,2.35,.195)+.35*bell(a,2.69,.098))*
        s(a,0,.17)*(1-s(a,2.55,3.02))
      x=.8*Math.cos(a*3.89)
      y=1-2*s(a,1.6,2.9)
    }
  } else return null
  if (energy<.001) return null
  const tint=new T.Color(0xff5728).lerp(new T.Color(0xffc451),s(charge,.04,.27))
    .lerp(new T.Color(0x83f58c),s(charge,.27,.64))
  if (kind===DOWN) tint.lerp(new T.Color(0xffc365),s(age,.08,.55))
  return {kind,age,charge,power,energy,heat,x,y,tint,bounce:energy*(kind===HIT?.79:1)}
}

function lattice() {
  const bytes=new Uint8Array(128*128*4)
  let seed=7227
  for (let i=0;i<bytes.length;i++) {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    bytes[i]=seed>>>24
  }
  const texture=new T.DataTexture(bytes,128,128)
  texture.wrapS=texture.wrapT=T.RepeatWrapping
  texture.generateMipmaps=true
  texture.minFilter=T.LinearMipmapLinearFilter
  texture.magFilter=T.LinearFilter
  texture.needsUpdate=true
  return texture
}


const vertexShader=`
  varying vec2 st;
  void main() {
    st=uv;
    gl_Position=vec4(position.xy,.994,1.);
  }
`
const optical=`
  uniform sampler2D lattice;
  uniform float age,clock,charge,power,energy,heat,side,framed;
  uniform int kind;
  varying vec2 st;
  vec4 field(vec2 p){
    vec2 f=fract(p);
    return texture2D(lattice,(floor(p)+f*f*(3.-2.*f)+.5)/128.)-.5;
  }
  float spot(float x){return exp2(-x*x);}
  void main(){
    vec2 p=(st-.5)*2.-vec2(0.,.08*framed);
    vec2 uv=p*vec2(1.44,.97)*(1.+.10*dot(p,p));
    uv.y+=.1*p.x*p.x;
    float t=clock+age*.20;
    vec4 base=field(uv*1.12+vec2(-.31,.34)*t);
    vec4 soft=field(uv*2.39+base.zw*.59+vec2(.36,-.48)*t);
    vec4 grain=field(uv*5.15+soft.zw*.82+vec2(-.59,.65)*t);
    vec4 mote=field(uv*9.3+grain.xy*.84+vec2(-.84,-.46)*t);
    float density=.44*base.y+.36*soft.x+.26*grain.z+.105*mote.w;
    float throb=.55*base.x+.39*soft.y+.21*grain.w;
    float d=smoothstep(-.23,.30,density);
    float top=smoothstep(-.42,1.12,p.y+.37*throb);
    float rim=smoothstep(.08,1.19,.56*p.x*p.x+1.17*p.y*p.y+.16*base.z);
    float flicker=.5+.5*sin(6.2*t+4.3*soft.x+3.5*p.x);
    float flame=smoothstep(-.18,.27,.38*base.x+.29*soft.w+.47*grain.y+.19*mote.x);
    // Mottled light. Out-of-focus pools of light move past one another.
    float islands=.31*soft.z+.50*grain.x+.26*mote.w+.11*base.y;
    float cells=smoothstep(-.12,.25,islands);
    float reflection=smoothstep(.13,.47,islands+.29*grain.y);
    float coverage=.027+.30*cells+.157*flame+.041*d+.036*rim;
    float peak=.78*reflection+.17*flame+.10*smoothstep(.24,.42,islands);
    float amber=clamp(.17+.63*soft.x+.62*grain.z+.23*top,0.,.91);
    float angle=.135*p.y-.12*p.x;
    vec3 bright=vec3(.56,1.,.69);
    float gate=1.;
    float leading=0.;
    vec2 ray=p-vec2(side,.05);
    float impact=heat*exp2(-dot(ray*vec2(1.45,1.),ray*vec2(1.45,1.))*3.8);
    if(kind==0){
      float wait=.177*(1.-side*p.x)-angle+.17*throb;
      float lag=age-wait;
      gate=.17+.83*smoothstep(-.14,.09,lag);
      leading=spot(lag/.18)*.38;
    }else if(kind==1 || kind==2){
      float rise=kind==1?1.:-1.;
      float pass=p.y*rise+1.11-age*(kind==1?2.58:2.75)+.20*base.z+.09*soft.x;
      leading=spot(pass/.29)*.66;
      gate=kind==1?1.-smoothstep(-.03,.48,pass):smoothstep(-.43,.05,pass);
      if(kind==2) amber=mix(amber,1.,.36+.56*smoothstep(.09,.79,age));
    }else{
      float sag=sin(3.6*age+1.57*p.x+1.12*p.y+4.*throb);
      float broken=smoothstep(-.29,.34,.42*sag+.71*soft.z+.48*grain.z);
      gate=.075+1.08*broken;
      leading=.38*spot((sag-.26*d)/.33);
      amber=mix(amber,1.,.22*(1.-power));
    }
    vec3 green=mix(vec3(.315,.96,.415),vec3(.97,.87,.26),amber);
    float strength=charge+.09*throb;
    vec3 weak=mix(vec3(1.,.34,.13),vec3(1.,.75,.24),smoothstep(.015,.22,strength));
    vec3 color=mix(weak,green,smoothstep(.22,.64,strength));
    if(kind==2)color=mix(color,vec3(.94,.7,.32),smoothstep(.05,.77,age)*.63);
    float sparkle=peak*(.57+.69*flicker);
    float amount=coverage*(.81+.23*flicker)+sparkle*.44+leading*(.18+.36*d);
    float intensity=energy*(amount*gate+.68*impact);
    color=mix(color,bright,clamp((sparkle*.70+leading*.27)*smoothstep(.17,.50,charge),0.,.63));
    color=mix(color,vec3(1.,1.,.79),.59*impact);
    float emulsion=field(st*vec2(214.,122.)+floor(clock*15.)*vec2(17.,-23.)).r;
    float alpha=.655*(1.-exp(-1.46*intensity))*(1.+.15*emulsion);
    gl_FragColor=vec4(color*alpha,alpha);
  }
`

const diffusion=`
  uniform sampler2D exposure;
  uniform vec3 crop;
  varying vec2 st;
  void main(){
    vec2 uv=crop.xy+st*crop.z;
    vec4 light=textureLod(exposure,uv,0.)*.43+
      textureLod(exposure,uv,1.46)*.39+
      textureLod(exposure,uv,2.74)*.18;
    gl_FragColor=vec4(light.rgb/max(light.a,.001),light.a);
  }
`

export function createShield() {
  const uniforms={lattice:{value:lattice()}}
  for(const key of ['age','side','clock','charge','power','energy','heat','kind','framed'])uniforms[key]={value:0}
  // Preserve the soft, optically diffused texture at 720p, HD and 4K.
  const source=new T.WebGLRenderTarget(320,180,{depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
  const film=new T.Scene()
  const camera=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const quad=new T.PlaneGeometry(2,2)
  const first=new T.Mesh(quad,new T.ShaderMaterial({uniforms,vertexShader,fragmentShader:optical,depthTest:false,depthWrite:false}))
  first.frustumCulled=false
  film.add(first)
  const crop=new T.Vector3(0,0,1)
  const mesh=new T.Mesh(quad,new T.ShaderMaterial({
    uniforms:{exposure:{value:source.texture},crop:{value:crop}},transparent:true,depthWrite:false,
    vertexShader,fragmentShader:diffusion
  }))
  mesh.frustumCulled=false
  mesh.renderOrder=-2
  mesh.visible=false
  function prepare(renderer) {
    const target=renderer.getRenderTarget()
    renderer.setRenderTarget(source)
    renderer.compile(film,camera)
    renderer.setRenderTarget(target)
    renderer.compile(mesh,camera)
  }
  function update(renderer,cue,time,frame,window) {
    mesh.visible=!!cue
    if(!mesh.visible)return
    if (window) crop.set(window.left,1-window.top-window.ratio,window.ratio)
    else crop.set(0,0,1)
    for(const key of ['age','charge','power','energy','heat','kind'])uniforms[key].value=cue[key]
    uniforms.side.value=cue.x
    uniforms.framed.value=Number(frame)
    uniforms.clock.value=time
    const target=renderer.getRenderTarget()
    renderer.setRenderTarget(source)
    renderer.render(film,camera)
    renderer.setRenderTarget(target)
  }
  return {mesh,update,prepare}
}
