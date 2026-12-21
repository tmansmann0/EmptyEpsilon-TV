export default {
  id: 'usn',
  name: 'USN',
  title: 'United Stellar Navy',
  primary: 'human',
  members: ['kraylor'],
  gmColor: '#ff80ff',
  colors: ['#2e243d','#564771','#ca98f2','#e8ddee'],
  sets: ['usn'],
  ships: ['frontier'],
  lore: 'A frontier force patrolling the border with the Kraylor. The USN keeps a familiar human command structure and accepts Kraylor recruits.',
  uniform: 'Plum workwear, brushed steel and violet deck straps. Put the same rank pin on human cloth and Kraylor armor.',
  looks:[
    {label:'Border liaison',uniform:'command',accessory:'pin',cloth:1,trim:2},
    {label:'Line pilot',uniform:'flight',accessory:'sash',cloth:0,trim:2},
    {label:'Checkpoint crew',uniform:'engineering',accessory:'guard',cloth:1,trim:3}
  ],
  friendly: [],
  enemy: ['exuari','ghosts','ktlitans'],
}
