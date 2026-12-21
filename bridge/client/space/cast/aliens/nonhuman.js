import { Surface, joint, sample, sides, tau, uv, v, mount, ratio, bead, facet, sweep } from './mesh.js'

const styles=['bare','crop','swept','long','curled','braid']
const duty=['command','flight','civilian','engineering']

export function hive(r) {
  const {a,head,actor}=r, style=styles.indexOf(a.hair)
  const shell=new Surface(), eyes=new Surface(), body=new Surface(), ridges=new Surface()
  const pigment=ratio(a.skin,'#506239')
  const width=.90+a.weight*.14+a.cheeks*.06
  const temples=[[24,5,17],[45,57,65],[65,113,92],[95,135,111],[109,168,103],
    [133,183,99],[155,205,96],[178,183,101],[208,155,107],[223,107,119],[247,48,114],[268,7,89]]
  for(const s of sides) {
    shell.patch(temples.map(([y,w,z])=>sample(15,(_,t)=>
      uv(s*w*t*width,y,z*(1-.66*t*t-.35*t**9),s*w*t,y,pigment,
        (q,p)=>{if(y<=155)q.y+=(p.browFurrow*10-8*p.browRaise)*t*(1-t)*3}))))
    const size=.80+.36*a.eyeShape
    // The six secondary eyes stay fixed. Specular glints track the other ship.
    for(const [x,y,z,scale] of [[143,144,59,1],[135,172,68,.9],[122,198,82,.8]]) {
      bead(eyes,s*x*width,y,z,14,15,9,'#111311')
      bead(eyes,s*x*width,y,z+5,10*scale,11*scale,9,a.eyes,.74)
      bead(eyes,s*x*width-3,y-4,z+14,2,2,2,'#fff7c9')
    }
    const socket=joint(head,'Fore eye',s*77*width,175,104)
    const lens=new Surface()
    for(const d of [1.15,1]) {
      lens.patch(sample(11,(_,t)=>{
        const h=(2*t-1), span=Math.sqrt(1-h*h)
        return sample(13,(_,u)=>{
          const x=(u*2-1)*span
          const z=1-x*x-h*h
          return v(s*(77*width+30*size*x*d),175+(29*h-14*x)*size*d,102+z*16-17*x+(d===1?6:0),
            d===1?a.eyes:'#171714',.49+.3*z-.22*h+.1*x)
        })
      }))
    }
    bead(lens,s*(77*width+9),157,120,4.5,4.5,3,'#fff8d4',1.45)
    mount(r,lens,socket.body,'Amber ocellus')
    r.moves.push(p=>{
      socket.bone.scale.y=1-.92*p.blink-.06*p.squint
      socket.bone.position.x=s*77*width+p.gazeX*6
      socket.bone.position.y=-175-5*p.gazeY
    })
    // An external hinge on each fang and an independent smaller palp.
    const pivot=joint(head,'Chelicera',s*56,231,110)
    const mandible=new Surface()
    const length=.82+.35*a.jaw
    const fangY=237+99*length
    const w=22+15*a.lips
    sweep(mandible,[[s*43,209,93,8],[s*57,235,122,w],[s*57,258,133,w*.88],
      [s*33,fangY-49,149,w*.68],[s*15,fangY-15,165,9],[s*3,fangY,177,1]],'#433b36',10)
    facet(mandible,[[s*37,229,162],[s*51,218,158],[s*(55+w*.81),246,162],[s*44,253,162]],a.hairColor,4,.38)
    mount(r,mandible,pivot.body,'Hinged fang')
    const feeler=joint(head,'Palp',s*17,253,80),palp=new Surface()
    sweep(palp,[[s*16,242,82,6],[s*16,264,109,8],[s*11,287,133,6],[s*3,293+26*a.nose,146,1]],'#8d8263')
    mount(r,palp,feeler.body,'Sensory palp')
    r.moves.push(p=>{
      pivot.bone.rotation.z=s*(p.jaw*.52+p.wide*.14+p.flare*.09+.05*p.smile)
      feeler.bone.rotation.z=s*(p.jaw*.94+p.round*.29+.07*p.breath)
    })
    // Four pairs of legs. Keep the rear knees visible between the nearer pair.
    for(let j=0;j<4;j++){
      const leg=joint(actor,'Coxa '+j,s*114,392,0),plates=new Surface()
      const x=(j===0?268:j===1?304:j===2?364:225)+(a.extra-.5)*48
      const y=[107,206,296,364][j]+(a.brow-.5)*31
      const z=[-75,158,-120,105][j]
      const w=(j===1?32:24)*width
      sweep(plates,[[s*(113+j*8),478,z-59,w],[s*x,y,z,w],
        [s*(x+25),y+7,z+16,w*.86],[s*(x+129),y+143,z+35,w*.75],
        [s*(x+151),y+359,z+57,8]],a.skin,8)
      const band=a.accessory==='guard'||(j<2 && a.accessory==='sash')||(j===0 && a.accessory==='pin')||j===duty.indexOf(a.uniform)
      bead(plates,s*x,y,z+10,w*1.18,w*1.08,w*1.12,a.skin,.75)
      sweep(plates,[[s*(x-2),y+13,z+11,w*1.13],[s*(x+7),y+7,z+11,w*1.23],
        [s*(x+12),y+6,z+13,w*1.21]],band?a.hairColor:a.skin)
      sweep(plates,[[s*(x+126),y+142,z+34,w*.8],[s*(x+132),y+155,z+35,w*.82]],'#282a20')
      mount(r,plates,leg.body,'Leg plates')
      r.moves.push(p=>{leg.bone.rotation.z=s*((j%2?1:-1)*p.breath*.033+p.flare*.075-p.energy*.022)})
    }
    for(let i=0;i<[0,1,2,3,2,1][style];i++){
      const y=68+i*27, gap=style===4?22:0, base=style===5?y+5:y+43
      facet(ridges,[[s*gap,base,123],[s*(90-9*i),y,99],[s*(83-10*i),y+(style===5?26:13),108],
        [s*gap,base+(style===5?26:13),125]],a.hairColor,7,.7)
    }
    for(let j=0;j<4;j++){
      const w=(154+27*j)*width, y=248+54*j
      facet(body,[[0,y+29,65-j*11],[s*w*.75,y,13-j*8],[s*w,y+60,20-j*10],[0,y+109,87-j*13]],
        j===duty.indexOf(a.uniform)?a.cloth:a.skin,28,.84)
    }
  }
  bead(body,0,384,-148,185,204,106,'#151a10')
  mount(r,shell,head,'Carapace',true)
  mount(r,eyes,head,'Peripheral ocelli')
  mount(r,ridges,head,'Chitin markings')
  mount(r,body,actor,'Thorax')
}

export function machine(r) {
  const {head,a}=r, style=styles.indexOf(a.hair)
  const shell=new Surface(), optic=new Surface(), signal=new Surface()
  const tint=ratio(a.skin,'#496567'), radius=138+39*a.weight, h=134+35*a.cheeks
  const proxy=joint(head,'Aperture',0,222,0)
  // A compound polygonal housing, from the bezel back to the rear cap.
  shell.patch([[.44,126],[.54,118],[.65,107],[.82,75],[.965,24],[.94,-17],[.62,-96],[.02,-140]]
    .map(([size,z])=>Array.from({length:16},(_,i)=>{
      const theta=i*tau/16
      const x=Math.cos(theta)*size, y=Math.sin(theta)*size
      return uv(radius*x,222+h*y,z,159*x,221+132*y,tint)
    })),true)
  mount(r,shell,head,'Optical housing',true)
  const d=132+a.jaw*20, rw=51+a.eyeShape*23
  for(const [rad,z,color,gain] of [[101,d-13,'#17171f',.76],[93,d-6,a.cloth,.85],[87,d+3,'#1b2629',1],
    [75,d+7,'#0b141b',1],[rw,d+9,a.eyes,.38],[rw*.83,d+12,a.eyes,1.1],[rw*.61,d+15,a.eyes,1.66]]) {
    optic.patch([[1,0,.72],[.94,5,1],[.01,6,.73]].map(([w,dz,k])=>sample(25,(_,u)=>
      v(Math.cos(u*tau)*w*rad,222+Math.sin(u*tau)*w*rad,z+dz,color,k*gain))))
  }
  const stop=joint(proxy.body,'Iris',0,222,0)
  const hole=new Surface()
  bead(hole,0,222,d+24,15+18*a.nose,15+18*a.nose,4,'#07242a')
  bead(hole,-8,214,d+29,3,3,1,a.eyes)
  mount(r,hole,stop.body,'Receiver')
  mount(r,optic,proxy.body,'Lens stack')
  const bars=5+duty.indexOf(a.uniform)*2
  for(let i=0;i<bars;i++){
    const x=(i-(bars-1)/2)*13
    signal.patch(sides.map(s=>sides.map(k=>v(x+3*k,352+s*6,123,a.eyes,1,
      (q,p)=>{q.y+=s*(a.lips+.5)*p.jaw*(8+14*Math.cos(1.6*i+3*p.wide)**2)}))))
  }
  mount(r,signal,head,'Speech meter')
  const cage=joint(head,'Gimbal',0,222,0), frame=new Surface()
  for(const side of sides)for(const top of sides) {
    const length=.8+.075*style
    const arc=(t,x,y,z)=>[side*x*Math.sin(t),222+top*y*Math.cos(t),z-70*Math.cos(t)]
    const w=186+54*a.extra
    const count=6+style
    frame.patch([[0,-4,.31],[15,-4,.4],[16,10,.89],[10,19,1.2],[0,17,.58],[0,-4,.31]]
      .map(([dr,z,k])=>sample(count,(_,u)=>v(...arc(.17+length*u,w+dr,166+dr,z+11*a.brow),a.hairColor,k*.65))))
    const end=arc(.17+length,w+8,175,26)
    sweep(frame,[end.concat(9),[end[0]-side*26,end[1]+top*13,end[2],5]],a.eyes)
    if(a.accessory!=='none' && (side===1||a.accessory!=='pin')) {
      const tip=a.accessory==='guard'?arc(.61,w+64,220,20):arc(.58,w+37,194,20)
      facet(frame,[arc(.2,w+15,171,15),tip,arc(.89,w+18,182,19)],a.trim,8)
    }
  }
  mount(r,frame,cage.body,'Gimbal arcs')
  r.moves.push(p=>{
    proxy.bone.position.set(18*p.gazeX,-222-15*p.gazeY,5*p.energy)
    proxy.bone.scale.y=1-.68*p.blink-.19*p.squint
    const iris=.69+p.jaw*.76+p.round*.4+p.browRaise*.25
    stop.bone.scale.set(iris,iris,1)
    cage.bone.rotation.z=p.breath*.075+.23*p.browBias+.12*p.energy
    cage.bone.rotation.y=-p.yaw*.61
    head.position.y=222+4*p.breath
  })
}
