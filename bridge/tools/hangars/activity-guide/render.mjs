import { day, passengerArticle } from './day.mjs'
import { readFileSync } from 'node:fs'
const read=name=>readFileSync(new URL(name,import.meta.url),'utf8')
const esc=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const fmt=n=>n.toLocaleString('en-US')
const title=s=>s.charAt(0).toUpperCase()+s.slice(1)
const clock=t=>[t/3600,t/60%60,t%60].map(n=>String(Math.floor(n)).padStart(2,'0')).join(':')
const icons={
  ship:'M12 2 2 21l10-5 10 5L12 2Zm0 14V9',
  search:'M18 10a8 8 0 1 0-16 0 8 8 0 0 0 16 0Zm-2 6 6 6',
  plus:'M5 12h14M12 5v14',
  chevron:'m7 10 5 5 5-5',
  clock:'M22 12a10 10 0 1 0-20 0 10 10 0 0 0 20 0ZM12 6v6l4 2',
  list:'M7 5h14M7 12h14M7 19h14M2 5h1M2 12h1M2 19h1',
  box:'M12 1 2 6v12l10 5 10-5V6L12 1ZM2 6l10 5 10-5M12 11v12M7 3.5l10 5V13',
  back:'M19 12H4m6-6-6 6 6 6'
}
function icon(name){return `<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[name]}"/></svg>`}
const alternate={
  overview:'Lantern Quay from the bridge, with the hotel to port and the control tower to starboard',
  lift:'A Kraylor operator pushing a loaded lift past the gate boards',
  amber:'A dockworker meets the operator at the amber cargo ship',
  tower:'Trucks below the control gallery and a taxi stand',
  hotel:'The Tideline Hotel, rooftop and ground stands',
  roast:'A Kraylor barista at Orbit Roast, with the brewer, menu and bottle shelves behind the counter',
  hamper:'A porter raising a wide linen hamper to the flatbed',
  optics:'A Ktlitan collecting a long optics case from the flatbed'
}
const image=(files,name)=>files[name]?`<img src="${files[name]}" alt="${alternate[name]}" width="1008" height="568" loading="lazy">`:''
const related={
  'taxi-exit':'passenger','brew-cup':'passenger','clear-cup':'passenger',
  'coach-trip':'passenger','en-route-coffee':'passenger','enter-hotel':'passenger',
  hire:'lift',out:'lift','load lift':'lift',crossing:'lift','check-signed':'lift',
  truck:'truck','truck-end':'truck',
  'lift-spill':'lift-spill','lift-queue':'lift-spill','lift-reload':'lift-spill','lift-retry':'lift-spill',
  'case-spar':'lift-spill'
}
function card(c,files,bay){
  const film=files.replays?.[related[c.probe]]?related[c.probe]:null
  const {area,examples,id,where,text,extra,title:heading,state,sources,ids}=c
  const match=c.examples.length>0
  const badges=ids.map(s=>`<code>${esc(s)}</code>`).join(' ')
  const bookings=examples.map(q=>q.side?
    `<li><time>${clock(q.start)} – ${clock(q.end)}</time> ${title(q.side)} · ${esc(q.id)}</li>`:
    `<li><time>${clock(q.t)}</time> ${esc(q.where)}${q.detail?' · '+esc(q.detail):''}</li>`).join('')
  return `<details class="entry" id="${id}" data-state="${state}" data-area="${esc(area)}" data-timed="${match}" data-local="${!!c.local}"${film?' data-replay="'+film+'"':''}>
    <summary><div class="identity"><strong>${esc(heading)}</strong><p>${esc(text)}</p></div>
      <span class="badge ${state}">${match?icon('clock'):''}${state}</span><span class="plus">${icon('plus')}</span></summary>
    <div class="more">
      <div><h4>${esc(where)}</h4>${extra?`<p>${esc(extra)}</p>`:''}
      ${film?`<a class="watch" href="#journey-${film}">${film==='lift-spill'?'Watch a later example':film==='truck'?'Watch a delivery':'Watch this trip'} in Journeys →</a>`:''}
      ${ids.length?`<div class="tokens">Lua ${badges}</div>`:''}
      ${match?`<details class="timings"><summary>${icon('clock')} Bay ${bay} · ${examples.length>1?'show '+examples.length+' slots':'example at '+clock(examples[0].t)} ${icon('chevron')}</summary><ul>${bookings}</ul><p>Elapsed simulation time in the sample run. Jobs may begin before a camera sees them.</p></details>`:''}
      <p class="source">${match?'Schedule and source':'Source'} · ${sources.map(s=>`<code>${esc(s)}</code>`).join(' ')}</p>
      </div>${image(files,c.image)}
    </div>
  </details>`
}

function schedule(review,cards){
  const byId=new Map(cards.flatMap(c=>c.ids.map(id=>[id,c])))
  const sides=[...new Set(review.slots.map(q=>q.side))]
  const slots=review.slots.slice().sort((a,b)=>a.start-b.start)
  return `<section class="pane" id="schedule" hidden>
    <h2>At the four piers</h2>
    <p class="intro">Follow the first rotation at Bay ${review.bay}. Each side has its own clock. A scene already under way at the start shows 00:00:00. Select any job to open its guide entry.</p>
    <div class="bar sides"><button data-side="" aria-pressed="true">All sides</button>${sides.map(s=>`<button data-side="${s}" aria-pressed="false">${title(s)}</button>`).join('')}</div>
    <div class="lines">${slots.map(q=>{
      const c=byId.get(q.id)
      return `<a class="slot" data-face="${q.side}" href="#${c.id}"><time>${clock(q.start)} <span>– ${clock(q.end)}</span></time><span>${title(q.side)}</span><b>${esc(c.title)}</b><code>${esc(q.id)}</code></a>`
    }).join('')}</div>
  </section>`
}
function replay(files,key,label,fallback=''){
  const clip=files.replays?.[key]
  if(!clip)return fallback
  return `<figure class="replay">
    <video controls playsinline muted preload="none" aria-label="${esc(label)}" width="864" height="486" poster="${clip.poster}" src="${clip.src}"></video>
    <figcaption>In-game footage · condensed · silent</figcaption>
    <div class="chapters">${clip.chapters.map(([t,action])=>`<button type="button" data-seek="${t}"><time>${clock(t).slice(3)}</time>${esc(action)}</button>`).join('')}</div>
    <p role="status" hidden></p></figure>`
}
function truckArticle(truck,files){
  if(!truck)return ''
  return `<h2 id="journey-truck">A case on the open flatbed</h2>
    <p class="intro">A ${title(truck.sender)} porter loads the case at the kerb. At the other stand a ${title(truck.recipient)} porter collects it. Each porter stays with their own ship.</p>
    <div class="spread"><div><div class="eyebrow">Short route · elapsed time</div>
    <ol class="trace">${truck.stops.map(([t,what])=>`<li><time>${clock(t)}</time><span>${esc(what)}</span></li>`).join('')}</ol>
    <p>Seal <code>${truck.lot}</code> travels from <code>${truck.from}</code> to <code>${truck.to}</code>.</p>
    <p class="source">From <code>road-freight.js</code> and <code>flatbed-loading.js</code></p></div>
    <div>${replay(files,'truck','Pickup, road journey and handoff at the receiving stand',image(files,'tower'))}</div></div>`
}
function spillArticle(run,files){
  if(!run)return ''
  const day=1+Math.floor(run.time/86400)
  const cargo=run.pickup.map(({seal,kind})=>{
    const label=kind==='spar'?'Optics':kind==='trunk'?'Linen':'Case'
    return label+' <code>'+seal+'</code>'
  }).join(' · ')
  return `<h2 id="journey-lift-spill">When the queue backs up</h2>
    <p class="intro">A truck tips near Bay ${run.bay}. ${Math.round(run.time-run.tipped)} seconds later a ${run.vehicle} clips a loaded hover lift in the queue. The ${title(run.operator)} operator calls a ${title(run.mate)} crewmate over. Together they get all ${run.pickup.length} cases back aboard the lift and finish the delivery.</p>
    <div class="spread"><div><div class="eyebrow">Day ${day} · outside the first 24 hours</div>
    <ol class="trace">${run.stops.map(([t,what])=>`<li><time>${clock(t%86400)}</time><span>${esc(what)}</span></li>`).join('')}</ol>
    <p>In pickup order · ${cargo}</p>
    <p>Each seal matches the loading list at <code>${run.from}</code> and the receiving list at <code>${run.to}</code>.</p>
    <p class="source">The same map and seed, sampled at ${run.time.toFixed(3)} seconds. Times above are within day ${day}. This example comes from a separate check of <code>freight-orders.js</code>, <code>lift-contact.js</code> and <code>lift-recovery.js</code>.</p></div>
    <div>${replay(files,'lift-spill','A tractor strikes a loaded lift and the crew recover the freight',image(files,'tower'))}</div></div>`
}
function article(review,files){
  const trip=review.tour
  if(!trip)return ''
  const name=title(trip.operator)
  return `<section class="pane" id="delivery" hidden>
    ${passengerArticle(review.passenger,replay(files,'passenger','Taxi, coach, coffee and hotel arrival',image(files,'hotel')))}
    <h2 id="journey-lift">A delivery by hover lift</h2>
    <p class="intro">A ${name} operator takes ${trip.count} cases to another launch. The return leg matters too. The lift goes back to ${trip.hire?'the rental bay':'its own stand'} and the operator returns to the original ship.</p>
    <div class="spread"><div><div class="eyebrow">Sample run · elapsed time</div>
    <ol class="trace">${trip.stops.map(([t,what])=>`<li><time>${clock(t)}</time><span>${esc(what)}</span></li>`).join('')}</ol>
    <p>Two launch registrations <code>${trip.from}</code> → <code>${trip.to}</code>. The dispatcher checks both ships’ availability, including the operator’s trip home.</p>
    <p class="source">From <code>freight-orders.js</code> and <code>lift-route.js</code></p></div>
    <div>${replay(files,'lift','Return trip with a loaded hover lift',image(files,'lift')+image(files,'amber'))}</div></div>
    ${truckArticle(review.truck,files)}
    ${spillArticle(review.spill,files)}
  </section>`
}

export function render({cards,states,review,files}){
  const areaOrder=['Flights','Passengers','Freight','People','Food & drink','Games & shows','Transport','Visiting ships','Repairs','Incidents','Rescue','Player ship']
  const areas=[...new Set(areaOrder.concat(cards.map(c=>c.area)))].filter(a=>cards.some(c=>c.area===a))
  const names=cards.flatMap(c=>c.ids).length
  const wired=cards.filter(c=>!['Optional','Inactive','Preview'].includes(c.state)).length
  const used=Object.keys(states).filter(k=>cards.some(c=>c.state===k))
  const tab=(id,ico,name)=>`<button data-pane="${id}" aria-pressed="${id==='index'}">${icon(ico)}${name}</button>`
  const area=(a='')=>`<button data-filter="${esc(a)}" aria-pressed="${a===''}">${esc(a||'Everything')}<small>${cards.filter(c=>!a||c.area===a).length}</small></button>`
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Lantern Quay · Activity guide</title><style>${read('guide.css')}</style></head>
<body><div class="page"><header>
<div class="brand"><span>${icon('ship')} EMPTYEPSILON</span><span>FIELD GUIDE <i> / </i> LOCAL BUILD</span></div>
<div class="cover"><div class="hero">
  <div class="eyebrow">Orbital station &nbsp; / &nbsp; Activity guide</div>
  <h1>Lantern Quay</h1>
  <p>Find out what crews do between flights, where to watch and what brings each scene to life.</p>
  <div class="stats"><span><b>${wired}</b> in play</span><span><b>${names}</b> Lua scene names</span><span><b>${areas.length}</b> categories</span></div>
</div><div class="scenery">${image(files,'overview')||`<div class="radar">${icon('ship')}</div>`}</div></div>
</header>
<nav aria-label="Guide sections">${tab('index','list','Activities')}${tab('schedule','clock','Pier schedule')}${review.tour?tab('delivery','box','Journeys'):''}${tab('day','ship','Day 1')}</nav>
<details class="method"><summary>How to read this guide ${icon('chevron')}</summary>
<div class="spread"><div><h3>What counts</h3><p>Each row groups a behaviour and its variations. Similar Lua scenes can share a row. The ${names} names belong to one part of the station. Traffic, visitors and other systems add their own routines.</p>
<p>“In play” includes automatic scenes and those that need the right trigger at Lantern Quay. Select “Other setups &amp; previews” to see the ${cards.length-wired} entries outside this count. Check the Day 1 tab for ships that leave, branches that didn’t come up and the incident log. The guide reflects local game sources. A released website can differ.</p>
<h3>Sample run</h3><p>Docked · Orbital · Seed 1 · ${esc(review.ship)} · Bay ${review.bay}. The schedule uses simulation time at normal speed. It checks ${review.slots.length} pier slots and the first 24 hours of local flights.</p>
<p>The dispatcher scheduled ${fmt(review.calls)} landings across ${review.ships} local stands, ${review.jobs} hover lift jobs and ${review.trucks} flatbed jobs. These are bookings. The time, view, ship and crew determine what you can actually see.</p>
${files.replays?'<p>Choose “With in-game footage” to find scenes with a replay. The times in the log follow the simulation. The buttons under each video jump within the edited clip.</p>':''}
<p>Expand a row to find where to look, possible outcomes and the source paths relative to <code>bridge/</code>. A clock means the game schedule selected that example. Other rows come from following the code that runs a scene. Neither check guarantees a rendered sighting.</p>
</div><div class="key">${used.map(k=>`<div><span class="badge ${k}">${k}</span><p>${esc(states[k])}</p></div>`).join('')}${image(files,'hotel')}</div></div>
</details>
<main><section class="pane" id="index">
<div class="filters">
<div class="search"><label>${icon('search')}<input id="query" type="search" autocomplete="off" aria-label="Search all activities" placeholder="Search ships, activities or Lua names"></label>
<label class="select conditions"><select aria-label="Availability" id="status"><option value="">All conditions</option><option value="active">In play here</option><option value="outside">Other setups &amp; previews</option>${used.map(k=>`<option value="${k}">${k} (${cards.filter(c=>c.state===k).length})</option>`).join('')}<option value="timed">With sample times</option>${files.replays?'<option value="filmed">With in-game footage</option>':''}</select>${icon('chevron')}</label></div>
<label class="select compact"><select aria-label="Activity category" id="area"><option value="">All categories</option>${areas.map(a=>`<option>${esc(a)}</option>`).join('')}</select>${icon('chevron')}</label>
<div class="bar categories">${area()}${areas.map(a=>area(a)).join('')}</div></div>
<div class="counts"><span id="count" aria-live="polite">${cards.length} entries</span><button id="reset" hidden>Reset filters</button><button id="toggle" aria-expanded="false">Expand all</button></div>
<div id="results">${areas.map(a=>`<section class="category"><h2>${esc(a)} <span></span></h2>${cards.filter(c=>c.area===a).map(c=>card(c,files,review.bay)).join('')}</section>`).join('')}</div>
<p id="empty" hidden>No matches. Try a shorter phrase or reset the filters.</p>
</section>
${schedule(review,cards)}${article(review,files)}${day(review,cards)}
</main>
<footer>Lantern Quay · EmptyEpsilon <a href="#top">↑ Back to top</a></footer>
</div><script>${read('guide.js')}</script></body></html>`
}
