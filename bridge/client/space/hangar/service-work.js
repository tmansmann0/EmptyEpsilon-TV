// Repair time is real station time. A bigger machine adds fittings and
// circuits. A harder hit adds tear-down and test work. Neither slows the
// animation clock, extends an idle pose or holds up the other runway.
const {min,max,sqrt,log1p,round}=Math
export function repairLoad(event,ship){
  const {solve,initial}=event
  const mass=(initial?.parkedMass??ship.mass??162000)/1000
  const area=(ship.w||17)*(ship.d||27)
  const size=sqrt(mass/162)*.56+sqrt(area/459)*.44
  const {level,work}=solve.damage
  const panels=solve.parts.filter(p=>p.cut?.side==='b').length
  const crushed=solve.impacts.reduce((v,h)=>v+max(0,h.lost||0),0)/1e6
  const load=log1p((.65*work+.35*crushed)/35)
  const factor=min(1.94,.56+.38*size+.24*load+.04*panels+.046*(level-2))
  return {mass,area,panels,work,level,crushed,size,load,factor}
}

// Hardpoints on the valve casting, in the nacelle service frame. The
// wrist goes around the socket. Low fasteners get a reversed handle.
export const studs=[
  [-.302,1.303,.608],[-.302,1.175,.59],[-.306,.951,.595],
  [-.139,1.382,.624],[.129,1.382,.624],[-.085,.867,.613],[.094,.867,.613]
]
const activities={
  release:[
    ['Disconnect return sensor','driver',3],['Cap the pressure tap','wrench',0],
    ['Drain trapped coolant','vent',2],['Undo the retaining plate','driver',1],
    ['Disconnect the bypass','wrench',2],['Match line markings','probe',4],
    ['Remove the lower saddle','driver',5],['Release the last clamp','wrench',6]
  ],
  manifold:[
    ['Map fractures in the seat','survey',1],['Remove crushed gasket','driver',2],
    ['Clean the inlet seat','purge',0],['Check spindle clearance','probe',5],
    ['Fit a new gasket','driver',6],['Dress the flange','braze',3],
    ['Straighten feed bracket','wrench',0],['Pressure clean the return','purge',2],
    ['Check for porosity','survey',5],['Clamp the flange','wrench',2],
    ['Rebuild seal carrier','driver',1],['Verify shaft spacing','probe',4]
  ],
  align:[
    ['Align pump coupling','probe',3],['Seat the upper retainer','driver',4],
    ['Fit the return elbow','wrench',2],['Test bearing drag','probe',1],
    ['Connect temperature lead','driver',3],['Seat the lower saddle','driver',5],
    ['Connect the bypass','wrench',0],['Purge entrained air','vent',2],
    ['Prime the feed line','driver',1],['Check flange runout','survey',5],
    ['Torque the unions','wrench',2],['Verify winding continuity','probe',6]
  ],
  valve:[
    ['Open the bleed port','wrench',0],['Flush the bypass','purge',2],
    ['Release inlet keeper','driver',1],['Clean the valve seat','probe',2],
    ['Check valve travel','survey',0],['Tighten keeper','driver',1],
    ['Reset return pressure','wrench',2],['Bleed the high point','vent',0]
  ],
  torque:[
    ['Trace the pressure drop','survey',3],['Isolate the branch','wrench',0],
    ['Exhaust residual pressure','vent',2],['Back off return collar','wrench',2],
    ['Check the flare angle','probe',1],['Resurface the joint','braze',2],
    ['Blow out filings','purge',2],['Check the bead','survey',0],
    ['Retighten the collar','wrench',2],['Recalibrate the switch','driver',3],
    ['Open the branch','wrench',0],['Confirm return pressure','probe',4]
  ],
  soak:[
    ['Cold pressure reading','probe',0],['Set bypass preload','wrench',2],
    ['Run at low pressure','run',0],['Inspect the shaft seal','survey',1],
    ['Open the return','wrench',0],['Run up to full load','run',2],
    ['Record thermal drift','probe',3],['Check hot alignment','survey',1],
    ['Back off the regulator','wrench',2],['Verify pressure decay','vent',0],
    ['Inspect after cooling','probe',4]
  ]
}
const extra=[
  ['Inspect threads','probe',1],['Test for shorts','probe',3],['Survey the mounting face','survey',4],
  ['Remove contamination','purge',2],['Correct bracket alignment','wrench',0],
  ['Chase a stripped thread','driver',1],['Tighten lower brace','wrench',6],['Check mounting stress','survey',0]
]
const sector=['Primary','Auxiliary','Standby','Cross-feed']
export function workSteps(part,seconds,load,random,stage,mark){
  const list=activities[part],passCount=max(1,round(seconds*load.factor/24.7))
  let step,old
  for(let n=0;n<passCount;n++){
    // Attend first and last points even on a light job. Larger circuits
    // need further passes and get extra inspections between them.
    const i=passCount<list.length?round(n*(list.length-1)/max(1,passCount-1)):n
    const branch=i>=list.length
    let [label,action,port]=branch?extra[(n+load.panels)%extra.length]:list[i]
    if(branch)label=sector[1+Math.floor((n-list.length)/extra.length)%3]+' · '+label
    if(action===old&&n%3===0)stage('Check tolerances','tablet',random(4.3,8.2),{part})
    const duration=action==='vent'?random(6.3,10.5):action==='run'?random(22,36):random(12.1,21.6)
    step=stage(label,action,duration,{part,port,index:n,total:passCount})
    if(!n||branch&&i===list.length||action==='braze'||action==='run'||n===Math.floor(passCount/2)){
      mark(step.at,label,part+n)
    }
    if(action==='vent'||action==='run'||action==='probe'||(n%4===3)){
      stage(action==='run'?'Log pressure and RPM':'Record readings','tablet',random(5.9,10.4),{part})
    }else stage(random(0,1)<.55?'Check the fit':'Inspect the seal','check',random(4.2,7.3),{part})
    old=action
  }
  return step
}
