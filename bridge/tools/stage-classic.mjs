// Installed hosts and Pages must receive the same original data. Copy the
// original packs together, byte for byte, with their distribution notice.
import { copyFile, mkdir, readFile, lstat, writeFile } from 'node:fs/promises'
import { join, dirname, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { createHash } from 'node:crypto'
import paths from '../legacy/resources.json' with {type:'json'}
import { exampleMissions } from '../client/classic-missions.js'

const root = resolve(import.meta.dirname,'../..')
export async function stageClassic(output, {web=false}={}) {
  const sources = {}
  const folders = new Set()
  async function copy(file,name,sha256) {
    if (!(await lstat(file)).isFile()) throw Error('Missing game file '+name)
    const bytes=await readFile(file)
    if (createHash('sha256').update(bytes).digest('hex')!==sha256) {
      throw Error('Original data changed. Review the contents and regenerate the catalogue before publishing '+name)
    }
    const path=join(output,name)
    if (!folders.has(dirname(path))) {
      await mkdir(dirname(path),{recursive:true})
      folders.add(dirname(path))
    }
    await copyFile(file,path)
    if (web && name.startsWith('scripts/') && name.endsWith('.lua') && !name.startsWith('scripts/scenario_')) {
      sources[name.slice(8)] = bytes.toString('utf8')
    }
  }
  for(const [name,sha256] of Object.entries(paths))await copy(join(root,name),name,sha256)
  for(const {filename,sha256} of exampleMissions) {
    await copy(join(root,'bridge/examples',filename),'examples/'+filename,sha256)
  }
  // One optional fetch when a classic game is selected instead of dozens
  // of individual requests for the bundled API and common library scripts.
  if (web) await writeFile(join(output,'library.json'), JSON.stringify(sources))
}
if (import.meta.url===pathToFileURL(process.argv[1]||'').href) {
  if (!process.argv[2]) throw Error('Supply the target asset directory.')
  await stageClassic(resolve(process.argv[2]))
}
