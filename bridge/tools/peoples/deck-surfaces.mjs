// Bake directly into the species atlas. All of the yarn, pattern repeats,
// weathering and pigment variation below cost one regular texture fetch.
const {floor,abs,sin,cos,sqrt,min,max,exp}=Math
function hash(x,y){
  let a=Math.imul(x,0x93262a5b)^Math.imul(y,0x37e31537)
  a=Math.imul(a^(a>>>16),0x7feb352d)
  a=Math.imul(a^(a>>>15),0x846ca68b)
  return ((a^(a>>>16))>>>0)/4294967296
}
function noise(x,y,s){
  const i=floor(x/=s),j=floor(y/=s)
  let u=x-i,v=y-j
  u*=u*(3-2*u);v*=v*(3-2*v)
  return (1-v)*(hash(i,j)*(1-u)+hash(i+1,j)*u)+v*(hash(i,j+1)*(1-u)+hash(i+1,j+1)*u)-.5
}
const saturate=x=>min(1,max(0,x))
const bell=(d,w)=>exp(-d*d/(w*w))
const mod=(x,n)=>x-floor(x/n)*n

// A slightly irregular field of pigment cells with a raised leading edge.
function cells(x,y,size){
  const u=x/size,v=y/size,i=floor(u),j=floor(v)
  let a=10,b=10,depth=0,c=0
  for(let k=i-1;k<=i+1;k++)for(let l=j-1;l<=j+1;l++){
    const dy=v-l-.14-.71*hash(k,l),dx=u-k-.14-.71*hash(l,-k-3)
    const d=dy*dy+dx*dx
    if(d<a){b=a;a=d;c=hash(k+13,l);depth=dy}
    else if(d<b)b=d
  }
  return {d:sqrt(a),edge:sqrt(b)-sqrt(a),c,depth}
}

function textile(id,x,y){
  const f=hash(x|0,y|0)-.5,warp=noise(x,y,19)
  const u=x+2.8*warp,v=y+2.3*noise(x,y,28)
  const wash=43*noise(x,y,38)+21*noise(x,y,11)+31*noise(x,y,4)
  if(id==='human'||id==='osari'){
    // Keep the thread scale much finer than the dyed variation. The
    // same cloth covers a broad back, small shoulder panels and collars.
    const twist=.7*sin(v*.017+u*.013)+.46*noise(u,v,8)
    const a=u+twist,b=y+.41*warp+.38*sin(x*.027)
    const nap=18*noise(a,b,32)+10*noise(a,b,7)+14*noise(a,b,3)
    const weave=7*sin(a*2)*cos(b*1.46)+4*sin(2.4*b+.46*a)+13*f
    // The Osari damask uses two slightly offset shell scales. The
    // narrower, brighter ridge catches a broken line of reflected light.
    if(id==='osari'){
      // Scales alternate like courses of tile. Each fades under the
      // incoming shell, so the tips never form one continuous stripe.
      const base=floor(b/23)
      let mark=0
      for(let i=base-1;i<=base;i++){
        const p=mod(a+i*17+17,34)/17-1
        const k=b-i*23,tip=1-p*p,glow=1+cos(.41*a+.23*v)*.25
        const edge=k-10-14*tip
        const fade=saturate(tip*3.4)
        mark+=fade*(glow*16*bell(edge,1.4)-14*bell(edge-2.27,1.47)
          +5.8*bell(edge+4.2,1.32)-6*bell(edge+6,1.24)+9*bell(p,.115)*bell(k-13,3))
      }
      return 213+nap*1.09+weave+mark+4.8*sin(a*.64+.76*b)
    }
    // Alternating herringbone picks and inset ripstop squares. Use
    // unequal periods so the two rows don't read as long diagonal bands.
    const rib=abs(mod(a+12,24)-12),purl=abs(mod(b+14,28)-14)
    const cord=6*sin(1.56*b+.91*rib)+5*cos(.71*b-.74*rib)
    const weft=d=>13*bell(d,1)-12*bell(d-1.84,1.14)+6*bell(d-3.2,.9)
    return 214+nap*1.21+weave+cord+weft(rib)+.72*weft(purl)
  }
  if(id==='ktlitan'||id==='kraylor'||id==='arlenian'||id==='ghost'){
    const c=cells(u,v*1.26,id==='arlenian'?69:id==='ktlitan'?25:37)
    const stone=id==='arlenian',carapace=id==='ktlitan'
    if(stone)return 208+61*(c.c-.5)+wash+32*bell(c.edge,.058)-21*bell(c.edge-.08,.041)+21*f+16*c.depth
    if(carapace)return 203+51*(c.c-.5)+wash+15*f+36*c.depth-23*bell(c.edge,.084)+17*bell(c.edge-.13,.095)
    const pit=noise(x,y,6)+.38*f
    const patina=pit<-.45?-49:pit>.47?37:0
    const scratch=abs(noise(x*.47,y*6,18))<.026&&warp<-.2?31:0
    return 209+wash*.72+28*f+patina+scratch+16*(c.c-.5)+7*sin(v*2.3)
  }
  // Two thread directions, a block of cross-grain ripstop and a pair
  // of parallel lock stitches inset from the underarm seam.
  const threads=12*sin(u*1.9)*cos(v*1.27)+7*cos(v*1.81+u*.58)+6*sin(u*.6+v)
  const thread=31*f+threads
  const rib=x=>bell(mod(x+8,16)-8,1.35)
  const panel=abs(x-256),zip=abs(panel-89)
  const seam=zip<10?-71*bell(zip,1.9)+31*bell(zip-2.5,1.45)
    +(mod(y,9)<5.5?44:-28)*bell(zip-6.2,1.33):0
  const diamond=abs(mod(u+21,42)-21)/21+abs(mod(v+29,58)-29)/29
  const mark=abs(diamond-1)
  const suit=id==='exuari'?44*bell(mark,.10)+14*sin(v*.58)*cos(u*.33):
    22*(rib(u)+rib(v))-17*(rib(u+2)+rib(v+2))
  return 205+wash+thread+seam+suit
}

function pigment(id,x,y){
  const g=hash(x|0,y|0)-.5
  const mottled=noise(x,y,29)*26+noise(x,y,8)*21+noise(x,y,3)*18+14*g
  if(id==='human'){
    const p=cells(x,y,11)
    return 232+mottled*.43-(p.c>.78?25*bell(p.d,.13):0)
  }
  if(id==='kraylor'||id==='ktlitan'){
    const p=cells(x+noise(x,y,17)*3,y*1.43,id==='kraylor'?19:26)
    return 222+mottled+35*(p.c-.5)-31*bell(p.edge,.079)+28*p.depth+12*bell(p.edge-.14,.095)
  }
  if(id==='osari'||id==='exuari'){
    const p=cells(x+noise(x,y,31)*6,y,id==='osari'?14:24)
    const v=p.c>.47?bell(p.d,p.c*.31):0
    return 231+(id==='osari'?mottled*.61+17*v+5*bell(p.edge,.12):mottled-57*v+12*bell(p.edge,.12))
  }
  return textile(id,x,y)
}

// Keep the face/skin/cloth regions and the final hardware samples
// stable. The two crew sculpts have a narrow length of woven webbing.
export const widthOfSwatches=id=>id==='human'?1416:id==='osari'?1032:968

export function swatch(rgb,j,id,col,y,height){
  if(col>=928){
    const d=widthOfSwatches(id)-col
    if(d<=40){
      // Author the last strip along V. A neutral runway at mid-height
      // also keeps the existing unpigmented swatch free of JPEG bleed.
      const t=1-y/height
      if(t<.41||t>.59){
        const g=hash(d,y)-.5
        const brush=11*noise(d*.16,y*1.4,421)+4*cos(y*.46+d*.093)+6*g
        const val=t<.41?240+brush:249+2.5*g+4*noise(d*.19,y*.27,57)
        rgb.fill(min(255,max(0,val)),j,j+3)
      }
      return
    }
    if(d<=104){
      const u=104-d,v=y*512/height
      const edge=abs(u-32)-20
      const weft=8*sin(u*1.91+.5*sin(v*.38))+6*sin(v*2.5+.8*sin(u*1.06))
      const stitch=bell(edge,1.21)*(mod(v,7.4)<4.6?27:-21)
      const val=209+weft+stitch+16*bell(edge-2.7,1.3)-15*bell(edge+2,1)
        +13*noise(u,v,7)+10*(hash(d,y)-.5)
      rgb.fill(min(255,max(0,val)),j,j+3)
      return
    }
    // Comb noise along the grain. The lock's UVs carry the long axis
    // from scalp to tip, including over the crown and ponytail.
    const x=col-928,v=y/height
    const u=x+4*sin(7*v+x*.017)+1.75*sin(15*v-x*.022)+.7*noise(x,y*.27,17)
    const fiber=14*sin(1.36*u+v*2.4)+8*sin(.49*u+v*5.2)+6*cos(2.31*u-v*3)
    const val=227+fiber+31*noise(u,y*.045,4)+19*noise(u,y*.057,11)+9*(hash(x,y)-.5)
    rgb.fill(min(255,max(0,val)),j,j+3)
    return
  }
  const skin=col<416,v=y*512/height
  const value=skin?pigment(id,col,v):textile(id,col-416,v)
  const shift=noise(col,v,24)*(skin?14:10)
  for(let k=0;k<3;k++)rgb[j+k]=min(255,max(0,value+(1-k)*shift))
}

// The face sheet is lit as a flat portrait. Extend each painted half onto
// a neutral, finely mottled return around the temples and down under the
// jaw. Retain the plane and expression changes inside the orbital margin.
// The matching linear tint travels with each atlas for the ears and nape.
export const undertone={male:'#6b4130',female:'#714331'}
const pigments=Object.values(undertone).map(t=>t.slice(1).match(/../g).map(x=>parseInt(x,16)))
const ease=x=>{const t=saturate(x);return t*t*(3-2*t)}
export function wrapSkin(rgb,j,i,y){
  const male=i<887,u=abs(i-(male?446:1327))
  const dome=1-ease((y-74)/156)
  const chin=ease((y-540)/236)
  const jaw=ease((y-512)/96)
  const limit=151-71*dome-15*jaw-114*chin*chin
  const edge=max(ease((u-limit)/(69-22*jaw)),ease((y-702)/46),dome)
  if(!edge)return
  // The temple-to-nape strip goes around ~140 mm of skull in 180 px.
  // Compress the grain horizontally there to match the 4 px/mm vertical
  // scale. Warp the larger islands slightly so they don't read as stripes.
  const temple=ease((u-174)/67)
  const side=i*2.92+4.8*noise(i,y*.33,17)
  const veil=10*noise(i,y,36)+6*noise(i,y,13)+4*noise(i,y,4)+5*(hash(i,y)-.5)
  const grain=7*noise(side,y,32)+7*noise(side,y,14)+5*noise(side,y,6)+7*(hash(i,y)-.5)
  const mineral=veil+temple*(grain-veil)
  const ref=pigments[male?0:1]
  for(let k=0;k<3;k++){
    const col=ref[k]+min(1,ref[k]/88)*min(1,abs(u-418)/20)*min(1,y/68)*saturate((830-y)/68+.25)*mineral
    rgb[j+k]=min(255,max(0,rgb[j+k]+(col-rgb[j+k])*edge+.5))
  }
}

// The original illustration already has a strong key light. Ease off the
// baked contrast where the new sculpt also casts shadows, especially below
// the cheekbone. Keep the iris, lash and lip pigment local.
export function complexion(rgb,j,id,i,y){
  const male=i<887,u=abs(i-(male?446:1327))
  const surface=noise(i,y,9)*6+noise(i,y,3)*9+7*(hash(i,y)-.5)
  let ink=surface
  if(id==='human'){
    const cheek=bell(u-144,71)*bell(y-519,79)
    const socket=bell(u-90,88)*bell(y-367,72)
    const plane=bell(u-96,131)*bell(y-506,203)
    const soften=.074*cheek+.028*socket+.021*plane
    const p=cells(i,y,10)
    const freckle=p.c>.7?bell(p.d,.145):0
    ink+=cheek*(3-22*freckle)
    const ref=male?[143,95,76]:[151,99,79]
    for(let k=0;k<3;k++)rgb[j+k]+=(ref[k]-rgb[j+k])*soften
  }else if(id==='osari'||id==='exuari'||id==='kraylor'||id==='ktlitan'){
    ink+=(pigment(id,i,y)-226)*(id==='osari'?.31:.32)
  }
  for(let k=0;k<3;k++)rgb[j+k]=min(255,max(0,rgb[j+k]+ink*min(1,rgb[j+k]/72)))
}
