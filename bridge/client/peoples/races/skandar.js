export default {
  id:'skandar', name:'Skandar', home:'independent', form:'wrap',
  fullBody:{source:'docs/peoples/skandar.blend',model:'docs/peoples/skandar.glb',preset:'juggler'},
  origin:'Allies and Enemies · Skandar station',
  lore:'Four-armed Skandars travel between settlements. They use their station as a gathering place, a repair shop and a venue for juggling shows.',
  design:'S2 pairs two small tracking eyes with two larger eyes. Folded ears frame the face. Each of the four shoulder openings has its own edge binding.',
  sexes:[{id:'unisex',voices:['tavi','loren']}],
  names:['Tavi','Loren','Vevi','Eno','Pashi','Nali','Sevin','Kirri','Ludo','Rhen'],
  families:['Kel','Tavan','Rill','Ossa','Merren','Lenka','Vesso','Revai'],
  skin:['#bd6746','#a85436','#ca7e55','#a46751','#884340','#cf905a'],
  eyes:['#e8bc43','#c4ce61','#82cdc0','#ff9346'],hairColor:['#91402b','#a65133','#683530','#b06b48'],
  persona:'Keep an eye on the loose objects in the room. Talk like someone who can hold an audience while solving a mechanical problem.',
  goal:'Identify what the caller needs and make a fair trade for the work.',
  ornaments:['Short crest','Clipped crest','Swept crest','Tall crest','Fanned ears','Folded ears'],
  features:['Chin','Cheeks','Nose','Ear length','Eyes','Lids','Mouth width'],
  looks:[
    {label:'Juggler',uniform:'civilian',accessory:'pin',cloth:'#603851',trim:'#779587'},
    {label:'Workshop',uniform:'engineering',accessory:'guard',cloth:'#35576b',trim:'#e7a356'},
    {label:'Troupe lead',uniform:'command',accessory:'sash',cloth:'#743644',trim:'#ebc181'},
    {label:'Courier',uniform:'flight',accessory:'none',cloth:'#2c4249',trim:'#92b6ba'}
  ]
}
