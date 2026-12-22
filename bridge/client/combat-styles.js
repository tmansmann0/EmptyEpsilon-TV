// The simulation and each viewer resolve the same visual choices. No draws
// from mission RNG, no dependence on framerate or order of nearby contacts.
export const shieldStyles = Object.freeze(['mottled', 'ion', 'lattice'])
export const explosionStyles = Object.freeze(['combustion', 'plasma'])
export const styleNames = Object.freeze({
  mottled: 'Mottled light', ion: 'Ion ripple', lattice: 'Amber lattice',
  combustion: 'Combustion', plasma: 'Plasma',
})

function variant(ship, salt) {
  // A Lua ship can move into a different player slot during a transfer.
  const key=String(ship?.classicEntityId ?? ship?.id ?? ship?.name ?? '')
  let seed=salt
  for (let i=0;i<key.length;i++) seed=Math.imul(seed ^ key.charCodeAt(i),16777619)
  seed=Math.imul(seed ^ (seed>>>16),0x7feb352d)
  seed=Math.imul(seed ^ (seed>>>15),0x846ca68b)
  return (seed ^ (seed>>>16)) & 1
}

export function shieldStyleFor(ship, isPlayer=false) {
  if (shieldStyles.includes(ship?.shieldStyle)) return ship.shieldStyle
  if (isPlayer || ship?.classicType==='PlayerSpaceship' || ship?.id==='player') return 'mottled'
  return variant(ship,0x91764231) ? 'lattice' : 'ion'
}

export function explosionStyleFor(ship) {
  if (explosionStyles.includes(ship?.explosionStyle)) return ship.explosionStyle
  if (ship?.electrical || ship?.weapon==='emp' || ship?.classicType==='ElectricExplosionEffect') return 'plasma'
  return explosionStyles[variant(ship,0x785b2bf7)]
}

const unit=n=>Math.min(1,Math.max(0,n))
export function shieldStrength(ship, event) {
  // The struck arc may be failing even with three full banks. Use the
  // recorded post-hit charge if another strike or recharge has happened.
  if (Number.isFinite(event?.shieldCharge)) return unit(event.shieldCharge)
  const index=event?.shieldIndex
  if (Number.isInteger(index)) {
    const max=ship?.classicShieldMax?.[index], level=ship?.classicShieldLevels?.[index]
    if (max>0 && Number.isFinite(level)) return unit(level/max)
  }
  const pct=event?.shields ?? ship?.shields
  return Number.isFinite(pct) ? unit(pct/100) : 1
}

// sRGB stops from critical to healthy. Hull and glass shaders convert the
// same colors to linear light, with a separate practical light for the rim.
const colors=(base,edge,highlight,tint)=>Object.freeze({base,edge,highlight,tint})
// The original glass turns gold at low charge, then red near failure.
// Bleach a cold ripple to ice before introducing gold. A straight blend
// from blue to orange goes through a muddy grey in the middle.
const critical=colors(0xf43a24,0xff6740,0xffc490,0xff5728)
const warning=colors(0xffc23f,0xffe477,0xffefbe,0xffc451)
const down=colors(0xffb85a,0xffd38c,0xffefc1,0xffc365)
const ramps={
  mottled: [
    [.04,critical], [.27,warning],
    [.64,colors(0x83f58c,0xffeb63,0xc5ffd8,0x83f58c)],
  ],
  ion: [
    [.04,critical], [.27,warning],
    [.38,colors(0xffe5a2,0xfff4c8,0xfffff0,0xffebb2)],
    [.49,colors(0x4ebaff,0x69eeff,0xd9ffff,0x64d2ff)],
    [.64,colors(0x237bff,0x34deff,0xb9f7ff,0x3aabff)],
  ],
  lattice: [
    [.04,critical], [.27,colors(0xff831e,0xffba46,0xffdfa0,0xff9d37)],
    [.64,colors(0xffac3c,0xffdd7c,0xfff9d1,0xffb344)],
  ],
}
function mix(a,b,t) {
  const channel=bits=>Math.round(((a>>bits)&255)*(1-t)+((b>>bits)&255)*t)
  return (channel(16)<<16) | (channel(8)<<8) | channel(0)
}

function blend(from,to,t) {
  if (t<=0) return from
  if (t>=1) return to
  return {
    base:mix(from.base,to.base,t),edge:mix(from.edge,to.edge,t),
    highlight:mix(from.highlight,to.highlight,t),tint:mix(from.tint,to.tint,t),
  }
}

function smooth(x) {
  const t=unit(x)
  return t*t*(3-2*t)
}

export function shieldPalette(style, charge, loweringAge=0) {
  const stops=shieldStyles.includes(style)?ramps[style]:ramps.mottled
  let level=Number.isFinite(charge)?unit(charge):1
  // As the ion field shuts off, travel through its ice and gold colors
  // before the final amber wash. This only changes the light on screen.
  if (style==='ion' && loweringAge>0) level=Math.min(level,.64-.37*smooth((loweringAge-.05)/.62))
  let palette=stops.at(-1)[1]
  if (level<.64) {
    for (let i=1;i<stops.length;i++) {
      const [hi,end]=stops[i]
      if (level>hi) continue
      const [lo,start]=stops[i-1]
      const t=(level-lo)/(hi-lo)
      // Keep the ice-to-gold ramp moving through the intermediate keys.
      palette=blend(start,end,style==='ion' && i>1 ? t : smooth(t))
      break
    }
  }
  const fade=style==='ion'?smooth((loweringAge-.47)/.3):smooth((loweringAge-.05)/.72)
  return loweringAge>0 ? blend(palette,down,.63*fade) : palette
}
