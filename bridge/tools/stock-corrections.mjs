// Compile reviewed, line-anchored Lua diffs into a tiny browser module.
// Fail at build time if a new upstream version changes a single context line.
import {readFileSync,readdirSync,writeFileSync} from 'node:fs'
import {strict as assert} from 'node:assert'
const dir=new URL('../legacy/patches/',import.meta.url)
const result={}
for(const file of readdirSync(dir).filter(f=>f.endsWith('.patch')).sort()) {
  const name=file.slice(0,-6)+'.lua'
  const lua=readFileSync(new URL('../../scripts/'+name,import.meta.url),'utf8').split('\n')
  const lines=readFileSync(new URL(file,dir),'utf8').trimEnd().split('\n')
  assert.equal(lines.shift(),'--- a/scripts/'+name)
  assert.equal(lines.shift(),'+++ b/scripts/'+name)
  const hunks=result[name]=[]
  for (const line of lines) {
    if (line.startsWith('@@ ')) {
      const [,n]=line.match(/^@@ -(\d+)/)
      hunks.push({offset:Number(n)-1,before:[],after:[]})
      continue
    }
    assert.ok([' ','+','-'].includes(line[0]))
    if (line[0]!=='+')hunks.at(-1).before.push(line.slice(1))
    if (line[0]!=='-')hunks.at(-1).after.push(line.slice(1))
  }
  for(const {offset,before} of hunks)assert.deepEqual(lua.slice(offset,offset+before.length),before,file)
}
const output=`// Generated with node tools/stock-corrections.mjs from legacy/patches/.
export const corrections = ${JSON.stringify(result,null,2)}
`
const path=new URL('../legacy/stock-corrections.js',import.meta.url)
if(process.argv.includes('--check'))assert.equal(readFileSync(path,'utf8'),output)
else writeFileSync(path,output)
