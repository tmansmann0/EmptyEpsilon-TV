// The stock Lua script scales each formation separately and rounds each
// loop bound down. The mission-library test checks these against live spawns.
const sides = {Medium:[30,34],Large:[99,111],Huge:[498,563]}

export function battlefieldFleet(id,size) {
  if (id!=='legacy-99_battlefield' || !Object.hasOwn(sides,size)) return
  const [navy,exuari]=sides[size], neutral=5
  const count=(navy+exuari+neutral).toLocaleString('en-US')
  return {navy,exuari,neutral,count,
    title:`${size} Battlefield`,
    description:`${count} ships at launch. The Human Navy and Exuari fight near a neutral station. No time limit or victory condition.`}
}
