// Camera stops in hull coordinates, in metres. The clock addresses the
// same service shifts as Open Berth, Orbital / Transit / Mixed, seed 1219.
export const scenes={}
function ship(id,origin,view,text,at,duration,inspect,task,legs){
  scenes[id]={origin,whole:{view,at,duration,text},
    story:{at,duration,view:inspect,text:task},legs:legs&&{view:legs[0],text:legs[1]}}
}
ship('needle','Exuari',[-146,33,16.4,34,3.5],'Folding shocks · single pilot lift',
  72,19,[26,14,6.75,40,3.46,4.86,10.57],'Paired nozzle check',
  [[64,11.9,1.8,37,2.43,0,-1.727],'The nose strut locks before the pilot descends.'])
ship('carapace','Ktlitans',[158,56,23,35,6],'Articulated legs · ventral hatch',
  31,23,[57,23,8,42,7,19,11],'Collection after a moult',
  [[-127,38,2.31,34,4.08],'Four legs unfold before the mandibles open.'])
ship('votive','Kraylor',[143,128,60,34,20],'Fixed feet · hull rungs',
  37,23,[149,56,22,44,18,0,-38],'A pressure test on the starboard cooler')
ship('meridian','Arlenians',[-128,141,58,34,32],'Elevated docking collar',
  60,22,[9,45,15,45,17,17,37],'Chart alignment between the two rings')
ship('queen','Ktlitans · Ghosts',[143,263,160,36,35],'High nursery · visiting tender',
  146,66,[19,31,74,40,52,0,86],'Tending the incubation cells')
ship('relay','Ghosts',[149,139,59,42,34],'Fixed shoes · sealed link',
  62,31,[104,31,9,51,13,38,-14],'Establishing an optical link',
  [[125,92,4.3,37,17,5,-12],'The grounding shoes stay out throughout the approach.'])
ship('patrol','Osari Tide Guard',[-135,64,28,36,10],'Recessed skids · bow optic',
  85,22,[120,14.8,10.77,32,12.4,0,-17.7],'Boresight calibration',
  [[-96,18.4,1.11,32,1.72,-14,-6],'Skid covers open before the weight comes on.'])
ship('frontier','USN',[139,111,45,35,11],'Drive carriage · pressure legs',
  64,32,[39.3,14.2,14.1,42,11.25,28.4,44],'Testing the cooling system from a service basket',
  [[133,31,2.4,35,4.2,0,-17],'Pressure legs lock before the access cage drops.'])
ship('lantern','Osari Tide Guard · Cutter',[152,138,50,34,13],'Folding runners · signal vane',
  37,28,[39.8,29,47,42,42,0,35],'Answering the signal kites',
  [[-115,28,1.5,32,2.38,-16,-18],'The forward runners settle under the outer hull.'])
ship('sounder','CUF',[133,131,59,34,14],'Survey dish · fixed footing',
  84,31,[135,41,47,42,34,-8.99,4],'Receiver fault during a bearing check')
ship('bastion','TSN',[-145,132,66,34,20],'Communications mast · high gantry',
  79,42,[47,18,50,42,46.7,0,38.7],'Reseating the aerial on its cradle')
ship('hearthline','Independent · Courier',[-135,212,145,35,43],'Four-point freight hoist',
  146,33,[30,30,82,38,71,2,55.2],'Clearing a jam at the hoist')
ship('epsilon','Human Navy',[144,347,164,35,23],'Passenger lift · boarding ramp',
  96,70,[151,18,2.1,39,2.6,0,7.9],'Passengers and a Whistleback arrive')
ship('crown','Osari Tide Guard',[-145,1160,307,35,110],'640 m span · exterior passage only',
  57,29,[-109,897,463,37,114],'The collector opens as the escorts spread')
