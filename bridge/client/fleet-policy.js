// Bundled scenarios whose objectives or sandbox support independent bridges.
// Limits count physical ships. A zero limit means Lua owns the entire roster.
const limits=new Map([
  ['legacy-00_basic',Infinity], ['legacy-02_surrounded',Infinity], ['legacy-03_waves',Infinity],
  ['legacy-10_empty',Infinity], ['legacy-22_rescue',Infinity], ['legacy-23_pirate',32],
  ['legacy-24_iris',Infinity], ['legacy-27_liberation',Infinity], ['legacy-29_surf',Infinity],
  ['legacy-32_devour',32], ['legacy-39_locusts',Infinity], ['legacy-44_outpost',32],
  ['legacy-48_visitors',8], ['legacy-49_allies',8], ['legacy-54_patrolduty',8],
  ['legacy-55_defenderhunter',Infinity], ['legacy-56_carrierturret',0], ['legacy-57_shoreline',8],
  ['legacy-58_race',32], ['legacy-59_border',32], ['legacy-74_omicron',32],
  ['legacy-81_pvp',0], ['legacy-88_chaos',0], ['legacy-99_battlefield',Infinity],
  ['continuous',Infinity],
])

export function fleetRulesFor(id,settings={}) {
  const fixed={enabled:true,manualLimit:0}
  if (id==='open-berth') return settings.Location==='Carrier'?fixed:{enabled:false,manualLimit:0}
  if (id==='legacy-33_early') return Number(settings.Ships)>1?fixed:{enabled:false,manualLimit:0}
  if (id==='legacy-60_captureflag') return {enabled:true,manualLimit:32,paired:true}
  // Dense terrain seeds perform more bridge reads during generation.
  if (id==='legacy-88_chaos') return {...fixed,prepareButtons:['+Terrain','Generate'],startupCalls:4_000_000}
  if (typeof id==='string' && id.startsWith('import-')) return {enabled:true,manualLimit:Infinity}
  return {enabled:limits.has(id),manualLimit:limits.get(id)??0}
}
