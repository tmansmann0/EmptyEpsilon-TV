import { createReadStream, existsSync, readFileSync } from 'node:fs'
import { stat } from 'node:fs/promises'
import { extname, join, resolve } from 'node:path'
import paths from '../legacy/resources.json' with {type:'json'}
import { exampleMissions } from '../client/classic-missions.js'

// Resolve only tracked game data from this release. Nothing in the user's
// save directory (including imported Lua) is ever a static HTTP resource.
const app=resolve(import.meta.dirname,'..')
const installed=existsSync(join(app,'classic/packs/License.txt'))
export const originalRoot=installed ? join(app,'classic') : resolve(app,'..')
const mime={'.png':'image/png','.jpg':'image/jpeg','.ogg':'audio/ogg','.wav':'audio/wav',
  '.ttf':'font/ttf','.otf':'font/otf','.txt':'text/plain','.lua':'text/plain; charset=utf-8'}
const read=name=>readFileSync(join(originalRoot,name),'utf8')
let library
export function commonScripts() {
  return library ??= Object.freeze(Object.fromEntries(Object.keys(paths)
    .filter(path=>path.startsWith('scripts/') && path.endsWith('.lua') && !path.startsWith('scripts/scenario_'))
    .map(path=>[path.slice(8),read(path)])))
}
export function scenarioSource(name) {
  if (exampleMissions.some(m=>m.filename===name)) {
    return readFileSync(join(installed ? originalRoot : app,'examples',name),'utf8')
  }
  if (!Object.hasOwn(paths,'scripts/'+name) || !name.endsWith('.lua')) throw Error('Scenario unavailable in this build.')
  return read('scripts/'+name)
}
export async function serveOriginal(path,req,res) {
  const name=decodeURIComponent(path.slice('/classic/'.length))
  if (!Object.hasOwn(paths,name)) throw Error('Unknown game resource')
  const file=join(originalRoot,name)
  const {size}=await stat(file)
  const headers={
    'Content-Type':mime[extname(name)]||'application/octet-stream',
    'X-Content-Type-Options':'nosniff','Accept-Ranges':'bytes','Cache-Control':'public, max-age=3600',
    'Content-Security-Policy':"default-src 'none'; sandbox",ETag:'"'+paths[name]+'"',
  }
  if (req.headers['if-none-match']===headers.ETag) return res.writeHead(304,headers).end()
  let start=0,end=size-1,status=200
  const range=req.headers.range
  if (range) {
    const match=/^bytes=(\d*)-(\d*)$/.exec(range)
    if (match && (match[1] || match[2])) {
      start=match[1] ? Number(match[1]) : Math.max(0,size-Number(match[2]))
      if (match[1] && match[2]) end=Math.min(end,Number(match[2]))
    } else start=size
    if (!(start>=0 && end>=start && start<size)) {
      return res.writeHead(416,{'Content-Range':'bytes */'+size}).end()
    }
    status=206
    headers['Content-Range']='bytes '+start+'-'+end+'/'+size
  }
  headers['Content-Length']=end-start+1
  res.writeHead(status,headers)
  if (req.method==='HEAD' || !size) return res.end()
  const stream=createReadStream(file,{start,end})
  res.on('close',()=>stream.destroy())
  stream.on('error',()=>res.destroy()).pipe(res)
}
