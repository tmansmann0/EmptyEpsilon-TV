import { enamel, Surface, sample, sides, mount, v, bead, facet, sweep, joint, pattern } from './mesh.js'

function collar(mesh,a) {
  const command=a.uniform==='command', work=a.uniform==='engineering'
  const kr=a.species==='kraylor'
  const neck=kr?112:90
  sweep(mesh,[[0,167,-54,neck*.8,58,.48],[0,230,-49,neck,69,.48],
    [0,301,-46,neck+5,77,.39],[0,412,-33,neck+19,78,.19]],a.skin,22,true)
  const rim=command?241:work?288:a.uniform==='flight'?275:307
  const w=neck+(command?51:34)
  const ink='#191622'
  for(const s of sides){
    if (kr && command) {
      // A dark folded gorget with a gold return under each side of the jaw.
      const ranks=[[0,0,ink,.44],[4,5,a.cloth,1.19],[9,7,a.cloth,.87],
        [13,9,ink,1.33],[59,14,ink,.74],[66,16,a.cloth,.82],[75,12,ink,.46]]
      const edge=[[4,338,151],[19,331,152],[63,315,138],[114,291,104],
        [150,265,54],[155,248,7],[145,239,-51],[93,233,-97],[2,230,-121]]
      mesh.curved(ranks.map(([d,dz,c,k])=>edge.map(([x,y,z],i)=>
        pattern(v(s*(x+d*.1),y+d,z+dz,i===0?a.trim:c,k),i*41,d))))
      facet(mesh,[[s*6,346,161],[s*54,330,158],[s*27,353,165],[s*13,396,171]],a.trim,4,.75)
      continue
    }
    const collar=[[0,-9,ink,.6],[2,1,a.trim,.8],[6,4,a.trim,.68],[8,5,a.cloth,.9],
      [48,11,a.cloth,.56],[73,15,ink,.54],[80,17,ink,.3]].map(([dy,dr,c,k])=>
      sample(19,(_,t)=>{
        const theta=t*2.63, f=Math.cos(theta)
        const x=8+Math.sin(theta)*(w+dr)
        const y=rim+dy+Math.max(f,0)**2*(command?83:66)
        return pattern(v(s*x,y,(126+dr)*f,c,k*(.71+.22*f+.32*Math.cos(theta+s))),theta*w,dy)
      }))
    mesh.curved(collar)
    if(command) for(let j=0;j<3;j++){
      const y=342+j*11
      sweep(mesh,[[s*19,y,141+j*2,3],[s*44,y-6,139+j*2,3]],a.trim,6)
    }
  }
}

// This extra layer also fits the two pre-existing portrait rigs. All pieces
// use the actor root in sheet coordinates, so they follow the chest.
export function accessories(actor,a) {
  if (!a.accessory || a.accessory==='none') return
  const mesh=new Surface(), color=a.trim
  if(a.accessory==='sash') {
    mesh.patch([[-25,.45],[-23,.9],[-19,.38],[15,.34],[20,.7],[25,.31]].map(([d,k])=>
      [[-228,334,61],[-190,355,128],[-144,389,163],[-56,455,170],[87,552,175]]
        .map(([x,y,z])=>v(x+d,y-d*.7,z,color,k))))
  }
  if(a.accessory==='guard') {
    facet(mesh,[[170,351,134],[222,313,66],[372,355,8],[406,421,76],[336,443,114],[203,405,149]],color,22,.63)
    facet(mesh,[[193,377,151],[352,408,109],[337,431,120],[208,400,150]],a.cloth,5,1.2)
  }
  const x=a.accessory==='guard'||['human','osari'].includes(a.species)?-216:212
  bead(mesh,x,398,181,29,28,9,'#211a21')
  bead(mesh,x,397,188,26,25,10,color,.75)
  bead(mesh,x,397,194,22,21,7,'#12131f',.9)
  actor.userData.pinX=x
  mesh.mount(actor,enamel(),'Exchangeable insignia')
}

export function wardrobe(r) {
  const {a,actor}=r
  const mesh=new Surface(), width=.90+.20*a.weight
  const kr=a.species==='kraylor'
  collar(mesh,a)
  const work=a.uniform==='engineering', flight=a.uniform==='flight'
  const coat=[[299,134,36,.44],[333,258,88,1],[367,363,119,.86],[397,399,133,.65],
    [452,430,149,.59],[513,466,168,.47],[604,461,170,.3]].map(([y,w,z,k])=>
    sample(23,(_,t)=>{
      const theta=(t-.5)*Math.PI
      return pattern(v(w*width*Math.sin(theta),y,Math.cos(theta)*z-12,a.cloth,
        k*(.91+.14*Math.sin(theta*6)+.08*Math.cos(theta*13))),theta*w,100)
    }))
  mesh.curved(coat)
  for(const s of sides){
    const top=kr?313:334
    const base=s===1 && kr && a.uniform==='command'?a.trim:a.cloth
    const point=(x,y,z)=>[s*x*width,y,z]
    facet(mesh,[point(173,top+20,49),point(213,top,49),point(360,top+42,42),
      point(389,top+91,54),point(294,top+81,125),point(199,top+63,132)],base,30,1.04)
    if(work||flight) {
      mesh.patch([[-28,.4],[-22,1],[-16,.72],[17,.68],[22,1],[28,.45]].map(([d,k])=>
        [[211,327,85],[191,354,139],[159,399,152],[135,475,166],[127,540,170]]
          .map(([x,y,z])=>pattern(v(s*(x*width+d),y,z,work?'#e4a544':a.trim,k),y,28-Math.abs(d)))))
      if(work)facet(mesh,[point(119,397,160),point(194,395,154),point(184,431,163),point(110,433,170)],'#302d30',6)
    }
    if(!kr && s===1 && !work) for(const offset of [0,60]) {
      mesh.curved([[0,.85],[32,.65]].map(([d,k])=>[[188,331,71],[179,349,126],[60,469,158],[15,529,177]]
        .map(([x,y,z])=>pattern(v((x+offset+d)*width,y+offset*.17,z,a.trim,k),y,d))))
    }
  }
  if(kr)facet(mesh,[[-223,529,170],[-72,444,154],[179,358,147],[137,409,152]],a.trim,9,.44)
  mount(r,mesh,actor,'Collar, chest and duty kit',r.detail)
  accessories(actor,a)
}

export function mantle(r) {
  const {actor,a}=r
  const glow=new Surface()
  sweep(glow,[[0,150,-49,40],[0,243,-40,57],[0,340,-48,68],[0,469,-88,155,69]],a.skin,14)
  const count=['command','flight','civilian','engineering'].indexOf(a.uniform)
  for(const s of sides) {
    const fan=joint(actor,'Mantle pivot',0,452,0)
    const shell=new Surface()
    for(let j=0;j<5;j++) {
      const reach=144+62*j+(j%2)*16+(count===0?30:0), y=243+39*j+(count===2?27:0)
      facet(shell,[[0,483,72-j*16],[s*(60+53*j),y+56,4-j*12],[s*reach,y,-24-j*9],
        [s*(reach-55),y+144,22-j*20],[s*(126+45*j),548,-27-j*12],[0,562,1-j*14]],
        j%2===0?a.skin:a.cloth,47,1-j*.12)
      if(a.accessory!=='none' && j<({pin:1,sash:2,guard:4}[a.accessory]||0))
        facet(shell,[[s*49,439,99],[s*(reach-34),y+50,46],[s*(reach-70),y+94,62]],a.trim,14,1.4)
    }
    mount(r,shell,fan.body,'Light vanes',r.detail)
    r.moves.push(p=>{fan.bone.rotation.z=s*(p.breath*.03+p.flare*.07)})
    facet(glow,[[0,483,143],[s*91,307,21],[0,365,88]],a.hairColor,31,1.47)
  }
  mount(r,glow,actor,'Luminous core',r.detail)
}
