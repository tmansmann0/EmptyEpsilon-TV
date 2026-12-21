import { randomUUID } from 'node:crypto'
import { MissionLibrary, validatePackage } from '../legacy/library.js'
import { commonScripts, scenarioSource } from './original-data.js'

// Import IDs refer to immutable bundles. Reimporting different code with the
// same filename cannot change the mission attached to an old recording.
export class InstalledLibrary extends MissionLibrary {
  constructor(db) {
    super({
      helpers:commonScripts(), read:scenarioSource,
      loadStorage(id) {
        const row=db.prepare('SELECT content FROM scenario_storage WHERE id=?').get(id)
        return row && JSON.parse(row.content)
      },
    })
    this.db=db
    db.exec('CREATE TABLE IF NOT EXISTS scenario_imports(id TEXT PRIMARY KEY,content TEXT);'+
      'CREATE TABLE IF NOT EXISTS scenario_storage(id TEXT PRIMARY KEY,content TEXT);')
    for (const row of db.prepare('SELECT content FROM scenario_imports ORDER BY rowid').iterate()) {
      this.add(JSON.parse(row.content))
    }
  }
  upload(scripts) {
    const data={id:randomUUID(),scripts}
    const pack=validatePackage(data)
    if(this.imports.size+pack.metas.length>256)throw Error('Too many imported missions in this library.')
    this.db.prepare('INSERT INTO scenario_imports(id,content) VALUES(?,?)').run(data.id,JSON.stringify(data))
    return this.add(data)
  }
  saveStorage(engine,force=false) {
    if(!engine?.story.legacy?.storage || (!force && this.nextSave>engine.state.time && this.current===engine))return
    const content=JSON.stringify(engine.story.legacy.storage)
    if(this.current!==engine || content!==this.prev) {
      this.db.prepare('INSERT OR REPLACE INTO scenario_storage(id,content) VALUES(?,?)').run(engine.scenario.id,content)
      this.prev=content
      this.current=engine
    }
    this.nextSave=engine.state.time+4
  }
}

export async function acceptUpload(req,res,room) {
  const reply=(status,result)=>res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'}).end(JSON.stringify(result))
  const host=req.headers.host?.toLowerCase()
  const scheme=req.socket.encrypted?'https':'http'
  // Restricted to the same installed TV origins that can open /display.
  if (!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress) ||
      !/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host) ||
      req.headers.origin!==scheme+'://'+host.replace(scheme==='https'?/:443$/:/:80$/,'') ||
      req.method!=='POST' || req.headers['content-type']!=='application/json')
    return reply(403,{error:'Import missions on the TV host.'})
  try {
    const chunks=[]
    let total=0
    for await (const chunk of req) {
      total+=chunk.length
      if(total>28*1024*1024) return reply(413,{error:'Select up to 24 MB of Lua scripts.'})
      chunks.push(chunk)
    }
    if(room.status!=='lobby')return reply(409,{error:'Return to the lobby before importing a scenario.'})
    const {scripts}=JSON.parse(Buffer.concat(chunks).toString('utf8'))
    const id=room.library.upload(scripts)
    room.selected=room.library.select(id)
    room.configure({ai:false})
    room.sync()
    return reply(201,{id})
  } catch(error) {
    return reply(400,{error:error.message.slice(0,320)})
  }
}
