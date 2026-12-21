export default {
  id:'human', name:'Humans', home:'navy',
  lore:'Their homeworld could no longer feed its population. Humans spread rapidly into space. Regulations limit access to deep space, yet civilians still find passage with merchants and raiders.',
  design:'Keep lids, cheek planes and the jaw readable at comms distance. Use broad painted locks and distinct silhouettes. Heritage supplies starting colors and names independently of uniform and voice.',
  sexes:[{id:'male',voices:['flint','reed','kite']},{id:'female',voices:['lake','vale','lark']}],
  skin:['#53352b','#754833','#965c42','#b57854','#c88d69','#d9a27d','#e8b895','#f4cfb1'],
  eyes:['#503528','#60909a','#778258','#aa7446','#302424'],
  hairColor:['#211a21','#4c3126','#93513b','#aa7d4d','#d2b47a','#b5b4ae'],
  // Starting combinations for the editor. All traits stay independently editable.
  heritages:[
    {id:'african',label:'African',skin:[0,4],families:['Diallo','Okafor','Mensah','Biko'],
      names:{male:['Ayo','Kofi','Kwame'],female:['Abena','Amara','Asha']}},
    {id:'east-asian',label:'East Asian',skin:[3,7],families:['Chen','Kang','Mori','Liu'],
      names:{male:['Jun','Daisuke','Ming'],female:['Yun','Keiko','Hana']}},
    {id:'south-asian',label:'South Asian',skin:[1,6],families:['Patel','Rao','Khan','Das'],
      names:{male:['Farid','Dev','Rohan'],female:['Priya','Rani','Nisha']}},
    {id:'west-asian',label:'West Asian',skin:[2,6],families:['Azizi','Nassar','Halabi','Karimi'],
      names:{male:['Rami','Darius','Ilyas'],female:['Azra','Salma','Tala']}},
    {id:'pacific',label:'Pacific Islander',skin:[1,5],families:['Vea','Taito','Rangi','Mata'],
      names:{male:['Tane','Ariki','Niko'],female:['Mele','Anahera','Aroha']}},
    {id:'european',label:'European',skin:[4,7],families:['Marin','Byrne','Lind','Rossi'],
      names:{male:['Adrian','Luca','Eoin'],female:['Marta','Lena','Elin']}},
    {id:'latin',label:'Latin American',skin:[1,7],families:['Ortiz','Costa','Vega','Rojas'],
      names:{male:['Julio','Carlos','Mateo'],female:['Rosa','Lucía','Clara']}},
    {id:'mixed',label:'Mixed heritage',skin:[0,7],families:['Ibrahim','Park','Ito','Bennett'],
      names:{male:['Ari','Eli','Noah'],female:['Liv','Ada','Mika']}}
  ],
  features:['Jaw','Cheeks','Nose','Chin','Eye shape','Brow','Lips']
}
