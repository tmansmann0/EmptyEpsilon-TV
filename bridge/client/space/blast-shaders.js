// Both renderers use the same view-space trajectories and field samples.
// Only the type declarations, texture bindings and output conventions differ.
const glsl={f:'float',v2:'vec2',v3:'vec3',v4:'vec4',sample:'texture2D(field,',bias:'.5'}
const wgsl={f:'var',v2:'var',v3:'var',v4:'var',sample:'textureSample(field,filtering,',bias:'vec4(.5)'}

function expand(kind,plasma,gpu) {
  const {f,v2,v3}=gpu?wgsl:glsl
  // Two torn sheets race away from the core in slightly different planes.
  if (kind==='wave') return `
    ${f} b=position.y;
    ${f} t=max(0.,age-.085*b);
    ${f} r=(1.-exp2(-6.5*t))*(2.01-.43*b)*spread;
    ${f} arc=p.x*6.283185;
    mark=vec4(b,t,position.xz);
    ${v3} at=vec3(position.x,.08*sin(arc*3.+shift*7.)+.06*sin(arc*5.+.21),position.z);
    at.y+=b*(.54*at.z-.36*at.x);
    at*=r*(1.+p.y*.21+.023*sin(arc*6.));
  `
  const start=`
    mark=seed;
    ${f} twist=shift*seed.y*13.;
    ${v2} xz=${gpu?'mat2x2f':'mat2'}(cos(twist),sin(twist),-sin(twist),cos(twist))*position.xz;
    ${v3} bearing=vec3(xz.x,position.y,xz.y);
    ${v3} heading=${gpu?'basis':'mat3(modelViewMatrix)'}*bearing;
    ${f} unit=length(heading);
    ${v3} dir=heading/unit;
    ${v3} at=modelViewMatrix[3].xyz;
    ${f} push=fract(seed.x);
    ${f} delay=.032+.135*seed.w*seed.w;
    ${f} flight=(1.-exp2(-3.*max(0.,age-delay)))*(1.7+2.6*push);
  `
  if (kind==='body') return start+`
    ${f} t=age-select(.085*seed.w*push,delay,seed.x>=1.);
    flow=vec4(dir.xy,t,smoothstep(0.,.035,t)*(1.-smoothstep(.48+.2*seed.y,1.,age)));
    if(seed.x>=1.) { flow.w*=.74*(1.-smoothstep(.15,.53,t)); }
    // Project along the heading so the lobe remains stable when an orbit
    // takes the camera directly across its axis.
    ${gpu?'var offset:vec2f':'vec2 offset'};
    if(seed.x<1.) {
      ${f} burst=(1.-exp2(-19.*max(0.,t)))*.84+.49*max(t,0.);
      ${f} size=(.62+.30*seed.z-.39*push)*burst;
      ${f} center=push*(burst+.27*t);
      ${plasma?'size*=.80; center*=.89;':''}
      at+=heading*center*spread;
      offset=(p*(1.-.32*push)+dir.xy*dot(dir.xy,p)*1.23*push)*size;
    }else{
      // Longer-lived, charring wakes behind a few heavy fragments.
      ${f} tail=min(.55*flight,.26+.39*seed.z);
      at+=heading*(flight-tail*.79)*spread;
      offset=p*min(.23*flight,.047+.08*seed.y)+dir.xy*dot(dir.xy,p)*tail;
    }
    // A near plane passing through the debris should not fill the view.
    flow.w*=smoothstep(.12,1.22,-at.z/unit);
    at+=vec3(offset*unit*spread*step(.001,flow.w),0.);
  `
  return start+`
    if(seed.x<0.) {
      mark.z=smoothstep(.15,1.4,-at.z/unit);
      at+=vec3(vec2(1.6+shift*.47,1.37)*p*unit*step(.001,mark.z),0.);
    } else {
      ${f} side=length(dir.xy);
      ${v2} axis=select(dir.xy/side,vec2(1.,0.),side<.001);
      ${f} t=max(0.,age-delay);
      ${f} life=.46+.42*seed.z;
      ${f} trail=min(flight,(.26+seed.y*.57)*exp2(-2.8*t));
      ${f} width=.029+.052*seed.w;
      at+=heading*(flight-trail*(.81-.5*p.x))*spread;
      mark.z=smoothstep(.0,.04,t)*(1.-smoothstep(life*.36,life,t))*smoothstep(.08,.64,-at.z/unit);
      at+=vec3((vec2(-axis.y,axis.x)*p.y+axis*p.x*(1.-side))*width*unit*step(.001,mark.z),0.);
    }
  `
}

function illuminate(kind,plasma,gpu) {
  const {f,v2,v3,v4,sample,bias}=gpu?wgsl:glsl
  // WGSL requires screen derivatives in uniform control flow. Keep the
  // direct renderer's derivative confined to the small streak quads.
  const antialias=`${f} aa=.5*fwidth(p.y);`
  if (kind==='wave') return `
    ${f} b=mark.x;
    ${f} t=mark.y;
    ${v2} q=mark.zw+vec2(shift,b);
    ${v4} plume=${sample}q*.46+vec2(.08*t,.02*p.y))-${bias};
    ${v4} tear=${sample}q*1.75+vec2(.07*p.y,.23*t)+plume.zw*.14)-${bias};
    ${f} edge=p.y-.83*plume.r-.37*tear.r;
    ${f} strength=smoothstep(-.28,.31,plume.a+.54*tear.r+.35*plume.g);
    ${f} stream=exp2(-15.*abs(edge))+exp2(-22.*abs(edge+.38+.67*tear.g))*.47;
    ${f} fog=.53*exp2(-3.4*abs(edge+.15))*(.74+tear.g);
    ${v3} line=mix(vec3(.25,.92,1.26),vec3(.51,.46,1.37),b);
    ${v3} c=line*stream+vec3(.11,.37,1.)*fog;
    ${f} life=smoothstep(.01,.13,t)*(1.-smoothstep(.19,.88,t));
    return vec4(c,0.)*strength*level*life*(1.-smoothstep(.62,1.,abs(p.y)));
  `
  if (kind==='light') return `
    ${v3} tint=${plasma?'vec3(.12,.48,1.)':'vec3(1.,.31,.055)'};
    ${gpu?'var c:vec3f':'vec3 c'};
    ${gpu?antialias:''}
    if(mark.x<0.){
      ${f} d=dot(p,p);
      ${f} fade=exp2(-5.3*age);
      ${f} pulse=exp2(-(18.+14.*shift)*age);
      ${f} haze=(.52*exp2(-6.*d)+.91*exp2(-28.*d))*fade;
      ${f} lens=exp2(-2.7*abs(p.x)-91.*abs(p.y))*smoothstep(.21,.83,shift);
      c=tint*haze+vec3(1.,.97,.91)*pulse*(1.6*exp2(-66.*d)+1.18*lens);
      c*=mark.z*(1.-smoothstep(.72,1.,d))*smoothstep(0.,.023,age)*(1.-smoothstep(.6,.92,age));
    }else{
      ${f} y=abs(p.y);
      ${f} d=p.x-.62;
      ${f} point=exp2(-91.*d*d-39.*y*y);
      ${f} glow=exp2(-29.*d*d-8.*y*y);
      ${f} streak=smoothstep(-1.,.67,p.x)*(1.-smoothstep(.61,.77,p.x));
      ${f} w=.055+.079*mark.w;
      ${gpu?'':antialias}
      ${f} core=1.-smoothstep(.0,w+aa,y);
      ${plasma?'if(mark.x>=1. || mark.y>.89) { tint=vec3(1.,.43,.12); }':''}
      c=tint*streak*(1.12*core+.27*exp2(-6.*y))+(tint+vec3(.84,.72,.65))*point+tint*.37*glow;
      c*=mark.z;
    }
    return vec4(c*level,0.);
  `
  return `
    ${gpu?'var':'bool'} wake=mark.x>=1.;
    ${f} push=fract(mark.x);
    ${f} t=flow.z;
    ${v2} off=mark.yw+vec2(shift,-shift);
    ${v2} q=p-(flow.xy*.57+vec2(-.2,.14))*t;
    ${v4} wind=${sample}off+.24*q)-${bias};
    ${v4} billow=${sample}off.yx+.39*p+.18*wind.zw+vec2(.17,-.11)*t)-${bias};
    ${v4} grit=${sample}off+.97*q.yx+.16*billow.zw)-${bias};
    ${f} d=length(p);
    ${f} fringe=.57*wind.r+.44*billow.r+.16*grit.r;
    ${f} front=d+fringe;
    ${f} density=(1.-smoothstep(.43,.89,front))*(1.-smoothstep(.74,.997,d));
    ${f} radial=dot(p,flow.xy);
    ${f} back=push*(.32+.36*radial);
    ${f} heat=1.33-1.49*t-back-.56*d+.93*wind.r-.63*billow.g+.47*grit.r+.31*billow.r;
    if(wake) {
      heat=.64+.44*radial-1.61*t+billow.r+.54*grit.g-.74*wind.g;
    }
    ${plasma?`
    if(!wake) {
      ${f} shock=abs(.55-front+.26*billow.g+.11*grit.g);
      ${f} arc=exp2(-22.*shock)+.13*exp2(-5.*shock);
      ${f} fuel=smoothstep(-.24,.37,heat);
      ${v3} c=vec3(.075,.23,.62)*max(0.,heat)+vec3(.27,.67,1.)*arc*(1.+wind.z);
      c+=vec3(.88,1.,1.)*smoothstep(.69,1.38,heat);
      return vec4(c,.22)*density*flow.w*level*fuel;
    }`:''}
    ${f} light=smoothstep(-.3,.59,billow.g+.68*grit.r+wind.z-.32*radial);
    ${v3} coal=mix(vec3(.054,.046,.046),vec3(.227,.213,.209),light);
    ${v3} fire=mix(coal,vec3(.70,.166,.026),smoothstep(.085,.45,heat));
    fire=mix(fire,vec3(1.18,.55,.09),smoothstep(.39,.74,heat));
    fire=mix(fire,vec3(1.18,1.03,.76),smoothstep(.73,1.17,heat));
    return vec4(fire,.89)*density*flow.w*level;
  `
}

const common=`
  uniform float age,spread,level,shift;
  varying vec2 p;
  varying vec4 mark;
  varying vec4 flow;
`
const programs=new Map()
export function glBlast(kind,plasma) {
  const key=kind+plasma
  if (!programs.has(key)) programs.set(key,{
    vertexShader:common+`
      #define select(a,b,c) ((c)?(b):(a))
      ${kind==='wave'?'':'attribute vec4 seed;'}
      void main(){
        p=uv;
        ${expand(kind,plasma,false)}
        gl_Position=projectionMatrix*${kind==='wave'?'modelViewMatrix*':''}vec4(at,1.);
      }`,
    // The direct view blends display values. The projector blends to an
    // offscreen sRGB target, so approximate linear light there with gamma 2.
    fragmentShader:common+`
      uniform bool linear;
      ${kind==='light'?'':'uniform sampler2D field;'}
      vec4 radiance(){
        ${illuminate(kind,plasma,false)}
      }
      void main(){
        vec4 c=radiance();
        gl_FragColor=linear ? vec4(c.rgb*c.rgb,c.a) : c;
      }`
  })
  return programs.get(key)
}

export function gpuBlast(kind,plasma) {
  return {
    vertex:`
      fn blastVertex(position:vec3f,p:vec2f,seed:vec4f,modelViewMatrix:mat4x4f,
        age:f32,spread:f32,shift:f32)->mat4x4f {
        var mark:vec4f;
        var flow:vec4f;
        ${kind==='wave'?'':'let basis=mat3x3f(modelViewMatrix[0].xyz,modelViewMatrix[1].xyz,modelViewMatrix[2].xyz);'}
        ${expand(kind,plasma,true)}
        ${kind==='wave'?'':`
        // Return the expanded position to Three in model space. Group
        // transforms have a uniform scale, so the inverse is a transpose
        // divided by its squared length.
        at=transpose(basis)*(at-modelViewMatrix[3].xyz)/dot(basis[0],basis[0]);`}
        return mat4x4f(vec4(at,1.),mark,flow,vec4(0.));
      }`,
    fragment:`
      fn blastColor(p:vec2f,mark:vec4f,flow:vec4f,age:f32,level:f32,shift:f32
        ${kind==='light'?'':',field:texture_2d<f32>,filtering:sampler'})->vec4f {
        ${illuminate(kind,plasma,true)}
      }`
  }
}
