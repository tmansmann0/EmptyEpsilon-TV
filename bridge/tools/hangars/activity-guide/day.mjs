// Day totals are derived from a single run of the actual mission planners.
// Keep them distinct from the count of grouped behaviours in the index.
const clock=t=>[t/3600,t/60%60,t%60].map(n=>String(Math.floor(n)).padStart(2,'0')).join(':')
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1)
const proof={steady:'Passed',crew:'Flash fire',bot:'Feed fire',leak:'Seal leak',burst:'Rupture'}
function summary(items){
  return `<dl class="totals">${items.map(([n,label])=>`<div><dt>${label}</dt><dd>${n.toLocaleString('en-US')}</dd></div>`).join('')}</dl>`
}
export function passengerArticle(trip,media){
  if(!trip)return ''
  return `<h2 id="journey-passenger">From the taxi to Tideline</h2>
    <p class="intro">Follow one ${cap(trip.who)} from the taxi gate (dispatch index ${trip.pad}). The same traveller steps out of the coach near the hotel. During the ride they are inside the vehicle and out of view.</p>
    <div class="spread"><div><div class="eyebrow">First coach trip · elapsed time</div>
    <ol class="trace">${trip.stops.map(([t,what])=>`<li><time>${clock(t)}</time><span>${what}</span></li>`).join('')}</ol>
    <p class="source">Traveller ${trip.seed} · <code>passenger-trips.js</code> and <code>passenger-ways.js</code></p></div>
    <div>${media}</div></div>`
}

function freight(review){
  const {spills,spill,equipment}=review
  return `<h3>What did the lifts carry?</h3>
    <p>The crews packed ${equipment.spar} long optics carriers and ${equipment.trunk} linen hampers alongside ordinary cases. The first day had ${spills.length} ${spills.length===1?'lift collision':'lift collisions'}.</p>
    ${spills.map(q=>`<p><time>${clock(q.time)}</time> · A ${cap(q.operator)} operator ${q.cause==='misjudged gap'?'misjudged a gap':'was caught in disrupted traffic'} and a ${q.vehicle} struck the lift. A ${cap(q.mate)} crewmate helped recover all ${q.pickup.length} cases. At <time>${clock(q.cross)}</time> the pair started across again.</p>`).join('')}
    ${spill?`<a class="watch" href="#journey-lift-spill">Compare a later collision caused by a queue · Day ${1+Math.floor(spill.time/86400)} →</a>`:''}`
}

export function day(review,cards){
  const {fleet:f,incidents:r,passenger:p}=review
  const parked=f.visitors.filter(s=>!f.flying.includes(s))
  const work=r.filter(q=>q.work)
  const long=work.filter(q=>q.finish>=1800).length
  const howMany=cards.filter(c=>c.examples.length).length
  const reasons=r.filter(q=>q.reasons?.includes('High side above stroke')).length
  const gap=cards.filter(c=>c.probe&&!c.examples.length)
  return `<section class="pane" id="day" hidden>
    <h2>One day at Lantern Quay</h2>
    <p class="intro">A 24-hour sample from the game’s schedules and collision solver. The run starts with the ${review.ship} parked at Bay ${review.bay} in Docked at Lantern Quay, Orbital, seed 1. Times are hours, minutes and seconds since mission start.</p>
    ${summary([[review.calls,'local landings'],[review.jobs,'hover lift jobs'],[review.trucks,'flatbed jobs'],...(p?[[p.walk,'hotel walks'],[p.bus,'hotel coach trips']]:[])])}
    <p>${howMany} guide entries have an example time from a selected schedule, a candidate slot or a simulated outcome. These counts cover specific systems. The guide also includes routines described from source that the sampler does not time. Camera visibility, live traffic and player actions can change what you see.</p>
    <div class="spread"><div><h3>Which ships actually leave?</h3>
      <p>${review.ships} local pads have routes. So do ${f.cabs} of ${f.taxis} taxi stands and ${f.scouts} scout stands. The separate visitor roster has ${f.visitors.length} hulls on the floor. Crown orbits outside.</p>
      <p><strong>Eligible to fly</strong><br>${f.flying.map(cap).join(', ')}</p>
      <p><strong>Stay at their stands</strong><br>${parked.map(cap).join(', ')}</p>
    </div><div><h3>Which branches didn’t come up?</h3>
      <p>${gap.length?'These choices have code paths in play, but the first day did not produce an example. Select a title to check the conditions.':'The timed branches all produced examples. Other routines appear in the source section of the index.'}</p>
      <div class="absent">${gap.map(c=>`<a href="#${c.id}">${c.title}</a>`).join('')}</div></div></div>
    ${freight(review)}
    <h3>How far do these stories go?</h3>
    <p>The hotel journey connects a taxi, a walk or coach ride, an optional coffee stop and the hotel door. There is no general bus trip to any bar. A round of drinks at a counter and a delivery to a ship have their own routines. Some pairs remember earlier meetings, but relationships and decisions stay within the systems that track them.</p>
    <h2>Express incidents</h2><p class="intro">Two lanes with parked neighbours. The table follows the express aircraft and the scout beside it. It excludes outer-rail events, roadside spills and manual player collisions.</p>
    ${summary([[r.length,'failed approaches'],[r.filter(q=>q.impact).length,'ship contacts'],[r.reduce((n,q)=>n+q.patients,0),'initial evacuations'],[work.length,'repair orders'],[long,'orders over 30 min']])}
    <p>${r.some(q=>q.handLines)?r.filter(q=>q.handLines).length+' recoveries used hand lines.':'None of these recoveries used hand lines.'} In ${reasons} cases the high side of the ship was out of the lift’s reach. A near miss only means the two hulls did not touch. Repair times include work, delays and sign-off.</p>
    <div class="lines"><table><thead><tr><th>Start</th><th>Neighbour</th><th>Outcome</th><th>Repair order</th><th>Length</th><th>Proof test</th></tr></thead>
      <tbody>${r.map(q=>`<tr><td><time>${clock(q.t)}</time></td><td>${q.label}</td><td>${q.impact?'Contact':'Near miss'}${q.patients?' · medical':''}</td><td>${q.work||'—'}</td><td>${q.finish?clock(q.finish):'—'}</td><td>${proof[q.proof]||'—'}</td></tr>`).join('')}</tbody>
    </table></div>
    <p class="source">Calculated by <code>tools/hangars/activity-guide/sample.mjs</code> and <code>incident-sample.mjs</code> from the local bridge sources.</p>
  </section>`
}
