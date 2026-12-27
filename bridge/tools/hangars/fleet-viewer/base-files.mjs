// Only ship resources from the template catalog and stock model library.
// The HTML can load individual files when opened directly from disk. No
// web server, pack fetch, CORS exception or network access is necessary.
import {models} from '../../../legacy/catalog-data.js'
import {originals} from './catalog.js'
import {packs,packEntries} from '../../../client/classic-data.js'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {dirname,resolve} from 'node:path'

export async function baseFiles(output){
  const folder='Fleet-models',dest=resolve(dirname(output),folder)
  const root=resolve(import.meta.dirname,'../../../..')
  const names=new Set()
  for(const t of originals.values()){
    const r=models[t.model].mesh_render
    for(const key of ['mesh','texture','illumination_texture','normal_texture','specular_texture']){
      if(r[key])names.add(r[key])
    }
  }
  const table=new Map()
  await mkdir(dest,{recursive:true})
  for(const pack of packs){
    const bytes=await readFile(resolve(root,'packs',pack))
    for(const [key,entry] of packEntries(bytes,pack)){
      if(names.has(key))table.set(key,bytes.subarray(entry.start,entry.end+1))
    }
  }
  const paths={}
  for(const name of [...names].sort()){
    const data=table.get(name)??await readFile(resolve(root,'resources',name))
    const file=name.replace(/[^a-zA-Z0-9._-]/g,'_')+'.js'
    if(Object.values(paths).includes(folder+'/'+file))throw Error('Ambiguous model key '+name)
    const script='window.shipResource('+JSON.stringify(name)+',"'+data.toString('base64')+'")'
    await writeFile(resolve(dest,file),script)
    paths[name]=folder+'/'+file
  }
  return paths
}
