import * as T from 'three'
import {pixels} from './assembly.js'
import {offset} from './plan.js'

const names=['','KITE','CARGO','SPRINT','TWIN']
const codes={kite:1,launch:2,single:3,twin:4}
const phases=['CLEAR','INBOUND','BOARDING','UNLOADING','LOADING','DEPARTING','ON STAND','CHECKS','OUTBOUND','PARKED',
  'FUELING','SERVICE','LAYOVER','TRANSFER','DISPATCH']
const colors=['#82eac5','#9dd9ff','#ffcf78','#9de7ec','#ffcb76','#ffaa58','#b9d8e7','#ebe3c2','#7fbce4','#d5dddf',
  '#efb15a','#99dce2','#add6f3','#7fe5ca','#efd778']
const rowHeight=720/phases.length
const work={fuel:10,diagnose:11,parts:11,fit:11,liberty:12,photo:12,trade:13,contract:13,charter:2,
  clearance:14,standby:7,survey:7,unload:3,load:4}

export function departureStrip(state){
  if(!state.present)return 0
  if(!state.route)return 9
  if(!state.grounded)return state.outbound?8:1
  if(state.left<5)return 5
  const order=state.order?.kind
  const status=order==='consignment'?(state.order.part.load?3:4):work[order]??6
  if(state.open<.03)return status
  if(state.visit.type==='launch'||state.visit.type==='kite'){
    // Find the trip actually on the steps, even with several return
    // loads in one visit or a passenger boarding after a long wait.
    for(const c of state.connections){
      if(c.local&&c.lot!=null)continue
      const dt=state.age-(c.step??c.at)
      if(c.board?dt>=-1&&dt<=18:dt<=0&&dt>=-18)return c.board?(c.haul?4:2):3
    }
    return status
  }
  return 7
}

// The rows are small, stationary crops of a single atlas. No canvas redraws,
// streaming textures or shader variants when a flight changes status.
function artwork(c) {
  const navy='#05131d',ivory='#ffe6ac',gold='#f0ac54'
  const rect=(color,...bounds)=>{c.fillStyle=color;c.fillRect(...bounds)}
  function type(color,value,size,x,y,width){
    c.font='bold '+size+'px Menlo, monospace'
    c.fillStyle=color
    c.textAlign='center'
    c.fillText(value,x,y,width)
  }
  function polygon(color,pts){
    c.fillStyle=color
    c.beginPath()
    for(const [x,y] of pts)c.lineTo(x,y)
    c.closePath()
    c.fill()
  }
  rect(navy,0,0,1024,1024)
  c.save()
  c.scale(1,rowHeight/72)
  for(let row=0;row<phases.length;row++){
    const y=72*row
    const key=colors[row]
    rect('#0b222a',4,y+4,1016,64)
    if(row<2){
      rect(gold,7,y+6,87,60)
      type(navy,'AB'[row],61,51,y+58,62)
    }
    if(row<names.length)type('#e4f2fa',names[row],56,234,y+56,244)
    rect('#41636c',370,y+10,3,53)
    rect(key,415,y+17,12,38)
    type(key,phases[row],52,604,y+55,305)
    if(row<2){
      const flip=row?-1:1
      c.save()
      c.translate(892,y+36)
      c.scale(flip,1)
      for(let i=-1;i<=1;i++)
        polygon('#81d2d1',[[-24+i*59,-24],[-4+i*59,-24],[20+i*59,0],[-4+i*59,24],[-24+i*59,24],[0+i*59,0]])
      c.restore()
    }
  }
  c.restore()
  // A cast brass wing badge and the two directions to the rooftop gates.
  rect('#10333b',4,724,1016,94)
  type(ivory,'T I D E L I N E',83,512,803,693)
  for(const s of [-1,1]){
    c.save()
    c.translate(512+s*366,771)
    c.scale(s,1)
    polygon(gold,[[0,0],[29,-29],[58,0],[29,29]])
    for(let i=0;i<3;i++)rect(ivory,71-i*9,-28+21*i,65-i*7,12)
    c.restore()
  }
  for(let i=0;i<2;i++){
    const x=i*512
    rect('#133440',x+4,833,504,183)
    rect(gold,x+6,836,9,174)
    rect(gold,x+497,836,9,174)
    type(ivory,'AB'[i],156,x+256,980,182)
    for(let j=0;j<3;j++){
      const a=x+(i?360:151)+(i?40:-40)*j,f=i?1:-1
      polygon('#92e1dd',[[a,872],[a+f*36,925],[a,978],[a-20*f,978],[a+f*16,925],[a-20*f,872]])
    }
  }
}

export function gateBoards(root,stands){
  const vertices=[],coords=[],indices=[],panels=[]
  function face(base,x,y,z,w,h,u,v,u1,v1){
    const i=vertices.length/3
    for(const dy of [-1,1])for(const dx of [-1,1]){
      const p=offset(base,x+dx*w/2,z)
      vertices.push(p.x,base.y+y+dy*h/2,p.z)
      coords.push((dx<0?u:u1)/1024,1-(dy>0?v:v1)/1024)
    }
    indices.push(i,i+1,i+2,i+2,i+1,i+3)
    return i
  }
  for(const {pad,read} of stands){
    const {base,roof,s}=pad
    function board(w,h,y,z,reverse){
      const id=s>0?1:0
      const right=reverse?!id:id
      const edge=w*.5
      function line(left,right,u,u1,row=0){
        const x=(left+right)*w*.5-edge
        return face(base,reverse?-x:x,y,z,(reverse?-1:1)*w*(right-left),h,u,rowHeight*row+3,u1,rowHeight*(row+1)-3)
      }
      line(0,.125,8,97,id)
      const type=line(.125,.451,102,371)
      const phase=line(.451,.857,395,776)
      line(.857,1,788,996,right?0:1)
      panels.push({type,phase,read,last:-1})
    }
    if(roof){
      board(10.868,1.205,5.564-s*.642,3.058,false)
      if(s===1)face(base,0,7.401,3.058,10.868,1.013,9,726,1015,814)
      face(base,s*1.985,1.728,2.902,3.659,1.376,s<0?6:518,835,s<0?506:1018,1014)
    }else{
      board(4.037,.536,2.116-s*.318,2.553,false)
      board(4.037,.536,2.116+s*.318,-2.553,true)
    }
  }
  const g=new T.BufferGeometry()
  const uv=new T.Float32BufferAttribute(coords,2).setUsage(T.DynamicDrawUsage)
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  g.setAttribute('uv',uv)
  g.setIndex(indices)
  const map=typeof document==='undefined'?null:pixels(1024,1024,artwork)
  const mesh=new T.Mesh(g,new T.MeshBasicMaterial({map,toneMapped:false,side:T.DoubleSide,
    polygonOffset:true,polygonOffsetUnits:-2}))
  mesh.name='Transfer · departure boards'
  root.add(mesh)
  function change(start,row){
    for(let i=0;i<4;i++)uv.setY(start+i,1-(rowHeight*row+(i>=2?3:rowHeight-3))/1024)
  }
  return t=>{
    let dirty=false
    for(const line of panels){
      const p=line.read(t)
      const phase=departureStrip(p),type=p.present?codes[p.visit.type]:0
      const key=phase+type*phases.length
      if(key===line.last)continue
      dirty=true
      line.last=key
      change(line.type,type)
      change(line.phase,phase)
    }
    if(dirty)uv.needsUpdate=true
  }
}
