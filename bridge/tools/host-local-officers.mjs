// Optional Mac playtest. No .env loading, API keys, mDNS or LAN listener.
// As on the normal host, the user must switch on the characters and GM.
import {host} from '../server/main.js'
import {configuration} from '../server/lan.js'
import {macOfficers} from './local-officers.mjs'

const config=configuration({PORT:process.env.PORT||8091,SAVE_DIR:process.env.SAVE_DIR,
  BIND:'127.0.0.1',LAN_IP:'127.0.0.1',MDNS:'0'}, {})
const localOfficers=await macOfficers()
try{
  const {room,close}=await host({...config,localOfficers})
  room.selected=room.library.select('legacy-08_atlantis')
  console.log('TV      http://127.0.0.1:'+config.port+'/tv')
  console.log('Crew    '+room.invite.url)
  console.log('Choose Comms, enable AI character hails and optionally Agentic GM. Written replies always work.')
  let closing=false
  const shutdown=async()=>{
    if(closing)return
    closing=true
    try{await close()}finally{await localOfficers.dispose()}
  }
  process.once('SIGTERM',shutdown)
  process.once('SIGINT',shutdown)
}catch(err){
  await localOfficers.dispose()
  throw err
}
