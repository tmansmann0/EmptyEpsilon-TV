import { rig,sides } from '../cast/deck/geometry.js'
const {sin,cos,PI,max}=Math

// A little six-legged dock animal. The two middle feet share a diagonal
// with the outer pair on the other side, like a running tripod gait.
export function createPet(seed) {
  const {root,base,body:b,glow:g,joint,finish}=rig()
  const fur=[0xb6602f,0x57759e,0x98639b,0x5b948b][seed%4]
  const light=0xffdfa6,tips=0x322837,band=0xd34229
  const body=joint(base,'Ribcage',0,.344,0)
  const head=joint(body,'Snout',0,.128,.311)
  const tail=joint(body,'Tail',0,.058,-.337)
  const legs=[],ears=[]
  b.oval(body,fur,0,0,0,.234,.231,.415,16)
  b.oval(body,light,0,-.041,.046,.202,.207,.398,14)
  b.oval(head,fur,0,.018,.019,.273,.231,.258,16)
  b.oval(head,light,0,-.046,.164,.197,.136,.16,14)
  b.oval(head,tips,0,-.001,.309,.071,.042,.04)
  b.oval(body,band,0,.101,.278,.249,.179,.153)
  g.oval(body,0xffbc57,0,-.028,.389,.046,.053,.021)
  for(const s of sides){
    const ear=joint(head,'Tuft',s*.169,.173,-.056)
    ears.push({ear,s})
    b.rod(ear,fur,[0,0,0],[s*.127,.26,-.069],.088,.009)
    b.rod(ear,light,[.012*s,.039,.035],[s*.124,.245,-.063],.059,.003)
    b.oval(head,tips,s*.143,.071,.224,.053,.064,.034)
    g.oval(head,0xe6ffff,s*.153,.097,.254,.017,.018,.011)
    for(let i=-1;i<=1;i++) {
      b.rod(head,light,[s*.137,-.044,.233],[s*.339,i*.069,.269],.007,.002)
      const leg=joint(body,'Paw',s*.132,-.016,.227*i)
      b.oval(leg,fur,s*.04,-.094,0,.09,.137,.092)
      b.rod(leg,light,[s*.044,-.128,0],[s*.075,-.26,0],.051,.065)
      b.oval(leg,tips,.076*s,-.279,.032,.071,.05,.102)
      legs.push({leg,phase:(s===1?PI:0)+i*PI})
    }
  }
  b.rod(tail,fur,[0,0,0],[0,.115,-.203],.073,.082,12)
  b.rod(tail,tips,[0,.115,-.203],[0,.242,-.334],.081,.09,12)
  b.rod(tail,light,[0,.242,-.334],[0,.293,-.396],.091,.019,12)
  const {dispose}=finish()
  root.name='Whistleback'
  return {root,dispose,update(t,p){
    const move=Math.min(1,p.speed),eat=p.action==='pet'
    const phase=p.distance*PI*2/.874
    body.position.y=.344+.031*move*sin(phase*2)+.008*sin(t*3.7)
    body.rotation.x=eat?.119:move*.047*cos(phase)
    head.rotation.set(eat?.617+.195*sin(t*8):-.111+.147*sin(t*2.73),.418*sin(t*2.9)*(1-move),.144*cos(2*t))
    tail.rotation.y=.78*sin(t*8.1)
    tail.rotation.x=.184+.248*sin(4*t)
    for(const {leg,phase:k} of legs) {
      leg.rotation.x=.58*move*cos(phase+k)
      leg.position.y=-.016+.101*move*max(0,sin(phase+k))
    }
    for(const {ear,s} of ears)ear.rotation.z=s*(.343+.18*cos(4.67*t)+.193*sin(t*13.16)*move)
  }}
}
