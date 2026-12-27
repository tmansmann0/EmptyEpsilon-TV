// Metres. These are the dockyard's individual specimens. The mission
// owner's ship radius, scale, orders and identity are never read or changed.
// Reserve the full envelope of moving parts as well as the closed airframe.
export const visitingShips={
  epsilon:  {bank:'diplomats',width:194,length:270,height:65,job:'lift'},
  bastion:  {bank:'diplomats',width:43,length:108,height:55,job:'mast'},
  frontier: {bank:'diplomats',width:58,length:86,height:29,job:'drive',aft:7},
  sounder:  {bank:'diplomats',width:53,length:92,height:44,job:'dish'},
  hearthline:{bank:'diplomats',width:104,length:150,height:94,job:'cargo'},
  crown:    {bank:'diplomats',width:640,length:480,height:275,job:'sail',flyby:true},
  lantern:  {bank:'diplomats',width:58,length:114,height:35,job:'vane'},
  patrol:   {bank:'diplomats',width:35,length:38,height:24,job:'iris'},
  votive:   {bank:'envoys',width:82,length:98,height:56,job:'purge'},
  meridian: {bank:'envoys',width:67,length:93,height:68,job:'align'},
  needle:   {bank:'envoys',width:25.56,length:27,height:10.37,job:'nozzle',aft:1.5},
  carapace: {bank:'envoys',width:42,length:38,height:17,job:'molt'},
  queen:    {bank:'envoys',width:185,length:200,height:79,job:'brood'},
  relay:    {bank:'envoys',width:72,length:72,height:72,job:'boot',beam:6},
}
export const isVisitingShip=id=>typeof id==='string'&&Object.hasOwn(visitingShips,id)
export const fleetLimit=Object.keys(visitingShips).length
