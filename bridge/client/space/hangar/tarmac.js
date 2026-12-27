import * as T from 'three'
import { pixels } from './assembly.js'
import { unit } from './parking.js'

// One metre is 32 texels even at the far end of a 2 km hall. Mipmaps
// resolve the tread plates into the broader pattern of approach markings.
export function surfaceMaps(scale,map) {
  const panel=pixels(1024,1024,c=>{
    let state=40
    const rnd=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296)
    const rect=(l,x,y,w,h)=>{
      c.fillStyle='rgb('+l+','+l+','+l+')'
      c.fillRect(x,y,w,h)
    }
    rect(69,0,0,1024,1024)
    for(let row=0;row<12;row++)for(let col=0;col<8;col++) {
      const x=col*128,y=Math.round(row*1024/12),h=Math.round((row+1)*1024/12)-y
      const shade=Math.floor(200+52*rnd())
      rect(121,x+1,y+1,127,h-1)
      rect(248,x+1,y+2,126,h-3)
      rect(shade,x+2,y+3,125,h-4)
      for(const u of [5,122])for(const v of [6,h-7])rect(93,x+u,y+v,2,2)
      if((col+row*9)%13===0) {
        rect(93,x+37,y+24,53,36)
        rect(shade-36,x+38,y+25,51,34)
        for(let j=0;j<6;j++)rect(51,x+42,y+28+j*5,42,3)
      } else if(row%6===0) {
        rect(167,x,y+12,128,12)
        for(let i=2;i<128;i+=4)rect(97,x+i,y+14,2,8)
      } else if(rnd()<.22) {
        for(let j=0;j<5;j++)rect(126,x+88+j*5,y+9,3,6)
        rect(245,x+90,y+18,31,4)
      }
    }
    const bits=c.getImageData(0,0,1024,1024)
    for(let i=0;i<bits.data.length;i+=4) {
      const level=bits.data[i]+(rnd()-.5)*22
      bits.data[i]=bits.data[i+1]=bits.data[i+2]=level
    }
    c.putImageData(bits,0,0)
  })
  panel.colorSpace=T.NoColorSpace
  panel.wrapS=panel.wrapT=T.RepeatWrapping
  panel.repeat.setScalar((2048/96)*scale/(32*unit))
  return {map:panel,bumpMap:panel,bumpScale:.00043,aoMap:map,aoMapIntensity:.63,
    lightMap:map,lightMapIntensity:4.2,specularMap:panel}
}
