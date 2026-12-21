export default {
  id: 'tsn',
  name: 'TSN',
  title: 'Terran Stellar Navy',
  primary: 'human',
  gmColor: '#ffff80',
  colors: ['#1e202a','#494347','#d5aa54','#ffe8a0'],
  sets: ['tsn'],
  ships: ['bastion'],
  lore: 'Based near Terra, this separate command opposes the USN over its accommodation of the Kraylor. Past military actions also alienated the Arlenians.',
  uniform: 'Charcoal dress jackets and ochre shoulder boards. Keep rank bars bright and the collar structured. Use the narrow sash on watch.',
  looks:[
    {label:'Terra dress',uniform:'command',accessory:'sash',cloth:0,trim:2},
    {label:'Gate patrol',uniform:'flight',accessory:'guard',cloth:1,trim:3},
    {label:'Officer of the watch',uniform:'command',accessory:'pin',cloth:0,trim:3}
  ],
  friendly: [],
  enemy: ['usn','kraylor','exuari','arlenians','ktlitans'],
}
