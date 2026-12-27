import {color,tau} from './geometry.js'
import {yokeCount} from './yoke.js'

// A suit and a dress have different cuts on each world. Keep the same
// keys for casting, so the director can specify an occasion across crews.
const shared=Object.freeze(['casual','jacket','suit','formal','dress','evening'])
export const deckOutfits=Object.freeze([...shared,'tee','cocktail'])
const none=Object.freeze([])
export const outfitsFor=species=>species==='human'?deckOutfits:species==='osari'?shared:none
const palettes={
  human:{
    tee:['#e5dfd1 #cac1b0 #b5ad99 #283956','#2a303a #202530 #717581 #4e616e',
      '#9f3c44 #742731 #c5a78e #273549','#336457 #25453f #c3b798 #333645',
      '#628194 #405d74 #e0c3a1 #263249','#b5733b #8d452c #e2cfbd #304b62'],
    casual:['#397b83 #203b57 #d9d3b4 #263350','#b55536 #502f32 #f3cc89 #343d54','#637c51 #30454a #ebdab9 #394750'],
    jacket:['#8e4135 #242634 #f6d99b #223349','#324e68 #17283c #e58b46 #403831','#426857 #202d2e #d9c3ac #293346'],
    suit:['#203655 #102035 #b44d42 #203655','#484855 #202030 #5e95aa #444453','#544038 #302228 #e2b767 #4b3734'],
    formal:['#282a3a #10121a #913a45 #1d1e2c','#ebdfc6 #191929 #ab3b31 #171e2e','#51263b #211523 #c89758 #271f2c'],
    dress:['#226a67 #19454b #f1c991 #21424a','#88385c #502743 #ffc38e #402638','#3d5391 #222b62 #c4d4f0 #2d3055'],
    cocktail:['#932d5c #501739 #ffcb92 #46152f','#185d70 #192b4b #ccecf2 #191933','#672285 #331447 #ecc48a #39144f'],
    evening:['#8c193f #390c26 #ffb47f #281630','#164c52 #0b2534 #c6e0bd #102633','#302541 #171223 #e1bf82 #22182f']
  },
  osari:{
    casual:['#335d6b #19384a #8ee5c5 #2b344e','#5d4475 #2d324d #e6aa63 #303156','#337875 #234151 #e1cb8b #23405a'],
    jacket:['#8d5137 #542c33 #f9dba9 #252542','#264c67 #122c41 #8ad8d2 #1a2841','#544171 #2a2950 #e2b776 #202642'],
    suit:['#27355a #13223c #8adcca #202a49','#176063 #123346 #ffbd73 #173241','#52375e #291d42 #d9c5ec #2b2346'],
    formal:['#242844 #443b76 #88e5d8 #1b2040','#28535b #173b55 #fad49f #14253b','#e3cead #465179 #4c9095 #253056'],
    dress:['#275678 #193561 #72dac7 #273952','#78435c #44224d #f5c38a #342b4a','#287064 #184657 #b6efdd #1c3850'],
    evening:['#243361 #17183d #75e9dc #15152d','#632957 #331c48 #f8a67c #301c3e','#134e5b #142a47 #8fe0c6 #19263a']
  }
}
const social=['guest','civilian','off-duty','dance','pose','cheer','applaud','eat','negotiate','pet']

export function wardrobe(a,role,outfit){
  const choices=palettes[a.species]
  if(!choices)return null
  // Explicit fit check in the modelling viewer. Never part of the
  // seeded wardrobe or the list of civilian outfits offered in a scene.
  if(outfit==='study'){
    const os=a.species==='osari',cloth=os?'#183553':'#31314f'
    return {id:outfit,study:true,cocktail:true,skirt:true,
      skin:a.skin,cloth,second:cloth,trim:os?'#79d5bf':'#c6cde4',metal:'#949bb4',pants:cloth,
      light:'#f1eadb',ink:'#161926',shoe:os?'#1a2b44':'#292a46'}
  }
  const random=salt=>(Math.imul((a.seed^salt)^(a.seed>>>13),0x9e3779b1)>>>0)/4294967296
  if(outfit==='off-duty'||(!outfit&&social.includes(role))){
    const u=random(9143)
    outfit=a.species==='human'&&u<.174?'tee':u<.31?'casual':u<.53?'jacket':u<.7?'suit':u<.78?'formal':u<.91?'dress':'evening'
  }
  if(!outfitsFor(a.species).includes(outfit))return null
  const dyes=choices[outfit]
  const [cloth,second,trim,pants]=dyes[Math.floor(random(7202)*dyes.length)].split(' ')
  const os=a.species==='osari'
  const metal=os?'#e8b469':random(2129)>.62?'#c7d3df':'#deb378'
  const cocktail=outfit==='cocktail'
  return {id:outfit,cocktail,skirt:cocktail||outfit==='evening'||outfit==='dress',cloth,second,trim,pants,metal,skin:a.skin,
    light:os?'#b9f5ea':'#f1eadb',ink:os?'#151627':'#161926',
    shoe:os?'#192238':outfit==='casual'||outfit==='tee'?'#b6b8af':'#231c25'}
}

// Use one field in the chest bind frame across the whole exposed
// yoke. Cylindrical mapping previously interpolated from opposite ends
// of the pigment swatch whenever a centreline vertex rounded to ±0.
// The small oblique component preserves grain over the top of the arm.
export function skinPoint(m,i,x,y,z){
  const {w,total}=m.atlas
  const u=Math.max(19,Math.min(396,207+571*(x+.27*z)))
  m.uv[i]=[(w+u)/total,.682+.871*y-.263*z]
}

export function shoulderGrain(r,edgeStart){
  const {body:m,armholes:first}=r
  const {w,total}=m.atlas
  // Apply the same field in chest space to both the garment and the
  // skin. A split edge then follows the original vertex during a lift.
  const span=r.fit.shoulder-.063*r.arms[0].w
  const ramp=t=>t<0?0:t>1?1:t*t*(3-2*t)
  function roll(i){
    if(m.joints[4*i]!==r.chest.slot)return
    const x=m.xyz[3*i],y=m.xyz[3*i+1],z=m.xyz[3*i+2]
    const side=Math.abs(x)
    const weight=ramp((side-.055)/(span-.055))*ramp((y+.197)/.108)*ramp((.046-y)/.078)
    if(weight<=0)return
    const arm=r.arms[x<0?0:1]
    const crease=r.look.study&&!r.fit.female&&side>span-.017&&Math.abs(z)<.049&&y<-.080&&y>-.103
    m.blend.push([i,(crease?arm.axilla:arm.blade).slot,weight])
  }
  for(let i=first+8*(yokeCount+1);i<m.packStart;i++)roll(i)
  for(let i=edgeStart;i<m.xyz.length/3;i++)roll(i)
  if(!r.look.skirt)return
  function paint(i,dx=0,dy=0){
    const uv=m.uv[i]
    if(!uv||uv[0]*total<w||uv[0]*total>w+415)return
    const j=3*i
    skinPoint(m,i,m.xyz[j]+dx,m.xyz[j+1]+dy,m.xyz[j+2])
  }
  for(let i=first;i<first+33*21;i++)paint(i)
  // Split panel edges and the two moving arms span different source
  // ranges. Avoid remapping trim, accessories and the facial atlas.
  for(let i=edgeStart;i<m.xyz.length/3;i++)if(m.joints[4*i]===r.chest.slot)paint(i)
  for(const arm of r.arms){
    const {x,y}=arm.upper.position
    for(let i=arm.fingerBase??arm.firstSoft-9*13;i<(arm.elbowEnd??arm.rim+13);i++)paint(i,x,y)
    const end=arm.seamEnd
    for(let i=arm.seamStart;i<end;i++)paint(i)
  }
}

// The paint layer has separate islands for textile and skin. Switching
// them together keeps bare shoulders free of the uniform's weave.
export function paintFashion(r,i,ink,gain=1,skin=false){
  const m=r.body,{w,total}=m.atlas,k=3*i
  const x=m.xyz[k],y=m.xyz[k+1],z=m.xyz[k+2],c=color(ink)
  if(skin&&r.look.skirt){
    // Ease the shadow under the clavicles into the hollow at the throat.
    const side=Math.abs(x),span=Math.max(0,1-((side-.057)/.077)**2)
    const ridge=(y+.004-.089*(side-.05))/.013
    const dip=(y-.012)/.015
    const relief=.213*Math.exp(-ridge*ridge)-.155*Math.exp(-((ridge+1.3)**2))-.146*Math.exp(-dip*dip)
    const hollow=.166*Math.exp(-(x*x/.00042+y*y/.00027))
    gain+=Math.max(0,Math.min(1,z/.048))*(span*relief-hollow)*(1-.42*r.fit.build.weight)
    gain+=.068*Math.max(0,Math.min(1,y/.042))
  }
  const value=gain*(skin?1.2:1.49)
  m.rgb[k]=c.r*value;m.rgb[k+1]=c.g*value;m.rgb[k+2]=c.b*value
  const u=.5+Math.atan2(x,z)/tau
  m.uv[i]=[(w+(skin?18+380*u:430+482*u))/total,.05+.89*Math.max(0,Math.min(1,(y+.442)/.5))]
}

// Continue the shirt over the clavicles and tuck the last ring into
// the base of the neck. Individual patterns can then cut across the rows.
export function shoulders(r,neck){
  const {body:m,chest,look}=r,n=yokeCount,first=m.xyz.length/3
  const pigment=color(look.skin)
  const scale=neck/.052,full=Math.max(0,neck-.055)
  // Keep the curve from the breastbone to the clavicles monotone on
  // a broad neck. A narrow intermediate row makes the chain fold back.
  const bare=[
    [.166*r.width,.089+.59*full,.013,.018,1],[.137*r.width,.084+.72*full,.021,.019,1.01],
    [Math.max(.103*r.width,neck+.036),.080+.78*full,.023,.019,.97],
    [neck+.024,neck+.016,.026,.021,.95],
    [neck+.013,neck+.009,.030,.023,.93],
    [neck+.006*scale,neck+.004,.038,.025,.88]
  ]
  for(const [rx,rz,y,back,g] of look.skirt?bare:[
    [.166*r.width,.089,.013,.018,1],[.137*r.width,.084,.021,.019,1.01],
    [.108*r.width,.084,.025,.019,.96],[neck+.017,neck+.017,.029,.020,.94],
    [neck+.004,neck+.007,.035,.018,.92],[neck*.927,neck*.985,.045,.014,.87]
  ]){
    const row=m.xyz.length/3
    for(let j=0;j<=n;j++){
      const a=((j%n)/n-.5)*tau,s=Math.sin(a),f=Math.cos(a)
      const i=m.vertex(chest,rx*s,y+back*(1-f)*.5-.007*s*s,rz*f-.003,pigment,g*1.2)
      const {w,total}=m.atlas
      m.uv[i]=[(w+19+378*j/n)/total,.53+2*y]
    }
    m.panelSeams.push([row,row+n])
  }
  m.strip(first-n-1,n+1,7,false)
  return first+5*(n+1)
}

// Walk both arcs in angular order. A Human and an Osari have different
// jaw topology, while the underlying shoulder pattern has 32 columns.
export function joinNeck(r,lower){
  const {body:m,collar:upper}=r,n=yokeCount,count=upper.length
  // A separate UV border stops a white shirt or sash from tinting the
  // skin on the short strip between the neckline and the moving throat.
  if(!r.look.skirt){
    const shirt=lower,skin=color(r.look.skin)
    lower=m.xyz.length/3
    for(let k=0;k<=n;k++){
      const p=3*(shirt+k)
      const vertex=m.vertex(r.chest,m.xyz[p],m.xyz[p+1],m.xyz[p+2],skin)
      paintFashion(r,vertex,skin,.88,true)
    }
    m.panelSeams.push([lower,lower+n])
  }
  let i=0,j=0
  while(i<n||j<count){
    const a=lower+i,b=upper[j%count][0]
    if(j===count||(i<n&&((i+1)/n-.5)*tau<=(upper[j+1]?.[1]??Math.PI))){
      m.faces.push(a,a+1,b)
      i++
    }else{
      m.faces.push(a,upper[(j+1)%count][0],b)
      j++
    }
  }
  if(r.look.study||r.look.skirt&&!r.fit.osari){
    for(const [v] of upper){
      const i=v*3
      skinPoint(m,v,m.xyz[i],m.xyz[i+1],m.xyz[i+2])
    }
  }
  delete r.collar
}
