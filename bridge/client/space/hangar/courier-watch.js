import {seedOf,randomUnit} from '../../hangar-traffic.js'

// Draw a whole set without replacement. A new set can start anywhere
// except on the previous one's last card. Only the head pair may switch,
// so a distant seek never needs to look back more than one shuffle.
export function rota(seed,name,day,cards,opening) {
  if(day===0)return opening
  const n=cards.length,index=day>0?day-1:day
  const block=Math.floor(index/n),i=index-n*block
  function shuffle(b){
    const r={seed:seedOf(seed,name,b,'rota')}
    const a=cards.slice()
    for(let j=n-1;j>0;j--){
      const k=Math.floor(randomUnit(r)*(j+1))
      const t=a[k];a[k]=a[j];a[j]=t
    }
    return a
  }
  const hand=shuffle(block)
  if(i<2&&hand[0]===(block===0?opening:shuffle(block-1)[n-1]))return hand[1-i]
  if(block===-1&&i>=n-2&&hand[n-1]===opening)return hand[2*n-3-i]
  return hand[i]
}

const checks=['drive','trip','undercarriage','ramp','inspection photos','cooling fins','seal']
const duties=['clock off','log the light test','airframe survey','walk the line']
const meals=['quick bite','chart a route','shore leave','postcard','stay for a chat','home port']
const handovers=['seal check','manifest','damaged clasp','dispatch']
const stand=['at the stand','lookout','signal practice','take a break']
const road=['watch the lane','across for a photo','at the stand','across for a break']

export function assignment(deck,day) {
  const {slot:{seed},crossing,cab,hotel}=deck
  const key=seedOf(seed,'shore leave',day)
  const morning=seed%13===0
  const opening=!morning&&seedOf(seed,'shore leave',0)%5===1?'trip':'drive'
  const inspect=d=>rota(seed,'airframe',d,checks,opening)
  const previous=day!==0&&inspect(day-1)==='trip'
  const locked=d=>d!==0&&(seedOf(seed,'breaker',d,'earth')>>>8)%3===0
  const check=previous?(locked(day-1)?'replace fuse':'cold start'):inspect(day)
  const fault=check==='trip'&&locked(day)
  // One consignment per three shifts, sometimes arriving one shift
  // early. Leave a clear watch even at the boundary of two dispatches.
  const i=Math.abs(day),batch=Math.floor((i+1)/3)
  const freight=!day||i===3*batch-(seedOf(seed,batch,'dispatch')>>>8&1)
  const duty=freight?rota(seed,'case',day<0?-batch:batch,handovers,'seal check'):
    rota(seed,'evening',day,duties,'clock off')
  const local=rota(seed,'outing',day,crossing?road:stand,'opening')
  const stop=hotel&&rota(seed,'Tideline',day,meals,'opening')
  const meal=!!hotel&&(day===0?morning||key%4!==2:stop!=='home port'&&stop!=='shore leave')
  const trip=day===0?'opening':meal?stop:stop==='home port'?'at the stand':
    cab&&(hotel||local!=='at the stand')?'pay a visit':local
  // Dispatches alternate with unhurried relief calls. A rushed pilot
  // can only step out on a dispatch, never on the following watch.
  const hurry=day===0?morning||key%3===0:day%2===0&&seedOf(seed,day,'call')%3!==1
  return {day,key,check,fault,freight,duty,meal,trip,hurry}
}


// The galley owns the ramp while a diner is carrying a tray. Read its
// actual windows, including a second meal that may begin in this watch.
export function galley(lunch,epoch,period){
  if(!lunch)return []
  const windows=[]
  // Watches run for at most 948 seconds. A galley cycle lasts at least
  // 604 seconds, so even a watch straddling two seams needs three reads.
  let t=epoch
  for(let i=0;i<3&&t<epoch+period+3;i++){
    const table=lunch.seek(t),offset=table.epoch-epoch
    for(const [a,b] of table.open){
      const first=a+offset-2.32,last=b+offset+2.32
      if(last>0&&first<period)windows.push([first,last])
    }
    t=table.epoch+lunch.period
  }
  return windows.sort((a,b)=>a[0]-b[0])
}

export function clearAt(windows,start,duration){
  if(windows)for(const [from,to] of windows){
    if(start+duration<=from)break
    if(start<to)start=to
  }
  return start
}
