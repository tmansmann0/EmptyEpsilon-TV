export default {
  id: 'ghosts',
  name: 'Ghosts',
  title: 'Ghosts',
  primary: 'ghost',
  gmColor: '#00ff00',
  colors: ['#102027','#244344','#32efc0','#c7f8f4'],
  sets: ['ghost'],
  ships: ['relay','queen'],
  lore: 'A Ghost can seize a computer, a research station or even a hive command ship. Its first hail might be an experiment in speaking to you.',
  uniform: 'Change the orbital housing, shutter and diode bars with function. Keep a clear line of sight for the optic. Let speech drive the array.',
  looks:[
    {label:'Command eye',uniform:'command',accessory:'guard',cloth:0,trim:2},
    {label:'Search beacon',uniform:'civilian',accessory:'sash',cloth:1,trim:3},
    {label:'Signal repair',uniform:'engineering',accessory:'pin',cloth:1,trim:2}
  ],
  friendly: [],
  enemy: [],
}
