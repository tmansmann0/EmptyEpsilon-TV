export default {
  id: 'cuf',
  name: 'CUF',
  title: 'Celestial Unified Fleet',
  primary: 'human',
  gmColor: '#80ffff',
  colors: ['#153236','#2e686d','#87ebe6','#e6ac72'],
  sets: ['cuf'],
  ships: ['sounder'],
  lore: 'This far-ranging fleet values exploration and trade. Its members keep personal friendships across lines that their governments still defend.',
  uniform: 'Petrol blue flight jackets, oxidized copper clips and light cyan piping. Work crews add a sling or equipment harness.',
  looks:[
    {label:'Deep survey',uniform:'flight',accessory:'sash',cloth:1,trim:2},
    {label:'Exchange officer',uniform:'command',accessory:'pin',cloth:0,trim:3},
    {label:'Field scientist',uniform:'civilian',accessory:'none',cloth:1,trim:3}
  ],
  friendly: [],
  enemy: ['exuari','kraylor','ghosts'],
}
