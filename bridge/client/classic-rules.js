// Defaults match GameGlobalInfo. These belong to the host, separately from
// the settings a Lua author declares at the top of a mission.
const toggle=(name,label,defaultValue=true)=>({name,label,defaultValue,choices:[[true,'On'],[false,'Off']]})
export const missionRules=[
  {name:'playerDrives',label:'Player ship drives',defaultValue:'template',choices:[
    ['template','Ship default'],['warp','Warp only'],['jump','Jump only'],['both','Warp and jump'],['none','Impulse only']]},
  {name:'scanning',label:'Scanning',defaultValue:'normal',choices:[
    ['none','None'],['simple','Simple'],['normal','Normal'],['advanced','Advanced']]},
  {name:'hackingDifficulty',label:'Hacking difficulty',defaultValue:2,choices:[
    [0,'Very easy'],[1,'Easy'],[2,'Normal'],[3,'Hard']]},
  {name:'hackingGames',label:'Hacking games',defaultValue:'all',choices:[
    ['all','All'],['lights','Lights Out'],['mines','Minesweeper']]},
  toggle('systemDamage','System damage'),
  toggle('frequencies','Beam and shield frequencies'),
  toggle('tacticalRadar','Tactical radar on TV'),
  toggle('longRangeRadar','Long range radar on TV'),
  toggle('strategicMap','Strategic map on TV'),
  toggle('interceptAllComms','Route NPC hails to human GM',false),
]
export const driveSet=(warp,jump)=>warp?(jump?'both':'warp'):(jump?'jump':'none')
export const driveName=drives=>({warp:'Warp',jump:'Jump',both:'Warp + jump',none:'Impulse only'})[drives]??''
export function normalizedRules(input) {
  return Object.fromEntries(missionRules.map(({name,choices,defaultValue})=>
    [name,choices.some(([v])=>v===input?.[name])?input[name]:defaultValue]))
}
const screens={tactical:'tacticalRadar',longRange:'longRangeRadar',strategic:'strategicMap'}
export function screenAllowed(game,view) {
  return !game?.classic || !Object.hasOwn(screens,view) || game.classicRules?.[screens[view]]!==false
}
