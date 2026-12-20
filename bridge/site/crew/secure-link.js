// Each controller and TV negotiate fresh, non-exportable browser keys.
// The TV code authenticates this key exchange. Signaling and fallback
// packets are sealed before they reach the room service.
const utf8 = new TextEncoder()
const decode = new TextDecoder('utf-8',{fatal:true})
const curve = {name:'ECDH',namedCurve:'P-256'}
const base64 = buffer => btoa(String.fromCharCode(...new Uint8Array(buffer)))
const binary = encoded => Uint8Array.from(atob(encoded),c => c.charCodeAt(0))

export async function ephemeral() {
  const pair = await crypto.subtle.generateKey(curve,false,['deriveBits'])
  const pub = base64(await crypto.subtle.exportKey('raw',pair.publicKey))
  return {
    pub,
    async agree(other,host) {
      if (typeof other !== 'string' || other.length !== 88 || other === pub) throw Error('Invalid peer key')
      const peer = await crypto.subtle.importKey('raw',binary(other),curve,false,[])
      const secret = await crypto.subtle.deriveBits({name:'ECDH',public:peer},pair.privateKey,256)
      const material = await crypto.subtle.importKey('raw',secret,'HKDF',false,['deriveKey'])
      const salt = utf8.encode(host ? pub+other : other+pub)
      const direction = async purpose => crypto.subtle.deriveKey(
        {name:'HKDF',hash:'SHA-256',salt,info:utf8.encode('eetv1/'+purpose)},
        material,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
      const [fromTV,fromCrew] = await Promise.all([direction('tv'),direction('crew')])

      // Our ordered sockets preserve sequence numbers. A reconnect always
      // negotiates new keys. A repeated or missing packet fails closed.
      let sent = 0, received = 0
      const parameters = sequence => {
        if (sequence >= 2**32) throw Error('Session limit reached')
        const iv = new Uint8Array(12)
        new DataView(iv.buffer).setUint32(8,sequence)
        return {name:'AES-GCM',iv}
      }
      return {
        async seal(message) {
          const result = await crypto.subtle.encrypt(parameters(sent++),host ? fromTV : fromCrew,utf8.encode(message))
          return base64(result)
        },
        async open(message) {
          const result = await crypto.subtle.decrypt(parameters(received++),host ? fromCrew : fromTV,binary(message))
          return decode.decode(result)
        },
      }
    },
  }
}
