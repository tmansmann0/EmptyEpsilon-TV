// Shared by the editor, host and GM tools. All random choices are made
// once when a character is created. Save the resolved design alongside
// the seed so a future change to these palettes cannot recast a saved NPC.
export const npcChoices = {
  species:['osari','human'], sex:['male','female'],
  hair:['bare','crop','swept','long','curled','braid'],
  beard:['none','stubble','goatee','full','mustache'],
  scar:['none','brow','cheek','nose','jaw','double'],
  uniform:['command','flight','civilian','engineering'],
  background:['voss','sela','nera']
}
const humanSkin=['#53352b','#754833','#965c42','#b57854','#c88d69','#d9a27d','#e8b895','#f4cfb1']
// These are optional starting palettes and name pools. All facial proportions,
// body types, hairstyles, uniforms and voices remain independently editable.
const heritages=[
  ['african','African',0,4,['Diallo','Okafor','Mensah','Biko'],['Ayo','Kofi','Kwame'],['Abena','Amara','Asha']],
  ['east-asian','East Asian',3,7,['Chen','Kang','Mori','Liu'],['Jun','Daisuke','Ming'],['Yun','Keiko','Hana']],
  ['south-asian','South Asian',1,6,['Patel','Rao','Khan','Das'],['Farid','Dev','Rohan'],['Priya','Rani','Nisha']],
  ['west-asian','West Asian',2,6,['Azizi','Nassar','Halabi','Karimi'],['Rami','Darius','Ilyas'],['Azra','Salma','Tala']],
  ['pacific','Pacific Islander',1,5,['Vea','Taito','Rangi','Mata'],['Tane','Ariki','Niko'],['Mele','Anahera','Aroha']],
  ['european','European',4,7,['Marin','Byrne','Lind','Rossi'],['Adrian','Luca','Eoin'],['Marta','Lena','Elin']],
  ['latin','Latin American',1,7,['Ortiz','Costa','Vega','Rojas'],['Julio','Carlos','Mateo'],['Rosa','Lucía','Clara']],
  ['mixed','Mixed heritage',0,7,['Ibrahim','Park','Ito','Bennett'],['Ari','Eli','Noah'],['Liv','Ada','Mika']]
]
export const humanPresets=heritages.map(([id,label])=>({id,label}))
const names={
  male:['Hesh','Terek','Darin','Kel','Irun','Ulan','Shor','Tolek','Rhen','Erit'],
  female:['Ona','Vehri','Kirae','Isha','Lira','Sey','Adri','Zhel','Peri','Mira'],
  family:['Noll','Ren','Saath','Vel','Keth','Orel','Riss','Huun','Tord','Maal','Sull','Enar']
}
export const standardGreetings=[
  'Receiving you clearly. What do you need from us?',
  'Your signal is coming through. Go ahead, Captain.',
  'We have you on our scope. State your intentions.',
  'We are listening. Keep this channel open.'
]
export const voiceOptions=[
  ['flint','Flint · weathered','male'],['reed','Reed · measured','male'],['kite','Kite · bright','male'],
  ['lake','Lake · steady','female'],['vale','Vale · low','female'],['lark','Lark · clear','female']
].map(([id,label,sex],i)=>({id,label,sex,sample:'../client/assets/voice/'+id+'-hail.mp3',greeting:standardGreetings[i%4]}))

export const morphs=['weight','age','jaw','cheeks','nose','eyeShape','brow','lips','extra']
const palettes={
  osari:{
    skin:['#494181','#634b89','#568ba8','#80c9cc','#456375','#987164','#778ebc','#b96d4d'],
    hairColor:['#b1723f','#e2ac62','#1f4552','#75a2a1','#be8279','#795199','#c5d8c2'],
    eyes:['#eda745','#71d5c2','#9fceee','#f1cf83','#f59148']
  },
  human:{
    skin:humanSkin,
    hairColor:['#211a21','#4c3126','#93513b','#aa7d4d','#d2b47a','#b5b4ae'],
    eyes:['#503528','#60909a','#778258','#aa7446','#302424']
  }
}
const duties=[
  ['A direct officer who remembers every promise.', 'Resolve the standoff without losing anyone.'],
  ['A cautious navigator who watches the instruments while speaking.', 'Keep a route through this sector open for civilian traffic.'],
  ['A civilian skipper who jokes under pressure.', 'Deliver medical supplies before the next shift.'],
  ['An engineer who asks for proof before taking a risk.', 'Keep the local relay operational and get the crew home.']
]
function generator(seed) {
  let n=seed
  return ()=>{
    n=(Math.imul(n,1664525)+1013904223)>>>0
    return n/4294967296
  }
}
const validSeed=seed=>Number.isInteger(seed) && seed>0 && seed<=2147483647

export function generateNPC(input={}) {
  const seed=validSeed(input.seed) ? input.seed : 1+Math.floor(Math.random()*2147483647)
  const random=generator(seed)
  const pick=list=>list[Math.floor(random()*list.length)]
  const choice=k=>{
    const fallback=pick(npcChoices[k])
    return npcChoices[k].includes(input[k]) ? input[k] : fallback
  }
  const species=choice('species'),sex=choice('sex')
  const possible=pick(heritages)
  const [ancestry,,min,max,surnames,masc,fem]=heritages.find(([key])=>key===input.ancestry) || possible
  const human=species==='human', palette=palettes[species]
  const voice=pick(voiceOptions.filter(v=>v.sex===sex))
  const name=pick(human ? sex==='male'?masc:fem : names[sex])+' '+pick(human?surnames:names.family)
  const uniform=choice('uniform')
  const [persona,goal]=duties[npcChoices.uniform.indexOf(uniform)]
  const npc={seed,species,sex,name,ancestry:human?ancestry:'',voice:voice.id,
    persona,goal,greeting:voice.greeting,
    skin:pick(human?humanSkin.slice(min,max+1):palette.skin),hairColor:pick(palette.hairColor),eyes:pick(palette.eyes),
    hair:choice('hair'),beard:sex==='male' && random()>.31 ? pick(npcChoices.beard.slice(1)) : 'none',
    scar:random()<.45?'none':pick(npcChoices.scar.slice(1)),scarSide:random()<.5?-1:1,
    cloth:pick(['#283047','#592f35','#348083','#c27431','#729194']),
    trim:pick(['#e8af66','#e5dbbc','#7aa3c0','#c6573d']),uniform,background:choice('background')}
  for (const morph of morphs) npc[morph]=Math.round((.8*random()+.2*random())*100)/100
  return npc
}

export function normalizeNPC(value) {
  const input=value && typeof value==='object' ? value : {}
  const npc=generateNPC({...input,seed:validSeed(input.seed)?input.seed:1})
  for (const [key,values] of Object.entries(npcChoices)) if (values.includes(input[key])) npc[key]=input[key]
  for (const key of morphs) if (Number.isFinite(input[key])) npc[key]=Math.max(0,Math.min(1,input[key]))
  for (const key of ['skin','hairColor','eyes','cloth','trim']) {
    if (typeof input[key]==='string' && /^#[\da-f]{6}$/i.test(input[key])) npc[key]=input[key].toLowerCase()
  }
  if ([1,-1].includes(input.scarSide)) npc.scarSide=input.scarSide
  const voice=voiceOptions.find(v=>v.id===input.voice)
  if (voice) {
    npc.voice=voice.id
    if (!input.greeting || standardGreetings.includes(input.greeting)) npc.greeting=voice.greeting
  }
  for (const [key,max] of Object.entries({name:48,goal:200,persona:320,greeting:300})) {
    const text=typeof input[key]==='string' && input[key].replace(/[\x00-\x1f\x7f]/g,' ').trim()
    if (text && (key!=='greeting' || !standardGreetings.includes(text))) npc[key]=text.slice(0,max)
  }
  return npc
}

export function npcKey(npc) {
  return [npc.species,npc.sex,npc.seed].join('-')
}
