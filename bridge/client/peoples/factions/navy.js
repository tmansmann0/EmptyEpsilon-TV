export default {
  id: 'navy',
  name: 'Human Navy',
  title: 'Human Navy',
  primary: 'human',
  gmColor: '#ffffff',
  colors: ['#152749','#315582','#f07d32','#e9f4ff'],
  sets: ['navy'],
  ships: ['epsilon'],
  lore: 'Territorial patrols enforce deep-space regulations and treaties. Their rules of engagement can change in the middle of a watch.',
  uniform: 'Indigo service coats with a pale shoulder yoke. Reserve orange tabs for flight or damage control. Stacked bars denote command.',
  looks:[
    {label:'Flag officer',uniform:'command',accessory:'pin',cloth:0,trim:3},
    {label:'Rescue wing',uniform:'flight',accessory:'sash',cloth:1,trim:2},
    {label:'Damage control',uniform:'engineering',accessory:'guard',cloth:0,trim:2}
  ],
  friendly: ['tsn','usn','cuf'],
  enemy: ['kraylor','exuari','ktlitans','ghosts'],
}
