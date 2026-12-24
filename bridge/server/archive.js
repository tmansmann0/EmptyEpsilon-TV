import {frameChanges,applyFrameChanges} from './frame-delta.js'
import { graphicsDefaults } from '../client/graphics-settings.js'
import { DatabaseSync } from 'node:sqlite'
import { mkdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createHash, randomUUID } from 'node:crypto'
import { serialize, deserialize } from 'node:v8'
import { deflateRawSync, inflateRawSync } from 'node:zlib'
import { npcKey } from '../client/npc.js'
import { openRadios, primaryRadio, sameTranscript } from './radio-lines.js'

// Save authoritative states, including hidden story flags, order timers and
// in-flight ordnance. A recording never depends on re-running a model or
// reproducing wall clock timing. Version the layout separately from the game.
const FORMAT=1
const keyInterval=5000
const pack=value=>deflateRawSync(serialize(value),{level:3})
const unpack=bytes=>deserialize(inflateRawSync(bytes))
const own=(obj,key)=>Object.hasOwn(obj,key)
const page=n=>Number.isSafeInteger(n)&&n>=0&&n<100000000?n:0

// Plain records and lists only. Empty path updates replace the entire root.
// V8 serialization retains doubles, undefined and infinities exactly.
export function differences(a,b,path=[],out=[]) {
  if (Object.is(a,b)) return out
  if (!a || !b || typeof a!=='object' || typeof b!=='object' || Array.isArray(a)!==Array.isArray(b)) {
    out.push([path,b])
  } else if (Array.isArray(a)) {
    if (b.length<a.length || (b.length && b.length===a.length && a[0]?.time!==b[0]?.time)) out.push([path,b])
    else {
      for (let i=0;i<a.length;i++) differences(a[i],b[i],[...path,i],out)
      if (b.length>a.length) out.push([[...path,'length'],b.length])
      for (let i=a.length;i<b.length;i++) out.push([[...path,i],b[i]])
    }
  } else {
    for (const key of Object.keys(a)) if (!own(b,key)) out.push([[...path,key]])
    for (const key of Object.keys(b)) {
      if (!own(a,key)) out.push([[...path,key],b[key]])
      else differences(a[key],b[key],[...path,key],out)
    }
  }
  return out
}

export function applyDifferences(base,edits) {
  for (const entry of edits) {
    const [path,value]=entry
    if (!path.length) {base=value;continue}
    let obj=base
    for (const key of path.slice(0,-1)) {
      if (!own(obj,key)) throw Error('Invalid recording delta')
      obj=obj[key]
    }
    const key=path.at(-1)
    if (entry.length===1) delete obj[key]
    else if (key==='__proto__') Object.defineProperty(obj,key,{value,writable:true,configurable:true,enumerable:true})
    else obj[key]=value
  }
  return base
}

const engineFields=['state','story','projectiles','eventId','hailId','markId','lastPlayerHit','burst','dockOffset','resupply','logBooks']
const directorFields=['remaining','cursor','nextGM','nextShip','cooldown','distress']
const choices=['ai','gm','ships','duplex','voice','rigged','frame','projectionStyle',...Object.keys(graphicsDefaults),'klaxon','reduced','camera','flightHud']
const pick=(o,keys)=>Object.fromEntries(keys.filter(k=>own(o,k)).map(k=>[k,o[k]]))

function checkpoint(room,copy=true) {
  const {engine,director}=room
  const voice=room.vocalPose
  const tape=engine.scenario?.journal?.(engine)
  const handledRadio=openRadios(engine).filter(radio=>{
    const record=room.radioLines.get(radio.session)
    return record?.handled && sameTranscript(record.lines,radio.lines)
  }).map(radio=>radio.session)
  const frame={
    ...(tape && { legacy:{ settings:engine.scenario.legacySettings, seed:engine.scenario.legacySeed,rules:engine.state.classicRules,corrected:engine.scenario.corrected,
      size:tape.length, tail:tape.at(-1)?.count??0 } }),
    ...pick(engine,engineFields),npcs:[...engine.npcs],
    vocalPose:voice?.session===primaryRadio(engine)?.session && voice && engine.state.time-voice.time<.18 ? voice : null,
    director:{...pick(director,directorFields),declined:[...director.declined]},speechCount:room.speechCount,handledRadio,
    settings:pick(room.settings,room.settings.atlantis?[...choices,'radioLoad','radioStyle','radioFocus']:choices),status:room.status,
    crew:[...room.sessions.values()].map(({name,role,client})=>({name,role,connected:!!client}))
  }
  return copy?structuredClone(frame):frame
}

export function restore(engine,frame) {
  for (const key of engineFields) if (!own(frame,key)) delete engine[key]
  Object.assign(engine,structuredClone(pick(frame,engineFields)))
  engine.npcs=new Map(structuredClone(frame.npcs))
}

function report(engine) {
  const {state,story}=engine
  return {phase:state.phase,outcome:state.outcome,hull:state.player.hull,
    ...pick(story,['act','stance','finalChoice','identityExposed','neraTrust','crownLost','destroyed','tuned','isolated','escaped','rescue','diplomacy'])}
}

function openDatabase(directory) {
  if (!directory || directory===':memory:') return new DatabaseSync(':memory:')
  mkdirSync(directory,{recursive:true,mode:0o700})
  return new DatabaseSync(join(directory,'campaign.sqlite'))
}

export class Archive {
  constructor(directory,now=()=>performance.now(),onFailure) {
    this.db=openDatabase(directory)
    this.now=now
    this.onFailure=onFailure
    this.db.exec(`
      PRAGMA journal_mode=WAL;
      PRAGMA synchronous=FULL;
      PRAGMA busy_timeout=1500;
      PRAGMA foreign_keys=ON;
      CREATE TABLE IF NOT EXISTS sessions(
        id TEXT PRIMARY KEY,version INTEGER,scenario TEXT,title TEXT,started INTEGER,
        duration REAL DEFAULT 0,sim REAL DEFAULT 0,status TEXT,ai INTEGER,
        parent TEXT,parent_at REAL,report TEXT
      );
      CREATE INDEX IF NOT EXISTS newest ON sessions(started DESC);
      CREATE TABLE IF NOT EXISTS frames(
        seq INTEGER PRIMARY KEY,session TEXT REFERENCES sessions(id),at REAL,base INTEGER,data BLOB
      );
      CREATE INDEX IF NOT EXISTS steps ON frames(session,at,seq);
      CREATE INDEX IF NOT EXISTS keys ON frames(session,at,seq) WHERE base=1;
      CREATE TABLE IF NOT EXISTS mission_inputs(
        seq INTEGER PRIMARY KEY,session TEXT REFERENCES sessions(id),start INTEGER,data BLOB
      );
      CREATE INDEX IF NOT EXISTS lua_input ON mission_inputs(session,seq);
      CREATE TABLE IF NOT EXISTS events(
        seq INTEGER PRIMARY KEY,session TEXT REFERENCES sessions(id),at REAL,sim REAL,kind TEXT,detail TEXT
      );
      CREATE INDEX IF NOT EXISTS journal ON events(session,at,seq);
      CREATE TABLE IF NOT EXISTS media(
        seq INTEGER PRIMARY KEY,session TEXT REFERENCES sessions(id),at REAL,track TEXT,kind TEXT,
        channel INTEGER,speaker TEXT,data BLOB
      );
      CREATE INDEX IF NOT EXISTS playback ON media(session,at,seq);
      CREATE INDEX IF NOT EXISTS media_ends ON media(session,at+length(data)/48.0) WHERE kind='pcm';
      CREATE INDEX IF NOT EXISTS transitions ON media(session,at,seq) WHERE track='character' AND kind<>'pcm';
      CREATE TABLE IF NOT EXISTS clips(id TEXT PRIMARY KEY,mime TEXT,data BLOB);
      CREATE TABLE IF NOT EXISTS roster(id TEXT PRIMARY KEY,name TEXT,npc TEXT,updated INTEGER);
      CREATE INDEX IF NOT EXISTS recent_captains ON roster(updated DESC,id);
      CREATE TABLE IF NOT EXISTS postings(
        seq INTEGER PRIMARY KEY,session TEXT REFERENCES sessions(id),id TEXT REFERENCES roster(id),ship TEXT,vessel TEXT,faction TEXT,
        at REAL,relation TEXT,fate TEXT,design TEXT,ended REAL,first_event INTEGER,last_event INTEGER
      );
      CREATE INDEX IF NOT EXISTS appearances ON postings(id,session);
      CREATE TABLE IF NOT EXISTS lineage(
        session TEXT PRIMARY KEY REFERENCES sessions(id),prior TEXT REFERENCES sessions(id),cut REAL
      );
      CREATE TEMP TABLE timeline(session TEXT PRIMARY KEY,cut REAL);
    `)
    const columns=this.db.prepare('PRAGMA table_info(postings)').all().map(c=>c.name)
    for (const name of ['first_event','last_event']) {
      if (!columns.includes(name)) this.db.exec('ALTER TABLE postings ADD COLUMN '+name+' INTEGER')
    }
    this.statements=new Map()
    this.startTime=0
    this.active=null
    const head=this.query('SELECT id FROM sessions WHERE report IS NOT NULL ORDER BY rowid DESC LIMIT 1').get()
    if (head) this.follow(head.id)
  }
  // The long-term memory of a branch may refer to earlier play, never to
  // a later event on the abandoned path. The replay library remains whole.
  follow(id) {
    this.db.exec('DELETE FROM timeline')
    this.query(`WITH RECURSIVE path(session,cut) AS (
      SELECT ?,NULL UNION ALL
      SELECT l.prior,l.cut FROM path p JOIN lineage l ON l.session=p.session WHERE l.prior IS NOT NULL
    ) INSERT INTO timeline SELECT * FROM path`).run(id)
  }
  query(sql) {
    if (!this.statements.has(sql)) this.statements.set(sql,this.db.prepare(sql))
    return this.statements.get(sql)
  }
  clock(){return Math.max(0,this.now()-this.startTime)}
  // Group every event, crew change, and audio packet with the next
  // authoritative frame. An interrupted tick cannot leak into a later
  // branch. There is only one writer on this host.
  write(operation,commit=false) {
    if (this.failed) return
    if (this.writing) return operation()
    this.writing=true
    try {
      if (!this.pending) {
        this.db.exec('BEGIN IMMEDIATE')
        this.pending=true
      }
      const result=operation()
      if (commit) {
        this.db.exec('COMMIT')
        this.pending=false
      }
      return result
    } catch (error) {
      try {this.db.exec('ROLLBACK')} catch {} // SQLite can auto-rollback on IO errors.
      this.pending=false
      if (!this.onFailure || !/^(ERR_SQLITE|SQLITE_|ENOSPC|EIO|EACCES|EROFS)/.test(error.code)) throw error
      this.failed=true
      if (this.engine) this.engine.onRecord=this.engine.campaign=null
      this.active=this.engine=this.lastFrame=null
      this.onFailure(error)
    } finally {this.writing=false}
  }
  begin(room,parent=null) {return this.write(()=>this.openSession(room,parent),true)}
  openSession(room,parent) {
    if (this.active) throw Error('A session is already being saved.')
    const {engine,settings}=room
    this.startTime=this.now()
    const id=randomUUID()
    const prior=parent || this.query('SELECT id FROM sessions WHERE report IS NOT NULL ORDER BY rowid DESC LIMIT 1').get()
    this.query('INSERT INTO sessions(id,version,scenario,title,started,status,ai,parent,parent_at) VALUES(?,?,?,?,?,?,?,?,?)')
      .run(id,FORMAT,engine.scenario.id,engine.scenario.title,Date.now(),'open',Number(settings.ai),parent?.id||null,parent?.at??null)
    this.query('INSERT INTO lineage(session,prior,cut) VALUES(?,?,?)').run(id,prior?.id??null,parent?.at??null)
    this.follow(id)
    this.active=id
    this.engine=engine
    this.inputs=0
    this.lastKey=-Infinity
    this.lastFrame=null
    this.savedAssets=new Map()
    engine.campaign=this
    engine.onRecord=event=>this.event(event)
    this.event({type:'crew',crew:checkpoint(room,false).crew,time:engine.state.time})
    for (const entry of engine.history) this.event(entry,!!parent)
    for (const object of engine.state.objects) if (object.npc) this.remember(object.npc,{ship:object.id,vessel:object.name,faction:object.faction,relation:object.relation})
    // A Lua mission may open a channel during init, before the archive is
    // attached. A continued channel also belongs to its new session.
    for (const hail of openRadios(engine)) if (hail.automatic && hail.npc) {
      const o=engine.getObject(hail.id)
      if (o) this.remember(hail.npc,{ship:o.id,vessel:o.name,faction:o.faction,relation:o.relation})
    }
    this.capture(room,true)
    return id
  }
  event(event,inherited=false) {
    if (!this.active) return
    if (!this.writing) return this.write(()=>this.event(event,inherited))
    const at=this.clock()
    this.lastEvent=this.query('INSERT INTO events(session,at,sim,kind,detail) VALUES(?,?,?,?,?)')
      .run(this.active,at,event.time??this.engine.state.time,inherited?'prior':event.type,JSON.stringify(event)).lastInsertRowid
    if (!inherited && (event.type==='destroy' || event.type==='remove')) {
      // Destruction is reported immediately after the contact leaves the map.
      this.query(`UPDATE postings SET fate=?,ended=?,last_event=? WHERE seq=(
        SELECT seq FROM postings WHERE session=? AND ship=? AND (ended IS NULL OR fate='departed') ORDER BY seq DESC LIMIT 1
      )`).run(event.type==='destroy'?'lost':'departed',at,this.lastEvent,this.active,event.id)
    }
  }
  // Only newly appended Lua input records are stored. The last record of a
  // run may extend in place, so its final count accompanies the next chunk.
  // A frame's own tail count makes a cut in the middle of a run unambiguous.
  appendInputs(engine) {
    const tape=engine.scenario?.journal?.(engine)
    if(!tape || tape.length===this.inputs)return
    const start=Math.max(0,this.inputs-1)
    this.query('INSERT INTO mission_inputs(session,start,data) VALUES (?,?,?)')
      .run(this.active,start,pack(tape.slice(start)))
    this.inputs=tape.length
  }
  missionInputs(session,{size,tail}) {
    const tape=[]
    for (const row of this.query('SELECT start,data FROM mission_inputs WHERE session=? AND start<? ORDER BY seq').iterate(session,size)) {
      const chunk=unpack(row.data)
      for(let i=0;i<chunk.length && row.start+i<size;i++)tape[row.start+i]=chunk[i]
    }
    if(tape.length!==size)throw Error('Incomplete Lua event history.')
    if(size)tape.at(-1).count=tail
    return {version:tape.at(-1)?.format===3?3:2,tape}
  }
  capture(room,force=false) {
    if (!this.active) return
    const at=this.clock()
    const base=force || at-this.lastKey>=keyInterval
    const sparse=!base && !!room.engine.state.classic
    const frame=checkpoint(room,!sparse)
    const payload=base?frame:sparse?{tree:frameChanges(this.lastFrame,frame)}:differences(this.lastFrame,frame)
    if (!base && !(sparse?payload.tree:payload.length) && !this.pending) return
    const summary=JSON.stringify(report(room.engine))
    this.write(()=>{
      this.appendInputs(room.engine)
      const previous=this.lastFrame
      if (previous && (frame.crew.length!==previous.crew.length || frame.crew.some((member,i)=>{
        const was=previous.crew[i]
        return member.name!==was.name || member.role!==was.role || member.connected!==was.connected
      }))) this.event({type:'crew',crew:frame.crew,time:frame.state.time})
      if (previous && previous.status!==frame.status && ['running','paused'].includes(frame.status))
        this.event({type:'control',status:frame.status,time:frame.state.time})
      this.query('INSERT INTO frames(session,at,base,data) VALUES(?,?,?,?)').run(this.active,this.lastFrame?at:0,Number(base),pack(payload))
      this.query('UPDATE sessions SET duration=?,sim=?,report=? WHERE id=?').run(at,frame.state.time,summary,this.active)
      if (base) this.lastKey=at
      this.lastFrame=sparse?applyFrameChanges(this.lastFrame,payload.tree,true):frame
    },true)
  }
  end(room,status='suspended') {
    if (!this.active) return
    this.write(()=>{
      this.capture(room,true)
      this.query('UPDATE sessions SET status=? WHERE id=?').run(room.engine.state.outcome?'completed':status,this.active)
      this.engine.onRecord=null
      this.engine.campaign=null
    },true)
    this.active=this.engine=this.lastFrame=null
  }
  list(offset=0) {
    const rows=this.query('SELECT * FROM sessions WHERE id<>? AND report IS NOT NULL ORDER BY started DESC,rowid DESC LIMIT 21 OFFSET ?')
      .all(this.active||'',page(offset))
    return {offset:page(offset),more:rows.length>20,items:rows.slice(0,20).map(row=>({...row,report:JSON.parse(row.report)}))}
  }
  session(id) {
    if (typeof id!=='string' || id===this.active) return
    const row=this.query('SELECT * FROM sessions WHERE id=? AND version=?').get(id,FORMAT)
    if (row?.report) return {...row,report:JSON.parse(row.report)}
  }
  journal(id,offset=0) {
    const rows=this.query("SELECT at,sim,detail FROM events WHERE session=? AND kind<>'prior' ORDER BY seq LIMIT 51 OFFSET ?").all(id,page(offset))
    return {offset:page(offset),more:rows.length>50,items:rows.slice(0,50).map(row=>({at:row.at,sim:row.sim,event:JSON.parse(row.detail)}))}
  }
  history(id,at) {
    return this.query("SELECT detail FROM events WHERE session=? AND at<=? AND kind NOT IN ('crew','control','audio') ORDER BY seq DESC LIMIT 500")
      .all(id,at).reverse().map(row=>JSON.parse(row.detail))
  }
  // Keep a cursor while playing. Seeking backwards rebuilds from the
  // immediately preceding checkpoint, never from a fabricated simulation.
  read(id,at,cursor=null) {
    if (!cursor || cursor.id!==id || at<cursor.at || at-cursor.at>keyInterval) {
      const base=this.query('SELECT seq,data FROM frames WHERE session=? AND base=1 AND at<=? ORDER BY at DESC,seq DESC LIMIT 1').get(id,at)
      if (!base) throw Error('No saved checkpoint at this time.')
      cursor={id,frame:unpack(base.data),seq:base.seq}
    }
    for (const step of this.query('SELECT seq,base,data FROM frames WHERE session=? AND seq>? AND at<=? ORDER BY seq').iterate(id,cursor.seq,at)) {
      const data=unpack(step.data)
      cursor.frame=step.base?data:Array.isArray(data)?applyDifferences(cursor.frame,data):applyFrameChanges(cursor.frame,data.tree)
      cursor.seq=step.seq
    }
    cursor.at=at
    return cursor
  }
  remember(npc,{ship,vessel,faction,relation}) {
    if (!this.active) return
    if (!this.writing) return this.write(()=>this.remember(npc,{ship,vessel,faction,relation}))
    const id=npcKey(npc)
    // Calling a familiar station again, even from a different player ship,
    // is still the same posting. Preserve the original journal boundary.
    const design=JSON.stringify(npc)
    if (this.query('SELECT 1 FROM postings WHERE session=? AND ship=? AND ended IS NULL AND id=? AND design=? AND vessel IS ? AND faction IS ? AND relation IS ?')
      .get(this.active,ship,id,design,vessel,faction,relation)) return
    this.query('INSERT INTO roster(id,name,npc,updated) VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,npc=excluded.npc,updated=excluded.updated').run(id,npc.name,design,Date.now())
    const at=this.clock()
    // A ship can change hands within a single clock tick. Journal sequence
    // numbers disambiguate simultaneous posts, orders and hits.
    this.query("UPDATE postings SET fate='reassigned',ended=?,last_event=? WHERE session=? AND ship=? AND ended IS NULL")
      .run(at,this.lastEvent,this.active,ship)
    this.query('INSERT INTO postings(session,id,ship,vessel,faction,at,relation,fate,design,first_event) VALUES(?,?,?,?,?,?,?,?,?,?)')
      .run(this.active,id,ship,vessel,faction,at,relation,'last seen',design,this.lastEvent+1)
  }
  roster(text='',offset=0) {
    // The human editor can bring a character back even from an alternate
    // history. Search all saved people before limiting the response.
    // Automated recall below only sees the current timeline.
    const search=typeof text==='string'?text.trim().slice(0,80):''
    offset=page(offset)
    const items=this.query(`SELECT npc FROM roster
      WHERE ?='' OR instr(lower(name),lower(?)) OR instr(json_extract(npc,'$.species'),lower(?))
        OR json_extract(npc,'$.sex')=lower(?) OR instr(json_extract(npc,'$.voice'),lower(?))
      ORDER BY updated DESC,id LIMIT 41 OFFSET ?`).all(search,search,search,search,search,offset)
    return {search,offset,roster:items.slice(0,40).map(r=>JSON.parse(r.npc)),more:items.length>40}
  }
  recall(id) {
    const row=this.query(`SELECT p.design FROM postings p JOIN timeline t ON t.session=p.session
      WHERE p.id=? AND (t.cut IS NULL OR p.at<=t.cut) ORDER BY p.seq DESC LIMIT 1`).get(id)
    return row && JSON.parse(row.design)
  }
  known(text='') {
    return this.query(`WITH people AS (
      SELECT p.id,p.design,MAX(p.seq) latest FROM postings p JOIN timeline t ON t.session=p.session
      WHERE t.cut IS NULL OR p.at<=t.cut GROUP BY p.id)
      SELECT id,json_extract(design,'$.name') name FROM people
      WHERE instr(lower(name),lower(?)) OR id=? ORDER BY latest DESC LIMIT 15`).all(text,text)
  }
  find(text='') {
    if (typeof text!=='string') return []
    return this.known(text).map(row=>({...row,encounters:this.encounters(row.id)}))
  }
  encounters(id) {
    const posts=this.query(`SELECT p.*,s.title,s.started,t.cut FROM postings p JOIN sessions s ON p.session=s.id
      JOIN timeline t ON t.session=p.session WHERE p.id=? AND p.session<>? AND (t.cut IS NULL OR p.at<=t.cut)
      ORDER BY p.seq DESC LIMIT 4`).all(id,this.active||'')
    return posts.map(p=>{
      const until=Math.min(p.cut??Number.MAX_SAFE_INTEGER,p.ended??Number.MAX_SAFE_INTEGER)
      const bounds=[p.session,p.at,until,p.first_event??0,p.last_event??Number.MAX_SAFE_INTEGER,p.ship]
      const relation=this.query(`SELECT json_extract(detail,'$.action.relation') relation FROM events
        WHERE session=? AND at BETWEEN ? AND ? AND seq BETWEEN ? AND ? AND kind='ai' AND json_extract(detail,'$.action.type')='relation'
          AND json_extract(detail,'$.action.id')=? ORDER BY seq DESC LIMIT 1`).get(...bounds)
      const moments=this.query(`SELECT detail FROM events WHERE session=? AND kind IN ('line','damage','hail')
        AND at BETWEEN ? AND ? AND seq BETWEEN ? AND ? AND json_extract(detail,'$.id')=? ORDER BY seq DESC LIMIT 6`).all(...bounds).reverse().map(r=>{
          const event=JSON.parse(r.detail)
          if (event.type==='damage') return {by:event.attacker?.name,weapon:event.weapon,damage:event.amount}
          const line=event.type==='hail'?event.lines.at(-1):event
          return line && {speaker:line.speaker,text:line.text.slice(0,300)}
        }).filter(Boolean)
      return {vessel:p.vessel,faction:p.faction,relation:relation?.relation??p.relation,
        fate:p.ended!=null && p.ended<=until?p.fate:'last seen',mission:p.title,started:p.started,moments}
    })
  }
  brief() {
    const past=this.query(`SELECT s.title,s.started,s.report FROM sessions s JOIN timeline t ON t.session=s.id
      WHERE s.status='completed' AND (t.cut IS NULL OR t.cut>=s.duration) ORDER BY s.rowid DESC LIMIT 4`)
      .all().map(r=>({mission:r.title,started:r.started,...JSON.parse(r.report)}))
    return {past,roster:this.known()}
  }
  audio(track,kind,data,speaker='',channel=primaryRadio(this.engine)?.session,at=this.clock()) {
    if (!this.active) return
    if (!this.writing) return this.write(()=>this.audio(track,kind,data,speaker,channel,at))
    this.query('INSERT INTO media(session,at,track,kind,channel,speaker,data) VALUES(?,?,?,?,?,?,?)')
      .run(this.active,Math.max(0,at),track,kind,channel??null,speaker,data)
  }
  dictation(pcm,speaker,mirrored=false) {
    if (!this.active) return
    const start=this.clock()-pcm.length/48
    this.write(()=>{
      // Continue capturing room audio through a pending dictation. Only
      // suppress the overlapping copy once the matching take is complete.
      if (mirrored) this.query("UPDATE media SET kind='mirror' WHERE session=? AND track='room' AND kind='pcm' AND at>? AND at<=?")
        .run(this.active,start,start+pcm.length/48)
      for (let i=0;i<pcm.length;i+=2400)
        this.audio('crew','pcm',pcm.subarray(i,i+2400),speaker,undefined,start+i/48)
    })
  }
  packet(packet,at=this.clock(),channel=primaryRadio(this.engine)) {
    if (!this.active) return
    if (!this.writing) return this.write(()=>this.packet(packet,at,channel))
    // Provider bursts arrive ahead of the speaker. Keep the original
    // bytes, but never restart an unheard tail after a cut or a new clip.
    if (packet.type==='silence' || packet.type==='clip')
      this.query("UPDATE media SET kind='interrupted' WHERE session=? AND track='character' AND kind='pcm' AND at>?")
        .run(this.active,at)
    if (packet.type==='silence') return this.audio('character','silence',null,'',channel?.session??null,at)
    const speaker=channel?.name || ''
    if (packet.type==='pcm') return this.audio('character','pcm',Buffer.from(packet.data,'base64'),speaker,channel?.session??null,at)
    if (packet.type!=='clip') return
    const key=packet.url
    if (key.startsWith('data:')) {
      const [,mime,b64]=key.match(/^data:(audio\/(?:mpeg|wav));base64,(.+)$/) || []
      if (!b64) return
      return this.audio('character',mime,Buffer.from(b64,'base64'),speaker,channel?.session??null,at)
    }
    if (!/^\/assets\/voice\/[a-z0-9-]+\.mp3$/i.test(key)) return
    if (!this.savedAssets.has(key)) {
      const bytes=readFileSync(join(import.meta.dirname,'../client',key))
      const digest=createHash('sha256').update(bytes).digest('hex')
      this.query('INSERT OR IGNORE INTO clips(id,mime,data) VALUES(?,?,?)').run(digest,'audio/mpeg',bytes)
      this.savedAssets.set(key,digest)
    }
    this.audio('character','clip',this.savedAssets.get(key),speaker,channel?.session??null,at)
  }
  media(id,after,through) {
    return this.query("SELECT * FROM media WHERE session=? AND kind NOT IN ('mirror','interrupted') AND at>? AND at<=? ORDER BY at,seq").all(id,after,through)
  }
  activeMedia(id,at) {
    // PCM is 24 kHz mono s16. Intersect each stream with the seek point,
    // respecting an interruption on the character channel only.
    const last=this.query("SELECT * FROM media WHERE session=? AND track='character' AND kind NOT IN ('pcm','interrupted') AND at<=? ORDER BY at DESC,seq DESC LIMIT 1").get(id,at)
    const rows=this.query(`SELECT * FROM media WHERE session=? AND at<=? AND kind='pcm'
      AND at+length(data)/48.0>? AND (track<>'character' OR seq>?) ORDER BY at,seq`)
      .all(id,at,at,last?.seq??0)
    if (last && last.kind!=='silence' && !this.query("SELECT 1 FROM media WHERE session=? AND track='character' AND seq>? AND at<=? LIMIT 1").get(id,last.seq,at)) rows.unshift(last)
    return rows
  }
  playback(row,offset=0) {
    const {kind,channel:session,track}=row
    if (kind==='silence') return {type:'silence'}
    if (kind==='pcm') {
      const start=Math.floor(offset*24000)*2
      return {type:track==='character'?'pcm':'recorded',track,session,data:Buffer.from(row.data.subarray(start)).toString('base64')}
    }
    const {mime,data}=kind==='clip'?this.query('SELECT mime,data FROM clips WHERE id=?').get(row.data):{mime:kind,data:row.data}
    return {type:'clip',session,offset,url:'data:'+mime+';base64,'+Buffer.from(data).toString('base64')}
  }
  close(){this.db.close()}
}
