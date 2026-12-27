import {paint,sides,black,voidPanel,dark,steel,silver,ceramic,ice,gold,mint} from './assembly.js'
import {honey,teal} from './terminal-surfaces.js'
import {terrace} from './transfer-routes.js'

const copper=paint(0xb56838),brass=paint(0xe4ae63),warm=paint(0xd1ab7b)
const slate=paint(0x233946),petrol=paint(0x1d535b),clay=paint(0x9b4333)
const luggage=2,transit=6

// Passenger side of the landing. The front of the block is the high street,
// at z=0. These faces look the other way, into the adjoining flight hall.
export function skyport(y,art,id,trim){
  for(const s of sides){
    for(let i=0;i<3;i++)y.floor('pavers',s*(5.056+10.112*i),terrace,-12.319,10.112,10.687)
    // Deflectors and compact edge rails leave both wings clear to rise.
    y.box(steel,29.61*s,9.58,-12.194,1.38,.76,10.82,'fblr')
    y.box(trim,29.62*s,10.123,-12.194,1.234,.385,10.46,'fblr')
    y.side(ice,28.989*s,10.125,-12.194,.081,9.16)
    y.floor('inlet',29.62*s,10.318,-12.194,1.093,10.41)
    for(const z of [-7.08,-10.54,-14.1,-17.54])
      y.side(dark,27.77*s,9.73,z,1.065,.117)
    y.side(steel,27.77*s,10.247,-12.31,.084,10.592)
    y.face(steel,s*17.489,9.033,-17.793,24.623,.306)
    for(const x of [8.91,26.069]){
      y.post(black,s*x,9.56,-17.312,.287,.707)
      y.post(gold,s*x,9.929,-17.312,.214,.239)
    }
    // Texture the large baffles on a recessed face. Keep the overhang
    // and stanchions in relief so there is real parallax at the curb.
    for(const j of [-1,1]){
      const x=s*(16.58+j*4.955)
      y.face('ribs',x,12.831,-7.011,9.91,6.898)
      y.face('inlet',x,11.557,-7.036,9.147,2.308)
      y.face(ceramic,x,14.387,-7.053,9.193,.461)
      y.face(ice,x,15.604,-7.12,7.324,.1)
    }
    y.box(slate,s*16.577,12.742,-7.108,.437,7.042,.644,'blr')
    y.face(trim,16.728*s,9.592,-7.296,20.19,.716)
    y.box(steel,16.728*s,16.283,-7.037,20.24,.426,.894,'brld')
    // Each boarding door is set in the side of this central tower. Leave
    // the bottom 3.1 m open for the working transfer lift and its gates.
    y.box(trim,s*6.251,11.809,-8.393,.666,5.15,2.986,'flr')
    y.box(ceramic,6.407*s,15.271,-11.11,.582,5.74,7.657,s>0?'br':'bl')
    y.box(copper,6.472*s,13.174,-12.209,1.17,1.081,5.61,s>0?'brd':'bld')
    y.side(honey,s*7.076,12.793,-12.28,.112,4.76)
    y.side('run',s*7.075,13.271,-12.28,.423,4.746)
    y.box(steel,s*6.191,11.22,-14.969,1.249,4.044,.573,'blr')
    y.face(honey,s*6.217,10.871,-15.263,.142,2.344)
  }
  y.box(petrol,0,15.249,-12.345,12.761,5.626,5.36,'blrt')
  y.box(dark,0,15.321,-15.08,11.624,3.987,.502,'blrtd')
  y.bar(brass,0,17.537,-15.639,12.27,.127)
  y.bar(brass,0,13.102,-15.639,12.27,.127)
  y.face('ribs',0,10.664,-14.867,10.918,2.813)
  y.box(black,0,10.921,-14.956,8.91,1.771,.451,'blrt')
  // The illuminated split flap rows and gate arrows stand just ahead
  // of these housings. They are driven by the same clock as the doors.
  for(const s of sides){
    y.face(steel,s*4.207,10.931,-15.215,.278,1.686)
    for(const x of [9.614,23.597]){
      y.surface(slate,[s*(x-.547),9.271,-7.958],[s*(x+.546),9.271,-7.958],
        [s*(x-.353),16.302,-7.458],[s*(x+.353),16.302,-7.458],.929,7.036)
      y.face(honey,x*s,10.479,-7.946,.148,1.748)
    }
  }
}

function baggage(y,art,pools){
  // A recessed sorting belt disappears into opaque housings at both
  // ends, so no bag needs to materialise on the visible stretch.
  const x=-15.355
  y.face(dark,x,2.11,-13.032,21.186,4.22)
  for(let i=0;i<6;i++){
    const u=-24.32+3.586*i
    y.face('ribs',u,2.492,-13.064,3.442,2.676)
    y.face(steel,u,2.332,-13.084,3.454,.737)
    y.face(ochre,u,2.333,-13.106,2.723,.179)
  }
  y.box(slate,x,.443,-15.54,20.988,.861,1.191,'b')
  y.box(steel,x,.859,-15.54,20.988,.149,1.298,'bt')
  y.floor('ribs',x,.941,-15.54,20.799,1.072)
  y.face(brass,x,.784,-16.204,20.992,.116)
  for(let i=0;i<5;i++){
    const u=x+(i-2)*3.384
    y.face('tread',u,.426,-16.153,3.163,.54)
    y.face(i%3?teal:honey,u,.667,-16.171,2.836,.059)
  }
  for(const s of sides){
    const u=x+s*9.609
    y.box(clay,u,1.898,-15.536,2.743,3.791,2.032,'fb')
    y.box(dark,u,3.38,-15.536,3.016,1.652,2.215,'bld')
    y.side(voidPanel,u-1.327*s,1.742,-15.54,1.661,1.932)
    y.face('shaft',u,1.732,-16.702,1.826,2.597)
    y.face('inlet',u,3.348,-16.708,2.617,1.013)
    y.post(gold,u-1.087*s,1.816,-16.739,.091,1.933)
  }
  art.add(luggage,x,3.508,-13.105,-6.008,1.31)
  y.bar(ice,x,2.751,-13.211,11.507,.074)
  pools.add(x,.962,-15.584,12.188,1.531,0xffac64,.32)
}

const ochre=paint(0xf6a547)
function lounge(y,art,pools,id) {
  // A staffed waiting room, with enough depth behind its slanted glass
  // for travellers to walk the length of the gallery.
  y.box(steel,0,4.443,-15.056,54.42,.314,5.048,'blrd')
  y.floor(slate,0,4.6,-15.028,53.88,5.009)
  y.floor(copper,0,7.914,-13.886,53.88,2.53)
  for(let i=0;i<8;i++){
    const x=(i-3.5)*6.735
    y.face(i%3?'wood':'ribs',x,6.595,-12.55,6.71,3.862)
    art.add(i%4===1?20+i%4:24+(i+id)%8,x,6.544,-12.621,-6.371,2.828)
    y.face(honey,x,8.066,-15.175,4.237,.097)
    pools.add(x,4.622,-14.879,6.79,4.961,0xffa565,.38)
    // Inverted width keeps the exterior reflection facing the apron.
    art.glaze(x,6.572,-17.183,-6.738,3.681,-.818)
    const end=x-3.368
    y.surface(silver,[end-.087,4.61,-16.792],[end+.087,4.61,-16.792],
      [end-.087,8.555,-17.699],[end+.087,8.555,-17.699],.174,3.979)
    if(i===2||i===6){
      // A boarding desk, set back from the clear aisle behind it.
      y.box(petrol,x,5.078,-16.296,4.811,.954,.589,'fblr')
      y.box(warm,x,5.571,-16.293,4.957,.119,.677,'fblrt')
      y.face('scope',x,5.076,-16.61,4.575,.827)
      y.face(black,x,5.938,-16.356,1.113,.641)
      art.add(22,x,5.927,-16.373,-1.021,.582)
    }else{
      y.face(copper,x,7.784,-14.953,.055,1.539)
      y.face(clay,x,7.129,-14.953,1.227,.226)
      y.face(honey,x,7.037,-14.972,1.139,.081)
    }
  }
  y.box(slate,0,4.913,-16.857,54.12,.619,.347,'bt')
  y.box(brass,0,5.25,-17.087,54.252,.092,.221,'bt')
  y.box(steel,0,8.366,-17.278,54.334,.305,1.239,'bd')
  // The upper part of the ground-floor lift bank masks the transfer
  // between the two decks. Clear side aisles continue behind its fascia.
  y.box(petrol,0,6.543,-17.37,7.42,3.882,.649,'fblr')
  art.add(12,0,6.897,-17.721,-5.547,1.291)
  y.face(teal,0,5.971,-17.722,4.312,.061)
  // Both corridors turn into opaque service wings just before the stairs.
  for(const s of sides){
    y.box(dark,26.07*s,6.608,-17.129,2.067,4.016,1.202,'fblr')
    y.face('inlet',s*26.069,6.573,-17.744,1.766,2.721)
    y.box(dark,26.971*s,6.578,-14.62,.406,4.021,4.39,s>0?'l':'r')
  }
}

export function arrivals(y,art,pools,id,trim) {
  baggage(y,art,pools)
  lounge(y,art,pools,id)
  // The curb and lift bank. One side handles tickets, the other freight.
  y.box(trim,0,2.174,-14.614,7.324,4.345,4.147,'b')
  for(const s of sides){
    y.box(steel,s*1.652,1.519,-16.969,3.159,3.038,.617,'blr')
    y.face('doors',s*1.66,1.591,-17.298,-2.762,3.181)
    y.post(mint,s*3.043,1.876,-17.309,.077,1.422)
  }
  y.box(black,0,3.711,-17.076,7.322,1.166,1.361,'blrd')
  art.add(10,0,3.731,-17.781,-4.223,.95)
  pools.add(0,.021,-16.855,8.771,2.27,0xffcc86,.35)
  y.box(petrol,15.188,2.135,-12.921,21.889,4.256,.777,'b')
  y.floor(steel,15.191,3.088,-13.662,20.031,1.851)
  y.face(steel,15.191,3.651,-14.588,20.031,1.151)
  for(let i=0;i<3;i++){
    const x=8.867+i*6.314
    y.face('doors',x,1.587,-13.371,-3.363,3.174)
    y.face(honey,x,3.657,-14.603,3.493,.111)
    y.box(slate,x,.546,-16.073,4.53,1.092,.941,'blr')
    y.box(warm,x,1.152,-16.072,4.569,.127,1.079,'blrt')
    y.face('ribs',x,.565,-16.555,4.239,.868)
    y.face(black,x,1.622,-16.223,1.574,.799)
    art.add(i%2?20:22,x,1.625,-16.256,-1.447,.685)
    pools.add(x,.021,-16.544,5.181,2.862,0x65c9f6,.23)
  }
  y.box(black,15.241,3.708,-16.19,19.906,.925,.722,'blrd')
  art.add(transit,15.242,3.709,-16.566,-4.586,.88)
  for(const s of sides){
    y.bar(teal,15.242+s*5.816,3.726,-16.575,5.949,.098)
    for(const x of [4.221,26.61]){
      y.box(steel,s*x,2.179,-15.018,1.052,4.358,4.825,s>0?'b':'blr')
      if(s>0){
        y.face('ribs',x+(x<10?1.348:-1.348),2.062,-16.886,1.863,4.124)
        y.side(steel,x+(x<10?.473:-.473),2.055,-16.27,4.11,2.318)
      }
      y.face('shaft',s*x,2.185,-17.449,.883,4.183)
      y.post(honey,s*x,2.027,-17.49,.114,1.714)
    }
  }
}
