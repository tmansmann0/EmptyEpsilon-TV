// A small loader for the disk-only inspection tool. No changes to the game's
// HTTP loader. The on-demand copy uses the same original .model and PNG
// bytes. A shared texture used by multiple liveries is requested only once.
export {meshVertices} from '../../../client/classic-data.js'
const pending=new Map()
window.shipResource=(key,encoded)=>{
  const item=pending.get(key)
  if(!item)return
  try{
    const raw=atob(encoded),bytes=new Uint8Array(raw.length)
    for(let i=0;i<bytes.length;i++)bytes[i]=raw.charCodeAt(i)
    item.accept(bytes)
  }catch(e){item.reject(e)}
}
export function asset(key){
  if(pending.has(key))return pending.get(key).read
  if(!Object.hasOwn(window.stockFiles,key))return Promise.reject(new Error('Unknown fleet part '+key))
  const read=new Promise((accept,reject)=>{
    const script=document.createElement('script')
    script.src=window.stockFiles[key]
    script.onload=()=>{script.remove();pending.delete(key)}
    script.onerror=()=>{
      reject(new Error('Keep the Fleet-models folder beside the HTML file.'))
      pending.delete(key)
      script.remove()
    }
    pending.set(key,{accept,reject})
    document.head.append(script)
  })
  pending.get(key).read=read
  return read
}
