// Create one offline, double-clickable copy of the actual faction archive.
import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { extname, join, resolve } from 'node:path'
import { build } from 'esbuild'
import { library as files } from '../client/peoples/library.js'

const root=fileURLToPath(new URL('..',import.meta.url))
const output=resolve(process.argv[2] || 'EmptyEpsilon-Faction-Archive.html')
const read=path=>readFile(join(root,path),'utf8')
const mime={'.woff2':'font/woff2','.mp3':'audio/mpeg','.svg':'image/svg+xml','.webp':'image/webp','.gif':'image/gif'}
async function uri(path) {
  const type=mime[extname(path)]
  if (!type) throw Error('Unknown media type '+path)
  return 'data:'+type+';base64,'+(await readFile(join(root,path))).toString('base64')
}
const packed={}
for (const path of files) packed[path]=await uri('client'+path)
const {outputFiles}=await build({
  absWorkingDir:root, entryPoints:['client/ui/peoples.js'],bundle:true,write:false,
  format:'iife',target:'es2022',platform:'browser',minify:true,legalComments:'eof',
  define:{__PACKED_MEDIA__:JSON.stringify(packed)}
})
let html=await read('client/peoples.html')
let css=''
for(const [,file] of html.matchAll(/<link rel="stylesheet" href="(.*?)">/g)) css+=await read('client'+file)+'\n'
for(const [,file] of css.matchAll(/url\(\/fonts\/(.*?)\)/g)){
  const family=file.startsWith('barlow-condensed')?'barlow-condensed':'barlow'
  css=css.replaceAll('/fonts/'+file,await uri('node_modules/@fontsource/'+family+'/files/'+file))
}
for(const file of ['logo.svg','title.svg']) html=html.replace('/assets/'+file,await uri('client/assets/'+file))
const licenses=await Promise.all(['barlow','barlow-condensed'].map(font=>read('node_modules/@fontsource/'+font+'/LICENSE')))
const code=outputFiles[0].text.replace(/<\/script/gi,'<\\/script')
html=html.replace(/<script\b.*?<\/script>|<link rel="stylesheet".*?>|<a href="\/cast.html">.*?<\/a>/g,'')
  .replace('</head>',()=>'<style>'+css+'</style>\n<!--\n'+licenses.join('\n')+'\n-->\n</head>')
  .replace('</body>',()=>'<script>'+code+'\n</script></body>')
await writeFile(output,html)
console.log(output,files.size+' embedded media files',Math.round(Buffer.byteLength(html)/1024)+' KiB')
