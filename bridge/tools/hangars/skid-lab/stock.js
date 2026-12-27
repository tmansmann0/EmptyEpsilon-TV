export {meshVertices} from '../../../client/classic-data.js'
export async function asset(name){
  const raw=atob(window.stockBytes[name]),bytes=new Uint8Array(raw.length)
  for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i)
  return bytes
}
