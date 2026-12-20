import QRCode from 'qrcode'
import {isCode} from './protocol.js'

export function info(code) {
  const address = new URL('../join/',location.href).href
  return {code,address,url:isCode(code) ? address+'#'+code : '',qr:''}
}

export async function withQR(room) {
  if (!room.url) return room
  const qr = await QRCode.toDataURL(room.url,{margin:4,width:512,errorCorrectionLevel:'M'})
  return {...room,qr}
}

export const incompatible = 'Open this page over HTTPS in a current browser such as Safari, Chrome or Edge.'
export const memory = {
  load(key) {
    try { return JSON.parse(sessionStorage.getItem(key)) } catch { return null }
  },
  save(key,value) {
    try {
      if (value == null) sessionStorage.removeItem(key)
      else sessionStorage.setItem(key,JSON.stringify(value))
      return true
    } catch { return false }
  },
}
