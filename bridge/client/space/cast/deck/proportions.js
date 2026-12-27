// Both the deck population and the fitting room use these measurements.
// Values run from zero to one. Column order is shared by every cut.
export const fields=['weight','shoulders','chest','bust','bustHeight','waist','belly','hips','dip','seat','thigh']
export const cuts={
  'Lean':          [ .08,.19,.27,.14,.56,.16,.17,.23,.45,.27,.24 ],
  'Athletic':      [ .26,.86,.66,.39,.68,.29,.24,.46,.63,.45,.64 ],
  'Defined waist':[ .38,.39,.47,.64,.53,.13,.28,.89,.61,.85,.77 ],
  'Full hips':     [ .58,.28,.41,.33,.41,.35,.48,.92,.87,.94,.95 ],
  'Broad frame':   [ .66,.97,.91,.22,.59,.56,.41,.62,.35,.56,.78 ],
  'Full middle':   [ .82,.48,.57,.56,.36,.91,.95,.46,.31,.56,.66 ],
  'Heavyset':      [ .99,.71,.73,.63,.34,.88,.86,.83,.22,.86,.94 ]
}

const profiles=Object.values(cuts)
const salts=[1337,109,4517,9571,7123,8627,6143,227,3877,8039,9791]
const centers=[.425,.45,.48,.45,.53,.42,.37,.465,.44,.48,.55]
const spreads=[.30,.49,.49,.66,.46,.48,.47,.49,.65,.55,.49]
const {imul}=Math
const clamp=n=>Math.max(0,Math.min(1,n))

function draw(seed,salt){
  let n=imul(seed^salt,0x21f0aaad)
  n=imul(n^(n>>>16),0x735a2d97)
  return ((n^(n>>>15))>>>0)/4294967296
}

// Three quarters of the crew gather around the familiar midrange. Each
// cut also has seven gently varied draws for every exact preset. The last
// eight buckets let all eleven axes vary freely, including both limits.
export function seededBuild(a,overrides){
  const bucket=Math.floor(256*draw(a.seed,7919))
  const profile=bucket>=192&&bucket<248?profiles[Math.floor((bucket-192)/8)]:null
  const bias=a.weight-.5
  const build={}
  for(let i=0;i<fields.length;i++){
    const key=fields[i],override=overrides?.[key]
    const u=draw(a.seed,salts[i])-.5
    let value
    if(Number.isFinite(override))value=override
    else if(bucket<192){
      const center=key==='bust'&&a.sex==='male'?.16:centers[i]
      const spread=key==='bust'&&a.sex==='male'?.23:spreads[i]
      const shared=key==='bustHeight'?.16*(.5-a.age):key==='dip'?0:(key==='weight'?.26:.145)*bias
      value=center+spread*u+shared
    }else if(profile){
      value=profile[i]+(bucket%8===0?0:.31*u+.06*bias)
    }else if(key==='bust'&&a.sex==='female'){
      // Reserve the largest fits for the tail of the free draws. A
      // manual measurement is always used as-is, including both limits.
      value=.44+.98*u+.92*Math.max(0,u-.4)
    }else value=.5+1.1*u
    build[key]=clamp(value)
  }
  return build
}
