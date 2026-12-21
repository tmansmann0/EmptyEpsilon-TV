export default {
  id: 'tide',
  name: 'Osari Tide Guard',
  title: 'Osari Tide Guard',
  primary: 'osari',
  gmColor: '#648baa',
  colors: ['#1f2445','#344371','#dea04c','#8ce5da'],
  sets: ['voss','nera'],
  ships: ['crown','lantern','patrol'],
  lore: 'The Tide Guard holds Veyra’s approaches to secure access to the nursery tides. Different Osari disagree over the cost of that blockade.',
  uniform: 'Command wears a single amber plate on midnight cloth. Scouts wear a lighter copper flight jacket with cream harness webbing.',
  looks:[
    {label:'Tide marshal',uniform:'command',accessory:'guard',cloth:0,trim:2},
    {label:'Shoal pilot',uniform:'flight',accessory:'sash',cloth:1,trim:3},
    {label:'Nursery escort',uniform:'civilian',accessory:'pin',cloth:0,trim:3}
  ],
  friendly: [],
  enemy: [],
  origin: 'The Borrowed Dawn',
}
