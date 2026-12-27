import { seedOf, randomUnit } from './hangar-traffic.js'

// One independently seekable roster per face. Slots vary in length; a
// replacement lift only runs if the next job calls for a different craft.
export const faces=['bow','port','starboard','aft']
export const repairJobs=['diagnostic','lunch','delivery','starter','engine','panel','sparks','fire','tow','overhaul','short','parts']
export const cargoJobs=['loading','unloading','clearance','impound','arrest','stowaway','rush','misroute','fragile','shipment','quarantine','manifest']
export const leisureJobs=[
  'homecoming','flowers','portrait','tour','award','farewell',
  'escape','stray','fetch','feeding','nursery','chase',
  'lanterns','orrery','eclipse','dance','busker','parade',
  'regatta','cup','comeback','tiebreak','exhibition','rematch',
]
export const stories=[...repairJobs,...cargoJobs,...leisureJobs]
const leads={
  inspection:['fire','impound','portrait','regatta'],
  honours:['engine','clearance','award','lanterns'],
  maintenance:['panel','rush','stray','orrery'],
  freight:['unloading','starter','chase','cup'],
  reception:['homecoming','busker','overhaul','misroute'],
}
export function program(name) {
  const k=leisureJobs.indexOf(name)
  if(k>=0)return ['visitors','pets','show','race'][Math.floor(k/6)]
  return repairJobs.includes(name)?'shop':'cargo'
}
const kind=name=>leisureJobs.includes(name)?'plaza':repairJobs.includes(name)?'shop':'cargo'
export const isFreight=name=>cargoJobs.includes(name)
const stride=82,count=stories.length

// The same set of orders is staggered across the hall. Each role gets a
// full permutation before repeating any order. The seed also selects a
// separate outcome, delivery, cast, vehicle, argument and timing per order.
export function roster(crew,side) {
  const seed=crew.seed
  const phase=faces.indexOf(side)
  const offset=[0,17,34,52][phase]
  const custom=crew.scenes?.[side]
  const initial=leads[crew.activity]||leads.freight
  let cached=-1,deck
  function order(i) {
    if(custom?.length)return custom[((i%custom.length)+custom.length)%custom.length]
    const cycle=Math.floor(i/count)
    if(!deck || cycle!==cached) {
      const rng={seed:seedOf(seed,'orders',cycle)}
      function shuffle(names) {
        const result=names.slice()
        for(let j=result.length-1;j>0;j--) {
          const k=Math.floor(randomUnit(rng)*(j+1))
          ;[result[j],result[k]]=[result[k],result[j]]
        }
        return result
      }
      // In any round two of the four spaces take a break from port work.
      // Which two changes every round. The first shift often reflects the
      // posting, but a newly seeded station should not always greet you alike.
      const pin=cycle===0 && (seed>>>1)%3===0
      const source=names=>shuffle(names.filter(name=>!pin||!initial.includes(name)))
      // A random shuffle of the four doors can strand one window on
      // loading shifts for twenty minutes. Use a rotating assignment.
      // Each window gets 3 shop visits, 3 cargo and 6 leisure per block.
      // Neighbouring windows see different stories at the same time.
      const work=source(repairJobs),cargo=source(cargoJobs)
      const families=shuffle(['visitors','pets','show','race'])
      const [first,second]=initial.map(program).filter(p=>families.includes(p))
      if(pin && families.indexOf(first)%2===families.indexOf(second)%2) {
        const a=families.indexOf(first)
        ;[families[a],families[a^1]]=[families[a^1],families[a]]
      }
      const social=side=>source(leisureJobs.filter(name=>families.indexOf(program(name))%2===side))
      const pools=[social(0),work,social(1),cargo]
      const place=name=>isFreight(name)?3:repairJobs.includes(name)?1:(families.indexOf(program(name))%2)*2
      const corners=pin?initial.map(place):shuffle([0,1,2,3])
      const step=randomUnit(rng)<.5?1:-1
      const rows=randomUnit(rng)<.5?
        [0,1,1,2,2,3,0,1,2,3,3,0]:[0,1,2,2,3,3,0,1,1,2,3,0]
      deck=[]
      for(let j=0;j<rows.length;j++) {
        for(let k=0;k<4;k++) {
          const role=(corners[k]+rows[j]*step+4)%4
          deck[j+k*rows.length]=pin&&j===0?initial[k]:pools[role].pop()
        }
      }
      cached=cycle
    }
    return deck[((i+phase*count/4)%count+count)%count]
  }
  function boundary(i) {
    return i*stride-offset+(i===0?0:(seedOf(seed,side,'gate',i)%1201-600)*.01)
  }
  function at(t) {
    if(!(t>0))return 0
    let i=Math.floor((t+offset)/stride)
    if(t<boundary(i))i--
    else if(t>=boundary(i+1))i++
    return i
  }
  function entry(i) {
    const start=boundary(i),name=order(i),freight=isFreight(name)
    const id=seedOf(seed,'branch',side,i,name)
    const exchange=j=>j>0 && (kind(order(j))!==kind(order(j-1)) || kind(order(j))==='plaza' || j%3===0)
    let hull=i
    while(hull>0&&!exchange(hull))hull--
    const rng={seed:id}
    const pick=options=>options[Math.floor(randomUnit(rng)*options.length)]
    return {
      name,side,id,i,kind:kind(name),start,duration:boundary(i+1)-start,freight,up:exchange(i),down:exchange(i+1),
      paint:seedOf(seed,'yard',side,hull),
      fault:pick(['flame','fuse','smoke','leak']),
      helper:pick(crew.robots.length?['engineer','robot','partner','partner','robot']:['engineer','partner']),
      order:pick(['tea','seal','rations','battery','ticket','coolant']),
      market:pick(['cash','refusal','pair','underbid','inspection','argument','exchange','treat','fine']),
      visitor:pick(['entertainer','traveller','marshal','runner','vendor']),
      finish:pick(['eat','negotiate','scan','greet','help']),
      choose:pick,random:()=>randomUnit(rng),
    }
  }
  return {at,entry}
}
