// From bridge/: node tools/peoples/deck-reel.mjs --sheet /tmp/stills.jpg
// Optional inspection: --audit /tmp/bounds.txt prints projected bounds in
// percent (left, top, right, bottom), including the uncropped part of busts.
// node tools/peoples/deck-reel.mjs /tmp/Deck-Crew.mp4 [--height 900]
// Pass --at 7.25 with a .jpg output for a single still. No server or frame
// directory. Use --range 28.75,30.75 for the closing shot. Requires local
// Chrome and FFmpeg plus the site’s Playwright + esbuild. --root points
// at bridge if running elsewhere. No network or external media.
import {createRequire} from 'node:module'
import {existsSync,readFileSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {parseArgs} from 'node:util'

const {values:opt,positionals:[dest]}=parseArgs({
  options:{
    root:{type:'string'},height:{type:'string'},fps:{type:'string'},
    range:{type:'string'},at:{type:'string'},audit:{type:'boolean'},sheet:{type:'boolean'}
  },allowPositionals:true
})
if(!dest)throw Error('Choose an MP4 output file or pass --sheet and a JPEG path')
if(existsSync(dest))throw Error('Choose a fresh output path: '+dest)
const home=(opt.root?[resolve(opt.root)]:[process.cwd(),resolve('bridge'),resolve(import.meta.dirname,'../..')])
  .find(path=>existsSync(join(path,'client/space/cast/deck/index.js')))
if(!home)throw Error('Pass --root with the path to bridge')
const require=createRequire(join(home,'site/package.json'))
const {chromium}=require('playwright'),{build}=require('esbuild')
const height=+(opt.height||(opt.sheet?'324':'1080')),width=height*16/9,fps=+(opt.fps||24)
if(!Number.isInteger(height/18)||height<180||!Number.isInteger(fps)||fps<24)
  throw Error('Use an 18-pixel multiple for the height and a frame rate of at least 24')
const font=(id,w)=>readFileSync(join(home,'node_modules/@fontsource',id,'files',id+'-latin-'+w+'-normal.woff2')).toString('base64')

async function stage(T,createDeckActor,poseFor,fields,cuts,config){
  const {width:w,height:h,fonts}=config,rad=Math.PI/180
  const {sin,cos,min,max,PI}=Math
  const unit=x=>max(0,min(1,x)),smooth=t=>unit(t)**2*(3-2*unit(t))
  const mix=(a,b,t)=>a+(b-a)*t
  const rgba=(rgb,a)=>'rgba('+rgb+','+a+')'
  const canvas=(x,y)=>Object.assign(document.createElement('canvas'),{width:x,height:y})
  await Promise.all(fonts.map(async([family,data])=>{
    const font=await new FontFace(family,'url(data:font/woff2;base64,'+data+')').load()
    document.fonts.add(font)
  }))
  const out=canvas(w,h),ctx=out.getContext('2d',{alpha:false,willReadFrequently:true})
  const view=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'high-performance'})
  view.setSize(w,h)
  view.setClearColor(0,0)
  view.shadowMap.enabled=true
  view.shadowMap.type=T.PCFShadowMap
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(23,16/9,.04,42)
  const light=(x,y,z,tint,power)=>{
    const lamp=new T.DirectionalLight(tint,power)
    lamp.position.set(x,y,z);scene.add(lamp)
    return lamp
  }
  const key=light(-3.7,4.4,4.9,0xffebda,2.51)
  key.castShadow=true
  key.shadow.mapSize.set(1024,1024)
  Object.assign(key.shadow.camera,{left:-2.87,right:2.87,top:3.25,bottom:-1.69,near:.05,far:15})
  key.shadow.camera.updateProjectionMatrix()
  key.shadow.bias=-.00035
  key.shadow.normalBias=.0036
  key.shadow.radius=3.4
  const rim=light(2.3,2.5,-3.1,0x75cdff,3.3)
  const edge=light(-2.7,1.1,-2.4,0xffcf94,.79)
  const fill=light(3.2,1.4,4.1,0xffebea,.78)
  scene.add(new T.HemisphereLight(0xe5f4ff,0x9babc9,1.27))

  // Seams and inset brass rails are drawn once, then mipmapped on the
  // deck itself. Offset the UVs by the actor's exact travelled metres.
  const tile=canvas(1024,1024),art=tile.getContext('2d')
  art.fillStyle='#263b4c';art.fillRect(0,0,1024,1024)
  function stripe(x,y,s,t,c){art.fillStyle=c;art.fillRect(x,y,s,t)}
  for(let j=0;j<4;j++){
    stripe(j*256,0,1.8,1024,'#14283b')
    stripe(j*256+2,0,1,1024,'#425563')
    stripe(0,j*256,1024,1.8,'#14283b')
    stripe(0,j*256+2,1024,1,'#425563')
  }
  for(const j of [196,828]){
    stripe(j-7,0,14,1024,'#142839')
    stripe(j-2,0,4,1024,'#88abb5')
    for(let k=0;k<32;k++){
      const len=k%4===0?26:9
      stripe(j<500?j-13-len:j+13,k*32,len,3,k%4===0?'#c38e55':'#687e87')
    }
  }
  const map=new T.CanvasTexture(tile)
  map.colorSpace=T.SRGBColorSpace
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.repeat.set(5,5);map.anisotropy=4
  const surface=new T.PlaneGeometry(16,16,1,40)
  surface.rotateX(-PI/2)
  const alpha=[]
  for(let i=0;i<surface.attributes.position.count;i++){
    const d=surface.attributes.position.getZ(i)
    alpha.push(1,1,1,smooth((d+3.8)/3.3))
  }
  surface.setAttribute('color',new T.Float32BufferAttribute(alpha,4))
  const ground=new T.Mesh(surface,new T.MeshStandardMaterial({map,vertexColors:true,transparent:true,roughness:.75,metalness:.13,depthWrite:false}))
  ground.receiveShadow=true;ground.renderOrder=-4
  scene.add(ground)
  const pool=canvas(128,128),pen=pool.getContext('2d')
  const black=pen.createRadialGradient(64,64,0,64,64,64)
  black.addColorStop(0,'#010710e8');black.addColorStop(.21,'#010710bb');black.addColorStop(.58,'#0107104a');black.addColorStop(1,'#01071000')
  pen.fillStyle=black;pen.fillRect(0,0,128,128)
  const penumbra=new T.CanvasTexture(pool),patch=new T.PlaneGeometry(1,1)
  patch.rotateX(-PI/2)
  map.center.set(.5,.5)
  const shadow=new T.MeshBasicMaterial({map:penumbra,depthWrite:false,transparent:true})
  function shade(width,length,opacity){
    const mat=shadow.clone();mat.opacity=opacity
    const m=new T.Mesh(patch,mat);m.scale.set(width,1,length);m.renderOrder=-1;scene.add(m)
    return m
  }

  // Camera paths are expressed in metres and degrees, timed in the
  // original 24 frame cue sheet. A frame can be sampled in any order.
  const athletic=Object.fromEntries(fields.map((k,i)=>[k,cuts.Athletic[i]]))
  const crew=(species,faction,seed,sex,extra={})=>({species,faction,sex,seed,outfit:'uniform',...extra})
  const trainees=[
    crew('human','usn',31,'female'),crew('osari','tide',31,'female'),
    crew('human','navy',65,'male'),crew('osari','tide',96,'male')
  ].map(c=>({...c,build:athletic}))
  const kit=i=>({...trainees[i],outfit:'study',portrait:['classic','dawn','dusk','classic'][i]})
  const tavi=crew('skandar','independent',202602)
  const shots=[
    [78,'line','Deck crew','HUMAN   /   OSARI',[kit(0),kit(1),kit(2),kit(3)]],
    [54,'leg','Knee flexion','TRAINING KIT',[kit(0)]],
    [50,'sleeve','Elbow flexion','DUTY UNIFORM',[trainees[3]]],
    ...['Classic','Dawn','Dusk'].map(look=>[50,look,look,'PORTRAITS',[0,3].map(i=>({...trainees[i],portrait:look.toLowerCase()}))]),
    [56,'kr','Kraylor','SALUTE',[crew('kraylor','kraylor',431)]],
    [54,'ex','Exuari','LANDING SIGNALS',[crew('exuari','exuari',1102)]],
    [58,'kt','Ktlitan','TRANSIT',[crew('ktlitan','ktlitans',332)]],
    [62,'gh','Ghost','OPTIC   /   CHASSIS',[crew('ghost','ghosts',1,undefined,{form:'floating'}),crew('ghost','ghosts',15,undefined,{form:'full'})]],
    [54,'ar','Arlenian','GLIDE',[crew('arlenian','arlenians',119)]],
    [74,'sk','Tavi','SKANDAR',[tavi]],
    [48,'end','Tavi','SKANDAR',[tavi]]
  ]
  let length=0
  const cues=shots.map(([frames,id,title,tag,cast])=>{
    const start=length;length+=frames
    return {start,frames,id,title,tag,cast}
  })
  const actors=[]
  const p=new T.Vector3()
  let current
  async function ensure(cue){
    if(cue===current)return
    for(const {actor,base} of actors){actor.dispose();scene.remove(base);base.material.dispose()}
    actors.length=0
    for(const spec of cue.cast){
      const actor=createDeckActor(spec),{root}=actor
      scene.add(root)
      const wait=[]
      root.traverse(o=>{
        if(!o.isMesh)return
        o.receiveShadow=false
        const map=o.material.map
        if(map?.userData.deckImage)wait.push(loaded(map))
      })
      await Promise.all(wait)
      const head=root.getObjectByName('Head'),scale=root.userData.stature
      const hover=['ghost','arlenian'].includes(spec.species)
      const base=spec.species==='ktlitan'?shade(1.48,1.5,.64):hover?shade(.91,.76,.29):shade(1.04,.64,.69)
      root.updateMatrixWorld(true)
      const headY=head.getWorldPosition(p).y
      actors.push({actor,root,head,headY,scale,base})
    }
    current=cue
  }
  function frame(x,y,z,span,angle,tilt,q=.659){
    const a=rad*angle,b=rad*tilt,r=span/(2*Math.tan(rad*cam.fov/2))
    cam.position.set(x+r*cos(b)*sin(a),y+r*sin(b),z+r*cos(b)*cos(a))
    cam.lookAt(x,y,z);cam.updateProjectionMatrix()
    cam.projectionMatrix.elements[8]+=1-2*q
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
    ground.rotation.y=a;map.rotation=-a
  }
  function pose(i,t,action,x=0,yaw=0,z=0,args,y=0){
    const entry=actors[i],{actor,root,base}=entry
    root.position.set(x,y,z);root.rotation.y=rad*yaw
    actor.update(t,poseFor[action]??action,args)
    root.updateMatrixWorld(true)
    base.position.set(x,.003,z+.02);base.rotation.y=rad*yaw
    return entry
  }
  function direction(cue,u,t){
    const {id}=cue,a=actors[0],s=a.scale
    const f=.64*u+.36*smooth(u)
    ground.visible=['line','leg','sleeve','ex','kt','gh','ar','sk'].includes(id)
    view.shadowMap.autoUpdate=ground.visible
    for(const x of actors)x.base.visible=ground.visible
    key.color.set(id==='Dawn'?0xffdfbc:id==='Dusk'?0xf3e8ff:0xffecdb)
    rim.color.set(id==='Dawn'?0xffcfab:id==='Dusk'?0xbb9fff:0x82dbff)
    edge.color.set(id==='Dusk'?0x65e4ff:0xffcf94)
    fill.intensity=id==='kr'?1.53:id==='end'||id==='sk'?1.16:.84
    map.offset.set(0,0)
    if(id==='line'){
      const x=[-1.284,-.419,.305,1.272]
      for(let j=0;j<4;j++){
        const perform=j===0||j===2
        const start=j===0?.74:.17
        const blend=smooth((t-start)/.735)
        const acting=perform?{from:'idle',blend}:{}
        const face={Smile:.21+(perform?.27*blend:.09*sin(2*t+j))}
        pose(j,t+.77*j,perform?'pose':j===1?'idle':'stance',x[j],8-6*j,j===0||j===3?-.026:.042,{...acting,face})
      }
      frame(0,1.01,0,2.76-.138*f,6-12*f,4-.9*f,.601)
    }else if(id==='leg'){
      pose(0,3.4+u*2.64,'squat')
      frame(0,s*(.955-.183*f),.034,s*(2.21-.335*f),-8-12*f,5,.388)
    }else if(id==='sleeve'){
      pose(0,3.57+u*2.48,'arc')
      frame(0,s*.95,0,s*(2.27+.08*f),-36+15*f,4,.379)
    }else if(['Classic','Dawn','Dusk'].includes(id)){
      const h=1.58,g=(cue.start-182)/24+t
      for(let i=0;i<2;i++){
        const obj=actors[i],sign=1-i*2
        const look=.5+.5*sin(g*2.51-i*1.9-.76)
        const open={Smile:.04+look*(id==='Dusk'?.28:.46),Brow:.055+.16*sin(PI*u),Focus:.025+.15*(1-look),
          GazeX:sign*(.29-.42*look),GazeY:.05+.095*sin(4*g+i),
          Blink:smooth(1-Math.abs(g%(i?3.99:3.37)-(i?1.62:.56))/.082)}
        pose(i,g+i*.51,'idle',-.224*sign,sign*(9+4*sin(g*1.31)),i?-.146:.184,{face:open},h-obj.headY)
      }
      frame(0,h-.037,0,.782-.043*sin(g*.49),5*cos(g*1.01),.5,.582)
    }else if(id==='kr'){
      const lift=smooth((u-.10)/.32)
      pose(0,t+.07,'salute',0,0,0,{from:'idle',blend:lift,face:{Brow:.18-.31*lift,Focus:.31*lift}})
      frame(0,1.46*s,.02,s*(1.41-.29*f),-31+38*f,1,.637)
    }else if(id==='ex'){
      pose(0,t+.37,'guide')
      frame(0,s*1.12,.06,s*(2.69-.096*f),-21+33*f,3,.636)
    }else if(id==='kt'){
      pose(0,t+.29,'walk')
      frame(0,s*.849,-.052,s*(2.44-.045*f),-71+41*f,10-4*f,.621)
      map.offset.y=-t*1.15/3.2
    }else if(id==='gh'){
      pose(0,.54+t,'stroll',-.57,14,.77,{face:{GazeX:.55*cos(2*t),Signal:.26+.25*sin(t*9)}})
      pose(1,.22+t,'walk',.34,-10,0)
      frame(0,1.04,.16,1.75-.19*f,15-34*f,4,.636)
      map.offset.y=-t*1.15/3.2
    }else if(id==='ar'){
      pose(0,.62+t,'stroll')
      frame(0,s*1.082,0,s*(2.46-.24*f),39-61*f,3,.64)
      map.offset.y=-t*.72/3.2
    }else if(id==='sk'){
      pose(0,.19+t,'juggle')
      frame(0,s*1.18,.06,s*(2.93-.16*f),-21+35*f,2,.631)
    }else{
      pose(0,1.146+t*.85,'greet')
      a.head.getWorldPosition(p)
      frame(0,p.y-.068*s,p.z,s*(1.15-.21*f),19-23*f,.6,.648)
    }
  }


  const logo=new Image(730,111)
  logo.src='data:image/svg+xml;base64,'+config.logo
  await logo.decode()
  async function loaded(map){
    for(let i=0;i<300&&!map.image?.naturalWidth;i++)await new Promise(done=>setTimeout(done,10))
    if(!map.image?.naturalWidth)throw Error('Missing texture '+map.name)
    await map.image.decode()
  }
  function background(cue,u,now){
    const warm=cue.id==='Dawn'||cue.id==='sk'||cue.id==='end',night=cue.id==='Dusk'
    const top=warm?'#394255':night?'#292949':'#183346'
    const dust=warm?'#796159':night?'#3c4b69':'#335974'
    const x=790+43*cos(now*.49)
    const gradient=ctx.createRadialGradient(x,327,32,x,353,829)
    gradient.addColorStop(0,dust);gradient.addColorStop(.58,top);gradient.addColorStop(1,'#081522')
    ctx.fillStyle=gradient;ctx.fillRect(0,0,1280,720)
    // An orbital window beyond the bay. Sparse, soft lamps move in
    // parallax with the shot while leaving a quiet field for the actors.
    const dx=18*(u-.5)+12*sin(now*.33)
    for(let k=0;k<129;k++){
      const pos=(185.4*k+55*sin(k*73.2))%1330-10+dx
      const v=(433.1*k+76*cos(k*17.9))%638-22
      const r=k%19===4?1.75:k%9===0?1.14:.69
      ctx.beginPath();ctx.arc(pos,v,r,0,2*PI)
      ctx.fillStyle=rgba('198,231,255',(.132+.119*sin(k*46.2))*(1-smooth((v-350)/205)));ctx.fill()
    }
    ctx.save()
    const cx=795+dx*2
    for(const [r,l,alpha] of [[515,1,.18],[523,1,.087],[568,35,.146],[593,2,.16],[616,38,.12]]){
      ctx.strokeStyle=l>5?rgba('2,9,21',alpha):rgba('139,192,217',alpha)
      ctx.lineWidth=l;ctx.beginPath();ctx.arc(cx,435,r,PI,2*PI);ctx.stroke()
    }
    for(let j=0;j<96;j++){
      const a=(179+j*1.9)*rad,major=j%5===0
      ctx.strokeStyle=major?'#92cede36':'#6ca5c82f';ctx.lineWidth=major?2:1
      ctx.beginPath();ctx.moveTo(cx+525*cos(a),435+525*sin(a))
      const n=major?539:532
      ctx.lineTo(cx+n*cos(a),435+n*sin(a));ctx.stroke()
    }
    for(const x of [185+dx*1.3,1196+dx*1.8]){
      const glow=ctx.createLinearGradient(x-20,0,x+20,0)
      glow.addColorStop(0,'#70c6fe00');glow.addColorStop(.5,'#86e4ff2a');glow.addColorStop(1,'#70c6fe00')
      ctx.fillStyle=glow;ctx.fillRect(x-20,264,40,390)
      ctx.fillStyle='#aee8fa65';ctx.fillRect(x-2,278,4,109)
      ctx.fillStyle='#e8fbff69';ctx.fillRect(x-1,278,2,109)
      ctx.fillStyle='#aee8fa40';ctx.fillRect(x-3,405,6,16)
    }
    const falloff=ctx.createLinearGradient(0,330,0,720)
    falloff.addColorStop(0,'#11284200');falloff.addColorStop(.41,'#14283a74');falloff.addColorStop(.65,'#102639d1');falloff.addColorStop(1,'#091321')
    ctx.fillStyle=falloff;ctx.fillRect(0,302,1280,418)
    ctx.restore()
  }
  function type(cue,t,u,now){
    const intro=cue.id==='line',portrait=cue.tag==='PORTRAITS'
    const fade=(cue.id==='end'?1:smooth((t+.03)/.29))*(cue.id==='sk'?1:smooth((cue.frames/24-t+.029)/.22))
    const x=65-13*(1-fade)
    const flex=cue.id==='leg'||cue.id==='sleeve'
    const bottom=intro?493:portrait?546:flex?563:584
    const gradient=ctx.createLinearGradient(0,0,intro?365:505,0)
    gradient.addColorStop(0,'#06111bc4');gradient.addColorStop(.48,'#07131f69');gradient.addColorStop(1,'#06101d00')
    ctx.fillStyle=gradient;ctx.fillRect(0,0,1280,720)
    const shade=ctx.createRadialGradient(716,331,258,722,333,819)
    shade.addColorStop(0,'#060d1800');shade.addColorStop(.69,'#03091920');shade.addColorStop(1,'#02081058')
    ctx.fillStyle=shade;ctx.fillRect(0,0,1280,720)
    ctx.drawImage(logo,63,45,178,27)
    ctx.save()
    ctx.globalAlpha=fade
    ctx.fillStyle='#ffb461';ctx.fillRect(x,bottom-78,30*fade,3)
    ctx.fillStyle='#a1dfed';ctx.font='18px Barlow';ctx.letterSpacing='2.7px'
    ctx.fillText(cue.tag,x+42,bottom-70)
    ctx.fillStyle='#fff6e6';ctx.font=(intro?'85':flex?'57':'68')+'px Headline';ctx.letterSpacing='-.6px'
    if(intro){
      ctx.fillText('Deck',x-2,bottom)
      ctx.fillText('crew',x-2,bottom+69)
    }else ctx.fillText(cue.title,x-2,bottom)
    ctx.restore()
    if(now<.23||now>length/24-.39){
      ctx.fillStyle=rgba('5,13,22',1-min(smooth(now/.23),smooth((length/24-now)/.39)))
      ctx.fillRect(0,0,1280,720)
    }
  }
  function detail(cue,u,seconds){
    const leg=cue.id==='leg'
    if(!leg&&cue.id!=='sleeve')return
    const {root,scale:s}=actors[0]
    const f=.62*u+.38*smooth(u)
    const joint=root.getObjectByName(leg?'Shin.L':'Forearm.L')
    joint.getWorldPosition(p)
    if(leg)frame(p.x,p.y+.035*s,p.z,s*(.666-.051*f),78+16*f,.8,.759)
    else frame(p.x,p.y+(-.078+.149*smooth((u-.23)/.64))*s,p.z+.123*s,s*(.797-.046*f),74+14*f,1.4,.812)
    view.shadowMap.autoUpdate=false
    view.setScissorTest(true);view.setScissor(Math.floor(w*.515),0,Math.ceil(w*.485),h)
    view.render(scene,cam);view.setScissorTest(false)
    ctx.save()
    ctx.beginPath();ctx.moveTo(760,0);ctx.lineTo(1280,0);ctx.lineTo(1280,720);ctx.lineTo(670,720)
    ctx.closePath();ctx.clip()
    background(cue,u,seconds)
    ctx.drawImage(view.domElement,0,0,1280,720)
    ctx.restore()
    ctx.beginPath();ctx.moveTo(760,0);ctx.lineTo(670,720)
    ctx.lineWidth=2;ctx.strokeStyle='#aac7d383';ctx.stroke()
    ctx.beginPath();ctx.moveTo(726,272);ctx.lineTo(714,368)
    ctx.lineWidth=4;ctx.strokeStyle='#ffb461';ctx.stroke()
  }
  async function render(seconds){
    const f=min(length-.01,max(0,seconds*24))
    const cue=cues.find(c=>f<c.start+c.frames)
    const t=(f-cue.start)/24,u=(f-cue.start)/cue.frames
    await ensure(cue)
    direction(cue,u,t)
    view.render(scene,cam)
    ctx.setTransform(w/1280,0,0,h/720,0,0)
    background(cue,u,seconds)
    ctx.drawImage(view.domElement,0,0,1280,720)
    detail(cue,u,seconds)
    type(cue,t,u,seconds)
  }
  const jpeg=c=>c.toDataURL('image/jpeg',.964).split(',')[1]
  window.frame=async seconds=>{await render(seconds);return jpeg(out)}
  window.audit=async()=>{
    const report=[]
    for(const cue of cues){
      await ensure(cue)
      const boxes=actors.map(()=>[1,1,0,0]),point=new T.Vector3()
      for(let k=0;k<=17;k++){
        const u=k/17
        direction(cue,u,u*cue.frames/24)
        cam.updateMatrixWorld(true)
        actors.forEach(({root},j)=>{
          const b=boxes[j]
          root.traverse(m=>{
            if(!m.isMesh)return
            const geom=m.geometry,ix=geom.index
            if(!ix)return
            for(let i=0;i<ix.count;i+=4){
              m.getVertexPosition(ix.getX(i),point).applyMatrix4(m.matrixWorld).project(cam)
              const x=.5+.5*point.x,y=.5-.5*point.y
              b[0]=min(b[0],x);b[1]=min(b[1],y);b[2]=max(b[2],x);b[3]=max(b[3],y)
            }
          })
        })
      }
      report.push(cue.id+'   '+boxes.map(row=>row.map(x=>(x*100).toFixed(1)).join(' ')).join(' | '))
    }
    return report
  }
  window.sheet=async times=>{
    const moments=times||cues.flatMap(c=>{
      const beats=c.id==='sk'||c.id==='ex'?[.265,.742]:[.58]
      return beats.map(k=>(c.start+c.frames*k)/24)
    })
    const sheet=canvas(w*3,h*Math.ceil(moments.length/3)),sheetCtx=sheet.getContext('2d')
    sheetCtx.fillStyle='#07131f';sheetCtx.fillRect(0,0,sheet.width,sheet.height)
    for(let j=0;j<moments.length;j++){
      await render(moments[j])
      sheetCtx.drawImage(out,w*(j%3),h*Math.floor(j/3))
    }
    return jpeg(sheet)
  }
  return {duration:length/24,cues:cues.map(c=>[c.id,c.start/24,c.frames/24])}
}

const entry=`
 import * as T from 'three'
 import {createDeckActor} from './client/space/cast/deck/index.js'
 import {poseFor} from './tools/peoples/deck-viewer/anatomy.js'
 import {fields,cuts} from './client/space/cast/deck/proportions.js'
 window.start=cfg=>(${stage.toString()})(T,createDeckActor,poseFor,fields,cuts,cfg)
`
const {outputFiles}=await build({bundle:true,format:'iife',write:false,minify:true,stdin:{contents:entry,resolveDir:home}})
const mac='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const executablePath=process.env.CHROME_PATH||(existsSync(mac)?mac:undefined)
const chrome=await chromium.launch({headless:true,executablePath,args:['--enable-unsafe-swiftshader']})
try{
  const page=await chrome.newPage({offline:true})
  page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,500))})
  await page.addScriptTag({content:outputFiles[0].text})
  const {duration,cues}=await page.evaluate(cfg=>window.start(cfg),{width,height,
    logo:readFileSync(join(home,'client/assets/title.svg')).toString('base64'),
    fonts:[['Barlow',font('barlow',600)],['Headline',font('barlow-condensed',700)]]})
  if(opt.audit){
    const report=await page.evaluate(()=>window.audit())
    writeFileSync(dest,report.join('\n')+'\n')
    console.log(report)
  }else if(opt.sheet||opt.at){
    const times=opt.at?.split(',').map(Number)
    const output=await page.evaluate(([multi,times])=>multi?window.sheet(times):window.frame(times[0]),[opt.sheet,times])
    writeFileSync(dest,Buffer.from(output,'base64'))
    console.log(cues.map(([id,t])=>id+' '+t.toFixed(2)).join('   '))
  }else{
    const [inTime,outTime]=opt.range?opt.range.split(',').map(Number):[0,duration]
    if(!(inTime>=0&&inTime<outTime&&outTime<=duration))throw Error('Expected --range start,end within the reel')
    const first=Math.round(inTime*fps),n=Math.round(outTime*fps)-first
    const ff=spawn('ffmpeg',['-hide_banner','-loglevel','error','-n','-f','image2pipe','-vcodec','mjpeg','-framerate',String(fps),
      '-i','pipe:0','-an','-vf','scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p,setparams=range=tv:color_primaries=bt709:color_trc=bt709:colorspace=bt709',
      '-c:v','libx264','-crf','16','-preset','medium','-threads','3','-colorspace','bt709','-color_primaries','bt709',
      '-color_trc','bt709','-movflags','+faststart',dest],{stdio:['pipe','ignore','inherit']})
    const done=once(ff,'close')
    let fault
    ff.stdin.on('error',error=>{fault=error})
    const start=Date.now()
    try{
      for(let i=0;i<n;i++){
        const frame=await page.evaluate(t=>window.frame(t),(i+first)/fps)
        if(fault)throw fault
        if(!ff.stdin.write(Buffer.from(frame,'base64')))await once(ff.stdin,'drain')
        if((i+1)%fps===0||i===n-1)console.log(i+1,'/',n,'frames',((Date.now()-start)*.001).toFixed(1)+'s')
      }
    }finally{ff.stdin.end()}
    const [status]=await done
    if(status)throw Error('FFmpeg exited with '+status)
  }
}finally{await chrome.close()}
