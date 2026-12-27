(() => {
  const $=s=>document.querySelector(s)
  const all=s=>Array.from(document.querySelectorAll(s))
  const search=$('#query'),status=$('#status'),toggle=$('#toggle')
  const entries=all('.entry'),filters=all('[data-filter]'),sections=all('.category')
  const clean=s=>s.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()
  const terms=new Map(entries.map(c=>{
    const words=Array.from(c.querySelectorAll('strong,p,h4,code,li'),n=>n.textContent)
    return [c,' '+clean([c.dataset.area,c.dataset.state,...words].join(' '))+' ']
  }))
  const aliases=new Map()
  for(const group of [
    ['bus','buses','coach','coaches'],['hoverpad','hoverpads','hover lift','hover lifts','hoverlift'],['bug','bugs','ktlitan','ktlitans'],
    ['bot','bots','robots','robot','droid'],['flatbed','truck','trucks'],['accident','crash','collision','collisions'],
    ['box','boxes','crate','crates','case','cases'],['food','meal','meals'],['hotel','tideline'],['bar','night shift']
  ])for(const term of group)aliases.set(term,group.map(w=>' '+w+' '))
  const mark=(node,pressed)=>node.setAttribute('aria-pressed',pressed)
  let area='',expanded=false
  function apply(){
    const words=clean(search.value).split(' ').map(w=>aliases.get(w)||[w])
    const counts=new Map([['',0]])
    let n=0
    for(const row of entries){
      const kind=row.dataset.area
      const outside=['Inactive','Preview','Optional'].includes(row.dataset.state)
      const ok=status.value==='filmed'?!!row.dataset.replay:status.value==='timed'?row.dataset.timed==='true':
        status.value==='active'?!outside:status.value==='outside'?outside:!status.value||row.dataset.state===status.value
      const matches=ok&&words.every(group=>group.some(word=>terms.get(row).includes(word)))
      if(matches){
        counts.set(kind,(counts.get(kind)||0)+1)
        counts.set('',counts.get('')+1)
      }
      row.hidden=!matches||!!area&&kind!==area
      if(!row.hidden){n++;if(expanded)row.open=true}
    }
    $('#area').value=area
    for(const button of filters){
      mark(button,area===button.dataset.filter)
      button.querySelector('small').textContent=counts.get(button.dataset.filter)||0
    }
    for(const block of sections){
      const total=block.querySelectorAll('.entry:not([hidden])').length
      block.hidden=!total
      block.querySelector('h2 span').textContent=total
    }
    $('#count').textContent=n===entries.length?n+' entries':n+' of '+entries.length+' entries'
    $('#empty').hidden=n!==0
    toggle.hidden=!n
    $('#reset').hidden=!area&&!status.value&&!search.value
  }
  search.oninput=apply
  status.onchange=apply
  $('#area').onchange=e=>{area=e.target.value;apply()}
  function reset(){area='';search.value='';status.value='';apply()}
  $('#reset').onclick=()=>{reset();search.focus()}
  for(const button of filters)button.onclick=()=>{area=button.dataset.filter;apply()}
  toggle.onclick=()=>{
    expanded=!expanded
    for(const row of entries)if(!row.hidden||!expanded)row.open=expanded
    toggle.textContent=expanded?'Collapse all':'Expand all'
    toggle.setAttribute('aria-expanded',expanded)
  }
  const videos=all('.replay video')
  for(const video of videos){
    const figure=video.closest('figure')
    const message=figure.querySelector('[role=status]')
    video.onplay=()=>{for(const other of videos)if(other!==video)other.pause()}
    for(const button of figure.querySelectorAll('[data-seek]'))button.onclick=()=>{
      message.hidden=true
      const seek=()=>{video.currentTime=Number(button.dataset.seek)}
      if(video.readyState>=1)seek()
      else video.onloadedmetadata=seek
      video.play().catch(error=>{
        if(error.name==='AbortError')return
        message.textContent='This browser could not play the embedded MP4. Try opening the guide in Safari or Chrome.'
        message.hidden=false
      })
    }
  }
  function show(id){
    if(id!=='delivery')for(const video of videos)video.pause()
    for(const button of all('[data-pane]'))mark(button,button.dataset.pane===id)
    for(const pane of all('.pane'))pane.hidden=pane.id!==id
  }
  for(const button of all('[data-pane]'))button.onclick=()=>show(button.dataset.pane)
  for(const button of all('[data-side]'))button.onclick=()=>{
    for(const b of all('[data-side]'))mark(b,b===button)
    for(const row of all('[data-face]'))row.hidden=!!button.dataset.side&&button.dataset.side!==row.dataset.face
  }
  function jump(id){
    const row=document.getElementById(id)
    if(!row)return
    if(row.classList.contains('pane')||id.startsWith('journey-')){
      show(row.closest('.pane').id)
      row.scrollIntoView({block:'start'})
      return
    }
    if(!row.classList.contains('entry'))return
    reset()
    show('index')
    row.open=true
    row.querySelector('summary').focus({preventScroll:true})
    row.scrollIntoView({block:'start'})
  }
  for(const link of all('.slot,.absent a,.watch'))link.onclick=e=>{
    if(e.ctrlKey||e.metaKey||e.shiftKey)return
    e.preventDefault()
    jump(link.hash.slice(1))
  }
  document.addEventListener('keydown',e=>{
    if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!['INPUT','SELECT'].includes(document.activeElement.tagName)){
      e.preventDefault();show('index');search.focus()
    }
  })
  apply()
  window.addEventListener('hashchange',()=>jump(location.hash.slice(1)))
  jump(location.hash.slice(1))
})()
