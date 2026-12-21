import { T, clamp, ratio } from './mesh.js'
import model from './skandar-model.js'

// Both pairs track the caller. The upper eyes can break contact to follow
// an object while the lower eyes continue to address the bridge.
export function skandarPose(p,a){
  const {moodAnger:anger,moodResolve:resolve,moodFear:fear,moodConcern:concern,
    moodSurprise:surprise,moodGrief:grief,moodWary:wary,moodRelief:relief}=p
  const blink=clamp(p.blink), watch=1-blink
  const high=clamp(blink*1.22-.22)
  const rest=.23*surprise+.115*fear
  const jaw=clamp(p.jaw*(.92+.14*a.lips)*(1-.16*p.wide)+rest*(1-p.jaw))
  const lids=clamp(.55*p.squint+.18*resolve+.25*grief+.14*relief+.43*(a.brow-.5))
  const fan=.13*resolve+.63*anger+.78*surprise+.32*relief-.46*fear-.25*grief
  const turn=.31*wary+.14*concern+.10*p.browBias+.064*p.shift
  const fold=clamp(.5*grief+.23*concern+.45*fear)
  const smile=clamp(.73*p.smile+.13*relief)
  return {
    Open:jaw,Round:p.round*(1-.67*p.wide)+.23*surprise,Spread:.64*p.wide+.19*anger,
    Smile:smile,Frown:clamp(.73*p.frown+.17*concern+.23*anger+.13*resolve),
    Sneer:.32*p.browBias,Tongue:clamp(.35*p.teeth+.12*p.wide+.12*jaw),
    'Blink L':blink,'Blink R':blink,'Blink high L':high,'Blink high R':high,
    'Look X':p.gazeX*watch, 'Look Y':p.gazeY*watch,
    'Track X':watch*(clamp(.5+.38*p.gazeX+.35*wary-.14*concern)*2-1),
    'Track Y':watch*(.59*p.gazeY+.36*surprise-.36*grief+.26*wary),
    Widen:watch*clamp(.89*surprise+fear+.12*p.browRaise+.42*(a.eyeShape-.5)),
    Narrow:watch*lids,Glare:watch*(.86*anger+.39*resolve),
    Worry:watch*(.84*concern+.69*fear+.67*grief),Tilt:watch*.4*p.browBias,
    Dilate:watch*(.58*fear+.31*surprise-.27*anger+.12*concern),Lift:watch*p.browRaise*.52,
    'Ear fan L':fan+turn, 'Ear fan R':fan-turn,
    'Ear fold L':fold+.085*blink+.05*p.breath,'Ear fold R':fold+.085*blink+.05*p.breath
  }
}

function deform(buffer,keys,weights) {
  for (const [name,w] of Object.entries(weights)){
    if (!w) continue
    const d=keys[name]
    for(let j=0;j<d.length;j+=4) {
      const ix=3*d[j]
      buffer[ix]+=w*d[j+1]
      buffer[ix+1]+=w*d[j+2]
      buffer[ix+2]+=w*d[j+3]
    }
  }
}

function skandarMaterial(sheet,a) {
  const scar={brow:[67,121],cheek:[82,194],jaw:[46,236],nose:[8,221],double:[82,179]}[a.scar]
  const mat=new T.ShaderMaterial({
    side:T.DoubleSide,vertexColors:true,
    uniforms:{sheet:{value:sheet},age:{value:a.age},scar:{value:new T.Vector3(
      scar?scar[0]*a.scarSide:0,scar?.[1]||0,scar?a.scarSide:0)}},
    vertexShader:`
      attribute float textured;
      varying vec3 tint,view,smoothN;
      varying float originalY;
      varying vec2 source;
      varying float paint;
      void main(){
        smoothN=normalMatrix*normal;
        originalY=-position.y;
        view=(modelViewMatrix*vec4(position,1.)).xyz;
        paint=textured;
        source=uv;
        tint=color;
        gl_Position=projectionMatrix*vec4(view,1.);
      }`,
    fragmentShader:`
      uniform sampler2D sheet;
      uniform vec3 scar;
      uniform float age;
      varying vec3 tint,view,smoothN;
      varying float originalY;
      varying vec2 source;
      varying float paint;
      float freckles(vec2 v){
        return fract(sin(dot(floor(v),vec2(16.23,78.56)))*42855.);
      }
      void main(){
        vec3 n=normalize(cross(dFdx(view),dFdy(view)));
        vec3 ns=normalize(smoothN);
        if(ns.z<0.) ns=-ns;
        if(paint>1.5) n=normalize(mix(n,ns,.87));
        vec3 c=tint;
        if(paint>.5 && paint<2.5) c*=texture2D(sheet,source).rgb;
        if(paint>2.5) {
          vec2 q=source*vec2(67.,paint<3.5?158.:36.);
          float fleck=freckles(q)-.5, cloud=freckles(q*.38)-.5;
          c*=1.+fleck*.083+cloud*.113;
          if(paint>3.5 && paint<4.5) c*=1.-.32*pow(1.-source.y,3.);
        }
        if(paint>1.5 && paint<2.5 && scar.z!=0.){
          vec2 uv=vec2(source.x*1536.-539.,(1.-source.y)*1024.);
          vec2 q=uv*.4525+vec2(0.,10.)-scar.xy;
          float d=abs(q.x+.42*q.y*scar.z+.9*sin(q.y*.27))+.092*abs(q.y);
          c=mix(c,vec3(.69,.42,.27),.62*(1.-smoothstep(.5,2.6,d)));
        }
        float grain=fract(sin(dot(floor(source*1800.),vec2(39.86,12.4)))*42758.545);
        float face=step(.5,paint);
        if (paint>2.5 && paint<3.5 && originalY<345.) c*=.62+.38*smoothstep(218.,354.,originalY);
        c*=mix(.75,.88,face)+.15*n.z+.14*n.y-.10*n.x;
        c*=1.+(grain-.5)*(.04+age*.095);
        c+=vec3(.002,.001,.003)+pow(1.-abs(n.z),3.)*mix(vec3(.065,.028,.013),vec3(.025,.05,.09),step(0.,n.x));
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`
  })
  mat.map=sheet
  return mat
}

export function skandar(r){
  const {a}=r
  const dye={skin:a.skin,crest:a.hairColor,iris:a.eyes,coat:a.cloth,trim:a.trim}
  const palette=Object.keys(model.palette).map(slot=>{
    const source='#'+model.palette[slot],paint=model.painted.includes(slot)
    const color=paint?ratio(dye[slot]||source,source):new T.Color(dye[slot]||source)
    if(['edge','braid','cuff'].includes(slot)){
      color.set(a.trim).multiplyScalar(slot==='edge'?1.5:.74)
    }
    if(slot==='weave'||slot==='border')color.set(a.cloth).multiplyScalar(slot==='weave'?1.26:.39)
    if(slot==='spot')color.lerp(new T.Color(a.skin),.22)
    if(slot==='fur'||slot==='lid'||slot==='mane') color.set(a.skin).multiplyScalar(slot==='fur'?1:slot==='mane'?.55:.71)
    if(slot==='throat')color.set(a.skin).multiplyScalar(.72)
    if(slot==='wrist')color.set(a.cloth)
    return {slot,color,paint}
  })
  const mat=skandarMaterial(r.texture,a)
  for(const head of [true,false]){
    const {points,indices,keys}=head?model.head:model.body
    const xyz=[],uv=[],rgb=[],texture=[],index=[]
    const factor={command:1.18,flight:.88,civilian:1,engineering:.77}[a.uniform]
    points.forEach(([x,y,z,u,v,id])=>{
      const {slot,color,paint}=palette[id]
      if((slot==='braid'||slot==='edge'||slot==='border') && z>32 && Math.abs(x)<92){
        z+=a.accessory==='guard'?6:0
        x*=a.accessory==='sash'?1.16:1
      }
      xyz.push(x,-y,z)
      uv.push(u/1536,1-v/1024)
      const light=slot==='coat'?factor:1
      rgb.push(color.r*light,color.g*light,color.b*light)
      texture.push(({skin:2,fur:3,mane:3,throat:3,lid:4,wrist:5})[slot]??(paint?1:0))
    })
    for(let j=0;j<indices.length;j+=3){
      const slot=palette[points[indices[j]][5]].slot
      if(slot==='gold' && a.accessory!=='pin')continue
      index.push(indices[j],indices[j+1],indices[j+2])
    }
    const geo=new T.BufferGeometry()
    const pos=new T.Float32BufferAttribute(xyz,3)
    geo.setAttribute('position',pos)
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    geo.setAttribute('textured',new T.Float32BufferAttribute(texture,1))
    geo.setIndex(index)
    geo.computeVertexNormals()
    const mesh=new T.Mesh(geo,mat)
    mesh.name=head?'Skandar face and ears':'Skandar wrap'
    mesh.scale.x=1+(a.weight-.5)*(head?.15:.25)
    if(!head){r.actor.add(mesh);continue}
    r.head.add(mesh)
    const tuft={bare:-1,crop:-.55,swept:0,long:.96,curled:.32,braid:-.19}[a.hair]
    deform(pos.array,keys,{Snout:2*a.nose-1,Jawline:2*a.jaw-1,Cheek:2*a.cheeks-1,
      'Lip width':2*a.lips-1,Length:2*a.extra-1,Tuft:tuft,
      'Ear fan R':a.hair==='curled'?.42:0,'Ear fan L':a.hair==='curled'?.42:0,
      'Ear fold L':a.hair==='braid'?.76:0,'Ear fold R':a.hair==='braid'?.76:0})
    const bind=pos.array.slice()
    pos.setUsage(T.DynamicDrawUsage)
    r.moves.push(p=>{
      pos.array.set(bind)
      deform(pos.array,keys,skandarPose(p,a))
      pos.needsUpdate=true
      geo.computeVertexNormals()
    })
  }
}
