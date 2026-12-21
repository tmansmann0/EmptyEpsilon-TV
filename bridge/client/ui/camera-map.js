import {cameraStations} from '../screen-eye.js'
import {screenCamera} from '../screens.js'

const clamp = n => Math.max(-100,Math.min(100,Math.round(n*10)/10))
const xy = ({eyeFore,eyeRight}) => [200+1.32*eyeFore,110+.65*eyeRight]
export const currentMount = c => cameraStations.findIndex(({eyeFore,eyeRight}) =>
  eyeFore===c.eyeFore && eyeRight===c.eyeRight)

export function mountPatch(index,config) {
  const {eyeFore,eyeRight,side}=cameraStations[index]
  return {eyeFore,eyeRight,side,yaw:0,slot:config.side===side?config.slot:0}
}

export function mountAt({x,y},config,snap=true) {
  if (snap) {
    let nearest=-1, distance=22
    for (const [i,station] of cameraStations.entries()) {
      const [u,v]=xy(station)
      const d=Math.hypot(x-u,y-v)
      if (d<distance) { nearest=i; distance=d }
    }
    if (nearest>=0) return mountPatch(nearest,config)
  }
  return {eyeFore:clamp((x-200)/1.32),eyeRight:clamp((y-110)/.65)}
}

// Grabbing near the rim of the marker should not jump its centre under
// the user's finger. A drag started elsewhere can place it from scratch.
export function mountDrag(start,point,config) {
  const [x,y]=xy(config)
  return mountAt(Math.hypot(start.x-x,start.y-y)<22
    ? {x:x+point.x-start.x,y:y+point.y-start.y}
    : point,config,false)
}

const directions={eyeFore:['aft','bow'],eyeRight:['port','starboard'],eyeUp:['below','above'],
  pitch:['down','up'],yaw:['left','right']}
export function fieldReading(key,value,unit) {
  const pair=directions[key]
  if(Array.isArray(pair)&&value!==0)return Math.abs(value)+unit+' '+pair[Number(value>0)]
  return value+unit
}

export function mountPicker(config) {
  const selected=currentMount(config)
  return `<label>Camera mount<select data-field="eyeMount">
    <option value="-1" disabled${selected<0?' selected':' hidden'}>Custom position</option>
    ${cameraStations.map(({name},i)=>`<option value="${i}"${selected===i?' selected':''}>${name}</option>`).join('')}
  </select></label>`
}

// Keep this diagram independent of projector alignment. A cropped off-axis
// pane sees only part of the lens cone, even if its nominal yaw is zero.
export function coneAngles(c,aspect) {
  const {yaw,crop}=screenCamera(c,aspect)
  const left=crop?.left??0, right=left+(crop?.ratio??1)
  const half=Math.tan(c.fov*Math.PI/360)
  return [left,(left+right)/2,right].map(p=>yaw+Math.atan((2*p-1)*half)*180/Math.PI)
}

export function cameraDiagram(c,aspect) {
  const selected=currentMount(c)
  const [x,y]=xy(c)
  const [a,mid,b]=coneAngles(c,aspect)
  const polar=(angle,r)=>[Math.cos(angle*Math.PI/180)*r,Math.sin(angle*Math.PI/180)*r]
  const bearing=String(Math.round((mid+720)%360)%360).padStart(3,'0')
  const nodes=cameraStations.map((station,i)=>{
    const [u,v]=xy(station)
    return `<circle cx="${u}" cy="${v}" r="${i===selected?9:6}" class="sc-station" data-active="${i===selected}"><title>${station.name}</title></circle>`
  }).join('')
  return `<svg class="sc-schematic" viewBox="0 0 400 220" data-position="camera" role="img"
    aria-label="Ship plan, bow to the right. ${cameraStations[selected]?.name??'Custom mount'}, looking ${bearing} degrees relative to the bow.">
    <defs>
      <pattern id="sc-grid" x="0" y="10" width="20" height="20" patternUnits="userSpaceOnUse">
        <path d="M20 0H0V20" stroke="#1e3145" stroke-width="1" fill="none"/>
      </pattern>
      <radialGradient id="sc-look" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="155">
        <stop stop-color="#70e1c0" stop-opacity=".48"/><stop offset="1" stop-color="#70e1c0" stop-opacity=".04"/>
      </radialGradient>
      <g id="sc-wing" stroke-linejoin="round">
        <path fill="#14263a" d="M113 96 79 74 89 56 201 44 270 53 298 76 324 100 202 92Z"/>
        <path fill="#223c56" d="M84 55 202 36 247 43 271 55 228 69 124 74 79 66Z"/>
        <path fill="#101e30" d="M104 56 190 44 180 63 103 68Z"/>
        <path fill="none" d="m142 51-4 14m13-15-4 14m13-15-4 14m52-22 32 10-33 9h-12zM109 73l39 14M241 65l15 16 37 8"/>
        <path stroke="#8ab9e6" stroke-width="2.5" d="M83 58 81 64"/>
      </g>
    </defs>
    <rect width="400" height="220" fill="url(#sc-grid)"/>
    <g stroke="#47627b" fill="none" stroke-dasharray="3 5"><path d="M4 110H396M200 0V220"/></g>
    <g stroke="#678eb4" stroke-width="1.1">
      <use href="#sc-wing"/><use href="#sc-wing" transform="translate(0 220) scale(1 -1)"/>
      <path fill="#203953" d="M66 95 122 80 210 78 290 85 336 103V117L290 135 210 142 122 140 66 125Z"/>
      <path fill="#101e30" d="M77 98H123L150 110 123 122H77ZM154 110 185 91H250L308 110 250 129H185Z"/>
      <path fill="none" d="M90 98V122M96 98V122M102 98V122M111 98V122M231 92 260 110 231 128M295 90l17 20-17 20M166 110H240"/>
      <circle cx="200" cy="110" r="14" fill="#233a57"/>
    </g>
    <g transform="translate(${x} ${y})">
      <path d="M0 0L${polar(a,480)}A480 480 0 0 1 ${polar(b,480)}Z" fill="url(#sc-look)"/>
      <path d="M${polar(a,480)}L0 0 ${polar(b,480)}" fill="none" stroke="var(--green)" stroke-opacity=".72"/>
      <path d="M0 0L${polar(mid,480)}" stroke="var(--green)" stroke-dasharray="4 4"/>
    </g>
    ${nodes}
    <g transform="translate(${x} ${y}) rotate(${mid})">
      <path d="M25 0 10 -7V7Z" fill="var(--gold)" stroke="#100f0b" stroke-width="1.2"/>
      <circle r="11" fill="#101522" stroke="var(--gold)" stroke-width="3"/><circle r="5" fill="var(--gold)"/>
    </g>
    <g class="sc-compass">
      <text x="200" y="21">PORT</text><text x="200" y="211">STARBOARD</text>
      <text x="27" y="115">AFT</text><text x="374" y="115">BOW</text>
      <text x="357" y="211" class="sc-bearing">${bearing}°</text>
    </g>
  </svg>`
}
