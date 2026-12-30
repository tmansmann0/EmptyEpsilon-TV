import { classicMissions, exampleMissions } from './classic-missions.js'

export const defaultMission = 'legacy-34_cadet'
export const difficulties = ['Beginner', 'Intermediate', 'Advanced']
export const crewSizes = Array.from({length:16}, (_,index)=>index+1)
export const playFilters = [
  ['all', 'All types'],
  ['docking', 'Docking'],
  ['story', 'Story'],
  ['combat', 'Combat'],
  ['training', 'Training'],
  ['competitive', 'Competitive'],
  ['sandbox', 'Sandbox'],
  ['imported', 'Imported'],
]

const fleets = 'navy cuf usn tsn'
const teams = 'navy kraylor'
const coalition = 'kraylor exuari ghosts ktlitans'
const frontier = 'kraylor exuari independent'

// Crew ranges count everyone playing across ships or teams in the starting scenario.
// Factions are the primary sides in the briefing. Random contacts can vary.
function briefing(group, level, crewRange, player, involved = '', extra = {}) {
  const crew = crewRange.every(Number.isFinite) ? crewRange.join('–') : 'Any size'
  return {group, level, crew, crewRange, player:player.split(' ').filter(Boolean),
    involved:involved.split(' ').filter(Boolean), ...extra}
}

const briefings = {
  '34_cadet': briefing('story', 1, [2,4], 'navy', 'kraylor exuari independent', {
    docking:true, duration:'1–2 hr', story:3,
    summary:'Get clearance, dock at your home station and take your first patrol orders. Each return brings tougher assignments and upgrades for your Phobos.',
  }),
  '06_edgeofspace': briefing('story', 2, [3,5], 'navy', 'kraylor arlenians', {
    docking:true, story:5,
    summary:'Inspect damage to a frontier telescope and carry your report back to command. What the Apollo finds could unravel a fragile ceasefire.',
  }),
  'atlantis-watch': briefing('story', 2, [4,6], 'navy', 'tsn kraylor ghosts', {
    docking:true, story:5,
    summary:'Power up the new Atlantis at Shipyard-Gamma. Hear the yard officer and the jump carrier’s captain give their accounts of a disputed flight record before the trials turn into a live mission.',
  }),
  '22_rescue': briefing('story', 2, [4,6], 'navy', 'kraylor independent', {
    docking:true, duration:'30–60 min', story:4,
    summary:'Dock at an Independent station and send a boarding team to extract a scientist. Keep the approach and the route home clear.',
  }),
  '62_whatthedickens': briefing('story', 2, [3,6], 'navy', coalition, {
    docking:true, story:4,
    summary:'Dock at Somerset to begin a Christmas patrol. A strange sensor reading, an appeal from Bob Cratchit and a circuit of ominously named stations await.',
  }),
  '08_atlantis': briefing('story', 2, [4,6], 'navy', 'kraylor ghosts', {
    docking:true, story:4,
    summary:'Commission Atlantis-1 at Shipyard-Gamma, fly its weapons trials and board a jump carrier to investigate a signal in the nebula.',
  }),
  '05_beacon': briefing('story', 2, [4,6], 'navy', 'exuari independent', {
    docking:true, duration:'About 1 hr', story:4,
    summary:'A diplomat’s transport has gone missing near a frontier outpost. Follow the distress call and report back to Orion-5.',
  }),
  '07_gftp': briefing('story', 3, [5,6], 'navy', 'ktlitans ghosts arlenians', {
    story:4, summary:'A Ktlitan swarm interrupts a quiet mining patrol. Defend a secret station and use beam and shield frequencies to save compromised ships.',
  }),
  '00_basic': briefing('combat', 1, [2,4], 'navy', coalition, {
    summary:'Defend friendly stations and clear the sector. Try Easy with a Phobos for a new crew.',
  }),
  '02_surrounded': briefing('combat', 2, [2,5], 'navy', coalition),
  '03_waves': briefing('combat', 2, [3,6], 'navy', coalition),
  '10_empty': briefing('sandbox', 0, [1,Infinity], '', '', {factionLabel:'Game master’s choice'}),
  '20_training1': briefing('training', 1, [2,4], 'navy', 'exuari', {
    summary:'Learn to coordinate a Phobos crew and destroy an Exuari training ground.',
  }),
  '23_pirate': briefing('combat', 2, [3,6], fleets, 'independent exuari kraylor', {
    factionLabel:'Random human fleet', duration:'About 45 min', docking:true,
  }),
  '24_iris': briefing('story', 3, [4,6], fleets, coalition, {
    factionLabel:'Random human fleet', story:3,
  }),
  '27_liberation': briefing('story', 2, [3,6], fleets, 'exuari kraylor independent', {
    factionLabel:'Random human fleet', duration:'About 30 min', story:3,
  }),
  '29_surf': briefing('combat', 2, [3,6], 'navy', coalition, {
    summary:'Defend your bases against increasingly powerful waves of attackers. Fly alone or split the defense across several ships.',
  }),
  '30_brokenglass': briefing('story', 2, [3,6], 'navy', 'ghosts independent kraylor exuari', {
    docking:true, story:4,
    summary:'Take assignments from stations across the Zeta Belt. Keep the research teams safe and fly a checkpoint patrol through the debris.',
  }),
  '31_payload': briefing('combat', 2, [3,5], 'navy', 'kraylor independent', {
    docking:true, duration:'30+ min',
    summary:'Escort a freighter carrying flowers to the opposing station. Clear the route and stay close enough to steer the payload toward peace.',
  }),
  '32_devour': briefing('combat', 2, [3,6], 'navy', frontier),
  '33_early': briefing('training', 1, [3,5], 'navy', 'exuari kraylor arlenians', {
    docking:true,
    summary:'Request clearance, match frequencies and power down missiles for your first docking evaluation. Then practice scanning, combat and freighter assistance.',
  }),
  '39_locusts': briefing('combat', 2, [3,6], fleets, 'exuari', {factionLabel:'Random human fleet'}),
  '44_outpost': briefing('story', 3, [4,6], fleets, frontier, {
    factionLabel:'Random human fleet', duration:'1 hr to 5+ hr', story:4,
    summary:'Keep an isolated outpost alive with a ship that can barely defend itself. Expect a long fight far from home.',
  }),
  '47_scavenger': briefing('story', 3, [4,6], 'independent', 'navy exuari', {
    docking:true, duration:'2+ hr', story:4,
  }),
  '48_visitors': briefing('story', 2, [3,6], 'navy', 'exuari independent kraylor', {
    docking:true, duration:'15–50 min per job', story:4,
    summary:'Repel an attack and return to dispatch. Pick up work across several regions, from passenger transfers to an outbreak and intelligence jobs.',
  }),
  '49_allies': briefing('story', 2, [3,6], 'navy', 'arlenians kraylor exuari', {
    docking:true, duration:'About 30 min', story:3,
  }),
  '50_gaps': briefing('combat', 2, [3,5], 'navy', 'kraylor independent'),
  '51_deliverambassador': briefing('story', 2, [5,6], 'navy', 'kraylor independent', {
    docking:true, duration:'30–90 min', story:4,
  }),
  '53_escape': briefing('story', 3, [5,6], 'navy', 'kraylor independent', {
    docking:true, story:4,
    summary:'Break away from a Kraylor prison aboard a junked ship. Repair, scavenge and evade patrols long enough to dock at a friendly port.',
  }),
  '54_patrolduty': briefing('story', 2, [3,5], 'navy', 'kraylor independent', {
    docking:true, story:3,
    summary:'Patrol Asimov, Utopia Planitia and Armstrong. Dock at each station to log the leg and defend the route as trouble spreads.',
  }),
  '55_defenderhunter': briefing('combat', 3, [4,6], 'navy', 'kraylor independent', {
    docking:true, duration:'About 1 hr', summary:'Defend a home station under escalating attacks. Track the source of the raids while handling optional intelligence and rescue assignments.',
  }),
  '56_carrierturret': briefing('combat', 2, [5,8], 'navy', 'kraylor independent', {
    crew:'5–8 total', docking:true, summary:'Launch two fighters from a player-crewed carrier. Recover aboard to recharge and make long jumps while hunting the enemy station.',
  }),
  '57_shoreline': briefing('combat', 3, [4,6], 'navy', frontier, {
    docking:true, summary:'Hold off escalating attacks on Vaiken. Between waves, work intelligence and research assignments at stations around the sector.',
  }),
  '58_race': briefing('competitive', 1, [1,Infinity], 'navy', 'kraylor', {crew:'1–3 per ship'}),
  '59_border': briefing('story', 3, [4,6], 'navy', 'kraylor independent', {
    story:4, summary:'Patrol a tense border under a binding treaty. Investigate provocations and hold your fire until the rules of engagement change.',
  }),
  '60_captureflag': briefing('competitive', 2, [4,8], teams, 'independent', {crew:'2–4 per side', factionLabel:'Choose a side'}),
  '74_omicron': briefing('story', 3, [4,6], fleets, 'exuari independent', {
    docking:true, factionLabel:'Random human fleet', duration:'About 45 min', story:4,
  }),
  '79_kessler': briefing('story', 1, [2,4], 'navy', 'ghosts', {
    docking:true, story:3,
    summary:'Scan and collect space debris before a collision cascade cuts Earth off from orbit. Use Geo-1 as your base.',
  }),
  '81_pvp': briefing('competitive', 3, [6,12], teams, 'independent exuari', {
    crew:'3–6 per side', docking:true, factionLabel:'Choose a side',
    summary:'Lead the Human Navy or Kraylor over Shangri-La. Escort troop transports into port and stop your opponent from doing the same.',
  }),
  '88_chaos': briefing('competitive', 3, [2,16], 'navy kraylor exuari ktlitans', 'independent', {crew:'1–4 per side', factionLabel:'Varies by team'}),
  '99_battlefield': briefing('sandbox', 0, [1,6], 'navy', 'exuari independent'),
  continuous: briefing('sandbox', 0, [1,6], 'navy', 'exuari', {duration:'2–10 min'}),
}

const featured = [defaultMission, 'legacy-06_edgeofspace', 'atlantis-watch', 'legacy-22_rescue', 'legacy-62_whatthedickens']

const featuredOrder = new Map(featured.map((id,index)=>[id,index]))
const priority = mission => featuredOrder.get(mission.id) ?? featured.length
const difficultyRank = mission => mission.level || difficulties.length + 1

// Confirmed starting templates for missions that launch a fixed hull.
const startingShips = {
  'legacy-03_waves':'Atlantis','legacy-05_beacon':'Atlantis','legacy-06_edgeofspace':'Atlantis',
  'legacy-07_gftp':'Atlantis','legacy-08_atlantis':'Atlantis',
  'legacy-20_training1':'Phobos M3P','legacy-30_brokenglass':'Phobos M3P','legacy-31_payload':'Phobos M3P',
  'legacy-33_early':'Atlantis','legacy-34_cadet':'Phobos M3P',
  'legacy-47_scavenger':'Striker','legacy-50_gaps':'Nautilus','legacy-51_deliverambassador':'Flavia P.Falcon',
  'legacy-53_escape':'MP52 Hornet','legacy-62_whatthedickens':'Repulse','legacy-79_kessler':'Atlantis',
  'legacy-81_pvp':'Atlantis','atlantis-watch':'Atlantis','starboard-light':'Atlantis',
}

export function missionBriefing(m) {
  const key = m.id.replace(/^legacy-/, '')
  const info = Object.hasOwn(briefings, key) && briefings[key]
  return {...m, ...info, startingShip:startingShips[m.id], summary:info?.summary || m.description?.split('\n')[0]}
}

function catalogMission(m,scenarios) {
  const loaded = m.legacy || m.filename ? scenarios.find(entry=>entry.id===m.id) : undefined
  return missionBriefing({...m, ...loaded, legacy:!!(m.legacy || m.filename)})
}

export function playMissions({scenarios = [], imports = []} = {}) {
  const bundled = [...scenarios.filter(m=>!m.legacy), ...classicMissions, ...exampleMissions]
    .filter(m=>Object.hasOwn(briefings, m.id.replace(/^legacy-/, '')))
  return [...bundled, ...imports.map(m=>({...m, legacy:true, group:'imported'}))]
    .map(m=>catalogMission(m,scenarios))
    .sort((a,b)=>difficultyRank(a) - difficultyRank(b) || priority(a) - priority(b))
}

export function moreMissionGroups({scenarios = []} = {}) {
  return [
    ['EmptyEpsilon TV', exampleMissions.map(m=>catalogMission(m,scenarios))],
    ['Development', classicMissions.filter(m=>m.category==='Development').map(m=>catalogMission(m,scenarios))],
  ]
}
